import type { ReactElement } from "react";
import { formatPrice } from "@/modules/shared/utils";

export interface BetsSummaryProps {
  moneyInPlay: number;
  balance: number;
  betsCount: number;
}

export const BetsSummary = ({
  moneyInPlay,
  balance,
  betsCount,
}: BetsSummaryProps): ReactElement => {
  return (
    <section aria-label="Resumen de apuestas" className="px-5 pb-5">
      <div className="bg-primary text-canvas relative overflow-hidden rounded-[28px]">
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-bold tracking-widest uppercase">
              Dinero en juego
            </p>
            <p className="text-xs tracking-widest uppercase">
              Resumen
            </p>
          </div>
          <p className="mt-2 text-4xl leading-none font-bold tracking-tight">
            {formatPrice(moneyInPlay)}
          </p>
        </div>

        <div className="border-canvas/60 relative mt-4 border-t-2 border-dashed">
          <span
            aria-hidden="true"
            className="bg-canvas absolute top-0 left-0 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          />
          <span
            aria-hidden="true"
            className="bg-canvas absolute top-0 right-0 size-5 translate-x-1/2 -translate-y-1/2 rounded-full"
          />
        </div>

        <div className="grid grid-cols-2 p-4">
          <div className="pr-5">
            <p className="text-sm uppercase font-semibold">Balance</p>
            <p className="text-2xl font-bold">{formatPrice(balance)}</p>
          </div>
          <div className="border-canvas/30 border-l pl-4">
            <p className="text-sm uppercase font-semibold">Apuestas</p>
            <p className="text-2xl font-bold">{betsCount}</p>
          </div>
        </div>
      </div>
    </section>
  );
};
