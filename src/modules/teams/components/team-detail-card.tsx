"use client";

import type { ReactElement } from "react";
import { FavoriteButton, LeagueInfo } from "@/modules/shared/components/ui";
import type { Team } from "@/modules/teams/types";
import { TeamLogo } from "./team-logo";

interface TeamDetailCardProps {
  team: Team;
  isFavorite: boolean;
  onToggleFavorite: (teamId: string) => void;
  leagueLogo?: string;
}

export const TeamDetailCard = ({
  team,
  isFavorite,
  onToggleFavorite,
  leagueLogo,
}: TeamDetailCardProps): ReactElement => {
  return (
    <article className="border-stroke bg-surface relative flex flex-col items-center justify-center rounded-xl border p-4 pt-8">
      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 py-3">
        <LeagueInfo
          src={leagueLogo}
          name={team.league.name}
          className="gap-2"
          logoClassName="size-5"
          nameClassName="text-sm"
        />

        <FavoriteButton
          name={team.name}
          isFavorite={isFavorite}
          onToggle={() => onToggleFavorite(team.id)}
        />
      </div>

      <div className="flex flex-col items-center gap-1">
        <TeamLogo src={team.logo} name={team.name} className="size-18" />
        <h2 className="text-lg font-semibold text-white">{team.name}</h2>
      </div>
    </article>
  );
};
