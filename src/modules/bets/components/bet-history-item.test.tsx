import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFakeBetHistory } from "../utils";
import { BetHistoryItem } from "./bet-history-item";

describe("BetHistoryItem", () => {
  it("renders the date, match, market, reference and stake", () => {
    render(
      <BetHistoryItem bet={getFakeBetHistory()[0]!} onSelect={vi.fn()} />,
    );

    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getByText("ABR")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs Barcelona")).toBeInTheDocument();
    expect(screen.getByText("Doble oportunidad · #1049")).toBeInTheDocument();
    expect(screen.getByText("Perdida")).toHaveClass("text-error");
    expect(screen.getByText("$25.00 Apostados")).toBeInTheDocument();
  });

  it("uses the success style for a won bet", () => {
    render(
      <BetHistoryItem bet={getFakeBetHistory()[1]!} onSelect={vi.fn()} />,
    );

    expect(screen.getByText("Ganada")).toHaveClass("text-success");
  });

  it("notifies which bet was selected", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const bet = getFakeBetHistory()[0]!;
    render(<BetHistoryItem bet={bet} onSelect={onSelect} />);

    await user.click(
      screen.getByRole("button", {
        name: "Ver detalle de Real Madrid vs Barcelona, apuesta #1049",
      }),
    );

    expect(onSelect).toHaveBeenCalledWith(bet);
  });
});
