import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { preloadNextbotScene } from "@/lib/splineNextbot";

const LazySplineNextbot = lazy(() => import("./SplineNextbot"));

interface NextbotWarmContextValue {
  frameNode: HTMLDivElement | null;
  offscreenHost: HTMLDivElement | null;
  isReady: boolean;
}

const NextbotWarmContext = createContext<NextbotWarmContextValue | null>(null);

export function NextbotWarmProvider({ children }: { children: ReactNode }) {
  const [clientMounted, setClientMounted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [frameNode, setFrameNode] = useState<HTMLDivElement | null>(null);
  const [offscreenHost, setOffscreenHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    preloadNextbotScene();
    void import("./SplineNextbot");
    setClientMounted(true);
  }, []);

  const handleLoad = useCallback(() => {
    setIsReady(true);
  }, []);

  return (
    <NextbotWarmContext.Provider value={{ frameNode, offscreenHost, isReady }}>
      {children}
      <div
        ref={setOffscreenHost}
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          width: "min(96vw, 960px)",
          height: "min(74dvh, 760px)",
          opacity: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        <div ref={setFrameNode} style={{ width: "100%", height: "100%" }}>
          {clientMounted ? (
            <Suspense fallback={null}>
              <LazySplineNextbot onLoad={handleLoad} />
            </Suspense>
          ) : null}
        </div>
      </div>
    </NextbotWarmContext.Provider>
  );
}

export function NextbotSlot() {
  const ctx = useContext(NextbotWarmContext);
  const slotRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!ctx?.frameNode || !slotRef.current) return;
    const slot = slotRef.current;
    const frame = ctx.frameNode;
    slot.appendChild(frame);
    return () => {
      if (ctx.offscreenHost && frame.parentElement === slot) {
        ctx.offscreenHost.appendChild(frame);
      }
    };
  }, [ctx]);

  if (!ctx) {
    return (
      <Suspense
        fallback={
          <div className="sv-nextbot-loading" role="status">
            Loading NEXBOT...
          </div>
        }
      >
        <LazySplineNextbot />
      </Suspense>
    );
  }

  return (
    <div ref={slotRef} style={{ position: "relative", width: "min(96vw, 960px)", height: "min(74dvh, 760px)" }}>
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
