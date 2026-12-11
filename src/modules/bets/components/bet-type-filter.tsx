"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { ChevronDown } from "lucide-react";
import { BetType } from "@/modules/bets/types";
import { cn } from "@/modules/shared/utils/cn";

interface BetTypeFilterProps {
  value: BetType;
  onChange: (type: BetType) => void;
}

const BET_TYPE_OPTIONS = [
  { value: BetType.COMBINED, label: "Combinadas" },
  { value: BetType.SINGLE, label: "Simples" },
];

export const BetTypeFilter = ({
  value,
  onChange,
}: BetTypeFilterProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = BET_TYPE_OPTIONS.find(
    (option) => option.value === value,
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative flex shrink-0 items-center">
      <button
        type="button"
        aria-label="Filtrar por tipo de apuesta"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((previousValue) => !previousValue)}
        className="text-body focus-visible:ring-primary flex cursor-pointer items-center gap-1 rounded-md bg-transparent py-2 text-sm font-semibold outline-none focus-visible:ring-2"
      >
        {selectedOption?.label}
        <ChevronDown
          aria-hidden="true"
          size={18}
          className={cn(
            "text-body pointer-events-none transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Tipos de apuesta"
          className="bg-surface border-stroke absolute top-[calc(100%+4px)] right-0 z-50 min-w-full overflow-hidden rounded-lg border py-1 shadow-lg"
        >
          {BET_TYPE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={cn(
                "hover:bg-stroke flex w-full cursor-pointer px-3 py-2 text-left text-sm whitespace-nowrap text-white transition-colors",
                option.value === value && "bg-stroke font-semibold",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
