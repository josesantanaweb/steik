import type { ReactElement } from "react";
import { formatPrice } from "@/modules/shared/utils";
import type { BetHistoryEntry } from "@/modules/bets/types";
import { BetStatusBadge } from "./bet-status-badge";

interface BetHistoryItemProps {
  bet: BetHistoryEntry;
  onSelect: (bet: BetHistoryEntry) => void;
}

export const BetHistoryItem = ({
  bet,
  onSelect,
}: BetHistoryItemProps): ReactElement => {
  return (
    <article>
      <button
        type="button"
        aria-label={`Ver detalle de ${bet.title}, apuesta #${bet.reference}`}
        onClick={() => onSelect(bet)}
        className="focus-visible:ring-primary grid w-full cursor-pointer grid-cols-[2rem_1px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2"
      >
        <time
          dateTime={bet.date}
          className="flex flex-col items-center text-white gap-1"
        >
          <span className="text-2xl leading-none font-semibold">{bet.day}</span>
          <span className="text-body text-xs font-medium">{bet.month}</span>
        </time>

        <span aria-hidden="true" className="bg-stroke h-full w-px" />

        <span className="min-w-0 flex flex-col gap-1">
          <span className="block text-base leading-snug font-semibold text-white truncate">
            {bet.title}
          </span>
          <span className="text-body block truncate text-xs">
            {bet.market} · #{bet.reference}
          </span>
        </span>

        <span className="flex flex-col items-end justify-center gap-1">
          <BetStatusBadge status={bet.status} />
          <span className="text-body text-xs whitespace-nowrap">
            {formatPrice(bet.stake)} Apostados
          </span>
        </span>
      </button>
    </article>
  );
};
