(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SteikFlashscoreExtractor = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const cleanText = (element) =>
    element?.textContent
      ?.replace(/\s+/g, " ")
      .trim()
      .replace(/(\S)\(/g, "$1 (")
      .replace(
        /^\((\d+)\/(\d+)\)\s*(-?\d+(?:[.,]\d+)?)%$/,
        "$3% ($1/$2)",
      ) ?? "";

  const slugify = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const toNumber = (value) => Number(value.replace(",", "."));

  const parseValue = (raw) => {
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

  function extractMatchStats(doc, pageUrl) {
    const url = new URL(pageUrl);
    const detail = doc.querySelector("#detail") || doc;
    const homeTeam = cleanText(
      detail.querySelector(
        ".duelParticipant__home .participant__participantName",
      ),
    );
    const awayTeam = cleanText(
      detail.querySelector(
        ".duelParticipant__away .participant__participantName",
      ),
    );
    const score = parseScore(
      cleanText(detail.querySelector(".detailScore__wrapper")),
    );
    const status = cleanText(detail.querySelector(".detailScore__status"));
    const sections = new Map();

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
      const sectionName = sectionElement
        ? cleanText(sectionElement.querySelector(".sectionHeader")) ||
          "Estadísticas"
        : "Estadísticas";

      if (!sections.has(sectionElement)) {
        sections.set(sectionElement, { name: sectionName, statistics: [] });
      }

      sections.get(sectionElement).statistics.push({
        key: slugify(name),
        name,
        home: parseValue(cleanText(homeElement)),
        away: parseValue(cleanText(awayElement)),
      });
    }

    const normalizedSections = [...sections.values()];
    const period = url.pathname.match(/estadisticas\/([^/]+)/)?.[1] ?? null;

    return {
      source: "flashscore",
      eventId: url.searchParams.get("mid"),
      url: pageUrl,
      period,
      extractedAt: new Date().toISOString(),
      homeTeam,
      awayTeam,
      score,
      status,
      sections: normalizedSections,
      totalStatistics: normalizedSections.reduce(
        (total, section) => total + section.statistics.length,
        0,
      ),
    };
  }

  return { extractMatchStats, parseValue, slugify };
});
