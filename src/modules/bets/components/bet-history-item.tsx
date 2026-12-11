import type { ReactElement } from "react";
import { formatPrice } from "@/modules/shared/utils";
import type { BetHistoryEntry } from "@/modules/bets/types";
import { BetStatusBadge } from "./bet-status-badge";

interface BetHistoryItemProps {
  bet: BetHistoryEntry;
}

export const BetHistoryItem = ({ bet }: BetHistoryItemProps): ReactElement => {
  return (
    <article className="grid grid-cols-[2.5rem_1px_minmax(0,1fr)_auto] gap-3 py-5 items-center cursor-pointer">
      <time
        dateTime={bet.date}
        className="flex flex-col items-center text-white"
      >
        <span className="text-3xl leading-none font-semibold">{bet.day}</span>
        <span className="text-body mt-1 text-xs font-medium">{bet.month}</span>
      </time>

      <span aria-hidden="true" className="bg-stroke h-full w-px" />

      <div className="min-w-0">
        <h3 className="text-sm leading-snug font-semibold text-white sm:text-base">
          {bet.title}
        </h3>
        <p className="text-body mt-1 truncate text-xs sm:text-sm">
          {bet.market} · #{bet.reference}
        </p>
      </div>

      <div className="flex flex-col items-end justify-center gap-1">
        <BetStatusBadge status={bet.status} />
        <p className="text-body text-xs whitespace-nowrap sm:text-sm">
          {formatPrice(bet.stake)} Apostados
        </p>
      </div>
    </article>
  );
};
