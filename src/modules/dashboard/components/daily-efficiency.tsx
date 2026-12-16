import type { ReactElement } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/modules/shared/utils/cn";
import type { DailyEfficiencyPoint } from "../types";

interface DailyEfficiencyProps {
  efficiency: DailyEfficiencyPoint[];
}

export const DailyEfficiency = ({
  efficiency,
}: DailyEfficiencyProps): ReactElement => {
  return (
    <section
      aria-labelledby="daily-efficiency-title"
      className="border-stroke bg-surface rounded-2xl border p-5 flex flex-col gap-6"
    >
      <div className="flex items-center justify-between">
        <h2
          id="daily-efficiency-title"
          className="text-lg font-semibold text-white"
        >
          Eficiencia diaria
        </h2>
        <CalendarDays aria-hidden="true" className="text-body size-4" />
      </div>

      <ol
        aria-label="Eficiencia por día de la semana"
        className="grid grid-cols-7 gap-2"
      >
        {efficiency.map((point) => (
          <li
            key={point.day}
            aria-label={`${point.name}: ${point.value}% de eficiencia`}
            className="flex min-w-0 flex-col items-center"
          >
            <span className="text-body text-[10px] font-semibold tracking-wide uppercase">
              {point.day}
            </span>
            <div className="mt-3 flex h-28 w-full items-start justify-center">
              <span
                aria-hidden="true"
                title={`${point.value}% de eficiencia`}
                style={{ height: `${point.value}%` }}
                className={cn(
                  "max-w-10 min-h-4 w-full rounded-xl",
                  point.value > 0
                    ? "from-primary to-secondary bg-gradient-to-b"
                    : "bg-stroke/60",
                )}
              />
            </div>
          </li>
        ))}
      </ol>

      <div className="border-stroke flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span className="text-body flex items-center gap-2 text-xs font-medium">
          <span
            aria-hidden="true"
            className="bg-primary size-2.5 rounded-full"
          />
          Alta frecuencia de aciertos
        </span>
        <span className="text-body flex items-center gap-2 text-xs font-medium">
          <span
            aria-hidden="true"
            className="bg-stroke size-2.5 rounded-full"
          />
          Bajo volumen
        </span>
      </div>
    </section>
  );
};
