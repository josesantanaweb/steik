import type { ReactElement } from "react";
import { formatPercentage } from "../utils/format-percentage";

interface RoiCardProps {
  value: number;
}

export const RoiCard = ({ value }: RoiCardProps): ReactElement => {
  return (
    <article className="bg-primary text-canvas rounded-2xl p-5 h-18 flex flex-col justify-center gap-1">
      <h2 className="text-xs font-semibold uppercase">ROI global</h2>
      <p className="text-lg leading-none font-bold">
        {formatPercentage(value, 1)}
      </p>
    </article>
  );
};
