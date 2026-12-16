"use client";

import { useState, type ReactElement } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  XAxis,
} from "recharts";
import { cn } from "@/modules/shared/utils/cn";
import {
  DASHBOARD_PERIODS,
  DashboardPeriod,
  type DashboardEarnings,
} from "../types";

interface EarningsChartProps {
  earnings: DashboardEarnings;
}

export const EarningsChart = ({
  earnings,
}: EarningsChartProps): ReactElement => {
  const [period, setPeriod] = useState<DashboardPeriod>(DashboardPeriod.WEEK);
  const selectedPeriod = DASHBOARD_PERIODS.find((item) => item.key === period);

  return (
    <section
      aria-labelledby="earnings-title"
      className="border-stroke bg-surface rounded-2xl border p-5 flex flex-col"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="earnings-title" className="text-lg font-semibold text-white">
            Ganancias
          </h2>
          <p className="text-body text-xs font-medium">Performance</p>
        </div>
        <div
          role="group"
          aria-label="Periodo de ganancias"
          className="flex items-center gap-1"
        >
          {DASHBOARD_PERIODS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={period === item.key}
              onClick={() => setPeriod(item.key)}
              className={cn(
                "focus-visible:ring-primary min-w-10 uppercase cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2",
                period === item.key
                  ? "bg-stroke text-primary"
                  : "text-body hover:text-white",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        role="img"
        aria-label={`Ganancias del período ${selectedPeriod?.label ?? period}`}
        className="h-56 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={earnings[period]}>
            <defs>
              <linearGradient id="earnings-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#DEFB32" />
                <stop offset="100%" stopColor="#98ED20" />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              interval={0}
              dy={10}
              tick={{ fill: "#787879", fontSize: 11, fontWeight: 600 }}
            />
            <Bar
              dataKey="value"
              radius={[8, 8, 0, 0]}
              maxBarSize={44}
              isAnimationActive={false}
            >
              {earnings[period].map((point, index) => (
                <Cell
                  key={`${point.label}-${index}`}
                  fill={
                    point.highlighted
                      ? "url(#earnings-gradient)"
                      : "var(--stroke)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
