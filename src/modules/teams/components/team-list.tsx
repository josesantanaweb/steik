"use client";

import type { ReactElement } from "react";
import { TEAM_LIST_SKELETON_COUNT } from "@/constants";
import type { Team } from "@/modules/teams/types";
import { TeamBox } from "./team-box";
import { TeamBoxSkeleton } from "./team-box-skeleton";

interface TeamListProps {
  teams: Team[];
  favoriteIds: ReadonlySet<string>;
  onToggleFavorite: (teamId: string) => void;
  isLoading?: boolean;
}

export const TeamList = ({
  teams,
  favoriteIds,
  onToggleFavorite,
  isLoading = false,
}: TeamListProps): ReactElement => {
  if (isLoading) {
    return (
      <ul
        aria-label="Cargando equipos"
        aria-busy="true"
        className="flex flex-col gap-3 px-5 pb-6"
      >
        {Array.from({ length: TEAM_LIST_SKELETON_COUNT }, (_, index) => (
          <li key={index} aria-hidden="true">
            <TeamBoxSkeleton />
          </li>
        ))}
      </ul>
    );
  }

  if (teams.length === 0) {
    return (
      <p className="text-body px-5 py-10 text-center text-sm">
        No hay equipos para este filtro.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3 px-5 pb-6">
      {teams.map((team) => (
        <li key={team.id}>
          <TeamBox
            team={team}
            isFavorite={favoriteIds.has(team.id)}
            onToggleFavorite={onToggleFavorite}
          />
        </li>
      ))}
    </ul>
  );
};
