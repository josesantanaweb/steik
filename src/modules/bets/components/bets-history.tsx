"use client";

import { useMemo, useState, type ReactElement } from "react";
import { BetType, type BetHistoryEntry } from "@/modules/bets/types";
import { filterBetsByType } from "../utils";
import { BetDetailModal } from "./bet-detail-modal";
import { BetHistoryItem } from "./bet-history-item";
import { BetTypeFilter } from "./bet-type-filter";

interface BetsHistoryProps {
  bets: BetHistoryEntry[];
}

export const BetsHistory = ({ bets }: BetsHistoryProps): ReactElement => {
  const [activeType, setActiveType] = useState<BetType>(BetType.COMBINED);
  const [selectedBet, setSelectedBet] = useState<BetHistoryEntry | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const visibleBets = useMemo(
    () => filterBetsByType(bets, activeType),
    [bets, activeType],
  );

  return (
    <section aria-label="Historial de apuestas" className="px-5 pb-5 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-white">Resultados</h2>
          <span className="bg-stroke text-body rounded-md px-2 py-0.5 text-xs font-medium">
            {visibleBets.length}
          </span>
        </div>
        <BetTypeFilter value={activeType} onChange={setActiveType} />
      </header>

      {visibleBets.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {visibleBets.map((bet) => (
            <li key={bet.id}>
              <BetHistoryItem
                bet={bet}
                onSelect={(selected) => {
                  setSelectedBet(selected);
                  setIsDetailOpen(true);
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body py-10 text-center text-sm">
          No hay apuestas de este tipo.
        </p>
      )}

      <BetDetailModal
        bet={selectedBet}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      />
    </section>
  );
};
