import type { ReactElement } from "react";
import { ArrowUp } from "lucide-react";
import { formatPercentage } from "../utils/format-percentage";

interface YieldCardProps {
  value: number;
}

export const YieldCard = ({ value }: YieldCardProps): ReactElement => {
  return (
    <article className="bg-surface p-5 h-18 flex  border border-stroke rounded-2xl flex-col justify-center">
      <div>
        <h2 className="text-body text-xs font-semibold uppercase">
          Rendimiento
        </h2>
        <p className="text-primary mt-2 text-lg leading-none font-bold">
          {value > 0 ? "+" : ""}
          {formatPercentage(value, 2)}
        </p>
      </div>
      <ArrowUp
        aria-hidden="true"
        className="text-primary size-6"
        strokeWidth={2}
      />
    </article>
  );
};
