import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import extractor from "./extractor.js";

const {
  discoverOddsPages,
  extractLineups,
  extractMatchPage,
  extractMatchStats,
  extractMatchSummary,
  extractPlayerStats,
  mergeMatchData,
  parseStartTime,
  parseValue,
  slugify,
  validateCapture,
} = extractor;
const pageUrl =
  "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/resumen/estadisticas/general/?mid=6PURSlmI";
const summaryUrl =
  "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/resumen/?mid=6PURSlmI";
const playersUrl =
  "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/resumen/estadisticas-jugadores/principales/?mid=6PURSlmI";

const statistic = (name, home, away) => `
  <div data-testid="wcl-statistics">
    <div>
      <div><div>${home}</div></div>
      <div><span class="wcl-name_test">${name}</span></div>
      <div><div>${away}</div></div>
    </div>
  </div>
`;

const matchHeader = `
  <ol>
    <li data-testid="wcl-breadcrumbsItem"><a href="/" itemprop="item"><span itemprop="name">Fútbol</span></a></li>
    <li data-testid="wcl-breadcrumbsItem"><a href="/futbol/europa/" itemprop="item"><span itemprop="name">Europa</span></a></li>
    <li data-testid="wcl-breadcrumbsItem"><a href="/futbol/europa/champions-league/" itemprop="item"><span itemprop="name">Champions League - Fase de liga - Jornada 5</span></a></li>
  </ol>
  <div class="duelParticipant__startTime">24.11.2026 16:00</div>
  <div class="duelParticipant__home">
    <a class="participant__participantName" href="/equipo/real-madrid/W8mj7MDD/">Real Madrid</a>
    <img class="participant__image" src="https://static.flashscore.com/real-madrid.png" />
  </div>
  <div class="duelParticipant__away">
    <a class="participant__participantName" href="/equipo/psv/M9UEHJWi/">PSV</a>
    <img class="participant__image" src="https://static.flashscore.com/psv.png" />
  </div>
  <div class="detailScore__wrapper">5-1</div>
  <div class="detailScore__status">Finalizado</div>
`;

const html = `
  <div id="detail">
    <div class="duelParticipant__home">
      <span class="participant__participantName">Real Madrid</span>
    </div>
    <div class="duelParticipant__away">
      <span class="participant__participantName">PSV</span>
    </div>
    <div class="detailScore__wrapper">5-1</div>
    <div class="detailScore__status">Finalizado</div>
    <div class="section">
      <div class="sectionHeader">Estadísticas principales</div>
      ${statistic("Posesión", "61%", "39%")}
    </div>
    <div class="section">
      <div class="sectionHeader">Pases</div>
      ${statistic(
        "Pases",
        "90%<span>(571/632)</span>",
        "<span>(318/388)</span>82%",
      )}
    </div>
  </div>
`;

const createDocument = (content = html) =>
  new JSDOM(content, { url: pageUrl }).window.document;

