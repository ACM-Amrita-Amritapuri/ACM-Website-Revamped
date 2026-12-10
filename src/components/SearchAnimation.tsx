import { useCallback, useEffect, useRef, useState } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import "./SearchAnimation.css";

const SEARCH_QUERY = "ACM Amritapuri";

// Timing (ms) matching the reference video:
// Type "ACM Amritapuri" -> activate submit button & show 3 dots -> fade smoothly to Stage 2
const TYPE_START_MS = 180;
const TYPE_DURATION_MS = 1120;
const SUBMIT_AT_MS = 1380;
const EXIT_AT_MS = 2320;
const COMPLETE_AT_MS = 2660;
const HARD_TIMEOUT_MS = 3400;

export interface SearchAnimationProps {
  onComplete: () => void;
  query?: string;
}

/**
 * Independent Stage 1 search animation displayed prior to the 3D ACM logo intro.
 * Adapts automatically to the active light/dark theme tokens and global font stack.
 */
export function SearchAnimation({ onComplete, query = SEARCH_QUERY }: SearchAnimationProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const completedRef = useRef(false);
  const [phase, setPhase] = useState<"typing" | "submitted" | "exiting">("typing");

  const finish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const hardTimeoutId = window.setTimeout(finish, prefersReduced ? 450 : HARD_TIMEOUT_MS);

    if (prefersReduced) {
      if (textRef.current) textRef.current.textContent = query;
      setPhase("submitted");
      const exitTimer = window.setTimeout(() => setPhase("exiting"), 180);
      const doneTimer = window.setTimeout(finish, 360);
      return () => {
        window.clearTimeout(hardTimeoutId);
        window.clearTimeout(exitTimer);
        window.clearTimeout(doneTimer);
      };
    }

    let rafId = 0;
    const start = performance.now();
    let submittedTriggered = false;
    let exitingTriggered = false;

    const tick = (now: number) => {
      const elapsed = now - start;

      if (textRef.current) {
        const typeFrac = Math.min(1, Math.max(0, (elapsed - TYPE_START_MS) / TYPE_DURATION_MS));
        const charCount = Math.floor(typeFrac * query.length);
        const nextText = query.slice(0, charCount);
        if (textRef.current.textContent !== nextText) {
          textRef.current.textContent = nextText;
        }
      }

      if (!submittedTriggered && elapsed >= SUBMIT_AT_MS) {
        submittedTriggered = true;
        if (textRef.current) textRef.current.textContent = query;
        setPhase("submitted");
      }

      if (!exitingTriggered && elapsed >= EXIT_AT_MS) {
        exitingTriggered = true;
        setPhase("exiting");
      }

      if (elapsed >= COMPLETE_AT_MS) {
        finish();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(hardTimeoutId);
      cancelAnimationFrame(rafId);
    };
  }, [finish, query]);

  const isSubmitted = phase === "submitted" || phase === "exiting";
  const isExiting = phase === "exiting";

  return (
    <div
      data-testid="acm-search-animation"
      role="status"
      aria-label={`Searching for ${query}`}
      className="abril-fatface-regular acm-loading-typography acm-search-stage fixed inset-0 z-50 flex flex-col items-center justify-center px-4"
    >
      <div
        data-exiting={isExiting ? "true" : "false"}
        className="acm-search-content flex w-full max-w-[440px] flex-col items-center sm:max-w-[540px]"
      >
        <div
          data-submitted={isSubmitted ? "true" : "false"}
          className="acm-search-pill flex w-full items-center gap-3 rounded-full px-4 py-3 sm:px-5 sm:py-3.5"
        >
          <Search
            className="h-5 w-5 shrink-0 text-muted-foreground sm:h-[22px] sm:w-[22px]"
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-1 items-center font-sans text-lg font-semibold leading-[1.25] tracking-tight text-foreground sm:text-xl">
            <span ref={textRef} className="truncate" aria-hidden="true" />
            <span className="sr-only">{query}</span>
            {!isSubmitted && (
              <span
                aria-hidden="true"
                className="acm-search-caret ml-0.5 inline-block h-6 w-[2px] shrink-0 rounded-full sm:h-7"
              />
            )}
          </div>
          <div
            data-active={isSubmitted ? "true" : "false"}
            aria-hidden="true"
            className="acm-search-submit flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
          >
            <CornerDownLeft className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </div>
        </div>

        {/* Three subtle pulsing dots below the search pill once query submits */}
        <div
          data-visible={isSubmitted ? "true" : "false"}
          aria-hidden="true"
          className="acm-search-dots mt-3.5 flex items-center gap-1.5"
        >
          <span className="acm-search-dot h-1.5 w-1.5 rounded-full" />
          <span className="acm-search-dot h-1.5 w-1.5 rounded-full" />
          <span className="acm-search-dot h-1.5 w-1.5 rounded-full" />
        </div>
      </div>
    </div>
  );
}
