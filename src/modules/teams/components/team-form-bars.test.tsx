import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormResult } from "@/modules/teams/types";
import { TeamFormBars } from "./team-form-bars";

describe("TeamFormBars", () => {
  it("renders five bars and pads missing results", () => {
    const { container } = render(
      <TeamFormBars
        results={[FormResult.WIN, FormResult.LOSS, FormResult.WIN]}
      />,
    );

    const bars = container.querySelectorAll("span");
    expect(bars).toHaveLength(5);
    expect(bars[3]).toHaveClass("bg-stroke");
    expect(bars[4]).toHaveClass("bg-stroke");
  });

  it("colors wins with success and losses with error", () => {
    const { container } = render(
      <TeamFormBars results={[FormResult.WIN, FormResult.LOSS]} />,
    );

    const [win, loss] = Array.from(container.querySelectorAll("span"));
    expect(win).toHaveClass("bg-success");
    expect(loss).toHaveClass("bg-error");
  });

  it("renders five neutral bars when there are no finished matches", () => {
    const { container } = render(<TeamFormBars results={[]} />);

    const bars = container.querySelectorAll("span");
    expect(bars).toHaveLength(5);
    for (const bar of bars) {
      expect(bar).toHaveClass("bg-stroke");
    }
    expect(
      screen.getByRole("img", { name: "Sin partidos finalizados" }),
    ).toBeInTheDocument();
  });

  it("exposes a summary label with the number of wins", () => {
    render(
      <TeamFormBars
        results={[FormResult.WIN, FormResult.LOSS, FormResult.WIN]}
      />,
    );

    expect(
      screen.getByRole("img", {
        name: "Últimos 3 partidos: 2 victorias",
      }),
    ).toBeInTheDocument();
  });
});