describe("extractMatchStats", () => {
  it("extracts match metadata and all visible sections", () => {
    const result = extractMatchStats(createDocument(), pageUrl);

    expect(result).toMatchObject({
      source: "flashscore",
      schemaVersion: 4,
      eventId: "6PURSlmI",
      period: "general",
      score: { raw: "5-1", home: 5, away: 1 },
      status: "Finalizado",
      sourceStatistics: 2,
      totalStatistics: 2,
    });
    expect(result.teams).toMatchObject({
      home: { name: "Real Madrid" },
      away: { name: "PSV" },
    });
    expect(result.sections.map((section) => section.name)).toEqual([
      "Estadísticas principales",
      "Pases",
    ]);
  });

  it("normalizes labels and parses percentages with attempts", () => {
    const result = extractMatchStats(createDocument(), pageUrl);
    const possession = result.sections[0].statistics[0];
    const passes = result.sections[1].statistics[0];

    expect(possession).toMatchObject({
      key: "posesion",
      home: { raw: "61%", value: 61, unit: "percent" },
      away: { raw: "39%", value: 39, unit: "percent" },
    });
    expect(passes.home).toEqual({
      raw: "90% (571/632)",
      value: 90,
      unit: "percent",
      completed: 571,
      attempts: 632,
    });
    expect(passes.away).toEqual({
      raw: "82% (318/388)",
      value: 82,
      unit: "percent",
      completed: 318,
      attempts: 388,
    });
  });

  it("deduplicates repeated metrics and keeps the specific section", () => {
    const result = extractMatchStats(
      createDocument(`
        <div id="detail">
          <div class="section">
            <div class="sectionHeader">Estadísticas principales</div>
            ${statistic("Remates totales", "24", "10")}
            ${statistic("Posesión", "61%", "39%")}
          </div>
          <div class="section">
            <div class="sectionHeader">Remates</div>
            ${statistic("Remates totales", "24", "10")}
          </div>
        </div>
      `),
      pageUrl,
    );

    expect(result.sourceStatistics).toBe(3);
    expect(result.totalStatistics).toBe(2);
    expect(result.sections).toHaveLength(2);
    expect(result.sections[1]).toMatchObject({
      name: "Remates",
      statistics: [{ key: "remates-totales" }],
    });
  });

  it("rejects conflicting values for the same metric", () => {
    expect(() =>
      extractMatchStats(
        createDocument(`
          <div id="detail">
            <div class="section">
              <div class="sectionHeader">Estadísticas principales</div>
              ${statistic("Remates totales", "24", "10")}
            </div>
            <div class="section">
              <div class="sectionHeader">Remates</div>
              ${statistic("Remates totales", "25", "10")}
            </div>
          </div>
        `),
        pageUrl,
      ),
    ).toThrow('La métrica "Remates totales" aparece con valores distintos');
  });

  it("returns no statistics when the tab has not rendered", () => {
    const result = extractMatchStats(
      createDocument('<div id="detail"></div>'),
      pageUrl,
    );

    expect(result.sections).toEqual([]);
    expect(result.totalStatistics).toBe(0);
  });
});

const yellowCard = `
  <li class="smv__participantRow smv__homeParticipant">
    <div class="smv__incident">
      <div class="smv__timeBox">30'</div>
      <button aria-label="Tarjeta amarilla para Aurélien Tchouaméni">
        <div class="smv__incidentIcon"><svg data-testid="wcl-icon-incidents-yellow-card"></svg></div>
      </button>
      <a class="smv__playerName" href="/jugador/tchouameni-aurelien/QkiZum3e/">Tchouaméni A.</a>
      <div class="smv__subIncident">(Entrada temeraria)</div>
    </div>
  </li>
`;

const summaryHtml = `
  <div id="detail">
    ${matchHeader}
    <div data-testid="wcl-summaryMatchInformation">
      <div class="wcl-infoLabelWrapper_test"><span>Árbitro:</span></div>
      <div><span>Eskas E.</span><span>(Nor)</span></div>
      <div class="wcl-infoLabelWrapper_test"><span>Estadio:</span></div>
      <div><span>Estadio Santiago Bernabéu</span><span>(Madrid)</span></div>
      <div class="wcl-infoLabelWrapper_test"><span>Capacidad:</span></div>
      <div><span>83 186</span></div>
      <div class="wcl-infoLabelWrapper_test"><span>Asistencia:</span></div>
      <div><span>76 176</span></div>
    </div>
    <div data-testid="wcl-headerSection-text"><span>1er Tiempo</span><span>0 - 1</span></div>
    <ul class="smv__period-list">${yellowCard}${yellowCard}</ul>
    <div data-testid="wcl-headerSection-text"><span>2do Tiempo</span><span>5 - 0</span></div>
    <ul class="smv__period-list">
      <li class="smv__participantRow smv__homeParticipant">
        <div class="smv__incident">
          <div class="smv__timeBox">50'</div>
          <div class="smv__incidentHomeScore">1 - 1</div>
          <svg data-testid="wcl-icon-incidents-goal-soccer"></svg>
          <a class="smv__playerName" href="/jugador/valverde-federico/nscfER6B/">Valverde F.</a>
          <div class="smv__assist">(<a href="/jugador/guler-arda/CUU9qDpb/">Güler A.</a>)</div>
        </div>
      </li>
      <li class="smv__participantRow smv__awayParticipant">
        <div class="smv__incident">
          <div class="smv__timeBox">70'</div>
          <div class="smv__incidentIconSub"><svg data-testid="wcl-icon-incidents-substitution"></svg></div>
          <a class="smv__playerName" href="/jugador/fernandez-noah/lvSBGGkK/">Fernández N.</a>
          <div class="smv__incidentSubOut"><a class="smv__playerName" href="/jugador/wanner-paul/hpGfyeg0/">Wanner P.</a></div>
        </div>
      </li>
    </ul>
  </div>
`;

