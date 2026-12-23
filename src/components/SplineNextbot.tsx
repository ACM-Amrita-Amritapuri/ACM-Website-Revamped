import { useCallback, useEffect, useRef, useState } from "react";
import { Application } from "@splinetool/runtime";
import { fetchNextbotSceneBuffer, NEXBOT_SCENE_URL } from "@/lib/splineNextbot";

const CREATOR_URL = "https://community.spline.design/file/615b9422-9985-43f6-8593-d7d7bc3b0be1";

type SplineEventManagerLike = {
  eventContext?: {
    domRect?: DOMRect;
  };
};

type SplineApplicationWithDpr = Application & {
  setCapturePixelRatio?: (dpr: number) => void;
};

function findScrollableAncestor(element: HTMLElement | null): HTMLElement | null {
  if (!element) return null;
  const tabScroller = element.closest(".sv");
  if (tabScroller instanceof HTMLElement) return tabScroller;

  let current = element.parentElement;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    if (/(auto|scroll)/.test(style.overflowY)) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

export default function SplineNextbot({
  active = true,
  onLoad,
}: {
  active?: boolean;
  onLoad?: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<Application | null>(null);
  const loadedRef = useRef(false);
  const activeRef = useRef(active);
  const onLoadRef = useRef(onLoad);
  const lastSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isLoaded, setIsLoaded] = useState(false);

  activeRef.current = active;
  onLoadRef.current = onLoad;

  const refreshDomRect = useCallback(() => {
    const app = appRef.current;
    const canvas = canvasRef.current;
    if (!app || !canvas) return;
    const manager = app.eventManager as SplineEventManagerLike | undefined;
    if (manager?.eventContext) {
      manager.eventContext.domRect = canvas.getBoundingClientRect();
    }
  }, []);

  const syncViewportAndRect = useCallback(() => {
    const app = appRef.current;
    const frame = frameRef.current;
    if (!app || !frame) return;
    const rect = frame.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (
      width > 0 &&
      height > 0 &&
      (width !== lastSizeRef.current.width || height !== lastSizeRef.current.height)
    ) {
      lastSizeRef.current = { width, height };
      app.setSize(width, height);
    }
    refreshDomRect();
  }, [refreshDomRect]);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;

    let cancelled = false;
    loadedRef.current = false;
    lastSizeRef.current = { width: 0, height: 0 };

    const app = new Application(canvas, {
      renderMode: "auto",
      htmlContentMode: "none",
    });
    appRef.current = app;

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (cancelled || !loadedRef.current) return;
        syncViewportAndRect();
        if (activeRef.current) {
          app.requestRender();
        }
      });
      resizeObserver.observe(frame);
    }

    const init = async () => {
      let buffer: ArrayBuffer | null = null;
      try {
        buffer = await fetchNextbotSceneBuffer();
      } catch {
        buffer = null;
      }

      if (cancelled) return;

      if (buffer) {
        await app.start(buffer.slice(0));
      } else {
        await app.load(NEXBOT_SCENE_URL);
      }

      if (cancelled) return;

      if ((window.devicePixelRatio || 1) > 1.5) {
        (app as SplineApplicationWithDpr).setCapturePixelRatio?.(1.5);
      }

      syncViewportAndRect();
      loadedRef.current = true;
      setIsLoaded(true);

      if (!activeRef.current) {
        app.stop();
      } else {
        app.requestRender();
      }

      onLoadRef.current?.();
    };

    void init().catch(() => {
      // Errors loading the optional 3D scene should not crash the page.
    });

    return () => {
      cancelled = true;
      loadedRef.current = false;
      resizeObserver?.disconnect();
      app.dispose();
      if (appRef.current === app) {
        appRef.current = null;
      }
    };
  }, [syncViewportAndRect]);

  useEffect(() => {
    const app = appRef.current;
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!app || !canvas || !frame) return;

    let rafId = 0;

    if (!active) {
      if (loadedRef.current) {
        app.stop();
      }
      return;
    }

    if (loadedRef.current) {
      syncViewportAndRect();
      app.play();
      app.requestRender();
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncViewportAndRect();
        app.requestRender();
      });
    }

    const onPointerRefresh = () => {
      refreshDomRect();
    };
    const onTabAnimationEnd = () => {
      if (!loadedRef.current) return;
      syncViewportAndRect();
      app.requestRender();
    };
    const scrollTarget = findScrollableAncestor(frame);
    const tabEnterTarget = frame.closest(".tab-enter");

    canvas.addEventListener("pointerenter", onPointerRefresh, { passive: true });
    canvas.addEventListener("pointerdown", onPointerRefresh, { passive: true });
    scrollTarget?.addEventListener("scroll", onPointerRefresh, { passive: true });
    tabEnterTarget?.addEventListener("animationend", onTabAnimationEnd);

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerenter", onPointerRefresh);
      canvas.removeEventListener("pointerdown", onPointerRefresh);
      scrollTarget?.removeEventListener("scroll", onPointerRefresh);
      tabEnterTarget?.removeEventListener("animationend", onTabAnimationEnd);
    };
  }, [active, refreshDomRect, syncViewportAndRect]);

  return (
    <div
      ref={frameRef}
      className="sv-nextbot-frame"
      role="group"
      aria-label="Animated NEXBOT robot scene"
    >
      <canvas
        ref={canvasRef}
        className="sv-nextbot-scene"
        aria-label="Interactive animated NEXBOT robot"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          opacity: isLoaded ? 1 : 0,
          transition: "opacity 220ms ease",
        }}
      />
      <div className="sv-nextbot-credit">
        <a href={CREATOR_URL} target="_blank" rel="noreferrer">
          NEXBOT by @aximoris
        </a>
        <span aria-hidden="true">·</span>
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        <span aria-hidden="true">·</span>
        <a href="https://spline.design/" target="_blank" rel="noreferrer">
          Made with Spline
        </a>
      </div>
    </div>
  );
}
