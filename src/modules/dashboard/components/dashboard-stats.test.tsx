import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getFakeDashboardOverview } from "../utils";
import { DashboardStats } from "./dashboard-stats";

describe("DashboardStats", () => {
  it("renders the overview metrics from the reference design", () => {
    render(<DashboardStats data={getFakeDashboardOverview()} />);

    expect(
      screen.getByRole("region", { name: "Resumen general" }),
    ).toBeInTheDocument();
    expect(screen.getByText("$1000.00")).toBeInTheDocument();
    expect(screen.getAllByText("+14.10%")).toHaveLength(2);
    expect(screen.getByText("3 ganadas")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "ROI global" }),
    ).toBeInTheDocument();
    expect(screen.getByText("18.5%")).toBeInTheDocument();
  });

  it("describes the current form accessibly", () => {
    render(<DashboardStats data={getFakeDashboardOverview()} />);

    expect(
      screen.getByRole("img", {
        name: "Últimas 5 apuestas: 3 ganadas",
      }),
    ).toBeInTheDocument();
  });
});
