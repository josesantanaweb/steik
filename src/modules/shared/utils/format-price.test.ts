import { describe, expect, it } from "vitest";
import { formatPrice } from "./format-price";

describe("formatPrice", () => {
  it("formats prices with the requested locale and currency", () => {
    expect(formatPrice(1234.5, { locale: "en-US", currency: "USD" })).toBe(
      "$1,234.50"
    );
  });

  it("formats prices without grouping when requested", () => {
    expect(
      formatPrice(1000, {
        locale: "en-US",
        currency: "USD",
        useGrouping: false,
      }),
    ).toBe("$1000.00");
  });

  it("supports whole dollar amounts", () => {
    expect(
      formatPrice(50000, {
        locale: "en-US",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }),
    ).toBe("$50,000");
  });

  it("uses Mexican pesos by default", () => {
    expect(formatPrice(20)).toBe("$20.00");
  });

  it("returns an empty string for absent or invalid values", () => {
    expect(formatPrice(null)).toBe("");
    expect(formatPrice(Number.NaN)).toBe("");
  });
});
