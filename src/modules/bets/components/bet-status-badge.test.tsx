import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BetHistoryStatus } from "@/modules/bets/types";
import { BetStatusBadge } from "./bet-status-badge";

describe("BetStatusBadge", () => {
  it("shows the won label and success styles", () => {
    render(<BetStatusBadge status={BetHistoryStatus.WON} />);

    expect(screen.getByText("Ganada")).toHaveClass(
      "border-success",
      "bg-success/5",
      "text-success",
    );
  });

  it("shows the lost label and error styles", () => {
    render(<BetStatusBadge status={BetHistoryStatus.LOST} />);

    expect(screen.getByText("Perdida")).toHaveClass(
      "border-error",
      "bg-error/5",
      "text-error",
    );
  });
});
