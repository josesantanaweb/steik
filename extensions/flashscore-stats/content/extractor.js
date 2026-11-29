(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SteikFlashscoreExtractor = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SCHEMA_VERSION = 2;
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

  function extractMatchPage(doc, pageUrl) {
    const path = new URL(pageUrl).pathname;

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
      playerStatistics: cleanCurrent.playerStatistics
        ? mergePlayerStatistics(
            cleanPrevious.playerStatistics,
            cleanCurrent.playerStatistics,
          )
        : cleanPrevious.playerStatistics,
    });
  }

  return {
    extractMatchPage,
    extractMatchStats,
    extractMatchSummary,
    extractPlayerStats,
    mergeMatchData,
    parseStartTime,
    parseValue,
    slugify,
  };
});
