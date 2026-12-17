import type { ReactElement } from "react";
import type { Market } from "@/modules/matches/types";
import { formatOdd } from "@/modules/matches/utils";
import { OddsButton } from "@/modules/shared/components/ui/odds-button";
import { cn } from "@/modules/shared/utils/cn";

interface MarketCardProps {
  market: Market;
  selectedOption?: string;
  onToggleSelection: (marketKey: string, optionKey: string) => void;
}

export const MarketCard = ({
  market,
  selectedOption,
  onToggleSelection,
}: MarketCardProps): ReactElement => {
  return (
    <article className="border-stroke bg-surface flex flex-col gap-3 rounded-2xl border px-4 py-4">
      <h3 className="text-sm font-semibold">{market.title}</h3>

      <ul
        className={cn(
          "grid gap-3",
          market.options.length === 2 ? "grid-cols-2" : "grid-cols-3",
        )}
      >
        {market.options.map((option) => {
          const odd = formatOdd(option.odd);

          return (
            <li key={option.key}>
              <OddsButton
                ariaLabel={`${market.title}, ${option.label}: ${odd}`}
                label={option.label}
                value={odd}
                isSelected={selectedOption === option.key}
                onClick={() => onToggleSelection(market.key, option.key)}
              />
            </li>
          );
        })}
      </ul>
    </article>
  );
};