describe("extractMatchSummary", () => {
  it("waits for periods when a finished match has only rendered its header", () => {
    const doc = createDocument(`<div id="detail">${matchHeader}</div>`);
    const capture = extractMatchPage(doc, summaryUrl);

    expect(capture.data.status).toBe("Finalizado");
    expect(capture.data.summary.periods).toEqual([]);
    expect(validateCapture(capture, doc)).toBe(
      "El resumen todavía no ha cargado los períodos del partido.",
    );
  });

  it("waits for the match status before accepting the summary", () => {
    const doc = createDocument(summaryHtml.replace("Finalizado", ""));
    const capture = extractMatchPage(doc, summaryUrl);

    expect(capture.data.status).toBeNull();
    expect(validateCapture(capture, doc)).toBe(
      "El resumen todavía no ha cargado el estado del partido.",
    );
  });

  it("rejects a summary while the detail container is still loading", () => {
    const doc = createDocument('<div id="detail">Loading...</div>');
    const capture = extractMatchPage(doc, summaryUrl);

    expect(validateCapture(capture, doc)).toBe(
      "La vista todavía está cargando.",
    );
    expect(
      validateCapture(
        extractMatchPage(createDocument(summaryHtml), summaryUrl),
        createDocument(summaryHtml),
      ),
    ).toBeNull();
  });

  it("extracts teams, local date and the allowed match information", () => {
    const result = extractMatchSummary(createDocument(summaryHtml), summaryUrl);

    expect(result.teams).toMatchObject({
      home: {
        externalId: "W8mj7MDD",
        name: "Real Madrid",
        slug: "real-madrid",
      },
      away: { externalId: "M9UEHJWi", name: "PSV", slug: "psv" },
    });
    expect(result.startTime).toEqual({
      raw: "24.11.2026 16:00",
      local: "2026-11-24T16:00:00",
    });
    expect(result.league).toEqual({
      name: "Champions League",
      slug: "champions-league",
      url: "https://www.flashscore.com.ve/futbol/europa/champions-league/",
    });
    expect(result.competition).toBeUndefined();
    expect(result.round).toBe("Jornada 5");
    expect(result.summary.matchInfo).toEqual({
      referee: { name: "Eskas E.", country: "Nor" },
      venue: { name: "Estadio Santiago Bernabéu", city: "Madrid" },
    });
  });

  it("deduplicates incidents and extracts goals, assists and substitutions", () => {
    const result = extractMatchSummary(createDocument(summaryHtml), summaryUrl);

    expect(result.summary.incidents).toHaveLength(3);
    expect(result.summary.periods).toEqual([
      {
        key: "FIRST_HALF",
        name: "1er Tiempo",
        score: { raw: "0 - 1", home: 0, away: 1 },
      },
      {
        key: "SECOND_HALF",
        name: "2do Tiempo",
        score: { raw: "5 - 0", home: 5, away: 0 },
      },
    ]);
    expect(result.summary.incidents[0]).toMatchObject({
      period: "FIRST_HALF",
      minute: 30,
      side: "HOME",
      type: "YELLOW_CARD",
      reason: "Entrada temeraria",
      players: [{ externalId: "QkiZum3e", role: "MAIN" }],
    });
    expect(result.summary.incidents[1]).toMatchObject({
      type: "GOAL",
      score: { home: 1, away: 1 },
      players: [
        { externalId: "nscfER6B", role: "MAIN" },
        { externalId: "CUU9qDpb", role: "ASSIST" },
      ],
    });
    expect(result.summary.incidents[2]).toMatchObject({
      type: "SUBSTITUTION",
      side: "AWAY",
      players: [
        { externalId: "lvSBGGkK", role: "IN" },
        { externalId: "hpGfyeg0", role: "OUT" },
      ],
    });
  });
});

