import { describe, expect, it } from "vitest";
import { formatPercentage } from "./format-percentage";

describe("formatPercentage", () => {
  it("formats values with the requested minimum fraction digits", () => {
    expect(formatPercentage(14.1, 2)).toBe("14.10%");
    expect(formatPercentage(18.5, 1)).toBe("18.5%");
  });

  it("returns an empty string for invalid values", () => {
    expect(formatPercentage(Number.NaN)).toBe("");
  });
});
