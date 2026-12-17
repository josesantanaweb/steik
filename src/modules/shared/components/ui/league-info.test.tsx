import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LeagueInfo } from "./league-info";

describe("LeagueInfo", () => {
  it("renders the league image and name", () => {
    render(<LeagueInfo src="/images/leagues/la-liga.png" name="La Liga" />);

    expect(screen.getByRole("img", { name: "La Liga" })).toHaveAttribute(
      "src",
      "/images/leagues/la-liga.png",
    );
    expect(screen.getByText("La Liga")).toBeInTheDocument();
  });

  it("renders the name without an image when no source is provided", () => {
    render(<LeagueInfo name="La Liga" />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("La Liga")).toBeInTheDocument();
  });

  it("accepts a custom logo size", () => {
    render(
      <LeagueInfo
        src="/images/leagues/la-liga.png"
        name="La Liga"
        logoClassName="size-5"
      />,
    );

    expect(screen.getByRole("img", { name: "La Liga" })).toHaveClass("size-5");
  });

  it("keeps the name and falls back when the image fails to load", () => {
    render(<LeagueInfo src="/images/leagues/missing.png" name="La Liga" />);

    fireEvent.error(screen.getByRole("img", { name: "La Liga" }));

    expect(
      screen.queryByRole("img", { name: "La Liga" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("La Liga")).toBeInTheDocument();
  });
});
