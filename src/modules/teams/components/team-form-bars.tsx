"use client";

import type { ReactElement } from "react";
import { TEAM_FORM_LENGTH } from "@/constants";
import { cn } from "@/modules/shared/utils/cn";
import { FormResult, type FormResult as Result } from "@/modules/teams/types";

const FORM_BAR_STYLES: Record<Result, string> = {
  [FormResult.WIN]: "bg-success",
  [FormResult.LOSS]: "bg-error",
  [FormResult.DRAW]: "bg-stroke",
};

interface TeamFormBarsProps {
  results: Result[];
  className?: string;
}

export const TeamFormBars = ({
  results,
  className,
}: TeamFormBarsProps): ReactElement => {
  const wins = results.filter((result) => result === FormResult.WIN).length;
  const slots = Array.from(
    { length: TEAM_FORM_LENGTH },
    (_, index) => results[index] ?? null,
  );
  const ariaLabel = results.length
    ? `Últimos ${results.length} partidos: ${wins} victorias`
    : "Sin partidos finalizados";

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("flex items-center gap-1", className)}
    >
      {slots.map((result, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn(
            "h-5 w-1.5 rounded-full",
            result ? FORM_BAR_STYLES[result] : "bg-stroke",
          )}
        />
      ))}
    </div>
  );
};
