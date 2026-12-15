import type { FormResult } from "@/modules/teams/types";

export const DashboardPeriod = {
  WEEK: "1W",
  MONTH: "1M",
  ALL: "ALL",
} as const;
export type DashboardPeriod =
  (typeof DashboardPeriod)[keyof typeof DashboardPeriod];

export const DASHBOARD_PERIODS: { key: DashboardPeriod; label: string }[] = [
  { key: DashboardPeriod.WEEK, label: "Semana" },
  { key: DashboardPeriod.MONTH, label: "Mes" },
  { key: DashboardPeriod.ALL, label: "Todas" },
];

export const DashboardFormResult = {
  WON: "WON",
  LOST: "LOST",
} as const;
export type DashboardFormResult =
  (typeof DashboardFormResult)[keyof typeof DashboardFormResult];

export interface EarningsPoint {
  label: string;
  value: number;
  highlighted?: boolean;
}

export interface DashboardOverview {
  totalProfit: number;
  profitChange: number;
  yieldPercentage: number;
  overallRoi: number;
  currentForm: DashboardFormResult[];
}

export type DashboardEarnings = Record<DashboardPeriod, EarningsPoint[]>;

export interface StakeRecommendation {
  amount: number;
  unitMultiplier: number;
  bankroll: number;
  weeklyWinRate: number;
}

export interface TopTeam {
  id: string;
  name: string;
  league: string;
  logo: string;
  winRate: number;
  form: FormResult[];
}

export interface DailyEfficiencyPoint {
  day: string;
  name: string;
  value: number;
}
