import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TEAM_FORM_LENGTH } from "@/constants";
import { TeamBoxSkeleton } from "./team-box-skeleton";

describe("TeamBoxSkeleton", () => {
  it("renders the loading container and form placeholders", () => {
    const { container } = render(<TeamBoxSkeleton />);

    expect(screen.getByRole("article", { hidden: true })).toHaveClass(
      "animate-pulse",
    );
    expect(container.querySelectorAll(".h-5.w-1\\.5")).toHaveLength(
      TEAM_FORM_LENGTH,
    );
  });
});
