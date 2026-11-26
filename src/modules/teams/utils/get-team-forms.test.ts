import { describe, expect, it } from "vitest";
import { FormResult } from "../types";
import { getTeamForms, type TeamFormMatch } from "./get-team-forms";

const teamId = "team-1";
const opponentId = "team-2";

const homeMatch = (
  homeScore: number | null,
  awayScore: number | null,
): TeamFormMatch => ({
  homeTeamId: teamId,
  awayTeamId: opponentId,
  homeScore,
  awayScore,
});

describe("getTeamForms", () => {
  it("returns an empty form for teams without matches", () => {
    expect(getTeamForms([teamId], [])).toEqual({ [teamId]: [] });
  });

  it("calculates home wins and away losses from the same match", () => {
    expect(getTeamForms([teamId, opponentId], [homeMatch(3, 1)])).toEqual({
      [teamId]: [FormResult.WIN],
      [opponentId]: [FormResult.LOSS],
    });
  });

  it("calculates away wins and home losses", () => {
    expect(getTeamForms([teamId, opponentId], [homeMatch(0, 2)])).toEqual({
      [teamId]: [FormResult.LOSS],
      [opponentId]: [FormResult.WIN],
    });
  });

  it("calculates draws for both teams", () => {
    expect(getTeamForms([teamId, opponentId], [homeMatch(1, 1)])).toEqual({
      [teamId]: [FormResult.DRAW],
      [opponentId]: [FormResult.DRAW],
    });
  });

  it("keeps five results and orders them from oldest to newest", () => {
    const matches = [
      homeMatch(2, 0),
      homeMatch(0, 1),
      homeMatch(1, 1),
      homeMatch(3, 1),
      homeMatch(1, 2),
      homeMatch(4, 0),
    ];

    expect(getTeamForms([teamId], matches)[teamId]).toEqual([
      FormResult.LOSS,
      FormResult.WIN,
      FormResult.DRAW,
      FormResult.LOSS,
      FormResult.WIN,
    ]);
  });

  it("ignores matches without both scores", () => {
    expect(
      getTeamForms([teamId], [homeMatch(null, 1), homeMatch(2, null)]),
    ).toEqual({ [teamId]: [] });
  });
});
