import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const splineMock = vi.hoisted(() => {
  const instances: Array<{
    canvas: HTMLCanvasElement;
    options: unknown;
    eventManager: { eventContext: { domRect: DOMRect | null } };
    start: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
    play: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    requestRender: ReturnType<typeof vi.fn>;
    setSize: ReturnType<typeof vi.fn>;
    setCapturePixelRatio: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
  }> = [];

  class MockApplication {
    canvas: HTMLCanvasElement;
    options: unknown;
    eventManager: { eventContext: { domRect: DOMRect | null } };
    start = vi.fn().mockResolvedValue(undefined);
    load = vi.fn().mockResolvedValue(undefined);
    play = vi.fn();
    stop = vi.fn();
    requestRender = vi.fn();
    setSize = vi.fn();
    setCapturePixelRatio = vi.fn();
    dispose = vi.fn();

    constructor(canvas: HTMLCanvasElement, options?: unknown) {
      this.canvas = canvas;
      this.options = options;
      this.eventManager = { eventContext: { domRect: null } };
      instances.push(this);
    }
  }

  return { instances, MockApplication };
});

vi.mock("@splinetool/runtime", () => ({
  Application: splineMock.MockApplication,
}));

import { NextbotSlot, NextbotWarmProvider, useWarmNextbot } from "@/components/NextbotWarmHost";
import {
  fetchNextbotSceneBuffer,
  NEXBOT_SCENE_URL,
  prefetchNextbotAssets,
  preloadNextbotScene,
  resetNextbotSceneCacheForTests,
} from "@/lib/splineNextbot";

function makeDomRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  } as DOMRect;
}

