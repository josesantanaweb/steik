import { API_ROUTES, CATALOG_PAGE_SIZE } from "@/constants";
import type { League } from "@/modules/leagues/types";
import { getLeagueLogoUrl } from "@/modules/leagues/utils";
import type { ApiResult, PaginatedResult } from "@/modules/shared/types";
import type { Team } from "@/modules/teams/types";
import { getTeamLogoUrl } from "@/modules/teams/utils/get-team-logo-url";

interface LeagueRecord extends Omit<League, "logo"> {
  logo: string | null;
}

interface TeamRecord {
  id: string;
  slug: string;
  name: string;
  logo: string | null;
  form: Team["form"];
  league: LeagueRecord;
}

const mapTeam = (team: TeamRecord): Team => ({
  ...team,
  logo: getTeamLogoUrl(team.logo),
  league: {
    ...team.league,
    logo: getLeagueLogoUrl(team.league.logo),
  },
});

export async function getTeams(): Promise<Team[]> {
  const res = await fetch(`${API_ROUTES.TEAMS}?limit=${CATALOG_PAGE_SIZE}`);
  const result = (await res.json()) as ApiResult<PaginatedResult<TeamRecord>>;

  if (!res.ok || !result.success) {
    throw new Error(result.message || "No se pudieron cargar los equipos");
  }

  return result.data.data.map(mapTeam);
}

export async function getTeam(slug: string): Promise<Team> {
  const res = await fetch(API_ROUTES.TEAM_DETAIL(slug));
  const result = (await res.json()) as ApiResult<TeamRecord>;

  if (!res.ok || !result.success) {
    throw new Error(result.message || "No se pudo cargar el equipo");
  }

  return mapTeam(result.data);
}
