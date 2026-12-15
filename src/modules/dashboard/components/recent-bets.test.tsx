import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { getFakeRecentBets } from "../utils";
import { RecentBets } from "./recent-bets";

describe("RecentBets", () => {
  it("renders four history items and links to the complete history", () => {
    render(<RecentBets bets={getFakeRecentBets()} />);

    expect(
      screen.getByRole("heading", { name: "Apuestas recientes" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todas" })).toHaveAttribute(
      "href",
      "/my-bets",
    );
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByText("Real Madrid vs Barcelona")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs Arsenal")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs Betis")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs PSG")).toBeInTheDocument();
    expect(screen.getAllByText("Ganada")).toHaveLength(3);
    expect(screen.getByText("Perdida")).toBeInTheDocument();
    expect(screen.getAllByText("$25.00 Apostados")).toHaveLength(4);
  });

  it("opens the detail of the selected bet", async () => {
    const user = userEvent.setup();
    render(<RecentBets bets={getFakeRecentBets()} />);

    await user.click(
      screen.getByRole("button", {
        name: "Ver detalle de Real Madrid vs Barcelona, apuesta #1049",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Detalle de apuesta" });
    expect(
      within(dialog).getByText("Real Madrid o empate"),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("$25.00")).toBeInTheDocument();
  });
});
