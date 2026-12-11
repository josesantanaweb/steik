import { describe, expect, it } from "vitest";
import { BetType } from "@/modules/bets/types";
import { filterBetsByType } from "./filter-bets-by-type";
import { getFakeBetHistory } from "./get-fake-bet-history";

describe("filterBetsByType", () => {
  it("returns only combined bets", () => {
    const result = filterBetsByType(getFakeBetHistory(), BetType.COMBINED);

    expect(result).toHaveLength(10);
    expect(result.every((bet) => bet.type === BetType.COMBINED)).toBe(true);
  });

  it("returns only single bets", () => {
    const result = filterBetsByType(getFakeBetHistory(), BetType.SINGLE);

    expect(result).toHaveLength(3);
    expect(result.every((bet) => bet.type === BetType.SINGLE)).toBe(true);
  });
});
