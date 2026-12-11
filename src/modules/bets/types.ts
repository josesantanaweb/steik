export const BetType = {
  SINGLE: "SINGLE",
  COMBINED: "COMBINED",
} as const;
export type BetType = (typeof BetType)[keyof typeof BetType];

export const BetHistoryStatus = {
  WON: "WON",
  LOST: "LOST",
} as const;
export type BetHistoryStatus =
  (typeof BetHistoryStatus)[keyof typeof BetHistoryStatus];

export interface BetHistoryEntry {
  id: string;
  type: BetType;
  date: string;
  day: string;
  month: string;
  title: string;
  market: string;
  reference: number;
  stake: number;
  status: BetHistoryStatus;
}
