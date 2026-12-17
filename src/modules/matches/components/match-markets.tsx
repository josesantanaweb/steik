"use client";

import { useState, type ReactElement } from "react";
import type { Market, MatchOdds } from "@/modules/matches/types";
import { MarketCard } from "./market-card";

const getMarkets = (
  odds: MatchOdds,
  homeTeamName: string,
  awayTeamName: string,
): Market[] => [
  {
    key: "full-time-result",
    title: "Resultado final (1X2)",
    options: [
      { key: "home", label: "1", odd: odds.home },
      { key: "draw", label: "X", odd: odds.draw },
      { key: "away", label: "2", odd: odds.away },
    ],
  },
  {
    key: "double-chance",
    title: "Doble oportunidad",
    options: [
      { key: "home-draw", label: "1X", odd: 2.1 },
      { key: "home-away", label: "12", odd: 2 },
      { key: "draw-away", label: "2X", odd: 1.5 },
    ],
  },
  {
    key: "team-wins-half",
    title: "Equipo gana al menos 1 mitad",
    options: [
      { key: "home", label: "1", odd: 1.4 },
      { key: "away", label: "2", odd: 1.5 },
    ],
  },
  {
    key: "total-goals",
    title: "Total de goles",
    options: [
      { key: "over", label: "+2.5 Goles", odd: 1.9 },
      { key: "under", label: "-2.5 Goles", odd: 1.9 },
    ],
  },
  {
    key: "home-team-total-goals",
    title: `Total de goles (${homeTeamName})`,
    options: [
      { key: "over", label: "+0.5 Goles", odd: 1.1 },
      { key: "under", label: "-0.5 Goles", odd: 6 },
    ],
  },
  {
    key: "away-team-total-goals",
    title: `Total de goles (${awayTeamName})`,
    options: [
      { key: "over", label: "+0.5 Goles", odd: 1.08 },
      { key: "under", label: "-0.5 Goles", odd: 7 },
    ],
  },
];

interface MatchMarketsProps {
  odds: MatchOdds;
  homeTeamName: string;
  awayTeamName: string;
}

export const MatchMarkets = ({
  odds,
  homeTeamName,
  awayTeamName,
}: MatchMarketsProps): ReactElement => {
  const [selections, setSelections] = useState<Record<string, string>>({
    "full-time-result": "home",
  });

  const toggleSelection = (marketKey: string, optionKey: string): void => {
    setSelections((current) => ({
      ...current,
      [marketKey]: current[marketKey] === optionKey ? "" : optionKey,
    }));
  };

  return (
    <section aria-labelledby="markets-title" className="flex flex-col gap-3">
      <h2 id="markets-title" className="text-base font-semibold uppercase">
        Mercados
      </h2>

      <div className="flex flex-col gap-3">
        {getMarkets(odds, homeTeamName, awayTeamName).map((market) => (
          <MarketCard
            key={market.key}
            market={market}
            selectedOption={selections[market.key]}
            onToggleSelection={toggleSelection}
          />
        ))}
      </div>
    </section>
  );
};
