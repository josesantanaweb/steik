import { PAGE_TITLES } from "@/constants";
import { BetsHistory, BetsSummary } from "@/modules/bets/components";
import { getFakeBetHistory } from "@/modules/bets/utils";
import { PageTitle } from "@/modules/shared/components";

export default function MyBetsPage() {
  return (
    <>
      <PageTitle title={PAGE_TITLES.MY_BETS} />
      <BetsSummary moneyInPlay={45} balance={45} betsCount={4} />
      <BetsHistory bets={getFakeBetHistory()} />
    </>
  );
}
