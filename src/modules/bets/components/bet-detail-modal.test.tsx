import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { getFakeBetHistory } from "../utils";
import { BetDetailModal } from "./bet-detail-modal";

describe("BetDetailModal", () => {
  it("shows the details and return of a won bet", () => {
    render(
      <BetDetailModal
        bet={getFakeBetHistory()[1]!}
        isOpen
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("dialog", { name: "Detalle de apuesta" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Apuesta #1048")).toBeInTheDocument();
    expect(screen.getByText("La Liga")).toBeInTheDocument();
    expect(screen.getByText("Ganada")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs Arsenal")).toBeInTheDocument();
    expect(screen.getByText("28 abr · 09:00 AM")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid Gana")).toBeInTheDocument();
    expect(screen.getByText("$25.00")).toBeInTheDocument();
    expect(screen.getByText("2.00")).toBeInTheDocument();
    expect(screen.getByText("$50.00")).toBeInTheDocument();
  });

  it("shows zero return for a lost bet", () => {
    render(
      <BetDetailModal
        bet={getFakeBetHistory()[0]!}
        isOpen
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Perdida")).toBeInTheDocument();
    expect(screen.getByText("$0.00")).toBeInTheDocument();
  });
});
