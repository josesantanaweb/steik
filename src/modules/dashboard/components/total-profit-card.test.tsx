import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TotalProfitCard } from "./total-profit-card";

describe("TotalProfitCard", () => {
  it("renders the total profit and its percentage change", () => {
    render(<TotalProfitCard totalProfit={1000} profitChange={14.1} />);

    expect(
      screen.getByRole("heading", { name: "Beneficio total" }),
    ).toBeInTheDocument();
    expect(screen.getByText("$1000.00")).toBeInTheDocument();
    expect(screen.getByText("+14.10%")).toBeInTheDocument();
  });
});
