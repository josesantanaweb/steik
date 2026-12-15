import type { ReactElement } from "react";
import { TeamFormBars, TeamLogo } from "@/modules/teams/components";
import { cn } from "@/modules/shared/utils/cn";
import type { TopTeam } from "../types";
import { formatPercentage } from "../utils/format-percentage";

interface TopTeamsProps {
  teams: TopTeam[];
}

export const TopTeams = ({ teams }: TopTeamsProps): ReactElement => {
  return (
    <section
      aria-labelledby="top-teams-title"
      className="border-stroke bg-surface rounded-2xl border px-5 py-3 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="top-teams-title" className="text-xl font-semibold text-white">
          Mejores equipos
        </h2>
        <p className="text-body text-right text-xs font-medium">
          Tasa de victorias %
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {teams.map((team, index) => (
          <li
            key={team.id}
            className={cn(
              "flex items-center gap-3",
              index < teams.length - 1 && "border-stroke border-b pb-2",
            )}
          >
            <TeamLogo src={team.logo} name={team.name} className="size-12" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-semibold text-white">
                {team.name}
              </h3>
              <p className="text-body text-sm">{team.league}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <p className="text-primary text-xl font-semibold">
                {formatPercentage(team.winRate)}
              </p>
              <TeamFormBars
                results={team.form}
                className="gap-1 [&>span]:h-7 [&>span]:w-1.5"
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
