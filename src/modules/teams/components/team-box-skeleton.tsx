import type { ReactElement } from "react";
import { TEAM_FORM_LENGTH } from "@/constants";

export const TeamBoxSkeleton = (): ReactElement => {
  return (
    <article
      aria-hidden="true"
      className="border-stroke bg-surface relative flex animate-pulse items-center gap-4 rounded-2xl border p-4"
    >
      <span className="bg-stroke size-11 shrink-0 rounded-full" />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="bg-stroke h-4 w-2/5 rounded-full" />
        <span className="bg-stroke h-3 w-1/4 rounded-full" />
      </div>

      <div className="flex items-center gap-1">
        {Array.from({ length: TEAM_FORM_LENGTH }, (_, index) => (
          <span
            key={index}
            className="bg-stroke h-5 w-1.5 rounded-full"
          />
        ))}
      </div>

      <span className="bg-stroke size-5 rounded-full" />
      <span className="bg-stroke size-5 rounded-md" />
    </article>
  );
};
