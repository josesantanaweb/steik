"use client";

import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/modules/shared/utils/cn";

interface BottomSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export const BottomSheetModal = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}: BottomSheetModalProps): ReactElement | null => {
  const isMounted = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isMounted || !isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isMounted, isOpen, onClose]);

  if (!isMounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-100"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            tabIndex={-1}
            className={cn(
              "bg-canvas absolute right-0 bottom-0 left-0 mx-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] px-6 pt-3 pb-8 shadow-2xl outline-none",
              className,
            )}
            initial={{ y: shouldReduceMotion ? 0 : "100%" }}
            animate={{ y: 0 }}
            exit={{ y: shouldReduceMotion ? 0 : "100%" }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: "spring", damping: 30, stiffness: 350 }
            }
          >
            <button
              type="button"
              aria-label="Cerrar modal"
              onClick={onClose}
              className="focus-visible:ring-primary mx-auto flex h-6 w-16 cursor-pointer items-start justify-center rounded-full outline-none focus-visible:ring-2"
            >
              <span className="bg-stroke mt-1 h-1.5 w-14 rounded-full" />
            </button>

            <h2 id={titleId} className="mt-2 text-xl font-bold text-white">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-body mt-0.5 text-xs">
                {description}
              </p>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