const lineupGroup = (title, participants) => `
  <div data-testid="wcl-lineupsGroup">
    <div data-testid="wcl-headerSection-text">${title}</div>
    ${participants}
  </div>
`;
const lineupParticipant = ({
  id,
  name,
  side = "left",
  number = "",
  roles = "",
  detail = "",
  linked = false,
}) => `
  <div data-testid="wcl-lineupsParticipantGeneral-${side}" data-analytics-player-id="${linked ? "" : id}">
    <span class="wcl-number_test">${number}</span>
    ${
      linked
        ? `<a href="/jugador/jugador/${id}/"><span class="wcl-name_test">${name}</span></a>`
        : `<button><span class="wcl-name_test">${name}</span><div class="wcl-roles_test">${roles}</div></button>`
    }
    ${detail ? `<span class="wcl-description_test">${detail}</span>` : ""}
  </div>
`;
const lineupsUrl =
  "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/resumen/alineaciones/?mid=6PURSlmI";
const lineupsHtml = `
  <div id="detail">
    ${matchHeader}
    <div class="fp-headerFormation_test"><span>4 - 3 - 3</span><span>Sistema de juego</span><span>4 - 2 - 3 - 1</span></div>
    ${lineupGroup(
      "Alineaciones iniciales",
      lineupParticipant({
        id: "starter-1",
        name: "Dmitrovic M.",
        number: "13",
        roles: "(G)",
      }),
    )}
    ${lineupGroup(
      "Suplentes",
      lineupParticipant({
        id: "sub-1",
        name: "Bauzà R.",
        side: "right",
        number: "26",
      }),
    )}
    ${lineupGroup(
      "Jugadores ausentes",
      lineupParticipant({
        id: "absent-1",
        name: "Cabrera L.",
        detail: "Tarjeta roja",
        linked: true,
      }) +
        lineupParticipant({
          id: "absent-2",
          name: "Kike G.",
          detail: "Lesión - isquiotibiales",
          linked: true,
        }),
    )}
    ${lineupGroup("Entrenadores", lineupParticipant({ id: "coach-1", name: "González M.", linked: true }))}
  </div>
`;

describe("extractLineups", () => {
  it("extracts formations, squad roles, shirt numbers and absence details", () => {
    const result = extractLineups(createDocument(lineupsHtml), lineupsUrl);

    expect(result.lineups.home).toMatchObject({
      side: "HOME",
      formation: "4-3-3",
    });
    expect(result.lineups.away).toMatchObject({
      side: "AWAY",
      formation: "4-2-3-1",
    });
    expect(result.lineups.home.players).toEqual([
      expect.objectContaining({
        externalId: "starter-1",
        role: "STARTER",
        shirtNumber: 13,
        isGoalkeeper: true,
        lineupOrder: 0,
      }),
      expect.objectContaining({
        externalId: "absent-1",
        role: "ABSENT",
        absenceReason: "SUSPENSION",
        absenceDetail: "Tarjeta roja",
      }),
      expect.objectContaining({
        externalId: "absent-2",
        role: "ABSENT",
        absenceReason: "INJURY",
        absenceDetail: "Lesión - isquiotibiales",
      }),
    ]);
    expect(result.lineups.away.players).toEqual([
      expect.objectContaining({ externalId: "sub-1", role: "SUBSTITUTE" }),
    ]);
    expect(
      result.lineups.home.players.some(
        (player) => player.externalId === "coach-1",
      ),
    ).toBe(false);
    expect(
      validateCapture({ captureType: "LINEUPS", data: result }),
    ).toBeNull();
  });

  it("reports an unpublished lineup without making it a required block", () => {
    const data = extractLineups(
      createDocument('<div id="detail"></div>'),
      lineupsUrl,
    );
    expect(validateCapture({ captureType: "LINEUPS", data })).toContain(
      "No encontré alineaciones",
    );
  });
});

