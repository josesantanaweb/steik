"use client";

import { useState, type ReactElement } from "react";
import Link from "next/link";
import { ROUTES } from "@/constants";
import { BetDetailModal, BetHistoryItem } from "@/modules/bets/components";
import type { BetHistoryEntry } from "@/modules/bets/types";

interface RecentBetsProps {
  bets: BetHistoryEntry[];
}

export const RecentBets = ({ bets }: RecentBetsProps): ReactElement => {
  const [selectedBet, setSelectedBet] = useState<BetHistoryEntry | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  return (
    <section
      aria-labelledby="recent-bets-title"
      className="border-stroke bg-surface rounded-2xl border p-5 flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="recent-bets-title" className="text-lg font-semibold text-white">
          Apuestas recientes
        </h2>
        <Link
          href={ROUTES.MY_BETS}
          className="text-body focus-visible:ring-primary rounded-sm text-sm font-medium outline-none transition-colors hover:text-white focus-visible:ring-2"
        >
          Ver todas
        </Link>
      </div>

      <ul className="flex flex-col gap-4">
        {bets.map((bet) => (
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

      <BetDetailModal
        bet={selectedBet}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      />
    </section>
  );
};
