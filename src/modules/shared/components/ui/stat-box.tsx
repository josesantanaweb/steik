import type { ReactElement } from "react";
import { cn } from "@/modules/shared/utils/cn";

export interface StatBoxProps {
  label: string;
  value: string;
  highlight?: boolean;
  className?: string;
}

export const StatBox = ({
  label,
  value,
  highlight = false,
  className,
}: StatBoxProps): ReactElement => {
  return (
    <div
      className={cn(
        "border-stroke bg-surface flex flex-col items-start rounded-xl border px-3 py-2",
        className,
      )}
    >
      <p className="text-body text-xs font-semibold uppercase truncate">{label}</p>
      <h4
        className={cn(
          "text-base font-semibold",
          highlight ? "text-primary" : "text-white",
        )}
      >
        {value}
      </h4>
    </div>
  );
};