const playerRow = ({ id, name, position, photo, teamLogo, rating, passes }) => `
  <tr data-testid="wcl-tableBodyRow">
    <td>
      <figure data-testid="wcl-playerCell" data-analytics-player-id="${id}">
        <div class="wcl-photoContainer_test">
          <div class="wcl-player_test"><img src="${photo}" /></div>
          <div class="wcl-teamLogo_test"><img src="${teamLogo}" /></div>
        </div>
        <figcaption>
          <div class="fp-playerName_test">${name}</div>
          <span class="wcl-position_test">${position}</span>
        </figcaption>
      </figure>
    </td>
    <td>${rating}</td>
    <td>${passes}</td>
  </tr>
`;

const playersHtml = `
  <div id="detail">
    ${matchHeader}
    <table data-testid="wcl-table">
      <thead><tr>
        <th data-testid="wcl-tableHeadCell">TODOS</th>
        <th data-testid="wcl-tableHeadCell" data-analytics-alias="FS_RATING"><button>Rating</button></th>
        <th data-testid="wcl-tableHeadCell" data-analytics-alias="PASSES_ACCURATE"><button>Pases completados</button></th>
      </tr></thead>
      <tbody>
        ${playerRow({
          id: "Wn6E2SED",
          name: "Mbappé K.",
          position: "Delantero",
          photo: "https://static.flashscore.com/mbappe.png",
          teamLogo: "https://static.flashscore.com/real-madrid.png",
          rating: "9.7",
          passes: "38/39 (97%)",
        })}
        ${playerRow({
          id: "4AbKyVr9",
          name: "Perisic I.",
          position: "Extremo",
          photo: "https://static.flashscore.com/perisic.png",
          teamLogo: "https://static.flashscore.com/psv.png",
          rating: "7.2",
          passes: "9/11 (82%)",
        })}
      </tbody>
    </table>
  </div>
`;

describe("extractPlayerStats", () => {
  it("extracts stable metric codes, player metadata and team sides", () => {
    const result = extractPlayerStats(createDocument(playersHtml), playersUrl);

    expect(result.category).toBe("principales");
    expect(result.totalPlayers).toBe(2);
    expect(result.players[0]).toMatchObject({
      externalId: "Wn6E2SED",
      name: "Mbappé K.",
      position: "Delantero",
      photo: "https://static.flashscore.com/mbappe.png",
      team: { externalId: "W8mj7MDD", side: "HOME" },
      statistics: {
        PASSES_ACCURATE: {
          raw: "38/39 (97%)",
          value: 97,
          unit: "percent",
          completed: 38,
          attempts: 39,
        },
      },
    });
    expect(result.players[0].statistics.FS_RATING).toBeUndefined();
    expect(result.players[1].team).toEqual({
      externalId: "M9UEHJWi",
      side: "AWAY",
    });
  });
});

const oddsRow = ({
  id = "749",
  name = "Casa",
  line = "",
  odds = ["7.00"],
  withdrawn = false,
}) => `
  <div class="ui-table__row">
    <div data-analytics-element="ODDS_COMPARISONS_BOOKMAKER_CELL" data-analytics-bookmaker-id="${id}" data-analytics-event-time="finished">
      <a href="/bookmaker/${id}/" title="${name}"><img alt="${name}" src="https://static.flashscore.com/${id}.png" /></a>
    </div>
    ${line ? `<span data-testid="wcl-oddsValue">${line}</span>` : ""}
    ${odds.map((value) => `<a class="oddsCell__odd" title="${withdrawn ? "Cuotas retiradas por la casa de apuestas." : ""}"><span class="${withdrawn ? "oddsCell__lineThrough" : ""}">${value}</span></a>`).join("")}
  </div>
`;
const oddsPage = (content) => `<div id="detail">${matchHeader}${content}</div>`;

