import { PAGE_TITLES } from "@/constants";
import {
  DailyEfficiency,
  DashboardStats,
  EarningsChart,
  RecentBets,
  StakeAdvisor,
  TopTeams,
} from "@/modules/dashboard/components";
import {
  getFakeDailyEfficiency,
  getFakeDashboardEarnings,
  getFakeDashboardOverview,
  getFakeRecentBets,
  getFakeStakeRecommendation,
  getFakeTopTeams,
} from "@/modules/dashboard/utils";
import { PageTitle } from "@/modules/shared/components";

export default function DashboardPage() {
  const overview = getFakeDashboardOverview();
  const earnings = getFakeDashboardEarnings();
  const stakeRecommendation = getFakeStakeRecommendation();
  const topTeams = getFakeTopTeams();
  const dailyEfficiency = getFakeDailyEfficiency();
  const recentBets = getFakeRecentBets();

  return (
    <>
      <PageTitle title={PAGE_TITLES.DASHBOARD} className="pb-2" />
      <div className="flex flex-col gap-4 px-5 pb-5">
        <DashboardStats data={overview} />
        <EarningsChart earnings={earnings} />
        <StakeAdvisor recommendation={stakeRecommendation} />
        <TopTeams teams={topTeams} />
        <DailyEfficiency efficiency={dailyEfficiency} />
        <RecentBets bets={recentBets} />
      </div>
    </>
  );
}
