import type { ReactElement } from "react";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/constants";
import { formatPrice } from "@/modules/shared/utils";
import type { StakeRecommendation } from "../types";
import { formatPercentage } from "../utils/format-percentage";

interface StakeAdvisorProps {
  recommendation: StakeRecommendation;
}

export const StakeAdvisor = ({
  recommendation,
}: StakeAdvisorProps): ReactElement => {
  return (
    <section
      aria-labelledby="stake-advisor-title"
      className="bg-primary text-canvas rounded-2xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle aria-hidden="true" className="size-4" />
        <p className="text-xs font-semibold uppercase">Asesor de apuesta</p>
      </div>
      <div className="flex flex-col">
        <h2 id="stake-advisor-title" className="text-xl font-bold">
          Recomendación de stake
        </h2>
        <p className="text-sm">
          Basado en tu saldo actual (
          {formatPrice(recommendation.bankroll, {
            locale: "en-US",
            currency: "USD",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          })}
          ) y un {formatPercentage(recommendation.weeklyWinRate)} de aciertos
          esta semana.
        </p>
      </div>

      <div className="bg-canvas/40 rounded-xl p-4 h-18 flex flex-col justify-center">
        <p className="text-primary text-2xl font-bold">
          {formatPrice(recommendation.amount, {
            locale: "en-US",
            currency: "USD",
            useGrouping: false,
          })}
        </p>
        <p className="text-primary text-xs font-semibold uppercase">
          Valor de unidad {recommendation.unitMultiplier}X
        </p>
      </div>

      <Link
        href={ROUTES.NEW_BET}
        className="focus-visible:ring-canvas flex items-center justify-center rounded-lg bg-white px-4 py-3 text-center text-sm font-bold uppercase outline-none transition-colors hover:bg-white/90 focus-visible:ring-2"
      >
        Aplicar a la próxima apuesta
      </Link>
    </section>
  );
};
