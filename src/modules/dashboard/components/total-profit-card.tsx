import type { ReactElement } from "react";
import { formatPrice } from "@/modules/shared/utils";
import { formatPercentage } from "../utils/format-percentage";

interface TotalProfitCardProps {
  totalProfit: number;
  profitChange: number;
}

export const TotalProfitCard = ({
  totalProfit,
  profitChange,
}: TotalProfitCardProps): ReactElement => {
  return (
    <article className="border-stroke bg-surface rounded-2xl border p-5 h-18 flex flex-col justify-center">
      <h2 className="text-body text-xs font-semibold uppercase">
        Beneficio total
      </h2>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-lg leading-none font-bold tracking-tight text-white">
          {formatPrice(totalProfit, {
            locale: "en-US",
            currency: "USD",
            useGrouping: false,
          })}
        </p>
        <p className="text-primary text-sm font-semibold">
          {profitChange > 0 ? "+" : ""}
          {formatPercentage(profitChange, 2)}
        </p>
      </div>
    </article>
  );
};
