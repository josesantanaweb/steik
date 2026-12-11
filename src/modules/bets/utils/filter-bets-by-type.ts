import { BetType, type BetHistoryEntry } from "@/modules/bets/types";

export function filterBetsByType(
  bets: BetHistoryEntry[],
  type: BetType,
): BetHistoryEntry[] {
  return bets.filter((bet) => bet.type === type);
}
