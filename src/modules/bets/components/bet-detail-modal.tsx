"use client";

import type { ReactElement } from "react";
import {
  BetHistoryStatus,
  type BetHistoryEntry,
} from "@/modules/bets/types";
import { BottomSheetModal } from "@/modules/shared/components/ui/bottom-sheet-modal";
import { formatPrice } from "@/modules/shared/utils";
import { BetStatusBadge } from "./bet-status-badge";

interface BetDetailModalProps {
  bet: BetHistoryEntry | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BetDetailModal = ({
  bet,
  isOpen,
  onClose,
}: BetDetailModalProps): ReactElement => {
  const returnAmount =
    bet?.status === BetHistoryStatus.WON ? bet.stake * bet.odds : 0;

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title="Detalle de apuesta"
      description={bet ? `Apuesta #${bet.reference}` : undefined}
    >
      {bet && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-body text-sm">{bet.league}</p>
            <BetStatusBadge status={bet.status} />
          </div>

          <h3 className="mt-4 text-base font-semibold text-white">
            {bet.title}
          </h3>
          <p className="text-body mt-1 text-sm capitalize">
            {bet.day} {bet.month.toLowerCase()} · {bet.kickoffTime}
          </p>

          <div className="mt-6">
            <p className="text-body text-sm">Selección</p>
            <p className="mt-1 text-base font-semibold text-white">
              {bet.selection}
            </p>
            <p className="text-body mt-1 text-sm">{bet.market}</p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-body text-sm">Importe apostado</p>
              <p className="mt-1 text-base font-semibold text-white">
                {formatPrice(bet.stake)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-body text-xs">Cuota</p>
              <p className="mt-1 text-base font-semibold text-white">
                {bet.odds.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="border-stroke mt-4 flex items-center justify-between border-t pt-4">
            <p className="text-sm font-medium text-white">Retorno</p>
            <p
              className={
                bet.status === BetHistoryStatus.WON
                  ? "text-primary text-lg font-semibold"
                  : "text-lg font-semibold text-white"
              }
            >
              {formatPrice(returnAmount)}
            </p>
          </div>
        </div>
      )}
    </BottomSheetModal>
  );
};
