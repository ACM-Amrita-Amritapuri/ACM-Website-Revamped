import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CosmicAtmosphereBackground } from "@/components/CosmicAtmosphereBackground";

function createFake2dContext() {
  const grad = { addColorStop: vi.fn() } as unknown as CanvasGradient;
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    createRadialGradient: vi.fn(() => grad),
    fillRect: vi.fn(),
    fillStyle: "",
  };
}

describe("CosmicAtmosphereBackground visibility and off-screen pausing", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;
  let ioCallback: IntersectionObserverCallback | null = null;
  let ctx: ReturnType<typeof createFake2dContext>;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;
    ioCallback = null;
    ctx = createFake2dContext();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => ctx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
  });

  const stepFrame = (ms = 16) => {
    now += ms;
    const batch = [...rafQueue];
    rafQueue = [];
    act(() => {
      for (const item of batch) item.cb(now);
    });
  };

  it("defaults to visible and animates when IntersectionObserver is unavailable", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const progressRef = { current: 0.2 };

    render(<CosmicAtmosphereBackground progressRef={progressRef} reducedMotion={false} />);

    expect(ctx.clearRect).toHaveBeenCalledTimes(1);
    expect(rafQueue).toHaveLength(1);

    stepFrame(16);
    expect(ctx.clearRect).toHaveBeenCalledTimes(2);
    expect(rafQueue).toHaveLength(1);
  });

  it("pauses when off-screen via IntersectionObserver and when tab is hidden, then resumes cleanly", () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          ioCallback = cb;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );

    const progressRef = { current: 0.3 };
    render(<CosmicAtmosphereBackground progressRef={progressRef} reducedMotion={false} />);

    expect(rafQueue).toHaveLength(1);
    stepFrame(16);
    expect(rafQueue).toHaveLength(1);

    // Scroll off screen -> cancels rAF
    act(() => {
      ioCallback?.(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(rafQueue).toHaveLength(0);

    // Tab visibility change while still off-screen must NOT restart rAF
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    // Scroll back into view -> resumes rAF
    act(() => {
      ioCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(rafQueue).toHaveLength(1);

    // Hide tab while in view -> pauses rAF
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    // Show tab while in view -> resumes rAF
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(1);
  });

  it("renders once and never schedules rAF under reduced motion", () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          ioCallback = cb;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );

    const progressRef = { current: 0 };
    render(<CosmicAtmosphereBackground progressRef={progressRef} reducedMotion={true} />);

    expect(ctx.clearRect).toHaveBeenCalledTimes(1);
    expect(rafQueue).toHaveLength(0);

    // Visibility / intersection transitions still do not start rAF under reduced motion
    act(() => {
      ioCallback?.(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      ioCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(rafQueue).toHaveLength(0);
  });

  it("handles missing or throwing 2D canvas context gracefully", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
      throw new Error("2D context unavailable");
    });
    const progressRef = { current: 0 };
    expect(() =>
      render(<CosmicAtmosphereBackground progressRef={progressRef} reducedMotion={false} />),
    ).not.toThrow();
    expect(rafQueue).toHaveLength(0);
  });
});