describe("extractOddsMarkets", () => {
  it("extracts every bookmaker and option with withdrawal status", () => {
    const url =
      "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/cuotas/cuotas-1x2/tiempo-regular/?mid=6PURSlmI";
    const doc = createDocument(
      oddsPage(
        oddsRow({ odds: ["7.00", "5.00", "1.41"] }) +
          oddsRow({
            id: "1181",
            name: "Otra casa",
            odds: ["7.60", "4.70", "1.46"],
            withdrawn: true,
          }),
      ),
    );

    const capture = extractMatchPage(doc, url);

    expect(capture.captureType).toBe("ODDS");
    expect(capture.data.oddsMarkets).toHaveLength(1);
    expect(capture.data.oddsMarkets[0]).toMatchObject({
      key: "FULL_TIME_RESULT:FULL_TIME:main",
      period: "FULL_TIME",
      eventStatus: "FINISHED",
    });
    expect(
      capture.data.oddsMarkets[0].options.map((option) => option.code),
    ).toEqual(["HOME", "DRAW", "AWAY"]);
    expect(capture.data.oddsMarkets[0].quotes).toHaveLength(6);
    expect(capture.data.oddsMarkets[0].quotes[0]).toMatchObject({
      bookmaker: { externalId: "749", name: "Casa" },
      optionCode: "HOME",
      odds: 7,
      status: "ACTIVE",
    });
    expect(capture.data.oddsMarkets[0].quotes[3].status).toBe("WITHDRAWN");
    expect(validateCapture(capture, doc)).toBeNull();
  });

  it("creates independent markets for every total line", () => {
    const url =
      "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/cuotas/mas-de-menos-de/tiempo-regular/?mid=6PURSlmI";
    const result = extractMatchPage(
      createDocument(
        oddsPage(
          oddsRow({ line: "1.5", odds: ["1.18", "4.75"] }) +
            oddsRow({ line: "2.5", odds: ["1.57", "2.40"] }),
        ),
      ),
      url,
    );

    expect(result.data.oddsMarkets.map((market) => market.key)).toEqual([
      "TOTAL_GOALS:FULL_TIME:1.5",
      "TOTAL_GOALS:FULL_TIME:2.5",
    ]);
    expect(
      result.data.oddsMarkets[0].options.map((option) => option.code),
    ).toEqual(["OVER", "UNDER"]);
  });

  it("supports dynamic correct-score options and discovers market links", () => {
    const url =
      "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/cuotas/marcador-correcto/tiempo-regular/?mid=6PURSlmI";
    const doc = createDocument(
      oddsPage(
        oddsRow({ line: "1:0", odds: ["21.00"] }) +
          oddsRow({ line: "0:1", odds: ["15.00"] }) +
          '<a href="/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/cuotas/doble-oportunidad/?mid=6PURSlmI">Doble oportunidad</a>' +
          '<a href="/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/cuotas/?mid=6PURSlmI">Cuotas</a>',
      ),
    );

    const result = extractMatchPage(doc, url);
    expect(
      result.data.oddsMarkets[0].quotes.map((quote) => quote.optionCode),
    ).toEqual(["1-0", "0-1"]);
    expect(discoverOddsPages(doc, url)).toEqual([
      "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/cuotas/doble-oportunidad/?mid=6PURSlmI",
    ]);
  });
});

