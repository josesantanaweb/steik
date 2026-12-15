import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ROUTES } from "@/constants";
import { getFakeStakeRecommendation } from "../utils";
import { StakeAdvisor } from "./stake-advisor";

describe("StakeAdvisor", () => {
  it("renders the recommendation with Spanish labels", () => {
    render(<StakeAdvisor recommendation={getFakeStakeRecommendation()} />);

    expect(screen.getByText("Asesor de apuesta")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Recomendación de monto óptimo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/78% de aciertos esta semana/),
    ).toBeInTheDocument();
    expect(screen.getByText("$120.00")).toBeInTheDocument();
    expect(screen.getByText("Valor de unidad 1.5X")).toBeInTheDocument();
  });

  it("links the apply action to a new bet", () => {
    render(<StakeAdvisor recommendation={getFakeStakeRecommendation()} />);

    expect(
      screen.getByRole("link", { name: "Aplicar a la próxima apuesta" }),
    ).toHaveAttribute("href", ROUTES.NEW_BET);
  });
});
