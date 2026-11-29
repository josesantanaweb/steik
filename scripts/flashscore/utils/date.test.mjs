import { describe, expect, it } from "vitest";
import { getSeasonFromLocalDate, zonedDateTimeToUtc } from "./date.mjs";

describe("zonedDateTimeToUtc", () => {
  it("converts winter time in Madrid to UTC", () => {
    expect(
      zonedDateTimeToUtc("2025-11-26T21:00:00", "Europe/Madrid").toISOString(),
    ).toBe("2025-11-26T20:00:00.000Z");
  });

  it("applies daylight saving time", () => {
    expect(
      zonedDateTimeToUtc("2025-07-26T21:00:00", "Europe/Madrid").toISOString(),
    ).toBe("2025-07-26T19:00:00.000Z");
  });

  it("rejects an invalid time zone", () => {
    expect(() => zonedDateTimeToUtc("2025-11-26T21:00:00", "Madrid")).toThrow(
      "La zona horaria no es válida",
    );
  });

  it("rejects a local time skipped by daylight saving time", () => {
    expect(() =>
      zonedDateTimeToUtc("2025-03-30T02:30:00", "Europe/Madrid"),
    ).toThrow("no existe en la zona horaria");
  });
});

describe("getSeasonFromLocalDate", () => {
  it.each([
    ["2026-08-22T15:30:00", "2026-2027"],
    ["2027-01-15T15:30:00", "2026-2027"],
    ["2027-07-01T15:30:00", "2027-2028"],
  ])("gets the season for %s", (local, expected) => {
    expect(getSeasonFromLocalDate(local)).toBe(expected);
  });
});