describe("NEXBOT scene prefetch and lifecycle", () => {
  const originalFetch = globalThis.fetch;
  const originalRequestIdleCallback = (window as { requestIdleCallback?: unknown })
    .requestIdleCallback;
  const originalCancelIdleCallback = (window as { cancelIdleCallback?: unknown })
    .cancelIdleCallback;

  beforeEach(() => {
    splineMock.instances.length = 0;
    resetNextbotSceneCacheForTests();
    document.head
      .querySelectorAll(
        'link[data-nextbot-preconnect="true"], link[data-nextbot-scene-preload="true"]',
      )
      .forEach((el) => el.remove());

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    globalThis.fetch = originalFetch;
    if (originalRequestIdleCallback === undefined) {
      delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
    } else {
      (window as { requestIdleCallback?: unknown }).requestIdleCallback =
        originalRequestIdleCallback;
    }
    if (originalCancelIdleCallback === undefined) {
      delete (window as { cancelIdleCallback?: unknown }).cancelIdleCallback;
    } else {
      (window as { cancelIdleCallback?: unknown }).cancelIdleCallback = originalCancelIdleCallback;
    }
  });

  it("caches fetchNextbotSceneBuffer and resets cache on failure so retries succeed", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        arrayBuffer: async () => new ArrayBuffer(0),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([9, 8, 7]).buffer,
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchNextbotSceneBuffer()).rejects.toThrow("network down");
    await expect(fetchNextbotSceneBuffer()).rejects.toThrow("503");

    const buf1 = await fetchNextbotSceneBuffer();
    const buf2 = await fetchNextbotSceneBuffer();

    expect(new Uint8Array(buf1)).toEqual(new Uint8Array([9, 8, 7]));
    expect(buf2).toBe(buf1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenLastCalledWith(NEXBOT_SCENE_URL);
  });

  it("adds preconnect and preload link tags once", () => {
    preloadNextbotScene();
    preloadNextbotScene();

    const preconnects = document.head.querySelectorAll('link[data-nextbot-preconnect="true"]');
    const preloads = document.head.querySelectorAll('link[data-nextbot-scene-preload="true"]');
    expect(preconnects).toHaveLength(1);
    expect(preconnects[0]?.getAttribute("rel")).toBe("preconnect");
    expect(preconnects[0]?.getAttribute("href")).toBe("https://prod.spline.design");
    expect(preloads).toHaveLength(1);
    expect(preloads[0]?.getAttribute("rel")).toBe("preload");
    expect(preloads[0]?.getAttribute("as")).toBe("fetch");
    expect(preloads[0]?.getAttribute("href")).toBe(NEXBOT_SCENE_URL);
  });

  it("does not instantiate Spline Application or prefetch scene on initial provider mount", async () => {
    vi.useFakeTimers();

    render(
      <NextbotWarmProvider>
        <div>Home content</div>
      </NextbotWarmProvider>,
    );

    expect(splineMock.instances).toHaveLength(0);

    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    // Provider mount must NOT eagerly download the Spline scene or instantiate a renderer.
    expect(splineMock.instances).toHaveLength(0);
    expect(globalThis.fetch).not.toHaveBeenCalled();

    // Explicit prefetch (called on /sigs or SIG AI hover) fetches the scene on demand.
    prefetchNextbotAssets();
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledWith(NEXBOT_SCENE_URL);
  });

  it("initializes from prefetched buffer, syncs domRect, pauses when hidden/unmounted, and resumes with fresh domRect", async () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(makeDomRect(120, 80, 640, 480));

    const { rerender } = render(
      <NextbotWarmProvider>
        <div className="sv">
          <NextbotSlot visible={true} />
        </div>
      </NextbotWarmProvider>,
    );

    await waitFor(() => {
      expect(splineMock.instances).toHaveLength(1);
    });

    const app = splineMock.instances[0]!;
    await waitFor(() => {
      expect(app.start).toHaveBeenCalledTimes(1);
    });

    expect(app.options).toEqual({ renderMode: "auto", htmlContentMode: "none" });
    expect(app.load).not.toHaveBeenCalled();
    expect(app.start.mock.calls[0]?.[0]).toBeInstanceOf(ArrayBuffer);
    expect(app.eventManager.eventContext.domRect?.left).toBe(120);
    expect(app.eventManager.eventContext.domRect?.top).toBe(80);
    expect(app.setSize).toHaveBeenCalledWith(640, 480);
    expect(app.requestRender).toHaveBeenCalled();
    expect(app.stop).not.toHaveBeenCalled();

    // Pause when scrolled off the intro stage (visible={false})
    rerender(
      <NextbotWarmProvider>
        <div className="sv">
          <NextbotSlot visible={false} />
        </div>
      </NextbotWarmProvider>,
    );

    await waitFor(() => {
      expect(app.stop).toHaveBeenCalledTimes(1);
    });

    // Resume when visible again with updated domRect
    rectSpy.mockReturnValue(makeDomRect(40, 20, 640, 480));
    const renderCallsBeforeResume = app.requestRender.mock.calls.length;

    rerender(
      <NextbotWarmProvider>
        <div className="sv">
          <NextbotSlot visible={true} />
        </div>
      </NextbotWarmProvider>,
    );

    await waitFor(() => {
      expect(app.play).toHaveBeenCalledTimes(1);
    });
    expect(app.eventManager.eventContext.domRect?.left).toBe(40);
    expect(app.eventManager.eventContext.domRect?.top).toBe(20);
    expect(app.requestRender.mock.calls.length).toBeGreaterThan(renderCallsBeforeResume);

    // Pause when NextbotSlot unmounts (navigating to another tab)
    rerender(
      <NextbotWarmProvider>
        <div>Other page</div>
      </NextbotWarmProvider>,
    );

    await waitFor(() => {
      expect(app.stop).toHaveBeenCalledTimes(2);
    });

    // Re-mounting NextbotSlot reuses the same instance, plays, and refreshes domRect
    rectSpy.mockReturnValue(makeDomRect(200, 100, 640, 480));
    const renderCallsBeforeRemount = app.requestRender.mock.calls.length;

    rerender(
      <NextbotWarmProvider>
        <div className="sv">
          <NextbotSlot visible={true} />
        </div>
      </NextbotWarmProvider>,
    );

    await waitFor(() => {
      expect(app.play).toHaveBeenCalledTimes(2);
    });
    expect(splineMock.instances).toHaveLength(1);
    expect(app.eventManager.eventContext.domRect?.left).toBe(200);
    expect(app.eventManager.eventContext.domRect?.top).toBe(100);
    expect(app.requestRender.mock.calls.length).toBeGreaterThan(renderCallsBeforeRemount);

    rectSpy.mockRestore();
  });

  function Warmer() {
    useWarmNextbot();
    return null;
  }

  const stubViewport = (phone: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: phone }));

  it("builds the robot hidden and paused, then hands the same one to the slot", async () => {
    stubViewport(false);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      makeDomRect(0, 0, 640, 480),
    );
    const { rerender } = render(
      <NextbotWarmProvider>
        <Warmer />
      </NextbotWarmProvider>,
    );

    await waitFor(() => expect(splineMock.instances[0]?.stop).toHaveBeenCalledTimes(1));
    const app = splineMock.instances[0]!;

    rerender(
      <NextbotWarmProvider>
        <NextbotSlot visible={true} />
      </NextbotWarmProvider>,
    );

    await waitFor(() => expect(app.play).toHaveBeenCalled());
    expect(splineMock.instances).toHaveLength(1);
    vi.restoreAllMocks();
  });

  it.each([
    ["a phone", true, false],
    ["data saver", false, true],
  ])("does not build the robot ahead of time on %s", async (_case, phone, saveData) => {
    stubViewport(phone);
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData } });

    render(
      <NextbotWarmProvider>
        <Warmer />
      </NextbotWarmProvider>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(splineMock.instances).toHaveLength(0);
    delete (navigator as { connection?: unknown }).connection;
  });

  it("builds nothing when the scene cannot be downloaded", async () => {
    stubViewport(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    render(
      <NextbotWarmProvider>
        <Warmer />
      </NextbotWarmProvider>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(splineMock.instances).toHaveLength(0);
  });
});
