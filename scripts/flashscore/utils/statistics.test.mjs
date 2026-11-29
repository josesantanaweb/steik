import { describe, expect, it } from "vitest";
import {
  flattenMatchStatistics,
  flattenPlayerStatistics,
  normalizePeriod,
} from "./statistics.mjs";
import { createFlashscorePayload } from "../test/fixture.mjs";

describe("match statistics utilities", () => {
  it("maps Flashscore periods to database periods", () => {
    expect(normalizePeriod("general")).toBe("FULL_TIME");
    expect(normalizePeriod("1er-tiempo")).toBe("FIRST_HALF");
    expect(normalizePeriod("2do-tiempo")).toBe("SECOND_HALF");
  });

  it("flattens both teams and excludes metrics outside the allowlist", () => {
    const payload = createFlashscorePayload();
    payload.statistics.general.sections[0].statistics.push({
      key: "metrica-desconocida",
      name: "Métrica desconocida",
      home: { value: 1, completed: null, attempts: null },
      away: { value: 2, completed: null, attempts: null },
    });

    const [period] = flattenMatchStatistics(payload.statistics);

    expect(period.period).toBe("FULL_TIME");
    expect(period.rows).toHaveLength(2);
    expect(period.rows.map((row) => row.side)).toEqual(["HOME", "AWAY"]);
  });

  it("rejects contradictory duplicate metrics", () => {
    const payload = createFlashscorePayload();
    const original = payload.statistics.general.sections[0].statistics[0];
    payload.statistics.general.sections.push({
      name: "Otra sección",
      statistics: [
        {
          ...original,
          home: { ...original.home, value: 90 },
        },
      ],
    });

    expect(() => flattenMatchStatistics(payload.statistics)).toThrow(
      "valores contradictorios",
    );
  });

  it("excludes Flashscore ratings from player metrics", () => {
    const rows = flattenPlayerStatistics(
      createFlashscorePayload().playerStatistics.players,
    );

    expect(rows.map((row) => row.key)).toEqual([
      "PASSES_ACCURATE",
      "SHOTS_TOTAL",
    ]);
  });
});
