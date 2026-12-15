import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RoiCard } from "./roi-card";

describe("RoiCard", () => {
  it("renders the global ROI", () => {
    render(<RoiCard value={18.5} />);

    expect(
      screen.getByRole("heading", { name: "ROI global" }),
    ).toBeInTheDocument();
    expect(screen.getByText("18.5%")).toBeInTheDocument();
  });
});
