import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { getFakeBetHistory } from "../utils";
import { BetHistoryItem } from "./bet-history-item";

describe("BetHistoryItem", () => {
  it("renders the date, match, market, reference and stake", () => {
    render(<BetHistoryItem bet={getFakeBetHistory()[0]!} />);

    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getByText("ABR")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs Barcelona")).toBeInTheDocument();
    expect(screen.getByText("Doble oportunidad · #1049")).toBeInTheDocument();
    expect(screen.getByText("Perdida")).toHaveClass("text-error");
    expect(screen.getByText("$25.00 apostados")).toBeInTheDocument();
  });

  it("uses the success style for a won bet", () => {
    render(<BetHistoryItem bet={getFakeBetHistory()[1]!} />);

    expect(screen.getByText("Ganada")).toHaveClass("text-success");
  });
});
