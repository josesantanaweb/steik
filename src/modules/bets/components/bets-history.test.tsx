import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFakeBetHistory } from "../utils";
import { BetsHistory } from "./bets-history";

describe("BetsHistory", () => {
  it("shows combined bets and their count by default", () => {
    render(<BetsHistory bets={getFakeBetHistory()} />);

    expect(screen.getAllByRole("article")).toHaveLength(10);
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid vs Barcelona")).toBeInTheDocument();
  });

  it("changes the results when single bets are selected", async () => {
    const user = userEvent.setup();
    render(<BetsHistory bets={getFakeBetHistory()} />);

    await user.click(
      screen.getByRole("button", { name: "Filtrar por tipo de apuesta" }),
    );
    await user.click(screen.getByRole("option", { name: "Simples" }));

    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(
      screen.getByText("Liverpool vs Manchester City"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Real Madrid vs Barcelona"),
    ).not.toBeInTheDocument();
  });

  it("opens and closes the selected bet detail", async () => {
    const user = userEvent.setup();
    render(<BetsHistory bets={getFakeBetHistory()} />);

    await user.click(
      screen.getByRole("button", {
        name: "Ver detalle de Real Madrid vs Arsenal, apuesta #1048",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Detalle de apuesta" });
    expect(within(dialog).getByText("Real Madrid Gana")).toBeInTheDocument();
    expect(within(dialog).getByText("$50.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cerrar modal" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("shows an empty state when the selected type has no bets", () => {
    render(<BetsHistory bets={[]} />);

    expect(screen.getByText("No hay apuestas de este tipo.")).toBeInTheDocument();
  });
});
