import { TEAM_FORM_LENGTH } from "@/constants";
import { FormResult } from "../types";

export interface TeamFormMatch {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
}

const getMatchResult = (
  match: TeamFormMatch,
  teamId: string,
): FormResult | null => {
  if (match.homeScore === null || match.awayScore === null) {
    return null;
  }

  const isHomeTeam = match.homeTeamId === teamId;
  const teamScore = isHomeTeam ? match.homeScore : match.awayScore;
  const opponentScore = isHomeTeam ? match.awayScore : match.homeScore;

  if (teamScore === opponentScore) {
    return FormResult.DRAW;
  }

  return teamScore > opponentScore ? FormResult.WIN : FormResult.LOSS;
};

export const getTeamForms = (
  teamIds: string[],
  matches: TeamFormMatch[],
): Record<string, FormResult[]> => {
  const forms = Object.fromEntries(
    teamIds.map((teamId) => [teamId, []]),
  ) as Record<string, FormResult[]>;

  for (const match of matches) {
    for (const teamId of [match.homeTeamId, match.awayTeamId]) {
      const form = forms[teamId];

      if (!form || form.length >= TEAM_FORM_LENGTH) {
        continue;
      }

      const result = getMatchResult(match, teamId);
      if (result) {
        form.push(result);
      }
    }
  }

  for (const form of Object.values(forms)) {
    form.reverse();
  }

  return forms;
};
