import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { YieldCard } from "./yield-card";

describe("YieldCard", () => {
  it("renders the yield percentage", () => {
    render(<YieldCard value={14.1} />);

    expect(
      screen.getByRole("heading", { name: "Rendimiento" }),
    ).toBeInTheDocument();
    expect(screen.getByText("+14.10%")).toBeInTheDocument();
  });
});
