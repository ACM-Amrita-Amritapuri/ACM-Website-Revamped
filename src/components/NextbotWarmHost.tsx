import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { prefetchNextbotAssets } from "@/lib/splineNextbot";

const LazySplineNextbot = lazy(() => import("./SplineNextbot"));

interface NextbotWarmContextValue {
  frameNode: HTMLDivElement | null;
  offscreenHost: HTMLDivElement | null;
  isReady: boolean;
  activate: (visible: boolean) => void;
  setActive: (visible: boolean) => void;
  deactivate: () => void;
}

const NextbotWarmContext = createContext<NextbotWarmContextValue | null>(null);

export function NextbotWarmProvider({ children }: { children: ReactNode }) {
  const [hasActivated, setHasActivated] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [frameNode, setFrameNode] = useState<HTMLDivElement | null>(null);
  const [offscreenHost, setOffscreenHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const runPrefetch = () => {
      if (cancelled) return;
      prefetchNextbotAssets();
    };

    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (typeof idleWindow.requestIdleCallback === "function") {
      const idleId = idleWindow.requestIdleCallback(runPrefetch, { timeout: 1500 });
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(runPrefetch, 1500);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);

  const handleLoad = useCallback(() => {
    setIsReady(true);
  }, []);

  const activate = useCallback((visible: boolean) => {
    setHasActivated(true);
    setIsActive(visible);
  }, []);

  const setActive = useCallback((visible: boolean) => {
    setIsActive(visible);
  }, []);

  const deactivate = useCallback(() => {
    setIsActive(false);
  }, []);

  const contextValue = useMemo<NextbotWarmContextValue>(
    () => ({
      frameNode,
      offscreenHost,
      isReady,
      activate,
      setActive,
      deactivate,
    }),
    [frameNode, offscreenHost, isReady, activate, setActive, deactivate],
  );

  return (
    <NextbotWarmContext.Provider value={contextValue}>
      {children}
      <div
        ref={setOffscreenHost}
        className="sv-nextbot-slot"
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          opacity: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        <div ref={setFrameNode} style={{ width: "100%", height: "100%" }}>
          {hasActivated ? (
            <Suspense fallback={null}>
              <LazySplineNextbot active={isActive} onLoad={handleLoad} />
            </Suspense>
          ) : null}
        </div>
      </div>
    </NextbotWarmContext.Provider>
  );
}

export function NextbotSlot({ visible = true }: { visible?: boolean }) {
  const ctx = useContext(NextbotWarmContext);
  const slotRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const frameNode = ctx?.frameNode ?? null;
  const offscreenHost = ctx?.offscreenHost ?? null;
  const activate = ctx?.activate;
  const setActive = ctx?.setActive;
  const deactivate = ctx?.deactivate;

  useLayoutEffect(() => {
    if (!frameNode || !slotRef.current || !activate || !deactivate) return;
    const slot = slotRef.current;
    slot.appendChild(frameNode);
    activate(visibleRef.current);
    return () => {
      if (frameNode.parentElement === slot) {
        deactivate();
        if (offscreenHost) {
          offscreenHost.appendChild(frameNode);
        }
      }
    };
  }, [frameNode, offscreenHost, activate, deactivate]);

  useEffect(() => {
    if (!setActive) return;
    setActive(visible);
  }, [setActive, visible]);

  if (!ctx) {
    return (
      <Suspense
        fallback={
          <div className="sv-nextbot-loading" role="status">
            Loading NEXBOT...
          </div>
        }
      >
        <LazySplineNextbot active={visible} />
      </Suspense>
    );
  }

  return (
    <div ref={slotRef} className="sv-nextbot-slot">
      {!ctx.isReady && (
        <div
          className="sv-nextbot-loading"
          role="status"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          Loading NEXBOT...
        </div>
      )}
    </div>
  );
}
