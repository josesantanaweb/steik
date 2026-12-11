import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BetType } from "@/modules/bets/types";
import { BetTypeFilter } from "./bet-type-filter";

describe("BetTypeFilter", () => {
  it("shows the selected bet type", () => {
    render(<BetTypeFilter value={BetType.COMBINED} onChange={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: "Filtrar por tipo de apuesta" }),
    ).toHaveTextContent("Combinadas");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("notifies when single bets are selected and closes the options", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BetTypeFilter value={BetType.COMBINED} onChange={onChange} />);

    await user.click(
      screen.getByRole("button", { name: "Filtrar por tipo de apuesta" }),
    );
    await user.click(screen.getByRole("option", { name: "Simples" }));

    expect(onChange).toHaveBeenCalledWith(BetType.SINGLE);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("marks the selected option", async () => {
    const user = userEvent.setup();
    render(<BetTypeFilter value={BetType.COMBINED} onChange={vi.fn()} />);

    await user.click(
      screen.getByRole("button", { name: "Filtrar por tipo de apuesta" }),
    );

    expect(screen.getByRole("option", { name: "Combinadas" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("closes the options with Escape", async () => {
    const user = userEvent.setup();
    render(<BetTypeFilter value={BetType.COMBINED} onChange={vi.fn()} />);

    await user.click(
      screen.getByRole("button", { name: "Filtrar por tipo de apuesta" }),
    );
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
