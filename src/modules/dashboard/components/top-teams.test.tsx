import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getFakeTopTeams } from "../utils";
import { TopTeams } from "./top-teams";

describe("TopTeams", () => {
  it("renders the ranked teams with their win rates and recent form", () => {
    render(<TopTeams teams={getFakeTopTeams()} />);

    expect(
      screen.getByRole("heading", { name: "Mejores equipos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Tasa de victorias %")).toBeInTheDocument();
    expect(screen.getByText("Real Madrid")).toBeInTheDocument();
    expect(screen.getByText("Manchester City")).toBeInTheDocument();
    expect(screen.getByText("Arsenal")).toBeInTheDocument();
    expect(screen.getAllByText("92%")).toHaveLength(3);
    expect(
      screen.getAllByRole("img", { name: "Últimos 5 partidos: 4 victorias" }),
    ).toHaveLength(3);
  });
});
