import { describe, expect, it } from "vitest";
import { parseCliArguments } from "./cli.mjs";

describe("parseCliArguments", () => {
  it("parses the JSON path and required import options", () => {
    const result = parseCliArguments([
      "./match.json",
      "--",
      "--league",
      "champions-league",
      "--season",
      "2025-2026",
      "--timezone",
      "Europe/Madrid",
      "--round",
      "Jornada 5",
      "--home-team",
      "espanyol",
      "--away-team",
      "real-madrid",
    ]);

    expect(result.filePath).toMatch(/match\.json$/);
    expect(result.options).toEqual({
      league: "champions-league",
      season: "2025-2026",
      timeZone: "Europe/Madrid",
      round: "Jornada 5",
      homeTeam: "espanyol",
      awayTeam: "real-madrid",
    });
  });

  it("uses the default time zone without requiring import options", () => {
    const result = parseCliArguments(["./match.json"]);

    expect(result.options).toEqual({ timeZone: "America/Caracas" });
  });

  it("rejects unknown options", () => {
    expect(() =>
      parseCliArguments(["./match.json", "--unknown", "value"]),
    ).toThrow("Opción desconocida");
  });

  it("supports help without other arguments", () => {
    expect(parseCliArguments(["--help"])).toEqual({ help: true });
  });
});
