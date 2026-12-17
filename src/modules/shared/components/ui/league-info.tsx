"use client";

import { useState, type ReactElement } from "react";
import { Trophy } from "lucide-react";
import { cn } from "@/modules/shared/utils/cn";

interface LeagueInfoProps {
  src?: string;
  name: string;
  className?: string;
  logoClassName?: string;
  nameClassName?: string;
}

export const LeagueInfo = ({
  src,
  name,
  className,
  logoClassName,
  nameClassName,
}: LeagueInfoProps): ReactElement => {
  const [hasError, setHasError] = useState(false);

  return (
    <div className={cn("flex items-center gap-1", src && !hasError ? 'gap-1' : 'gap-2', className)}>
      {src && !hasError && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setHasError(true)}
          className={cn("size-6 object-contain p-1", logoClassName)}
        />
      )}
      {src && hasError && (
        <Trophy size={14} strokeWidth={2} aria-hidden="true" />
      )}
      <p className={cn("text-body text-base", nameClassName)}>{name}</p>
    </div>
  );
};
