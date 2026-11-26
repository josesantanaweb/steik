import { beforeEach, describe, expect, it, vi } from "vitest";
import { API_ROUTES, CATALOG_PAGE_SIZE } from "@/constants";
import { getTeam, getTeams } from "./teams";

const teamRecord = {
  id: "arsenal-id",
  slug: "arsenal",
  name: "Arsenal",
  logo: "arsenal.png",
  form: [],
  league: {
    id: "premier-league-id",
    name: "Premier League",
    logo: "premier-league.png",
  },
};

const paginatedResponse = {
  success: true,
  status: 200,
  data: {
    data: [teamRecord],
    total: 1,
    limit: CATALOG_PAGE_SIZE,
    offset: 0,
    nextPage: null,
  },
};

describe("getTeams", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches and maps the teams from the API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => paginatedResponse,
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getTeams()).resolves.toEqual([
      {
        ...teamRecord,
        logo: "/images/teams/arsenal.png",
        league: {
          ...teamRecord.league,
          logo: "/images/leagues/premier-league.png",
        },
      },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_ROUTES.TEAMS}?limit=${CATALOG_PAGE_SIZE}`,
    );
  });

  it("fetches and maps one team by slug", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        status: 200,
        data: teamRecord,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await getTeam(teamRecord.slug);

    expect(fetchMock).toHaveBeenCalledWith(
      API_ROUTES.TEAM_DETAIL(teamRecord.slug),
    );
    expect(result.name).toBe("Arsenal");
    expect(result.logo).toBe("/images/teams/arsenal.png");
    expect(result.league.logo).toBe("/images/leagues/premier-league.png");
  });

  it("throws the API error when the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          success: false,
          status: 500,
          message: "Error al obtener los equipos",
        }),
      }),
    );

    await expect(getTeams()).rejects.toThrow("Error al obtener los equipos");
  });
});
