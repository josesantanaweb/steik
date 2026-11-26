import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TeamDetailPage from "./page";

const mocks = vi.hoisted(() => ({
  useTeam: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "arsenal" }),
  useRouter: () => ({ back: vi.fn() }),
}));

vi.mock("@/modules/teams/hooks", () => ({
  useTeam: mocks.useTeam,
}));

const team = {
  id: "arsenal-id",
  slug: "arsenal",
  name: "Arsenal",
  league: {
    id: "premier-league",
    name: "Premier League",
    logo: "/images/leagues/premier-league.png",
  },
  logo: "/images/teams/arsenal.png",
  form: [],
};

describe("TeamDetailPage", () => {
  beforeEach(() => {
    mocks.useTeam.mockReset();
  });

  it("renders the basic data of the requested team", () => {
    mocks.useTeam.mockReturnValue({
      data: team,
      isLoading: false,
      isError: false,
    });

    render(<TeamDetailPage />);

    expect(mocks.useTeam).toHaveBeenCalledWith("arsenal");
    const detailCard = screen
      .getByRole("button", { name: "Marcar Arsenal como favorito" })
      .closest("article");

    if (!detailCard) {
      throw new Error("No se encontró la tarjeta de detalle");
    }

    expect(
      within(detailCard).getByRole("heading", { name: "Arsenal" }),
    ).toBeInTheDocument();
    expect(
      within(detailCard).getByRole("img", { name: "Arsenal" }),
    ).toHaveAttribute("src", "/images/teams/arsenal.png");
    expect(screen.getByRole("img", { name: "Premier League" })).toHaveAttribute(
      "src",
      "/images/leagues/premier-league.png",
    );
    expect(screen.getByText("14.10%")).toBeInTheDocument();
  });

  it("shows a loading state", () => {
    mocks.useTeam.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    });

    render(<TeamDetailPage />);

    expect(screen.getByText("Cargando equipo…")).toBeInTheDocument();
  });

  it("shows an error state", () => {
    mocks.useTeam.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });

    render(<TeamDetailPage />);

    expect(
      screen.getByText("No se pudo cargar el equipo."),
    ).toBeInTheDocument();
  });
});
