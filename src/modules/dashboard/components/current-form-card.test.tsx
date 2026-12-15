import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardFormResult } from "../types";
import { CurrentFormCard } from "./current-form-card";

describe("CurrentFormCard", () => {
  it("counts wins and describes the recent results", () => {
    render(
      <CurrentFormCard
        results={[
          DashboardFormResult.WON,
          DashboardFormResult.LOST,
          DashboardFormResult.WON,
        ]}
      />,
    );

    expect(screen.getByText("2 ganadas")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Últimas 3 apuestas: 2 ganadas" }),
    ).toBeInTheDocument();
  });
});
