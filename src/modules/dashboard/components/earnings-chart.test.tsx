import type { PropsWithChildren } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EarningsPoint } from "../types";
import { getFakeDashboardEarnings } from "../utils";
import { EarningsChart } from "./earnings-chart";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: PropsWithChildren) => children,
  BarChart: ({
    data,
    children,
  }: PropsWithChildren<{ data: EarningsPoint[] }>) => (
    <div>
      <div>
        {data.map((point, index) => (
          <span key={`${point.label}-${index}`}>{point.label}</span>
        ))}
      </div>
      <svg>{children}</svg>
    </div>
  ),
  XAxis: () => null,
  Bar: ({ children }: PropsWithChildren) => children,
  Cell: () => null,
}));

describe("EarningsChart", () => {
  it("shows the weekly period by default", () => {
    render(<EarningsChart earnings={getFakeDashboardEarnings()} />);

    expect(screen.getByRole("button", { name: "Semana" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getAllByText("LUN")).toHaveLength(2);
    expect(
      screen.getByRole("img", { name: "Ganancias del período Semana" }),
    ).toBeInTheDocument();
  });

  it("changes the chart data when another period is selected", async () => {
    const user = userEvent.setup();
    render(<EarningsChart earnings={getFakeDashboardEarnings()} />);

    await user.click(screen.getByRole("button", { name: "Mes" }));

    expect(screen.getByRole("button", { name: "Mes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("SEM 1")).toBeInTheDocument();
    expect(screen.queryByText("LUN")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Todas" }));

    expect(screen.getByText("JUL")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Ganancias del período Todas" }),
    ).toBeInTheDocument();
  });
});
