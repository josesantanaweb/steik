import type { ReactElement } from "react";
import { cn } from "@/modules/shared/utils/cn";
import {
  DashboardFormResult,
  type DashboardFormResult as Result,
} from "../types";

interface CurrentFormCardProps {
  results: Result[];
}

export const CurrentFormCard = ({
  results,
}: CurrentFormCardProps): ReactElement => {
  const wins = results.filter(
    (result) => result === DashboardFormResult.WON,
  ).length;

  return (
    <article className="border-stroke bg-surface flex items-center justify-between gap-4 rounded-2xl border p-5 h-18">
      <div>
        <h2 className="text-body text-xs font-semibold uppercase">
          Forma actual
        </h2>
        <p className="mt-2 text-lg leading-none font-bold text-white capitalize">
          {wins} ganadas
        </p>
      </div>
      <div
        role="img"
        aria-label={`Últimas ${results.length} apuestas: ${wins} ganadas`}
        className="flex items-center gap-1.5"
      >
        {results.map((result, index) => (
          <span
            key={`${result}-${index}`}
            aria-hidden="true"
            className={cn(
              "h-8 w-2 rounded-full",
              result === DashboardFormResult.WON ? "bg-primary" : "bg-stroke",
            )}
          />
        ))}
      </div>
    </article>
  );
};
