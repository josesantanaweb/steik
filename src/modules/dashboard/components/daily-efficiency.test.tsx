import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getFakeDailyEfficiency } from "../utils";
import { DailyEfficiency } from "./daily-efficiency";

describe("DailyEfficiency", () => {
  it("renders every weekday and describes its efficiency", () => {
    render(<DailyEfficiency efficiency={getFakeDailyEfficiency()} />);

    expect(
      screen.getByRole("heading", { name: "Eficiencia diaria" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
    expect(
      screen.getByRole("listitem", { name: "miércoles: 100% de eficiencia" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("listitem", { name: "viernes: 0% de eficiencia" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Alta frecuencia de aciertos")).toBeInTheDocument();
    expect(screen.getByText("Bajo volumen")).toBeInTheDocument();
  });
});
