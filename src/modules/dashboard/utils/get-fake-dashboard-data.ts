import type { BetHistoryEntry } from "@/modules/bets/types";
import { getFakeBetHistory } from "@/modules/bets/utils";
import { FormResult } from "@/modules/teams/types";
import {
  DashboardFormResult,
  DashboardPeriod,
  type DailyEfficiencyPoint,
  type DashboardEarnings,
  type DashboardOverview,
  type StakeRecommendation,
  type TopTeam,
} from "../types";

export const getFakeDashboardOverview = (): DashboardOverview => ({
  totalProfit: 1000,
  profitChange: 14.1,
  yieldPercentage: 14.1,
  overallRoi: 18.5,
  currentForm: [
    DashboardFormResult.LOST,
    DashboardFormResult.WON,
    DashboardFormResult.LOST,
    DashboardFormResult.WON,
    DashboardFormResult.WON,
  ],
});

export const getFakeDashboardEarnings = (): DashboardEarnings => ({
  [DashboardPeriod.WEEK]: [
    { label: "LUN", value: 25 },
    { label: "MAR", value: 45 },
    { label: "MIÉ", value: 30 },
    { label: "JUE", value: 72, highlighted: true },
    { label: "VIE", value: 45 },
    { label: "SÁB", value: 22 },
    { label: "DOM", value: 45 },
    { label: "LUN", value: 82, highlighted: true },
  ],
  [DashboardPeriod.MONTH]: [
    { label: "SEM 1", value: 38 },
    { label: "SEM 2", value: 64, highlighted: true },
    { label: "SEM 3", value: 46 },
    { label: "SEM 4", value: 78, highlighted: true },
  ],
  [DashboardPeriod.ALL]: [
    { label: "JUL", value: 28 },
    { label: "AGO", value: 42 },
    { label: "SEP", value: 35 },
    { label: "OCT", value: 58 },
    { label: "NOV", value: 48 },
    { label: "DIC", value: 74, highlighted: true },
    { label: "ENE", value: 62 },
    { label: "FEB", value: 86, highlighted: true },
  ],
});

export const getFakeStakeRecommendation = (): StakeRecommendation => ({
  amount: 120,
  unitMultiplier: 1.5,
  bankroll: 50000,
  weeklyWinRate: 78,
});

export const getFakeTopTeams = (): TopTeam[] => [
  {
    id: "real-madrid",
    name: "Real Madrid",
    league: "La Liga",
    logo: "/images/teams/real-madrid.png",
    winRate: 92,
    form: [
      FormResult.WIN,
      FormResult.LOSS,
      FormResult.WIN,
      FormResult.WIN,
      FormResult.WIN,
    ],
  },
  {
    id: "manchester-city",
    name: "Manchester City",
    league: "Premier League",
    logo: "/images/teams/manchester-city.png",
    winRate: 92,
    form: [
      FormResult.WIN,
      FormResult.LOSS,
      FormResult.WIN,
      FormResult.WIN,
      FormResult.WIN,
    ],
  },
  {
    id: "arsenal",
    name: "Arsenal",
    league: "Premier League",
    logo: "/images/teams/arsenal.png",
    winRate: 92,
    form: [
      FormResult.WIN,
      FormResult.LOSS,
      FormResult.WIN,
      FormResult.WIN,
      FormResult.WIN,
    ],
  },
];

export const getFakeDailyEfficiency = (): DailyEfficiencyPoint[] => [
  { day: "LUN", name: "lunes", value: 35 },
  { day: "MAR", name: "martes", value: 60 },
  { day: "MIÉ", name: "miércoles", value: 100 },
  { day: "JUE", name: "jueves", value: 50 },
  { day: "VIE", name: "viernes", value: 0 },
  { day: "SÁB", name: "sábado", value: 35 },
  { day: "DOM", name: "domingo", value: 65 },
];

export const getFakeRecentBets = (): BetHistoryEntry[] =>
  getFakeBetHistory().slice(0, 4);
