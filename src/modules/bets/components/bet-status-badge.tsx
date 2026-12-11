import type { ReactElement } from "react";
import { BetHistoryStatus } from "@/modules/bets/types";
import { cn } from "@/modules/shared/utils/cn";

const STATUS_STYLES: Record<BetHistoryStatus, string> = {
  [BetHistoryStatus.WON]: "border-success bg-success/5 text-success",
  [BetHistoryStatus.LOST]: "border-error bg-error/5 text-error",
};

const STATUS_LABELS: Record<BetHistoryStatus, string> = {
  [BetHistoryStatus.WON]: "Ganada",
  [BetHistoryStatus.LOST]: "Perdida",
};

interface BetStatusBadgeProps {
  status: BetHistoryStatus;
}

export const BetStatusBadge = ({
  status,
}: BetStatusBadgeProps): ReactElement => (
  <span
    className={cn(
      "min-w-18 rounded-full border px-2 py-1 text-center text-xs font-medium",
      STATUS_STYLES[status],
    )}
  >
    {STATUS_LABELS[status]}
  </span>
);
