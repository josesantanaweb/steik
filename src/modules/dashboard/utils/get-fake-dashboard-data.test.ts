import { describe, expect, it } from "vitest";
import { DashboardFormResult, DashboardPeriod } from "../types";
import {
  getFakeDailyEfficiency,
  getFakeDashboardEarnings,
  getFakeDashboardOverview,
  getFakeRecentBets,
  getFakeStakeRecommendation,
  getFakeTopTeams,
} from "./get-fake-dashboard-data";

describe("fake dashboard data", () => {
  it("provides three wins in the current form", () => {
    const overview = getFakeDashboardOverview();
    const wins = overview.currentForm.filter(
      (result) => result === DashboardFormResult.WON,
    );

    expect(wins).toHaveLength(3);
  });

  it("provides earnings for every available period", () => {
    const earnings = getFakeDashboardEarnings();

    expect(Object.keys(earnings)).toEqual(Object.values(DashboardPeriod));
    expect(earnings[DashboardPeriod.WEEK]).toHaveLength(8);
  });

  it("provides a stake recommendation based on bankroll and weekly results", () => {
    expect(getFakeStakeRecommendation()).toEqual({
      amount: 120,
      unitMultiplier: 1.5,
      bankroll: 50000,
      weeklyWinRate: 78,
    });
  });

  it("provides ranked teams with their recent form", () => {
    const teams = getFakeTopTeams();

    expect(teams).toHaveLength(3);
    expect(teams.every((team) => team.form.length === 5)).toBe(true);
  });

  it("provides efficiency for every day of the week", () => {
    expect(getFakeDailyEfficiency()).toHaveLength(7);
  });

  it("provides four bets from the history for the recent activity", () => {
    const bets = getFakeRecentBets();

    expect(bets.map((bet) => bet.id)).toEqual([
      "1049",
      "1048-arsenal",
      "1048-betis",
      "1048-psg",
    ]);
  });
});
