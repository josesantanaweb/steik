import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BetsSummary } from "./bets-summary";

describe("BetsSummary", () => {
  it("renders the money in play, balance and bets count", () => {
    render(<BetsSummary moneyInPlay={45} balance={45} betsCount={4} />);

    expect(
      screen.getByRole("region", { name: "Resumen de apuestas" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dinero en juego")).toBeInTheDocument();
    expect(screen.getAllByText("$45.00")).toHaveLength(2);
    expect(screen.getByText("Apuestas")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("formats the values received through props", () => {
    render(
      <BetsSummary moneyInPlay={120.5} balance={80.25} betsCount={8} />,
    );

    expect(screen.getByText("$120.50")).toBeInTheDocument();
    expect(screen.getByText("$80.25")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
  });
});
