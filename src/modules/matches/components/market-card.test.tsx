import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Market } from "@/modules/matches/types";
import { MarketCard } from "./market-card";

const market: Market = {
  key: "full-time-result",
  title: "Resultado final (1X2)",
  options: [
    { key: "home", label: "1", odd: 2.1 },
    { key: "draw", label: "X", odd: 2 },
    { key: "away", label: "2", odd: 1.5 },
  ],
};

describe("MarketCard", () => {
  it("renders the market options and selected option", () => {
    render(
      <MarketCard
        market={market}
        selectedOption="home"
        onToggleSelection={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Resultado final (1X2)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("list")).toHaveClass("grid-cols-3");
    expect(
      screen.getByRole("button", { name: "Resultado final (1X2), 1: 2.10" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("uses two columns and reports the selected option", async () => {
    const user = userEvent.setup();
    const onToggleSelection = vi.fn();
    const twoOptionMarket = { ...market, options: market.options.slice(0, 2) };
    render(
      <MarketCard
        market={twoOptionMarket}
        onToggleSelection={onToggleSelection}
      />,
    );

    expect(screen.getByRole("list")).toHaveClass("grid-cols-2");
    await user.click(
      screen.getByRole("button", { name: "Resultado final (1X2), X: 2.00" }),
    );

    expect(onToggleSelection).toHaveBeenCalledWith("full-time-result", "draw");
  });
});
