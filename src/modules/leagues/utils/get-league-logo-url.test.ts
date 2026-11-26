import { describe, expect, it } from "vitest";
import { getLeagueLogoUrl } from "./get-league-logo-url";

describe("getLeagueLogoUrl", () => {
  it("maps a filename to the public leagues directory", () => {
    expect(getLeagueLogoUrl("la-liga.png")).toBe(
      "/images/leagues/la-liga.png",
    );
  });

  it("preserves an existing public path", () => {
    expect(getLeagueLogoUrl("/images/leagues/serie-a.png")).toBe(
      "/images/leagues/serie-a.png",
    );
  });

  it("preserves an external URL", () => {
    expect(getLeagueLogoUrl("https://example.com/league.png")).toBe(
      "https://example.com/league.png",
    );
  });

  it("returns an empty value when the league has no logo", () => {
    expect(getLeagueLogoUrl(null)).toBe("");
  });
});
