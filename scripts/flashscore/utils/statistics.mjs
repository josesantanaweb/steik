import {
  ALLOWED_MATCH_STATISTICS,
  MAIN_STATISTICS_SECTION,
  PERIOD_BY_SOURCE,
} from "../constants.mjs";

const valueFields = (value) => ({
  value: value.value,
  completed: value.completed,
  attempts: value.attempts,
});

const comparableValue = (value) => JSON.stringify(valueFields(value));

export function normalizePeriod(sourcePeriod) {
  return (
    PERIOD_BY_SOURCE[sourcePeriod] ||
    sourcePeriod.toUpperCase().replace(/-/g, "_")
  );
}

export function flattenMatchStatistics(statistics) {
  return Object.entries(statistics).map(([sourceKey, sourcePeriod]) => {
    const metrics = new Map();

    for (const section of sourcePeriod.sections) {
      for (const statistic of section.statistics) {
        if (!ALLOWED_MATCH_STATISTICS.has(statistic.key)) continue;

        const existing = metrics.get(statistic.key);
        if (
          existing &&
          (comparableValue(existing.home) !== comparableValue(statistic.home) ||
            comparableValue(existing.away) !== comparableValue(statistic.away))
        ) {
          throw new Error(
            `La métrica "${statistic.name}" tiene valores contradictorios en ${sourcePeriod.period}`,
          );
        }

        const preferSpecificSection =
          existing?.section === MAIN_STATISTICS_SECTION &&
          section.name !== MAIN_STATISTICS_SECTION;
        if (!existing || preferSpecificSection) {
          metrics.set(statistic.key, {
            ...statistic,
            section: section.name,
          });
        }
      }
    }

    const rows = [...metrics.values()].flatMap((statistic) =>
      ["HOME", "AWAY"].map((side) => ({
        side,
        key: statistic.key,
        name: statistic.name,
        section: statistic.section,
        ...valueFields(statistic[side.toLowerCase()]),
      })),
    );

    return {
      period: normalizePeriod(sourcePeriod.period || sourceKey),
      rows,
    };
  });
}

export function flattenPlayerStatistics(players) {
  return players.flatMap((player) =>
    Object.entries(player.statistics)
      .filter(([key]) => key !== "FS_RATING")
      .map(([key, statistic]) => ({
        playerExternalId: player.externalId,
        key,
        name: statistic.name,
        ...valueFields(statistic),
      })),
  );
}