describe("extractMatchPage and mergeMatchData", () => {
  it("combines summary, periods and player categories in one JSON", () => {
    const summary = extractMatchPage(createDocument(summaryHtml), summaryUrl);
    const statistics = extractMatchPage(createDocument(), pageUrl);
    const players = extractMatchPage(createDocument(playersHtml), playersUrl);
    const secondPeriodUrl = pageUrl.replace("general", "1er-tiempo");
    const secondPeriod = extractMatchPage(createDocument(), secondPeriodUrl);
    const passingCategory = extractMatchPage(
      createDocument(playersHtml),
      playersUrl.replace("principales", "pases"),
    );

    let merged = mergeMatchData(null, summary.data);
    merged = mergeMatchData(merged, statistics.data);
    merged = mergeMatchData(merged, secondPeriod.data);
    merged = mergeMatchData(merged, players.data);
    merged = mergeMatchData(merged, passingCategory.data);
    merged = mergeMatchData(merged, passingCategory.data);

    expect(summary.captureType).toBe("SUMMARY");
    expect(statistics.captureType).toBe("STATISTICS");
    expect(players.captureType).toBe("PLAYERS");
    expect(merged.league).toMatchObject({
      name: "Champions League",
      slug: "champions-league",
    });
    expect(merged.summary.incidents).toHaveLength(3);
    expect(Object.keys(merged.statistics)).toEqual(["general", "1er-tiempo"]);
    expect(merged.playerStatistics.totalPlayers).toBe(2);
    expect(merged.playerStatistics.categories).toBeUndefined();
    expect(merged.playerStatistics.players).toHaveLength(2);
    expect(Object.keys(merged.playerStatistics.players[0].statistics)).toEqual([
      "PASSES_ACCURATE",
    ]);
    expect(JSON.parse(JSON.stringify(merged)).players).toBeUndefined();
  });

  it("cleans fields and metrics left by previous extension versions", () => {
    const summary = extractMatchPage(createDocument(summaryHtml), summaryUrl);
    const statistics = extractMatchPage(createDocument(), pageUrl);
    const players = extractMatchPage(createDocument(playersHtml), playersUrl);
    const current = mergeMatchData(
      mergeMatchData(statistics.data, players.data),
      summary.data,
    );
    const legacy = JSON.parse(JSON.stringify(current));

    legacy.competition = { name: "Champions League" };
    legacy.statistics.general.sourceStatistics = 40;
    legacy.statistics.general.totalStatistics = 34;
    legacy.statistics.general.sections[0].statistics.push({
      key: "xg-a-puerta-xgot",
      name: "xG a puerta (xGOT)",
    });
    legacy.summary.sourceIncidents = 4;
    legacy.summary.totalIncidents = 3;
    legacy.summary.matchInfo.capacity = 83186;
    legacy.summary.matchInfo.attendance = 76176;
    legacy.playerStatistics.players[0].statistics.FS_RATING = {
      key: "FS_RATING",
      raw: "9.7",
      value: 9.7,
    };

    const cleaned = mergeMatchData(legacy, summary.data);

    expect(cleaned.competition).toBeUndefined();
    expect(cleaned.statistics.general.sourceStatistics).toBeUndefined();
    expect(cleaned.statistics.general.totalStatistics).toBeUndefined();
    expect(
      cleaned.statistics.general.sections[0].statistics.some(
        (statistic) => statistic.key === "xg-a-puerta-xgot",
      ),
    ).toBe(false);
    expect(cleaned.summary.sourceIncidents).toBeUndefined();
    expect(cleaned.summary.totalIncidents).toBeUndefined();
    expect(cleaned.summary.matchInfo.capacity).toBeUndefined();
    expect(cleaned.summary.matchInfo.attendance).toBeUndefined();
    expect(
      cleaned.playerStatistics.players[0].statistics.FS_RATING,
    ).toBeUndefined();
  });

  it("does not combine different matches", () => {
    const first = extractMatchPage(createDocument(), pageUrl).data;
    const second = {
      ...first,
      eventId: "OTHER",
    };

    expect(() => mergeMatchData(first, second)).toThrow(
      "No se pueden combinar capturas de partidos distintos",
    );
  });
});

describe("value parsers", () => {
  it("parses decimal and negative values", () => {
    expect(parseValue("-0,07")).toMatchObject({
      value: -0.07,
      unit: "number",
    });
  });

  it("parses completed attempts followed by percentage", () => {
    expect(parseValue("3/6 (50%)")).toEqual({
      raw: "3/6 (50%)",
      value: 50,
      unit: "percent",
      completed: 3,
      attempts: 6,
    });
  });

  it("keeps non-numeric values as raw text", () => {
    expect(parseValue("-")).toMatchObject({ raw: "-", value: null });
  });

  it("normalizes local dates without assuming a timezone", () => {
    expect(parseStartTime("24.11.2026 16:00")).toEqual({
      raw: "24.11.2026 16:00",
      local: "2026-11-24T16:00:00",
    });
  });
});

describe("slugify", () => {
  it("creates stable keys from Spanish labels", () => {
    expect(slugify("Goles esperados (xG)")).toBe("goles-esperados-xg");
    expect(slugify("Toques en el área rival")).toBe("toques-en-el-area-rival");
  });
});
