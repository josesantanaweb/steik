(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SteikFlashscoreExtractor = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SCHEMA_VERSION = 4;
  const MAIN_STATISTICS_SECTION = "Estadísticas principales";
  const ALLOWED_MATCH_STATISTICS = new Set([
    "posesion",
    "tarjetas-amarillas",
    "goles-esperados-xg",
    "remates-totales",
    "remates-a-puerta",
    "remates-fuera",
    "grandes-ocasiones",
    "corneres",
    "pases",
    "centros",
    "asistencias-esperadas-xa",
    "saques-de-banda",
    "faltas",
    "entradas",
    "duelos-ganados",
    "despejes",
    "intercepciones",
    "paradas",
    "saques-de-puerta",
  ]);

  const ODDS_MARKETS = {
    "cuotas-1x2": {
      type: "FULL_TIME_RESULT",
      name: "1X2",
      options: [
        ["HOME", "1"],
        ["DRAW", "X"],
        ["AWAY", "2"],
      ],
    },
    "mas-de-menos-de": {
      type: "TOTAL_GOALS",
      name: "Más de/Menos de",
      options: [
        ["OVER", "Más de"],
        ["UNDER", "Menos de"],
      ],
      hasLine: true,
    },
    "handicap-asiatico": {
      type: "ASIAN_HANDICAP",
      name: "Handicap Asiático",
      options: [
        ["HOME", "1"],
        ["AWAY", "2"],
      ],
      hasLine: true,
    },
    "ambos-equipos-marcaran": {
      type: "BOTH_TEAMS_SCORE",
      name: "Ambos equipos marcarán",
      options: [
        ["YES", "Sí"],
        ["NO", "No"],
      ],
    },
    "doble-oportunidad": {
      type: "DOUBLE_CHANCE",
      name: "Doble oportunidad",
      options: [
        ["HOME_OR_DRAW", "1X"],
        ["HOME_OR_AWAY", "12"],
        ["DRAW_OR_AWAY", "X2"],
      ],
    },
    "handicap-europeo": {
      type: "EUROPEAN_HANDICAP",
      name: "Handicap europeo",
      options: [
        ["HOME", "1"],
        ["DRAW", "X"],
        ["AWAY", "2"],
      ],
      hasLine: true,
    },
    "draw-no-bet": {
      type: "DRAW_NO_BET",
      name: "Empate no válido",
      options: [
        ["HOME", "1"],
        ["AWAY", "2"],
      ],
    },
    "marcador-correcto": {
      type: "CORRECT_SCORE",
      name: "Marcador correcto",
      dynamicOptions: true,
    },
    "ht-ft": {
      type: "HALF_TIME_FULL_TIME",
      name: "Descanso/Final",
      dynamicOptions: true,
    },
    "par-impar": {
      type: "ODD_EVEN",
      name: "Par/Impar",
      options: [
        ["ODD", "Impar"],
        ["EVEN", "Par"],
      ],
    },
  };
  const ODDS_PERIODS = {
    "tiempo-regular": "FULL_TIME",
    "1er-tiempo": "FIRST_HALF",
    "2do-tiempo": "SECOND_HALF",
  };

  const cleanText = (element) =>
    element?.textContent
      ?.replace(/\s+/g, " ")
      .trim()
      .replace(/(\S)\(/g, "$1 (")
      .replace(/^\((\d+)\/(\d+)\)\s*(-?\d+(?:[.,]\d+)?)%$/, "$3% ($1/$2)") ??
    "";

  const slugify = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const toNumber = (value) => Number(value.replace(",", "."));

  const parseValue = (raw) => {
    const fractionWithPercentage = raw.match(
      /^(\d+)\/(\d+)\s*\((-?\d+(?:[.,]\d+)?)%\)$/,
    );

    if (fractionWithPercentage) {
      return {
        raw,
        value: toNumber(fractionWithPercentage[3]),
        unit: "percent",
        completed: Number(fractionWithPercentage[1]),
        attempts: Number(fractionWithPercentage[2]),
      };
    }

    const percentageWithFraction = raw.match(
      /^(-?\d+(?:[.,]\d+)?)%\s*\((\d+)\/(\d+)\)$/,
    );

    if (percentageWithFraction) {
      return {
        raw,
        value: toNumber(percentageWithFraction[1]),
        unit: "percent",
        completed: Number(percentageWithFraction[2]),
        attempts: Number(percentageWithFraction[3]),
      };
    }

    const percentage = raw.match(/^(-?\d+(?:[.,]\d+)?)%$/);
    if (percentage) {
      return {
        raw,
        value: toNumber(percentage[1]),
        unit: "percent",
        completed: null,
        attempts: null,
      };
    }

    const number = raw.match(/^-?\d+(?:[.,]\d+)?$/);
    if (number) {
      return {
        raw,
        value: toNumber(raw),
        unit: "number",
        completed: null,
        attempts: null,
      };
    }

    return {
      raw,
      value: null,
      unit: null,
      completed: null,
      attempts: null,
    };
  };

  const parseScore = (raw) => {
    const score = raw.match(/(\d+)\s*-\s*(\d+)/);

    return {
      raw,
      home: score ? Number(score[1]) : null,
      away: score ? Number(score[2]) : null,
    };
  };

  const parseStartTime = (raw) => {
    const match = raw.match(
      /^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):(\d{2}))?$/,
    );

    if (!match) {
      return raw ? { raw, local: null } : null;
    }

    return {
      raw,
      local: `${match[3]}-${match[2]}-${match[1]}T${match[4] || "00"}:${match[5] || "00"}:00`,
    };
  };

  const absoluteUrl = (href, pageUrl) =>
    href ? new URL(href, pageUrl).href : null;

  const getPeriodKey = (name) => {
    const key = slugify(name);
    const periods = {
      "1er-tiempo": "FIRST_HALF",
      "primer-tiempo": "FIRST_HALF",
      "2do-tiempo": "SECOND_HALF",
      "segundo-tiempo": "SECOND_HALF",
      prorroga: "EXTRA_TIME",
      penaltis: "PENALTIES",
    };

    return periods[key] || key.toUpperCase().replace(/-/g, "_");
  };

  function extractLeague(doc, pageUrl) {
    const links = [
      ...doc.querySelectorAll(
        '[data-testid="wcl-breadcrumbsItem"] a[itemprop="item"]',
      ),
    ];
    const link = links.at(-1);
    const name = cleanText(link).split(" - ")[0]?.trim();
    const href = link?.getAttribute("href");

    if (!name || !href) return null;

    return {
      name,
      slug: href.match(/\/futbol\/[^/]+\/([^/]+)\/?$/)?.[1] || slugify(name),
      url: absoluteUrl(href, pageUrl),
    };
  }

  function extractRound(doc) {
    const competition = [
      ...doc.querySelectorAll(
        '[data-testid="wcl-breadcrumbsItem"] a[itemprop="item"]',
      ),
    ].at(-1);

    return cleanText(competition).match(/Jornada\s+\d+/i)?.[0] || null;
  }

  function extractTeam(detail, side) {
    const container = detail.querySelector(`.duelParticipant__${side}`);
    const nameElement = container?.querySelector(
      "a.participant__participantName, .participant__participantName",
    );
    const link =
      nameElement?.getAttribute("href") ||
      container?.querySelector('a[href*="/equipo/"]')?.getAttribute("href");
    const match = link?.match(/\/equipo\/([^/]+)\/([^/]+)/);

    return {
      externalId: match?.[2] || null,
      name: cleanText(nameElement),
      slug: match?.[1] || null,
      logo: container?.querySelector("img.participant__image")?.src || null,
    };
  }

  function extractMatchBase(doc, pageUrl) {
    const url = new URL(pageUrl);
    const detail = doc.querySelector("#detail") || doc;
    const eventId = url.searchParams.get("mid");

    if (!eventId) {
      throw new Error("La URL no contiene el identificador del partido (mid)");
    }

    return {
      source: "flashscore",
      schemaVersion: SCHEMA_VERSION,
      eventId,
      url: pageUrl,
      extractedAt: new Date().toISOString(),
      league: extractLeague(doc, pageUrl),
      round: extractRound(doc),
      teams: {
        home: extractTeam(detail, "home"),
        away: extractTeam(detail, "away"),
      },
      score: parseScore(
        cleanText(detail.querySelector(".detailScore__wrapper")),
      ),
      status: cleanText(detail.querySelector(".detailScore__status")) || null,
      startTime: parseStartTime(
        cleanText(detail.querySelector(".duelParticipant__startTime")),
      ),
    };
  }

  function extractMatchStats(doc, pageUrl) {
    const detail = doc.querySelector("#detail") || doc;
    const base = extractMatchBase(doc, pageUrl);
    const rows = [];

    for (const element of detail.querySelectorAll(
      '[data-testid="wcl-statistics"]',
    )) {
      const row = element.firstElementChild;
      const name = cleanText(row?.querySelector('[class*="wcl-name_"]'));
      const homeElement = row?.children[0];
      const awayElement = row?.children[2];

      if (!name || !homeElement || !awayElement) {
        continue;
      }

      const sectionElement = element.closest(".section");
      const section = sectionElement
        ? cleanText(sectionElement.querySelector(".sectionHeader")) ||
          "Estadísticas"
        : "Estadísticas";

      rows.push({
        key: slugify(name),
        name,
        section,
        home: parseValue(cleanText(homeElement)),
        away: parseValue(cleanText(awayElement)),
      });
    }

    const uniqueRows = new Map();

    rows.forEach((row, sourceIndex) => {
      const existing = uniqueRows.get(row.key);

      if (
        existing &&
        (JSON.stringify(existing.home) !== JSON.stringify(row.home) ||
          JSON.stringify(existing.away) !== JSON.stringify(row.away))
      ) {
        throw new Error(
          `La métrica "${row.name}" aparece con valores distintos en "${existing.section}" y "${row.section}"`,
        );
      }

      const preferSpecificSection =
        existing?.section === MAIN_STATISTICS_SECTION &&
        row.section !== MAIN_STATISTICS_SECTION;

      if (!existing || preferSpecificSection) {
        uniqueRows.set(row.key, { ...row, sourceIndex });
      }
    });

    const sections = [];
    const sectionsByName = new Map();
    const sortedRows = [...uniqueRows.values()]
      .filter((row) => ALLOWED_MATCH_STATISTICS.has(row.key))
      .sort((left, right) => left.sourceIndex - right.sourceIndex);

    for (const row of sortedRows) {
      if (!sectionsByName.has(row.section)) {
        const section = { name: row.section, statistics: [] };
        sectionsByName.set(row.section, section);
        sections.push(section);
      }

      sectionsByName.get(row.section).statistics.push({
        key: row.key,
        name: row.name,
        home: row.home,
        away: row.away,
      });
    }

    const period =
      new URL(pageUrl).pathname.match(/estadisticas\/([^/]+)/)?.[1] ||
      "general";

    return {
      ...base,
      period,
      sourceStatistics: rows.length,
      totalStatistics: sortedRows.length,
      sections,
    };
  }

  function extractMatchInfo(detail) {
    const matchInfo = {
      referee: null,
      venue: null,
    };

    for (const labelElement of detail.querySelectorAll(
      '[data-testid="wcl-summaryMatchInformation"] [class*="infoLabelWrapper"]',
    )) {
      const label = slugify(cleanText(labelElement));
      const valueElement = labelElement.nextElementSibling;
      const values = [...(valueElement?.children || [])].map(cleanText);
      const value = cleanText(valueElement);

      if (label === "arbitro") {
        matchInfo.referee = {
          name: values[0] || value || null,
          country: values[1]?.replace(/[()]/g, "") || null,
        };
      } else if (label === "estadio") {
        matchInfo.venue = {
          name: values[0] || value || null,
          city: values[1]?.replace(/[()]/g, "") || null,
        };
      }
    }

    return matchInfo;
  }

  function extractPlayerLink(link, role) {
    if (!link) {
      return null;
    }

    const href = link.getAttribute("href");
    const match = href?.match(/\/jugador\/([^/]+)\/([^/]+)/);

    return {
      externalId: match?.[2] || null,
      name: cleanText(link).replace(/^\(|\)$/g, ""),
      slug: match?.[1] || null,
      role,
    };
  }

  function extractIncidents(detail) {
    const incidents = [];
    const seen = new Set();

    for (const row of detail.querySelectorAll(".smv__participantRow")) {
      const periodElement =
        row.closest(".smv__period-list")?.previousElementSibling;
      const period =
        cleanText(periodElement?.querySelector("span")) || "Desconocido";
      const time = cleanText(row.querySelector(".smv__timeBox"));
      const minuteMatch = time.match(/(\d+)(?:\+(\d+))?/);
      const icon = row
        .querySelector('[data-testid*="incidents-"]')
        ?.getAttribute("data-testid");
      const rawType =
        icon?.replace("wcl-icon-incidents-", "") ||
        (row.querySelector(".smv__incidentIconSub") ? "substitution" : null);
      const typeAliases = {
        "goal-soccer": "GOAL",
        "penalty-goal": "PENALTY_GOAL",
      };
      const type = rawType
        ? typeAliases[rawType] || rawType.toUpperCase().replace(/-/g, "_")
        : "UNKNOWN";
      const side = row.classList.contains("smv__homeParticipant")
        ? "HOME"
        : row.classList.contains("smv__awayParticipant")
          ? "AWAY"
          : null;
      const players = [];

      for (const link of row.querySelectorAll("a.smv__playerName")) {
        const role = link.parentElement?.classList.contains(
          "smv__incidentSubOut",
        )
          ? "OUT"
          : type === "SUBSTITUTION"
            ? "IN"
            : "MAIN";
        players.push(extractPlayerLink(link, role));
      }

      const assist = extractPlayerLink(
        row.querySelector(".smv__assist a"),
        "ASSIST",
      );
      if (assist) {
        players.push(assist);
      }

      const scoreElement = row.querySelector(
        ".smv__incidentHomeScore, .smv__incidentAwayScore",
      );
      const incident = {
        period: getPeriodKey(period),
        periodName: period,
        minute: minuteMatch ? Number(minuteMatch[1]) : null,
        addedMinute: minuteMatch?.[2] ? Number(minuteMatch[2]) : null,
        side,
        type,
        score: scoreElement ? parseScore(cleanText(scoreElement)) : null,
        reason:
          cleanText(row.querySelector(".smv__subIncident")).replace(
            /^\(|\)$/g,
            "",
          ) || null,
        description:
          row.querySelector("button[aria-label]")?.getAttribute("aria-label") ||
          null,
        players: players.filter(Boolean),
      };
      const key = JSON.stringify(incident);

      if (!seen.has(key)) {
        seen.add(key);
        incidents.push(incident);
      }
    }

    return incidents;
  }

  function extractPeriods(detail) {
    return [...detail.querySelectorAll(".smv__period-list")].map((list) => {
      const header = list.previousElementSibling;
      const cells = [...(header?.querySelectorAll("span") || [])];
      const name = cleanText(cells[0]) || "Desconocido";

      return {
        key: getPeriodKey(name),
        name,
        score: cells[1] ? parseScore(cleanText(cells[1])) : null,
      };
    });
  }

  function extractMatchSummary(doc, pageUrl) {
    const detail = doc.querySelector("#detail") || doc;

    return {
      ...extractMatchBase(doc, pageUrl),
      summary: {
        extractedAt: new Date().toISOString(),
        matchInfo: extractMatchInfo(detail),
        periods: extractPeriods(detail),
        incidents: extractIncidents(detail),
      },
    };
  }

  function extractPlayerStats(doc, pageUrl) {
    const detail = doc.querySelector("#detail") || doc;
    const base = extractMatchBase(doc, pageUrl);
    const table = detail.querySelector('[data-testid="wcl-table"]');
    const headers = [
      ...(table?.querySelectorAll('[data-testid="wcl-tableHeadCell"]') || []),
    ].slice(1);
    const metrics = headers.map((header) => {
      const buttons = [...header.querySelectorAll("button")];
      const name = cleanText(buttons.at(-1) || header);
      const key =
        header.getAttribute("data-analytics-alias") ||
        slugify(name).toUpperCase().replace(/-/g, "_");

      return { key, name };
    });
    const category =
      new URL(pageUrl).pathname.match(/estadisticas-jugadores\/([^/]+)/)?.[1] ||
      "principales";
    const players = [];

    for (const row of table?.querySelectorAll(
      '[data-testid="wcl-tableBodyRow"]',
    ) || []) {
      const figure = row.querySelector('[data-testid="wcl-playerCell"]');
      const teamLogo = figure?.querySelector('[class*="teamLogo"] img')?.src;
      const side = ["home", "away"].find(
        (teamSide) => base.teams[teamSide].logo === teamLogo,
      );
      const statistics = {};

      metrics.forEach((metric, index) => {
        if (metric.key === "FS_RATING") {
          return;
        }

        const raw = cleanText(row.cells[index + 1]);
        statistics[metric.key] = {
          ...metric,
          ...parseValue(raw),
        };
      });

      players.push({
        externalId: figure?.getAttribute("data-analytics-player-id") || null,
        name: cleanText(figure?.querySelector('[class*="playerName"]')) || null,
        position:
          cleanText(figure?.querySelector('[class*="position"]')) || null,
        photo:
          figure?.querySelector(
            '[class*="photoContainer"] [class*="player"] img',
          )?.src || null,
        team: {
          externalId: side ? base.teams[side].externalId : null,
          side: side?.toUpperCase() || null,
        },
        statistics,
      });
    }

    return {
      ...base,
      category,
      totalPlayers: players.length,
      players,
    };
  }

  function normalizeAbsenceReason(detail) {
    const key = slugify(detail);
    if (key.startsWith("lesion")) return "INJURY";
    if (key.includes("tarjeta") || key.includes("suspension")) {
      return "SUSPENSION";
    }
    if (key.includes("enfermedad")) return "ILLNESS";
    return key ? "UNKNOWN" : null;
  }

  function extractLineupPlayer(element, role, lineupOrder) {
    const link = element.querySelector('a[href*="/jugador/"]');
    const externalId =
      element.getAttribute("data-analytics-player-id") ||
      link?.getAttribute("href")?.match(/\/jugador\/[^/]+\/([^/]+)/)?.[1] ||
      null;
    const name =
      cleanText(element.querySelector('[class*="wcl-name_"]')) || null;
    const shirtText = cleanText(
      element.querySelector('[class*="wcl-number_"]'),
    );
    const roleLabels = cleanText(
      element.querySelector('[class*="wcl-roles_"]'),
    );
    const absenceDetail =
      role === "ABSENT"
        ? cleanText(element.querySelector('[class*="wcl-description_"]')) ||
          null
        : null;

    return {
      externalId,
      name,
      role,
      shirtNumber: /^\d+$/.test(shirtText) ? Number(shirtText) : null,
      isCaptain: roleLabels.includes("(C)"),
      isGoalkeeper: roleLabels.includes("(G)"),
      lineupOrder,
      absenceReason: absenceDetail
        ? normalizeAbsenceReason(absenceDetail)
        : null,
      absenceDetail,
    };
  }

  function extractLineups(doc, pageUrl) {
    const detail = doc.querySelector("#detail") || doc;
    const formationHeader = detail.querySelector(
      '[class*="fp-headerFormation_"]',
    );
    const formations = [...(formationHeader?.children || [])]
      .map((element) => cleanText(element))
      .filter((text) => /^\d+(?:\s*-\s*\d+)+$/.test(text))
      .map((text) => text.replace(/\s+/g, ""));
    const players = { HOME: [], AWAY: [] };
    const groupRoles = {
      "alineaciones-iniciales": "STARTER",
      suplentes: "SUBSTITUTE",
      "jugadores-ausentes": "ABSENT",
    };

    for (const group of detail.querySelectorAll(
      '[data-testid="wcl-lineupsGroup"]',
    )) {
      const title = cleanText(
        group.querySelector('[data-testid="wcl-headerSection-text"]'),
      );
      const role = groupRoles[slugify(title)];
      if (!role) continue;

      for (const [side, sourceSide] of [
        ["HOME", "left"],
        ["AWAY", "right"],
      ]) {
        for (const element of group.querySelectorAll(
          `[data-testid="wcl-lineupsParticipantGeneral-${sourceSide}"]`,
        )) {
          const player = extractLineupPlayer(
            element,
            role,
            players[side].length,
          );
          if (player.externalId && player.name) players[side].push(player);
        }
      }
    }

    const getLineup = (side, formation) =>
      players[side].length > 0 || formation
        ? { side, formation: formation || null, players: players[side] }
        : null;

    return {
      ...extractMatchBase(doc, pageUrl),
      lineups: {
        extractedAt: new Date().toISOString(),
        home: getLineup("HOME", formations[0]),
        away: getLineup("AWAY", formations[1]),
      },
    };
  }

  function validateCapture({ captureType, data }, doc) {
    const detailText = cleanText(doc?.querySelector("#detail"));
    if (["loading", "cargando"].includes(slugify(detailText))) {
      return "La vista todavía está cargando.";
    }

    if (
      captureType === "ODDS" &&
      !data.oddsMarkets.some((market) => market.quotes.length > 0)
    ) {
      return "No encontré cuotas publicadas para este mercado.";
    }

    if (captureType === "STATISTICS") {
      const period = Object.values(data.statistics)[0];
      const totalStatistics =
        period?.sections.reduce(
          (total, section) => total + section.statistics.length,
          0,
        ) || 0;
      if (totalStatistics === 0) {
        return "No encontré estadísticas. Espera a que cargue la tabla.";
      }
    }

    if (captureType === "PLAYERS" && data.playerStatistics.totalPlayers === 0) {
      return "No encontré jugadores. Espera a que cargue la tabla.";
    }

    if (captureType === "LINEUPS" && !data.lineups.home && !data.lineups.away) {
      return "No encontré alineaciones publicadas para este partido.";
    }

    if (captureType === "SUMMARY" && !data.status) {
      return "El resumen todavía no ha cargado el estado del partido.";
    }

    if (
      captureType === "SUMMARY" &&
      ["Finalizado", "Finished"].includes(data.status) &&
      data.summary.periods.length === 0
    ) {
      return "El resumen todavía no ha cargado los períodos del partido.";
    }

    if (
      captureType === "SUMMARY" &&
      (!data.teams.home.name || !data.teams.away.name)
    ) {
      return "No encontré el resumen del partido. Recarga la página y vuelve a intentarlo.";
    }

    return null;
  }

  function mergePlayerStatistics(previous, current) {
    if (!previous) {
      return current;
    }

    const players = previous.players.map((player) => ({
      ...player,
      team: { ...player.team },
      statistics: { ...player.statistics },
    }));
    const playersByKey = new Map(
      players.map((player, index) => [
        player.externalId || `${player.name}:${player.team.externalId}`,
        index,
      ]),
    );

    for (const player of current.players) {
      const key =
        player.externalId || `${player.name}:${player.team.externalId}`;
      const existingIndex = playersByKey.get(key);

      if (existingIndex === undefined) {
        playersByKey.set(key, players.length);
        players.push(player);
        continue;
      }

      const existing = players[existingIndex];
      players[existingIndex] = {
        ...existing,
        ...player,
        team: { ...existing.team, ...player.team },
        statistics: { ...existing.statistics, ...player.statistics },
      };
    }

    return {
      players,
      totalPlayers: Math.max(previous.totalPlayers, current.totalPlayers),
      extractedAt: current.extractedAt,
    };
  }

  function getOddsRoute(pageUrl) {
    const match = new URL(pageUrl).pathname.match(
      /\/cuotas\/([^/]+)(?:\/([^/]+))?\/?$/,
    );
    const definition = match ? ODDS_MARKETS[match[1]] : null;
    if (!definition) return null;

    return {
      definition,
      period: ODDS_PERIODS[match[2]] || "FULL_TIME",
      slug: match[1],
    };
  }

  function discoverOddsPages(doc, pageUrl) {
    const pages = new Map();

    for (const link of doc.querySelectorAll('a[href*="/cuotas/"]')) {
      const url = new URL(link.getAttribute("href"), pageUrl);
      url.hash = "";
      if (getOddsRoute(url.href)) pages.set(url.href, url.href);
    }

    return [...pages.values()];
  }

  function normalizeDynamicOption(marketType, value) {
    if (marketType === "CORRECT_SCORE") return value.replace(":", "-");
    const sides = { 1: "HOME", X: "DRAW", 2: "AWAY" };
    return value
      .split("/")
      .map((side) => sides[side] || slugify(side).toUpperCase())
      .join("_");
  }

  function extractOddsMarkets(doc, pageUrl) {
    const route = getOddsRoute(pageUrl);
    if (!route) throw new Error("La URL no contiene un mercado de cuotas");

    const { definition, period } = route;
    const quotes = [];
    const options = [];

    for (const row of doc.querySelectorAll(
      "#detail .ui-table__row, .tabContent__odds-comparison .ui-table__row",
    )) {
      const bookmakerElement = row.querySelector(
        '[data-analytics-element="ODDS_COMPARISONS_BOOKMAKER_CELL"]',
      );
      const bookmakerLink = bookmakerElement?.querySelector("a");
      const bookmakerImage = bookmakerElement?.querySelector("img");
      const externalId =
        bookmakerElement?.getAttribute("data-analytics-bookmaker-id") ||
        bookmakerLink?.getAttribute("href")?.match(/\/bookmaker\/(\d+)/)?.[1];
      const name =
        bookmakerLink?.getAttribute("title") || bookmakerImage?.alt || null;
      if (!externalId || !name) continue;

      const bookmaker = {
        externalId,
        name,
        logo: bookmakerImage?.src || null,
      };
      const sourceValue =
        cleanText(row.querySelector('[data-testid="wcl-oddsValue"]')) || null;
      const line = definition.hasLine ? sourceValue : null;

      const oddElements = [...row.querySelectorAll(".oddsCell__odd")];
      oddElements.forEach((element, index) => {
        const odds = Number(cleanText(element).replace(",", "."));
        if (!Number.isFinite(odds)) return;

        const option = definition.dynamicOptions
          ? {
              code: normalizeDynamicOption(definition.type, sourceValue || ""),
              label: sourceValue || "",
            }
          : {
              code: definition.options[index]?.[0],
              label: definition.options[index]?.[1],
            };
        if (!option.code) return;

        if (!options.some((existing) => existing.code === option.code)) {
          options.push({ ...option, sortOrder: options.length });
        }
        quotes.push({
          bookmaker,
          optionCode: option.code,
          line,
          odds,
          status:
            element.querySelector(".oddsCell__lineThrough") ||
            element.title.includes("retiradas")
              ? "WITHDRAWN"
              : "ACTIVE",
        });
      });
    }

    const firstRow = doc.querySelector(
      "#detail .ui-table__row, .tabContent__odds-comparison .ui-table__row",
    );
    const eventStatus =
      firstRow
        ?.querySelector(
          '[data-analytics-element="ODDS_COMPARISONS_BOOKMAKER_CELL"]',
        )
        ?.getAttribute("data-analytics-event-time")
        ?.toUpperCase() || "UNKNOWN";
    const groups = new Map();
    for (const quote of quotes) {
      const key = quote.line || "main";
      if (!groups.has(key)) groups.set(key, { line: quote.line, quotes: [] });
      const cleanQuote = { ...quote };
      delete cleanQuote.line;
      groups.get(key).quotes.push(cleanQuote);
    }

    return {
      ...extractMatchBase(doc, pageUrl),
      oddsMarkets: [...groups.values()].map((group) => ({
        key: `${definition.type}:${period}:${group.line || "main"}`,
        type: definition.type,
        name: definition.name,
        period,
        line: group.line,
        eventStatus,
        capturedAt: new Date().toISOString(),
        options,
        quotes: group.quotes,
      })),
    };
  }

  function extractMatchPage(doc, pageUrl) {
    const path = new URL(pageUrl).pathname;

    if (path.includes("/alineaciones")) {
      return { captureType: "LINEUPS", data: extractLineups(doc, pageUrl) };
    }

    if (path.includes("/cuotas/")) {
      return { captureType: "ODDS", data: extractOddsMarkets(doc, pageUrl) };
    }

    if (path.includes("/estadisticas-jugadores")) {
      const capture = extractPlayerStats(doc, pageUrl);
      return {
        captureType: "PLAYERS",
        data: {
          ...capture,
          category: undefined,
          totalPlayers: undefined,
          players: undefined,
          playerStatistics: {
            players: capture.players,
            totalPlayers: capture.totalPlayers,
            extractedAt: capture.extractedAt,
          },
        },
      };
    }

    if (path.includes("/estadisticas")) {
      const capture = extractMatchStats(doc, pageUrl);
      return {
        captureType: "STATISTICS",
        data: {
          ...capture,
          period: undefined,
          sourceStatistics: undefined,
          totalStatistics: undefined,
          sections: undefined,
          statistics: {
            [capture.period]: {
              period: capture.period,
              extractedAt: capture.extractedAt,
              sections: capture.sections,
            },
          },
        },
      };
    }

    return { captureType: "SUMMARY", data: extractMatchSummary(doc, pageUrl) };
  }

  function cleanMatchData(data) {
    const clean = {
      eventId: data.eventId,
      extractedAt: data.extractedAt,
      schemaVersion: data.schemaVersion,
      league: data.league,
      round: data.round,
      score: data.score,
      source: data.source,
      startTime: data.startTime,
      status: data.status,
      teams: data.teams,
      url: data.url,
    };

    if (data.statistics) {
      clean.statistics = Object.fromEntries(
        Object.entries(data.statistics).map(([key, period]) => [
          key,
          {
            extractedAt: period.extractedAt,
            period: period.period,
            sections: period.sections
              .map((section) => ({
                name: section.name,
                statistics: section.statistics.filter((statistic) =>
                  ALLOWED_MATCH_STATISTICS.has(statistic.key),
                ),
              }))
              .filter((section) => section.statistics.length > 0),
          },
        ]),
      );
    }

    if (data.summary) {
      clean.summary = {
        extractedAt: data.summary.extractedAt,
        incidents: data.summary.incidents,
        matchInfo: {
          referee: data.summary.matchInfo.referee,
          venue: data.summary.matchInfo.venue,
        },
        periods: data.summary.periods,
      };
    }

    if (data.lineups) {
      const cleanLineup = (lineup) =>
        lineup
          ? {
              side: lineup.side,
              formation: lineup.formation,
              players: lineup.players.map((player) => ({
                externalId: player.externalId,
                name: player.name,
                role: player.role,
                shirtNumber: player.shirtNumber,
                isCaptain: player.isCaptain,
                isGoalkeeper: player.isGoalkeeper,
                lineupOrder: player.lineupOrder,
                absenceReason: player.absenceReason,
                absenceDetail: player.absenceDetail,
              })),
            }
          : null;

      clean.lineups = {
        extractedAt: data.lineups.extractedAt,
        home: cleanLineup(data.lineups.home),
        away: cleanLineup(data.lineups.away),
      };
    }

    if (data.oddsMarkets) {
      clean.oddsMarkets = data.oddsMarkets.map((market) => ({
        key: market.key,
        type: market.type,
        name: market.name,
        period: market.period,
        line: market.line,
        eventStatus: market.eventStatus,
        capturedAt: market.capturedAt,
        options: market.options.map((option) => ({
          code: option.code,
          label: option.label,
          sortOrder: option.sortOrder,
        })),
        quotes: market.quotes.map((quote) => ({
          bookmaker: {
            externalId: quote.bookmaker.externalId,
            name: quote.bookmaker.name,
            logo: quote.bookmaker.logo,
          },
          optionCode: quote.optionCode,
          odds: quote.odds,
          status: quote.status,
        })),
      }));
    }

    if (data.playerStatistics) {
      clean.playerStatistics = {
        players: data.playerStatistics.players.map((player) => ({
          ...player,
          statistics: Object.fromEntries(
            Object.entries(player.statistics).filter(
              ([key]) => key !== "FS_RATING",
            ),
          ),
        })),
        totalPlayers: data.playerStatistics.totalPlayers,
        extractedAt: data.playerStatistics.extractedAt,
      };
    }

    return clean;
  }

  function mergeMatchData(previous, current) {
    const cleanCurrent = cleanMatchData(current);

    if (!previous) {
      return JSON.parse(JSON.stringify(cleanCurrent));
    }

    const cleanPrevious = cleanMatchData(previous);

    if (cleanPrevious.eventId !== cleanCurrent.eventId) {
      throw new Error("No se pueden combinar capturas de partidos distintos");
    }

    return cleanMatchData({
      ...cleanPrevious,
      ...cleanCurrent,
      league: cleanCurrent.league || cleanPrevious.league,
      summary: cleanCurrent.summary || cleanPrevious.summary,
      statistics: {
        ...cleanPrevious.statistics,
        ...cleanCurrent.statistics,
      },
      lineups: cleanCurrent.lineups
        ? {
            extractedAt: cleanCurrent.lineups.extractedAt,
            home: cleanCurrent.lineups.home || cleanPrevious.lineups?.home,
            away: cleanCurrent.lineups.away || cleanPrevious.lineups?.away,
          }
        : cleanPrevious.lineups,
      oddsMarkets: cleanCurrent.oddsMarkets
        ? [
            ...new Map(
              [
                ...(cleanPrevious.oddsMarkets || []),
                ...cleanCurrent.oddsMarkets,
              ].map((market) => [market.key, market]),
            ).values(),
          ]
        : cleanPrevious.oddsMarkets,
      playerStatistics: cleanCurrent.playerStatistics
        ? mergePlayerStatistics(
            cleanPrevious.playerStatistics,
            cleanCurrent.playerStatistics,
          )
        : cleanPrevious.playerStatistics,
    });
  }

  return {
    discoverOddsPages,
    extractLineups,
    extractMatchPage,
    extractOddsMarkets,
    extractMatchStats,
    extractMatchSummary,
    extractPlayerStats,
    mergeMatchData,
    normalizeAbsenceReason,
    parseStartTime,
    parseValue,
    slugify,
    validateCapture,
  };
});
