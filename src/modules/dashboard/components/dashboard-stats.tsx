import type { ReactElement } from "react";
import type { DashboardOverview } from "../types";
import { CurrentFormCard } from "./current-form-card";
import { RoiCard } from "./roi-card";
import { TotalProfitCard } from "./total-profit-card";
import { YieldCard } from "./yield-card";

interface DashboardStatsProps {
  data: DashboardOverview;
}

export const DashboardStats = ({
  data,
}: DashboardStatsProps): ReactElement => {
  return (
    <section aria-label="Resumen general" className="flex flex-col gap-4">
      <TotalProfitCard
        totalProfit={data.totalProfit}
        profitChange={data.profitChange}
      />
      <YieldCard value={data.yieldPercentage} />
      <CurrentFormCard results={data.currentForm} />
      <RoiCard value={data.overallRoi} />
    </section>
  );
};
