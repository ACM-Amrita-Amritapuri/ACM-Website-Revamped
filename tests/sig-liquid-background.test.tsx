import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSigLiquidBackground } from "@/components/sigLiquidBackground";
import { VanteRibbon } from "@/components/VanteRibbon";

const mockThree = vi.hoisted(() => ({
  throwOnRenderer: false,
  renderSpy: vi.fn(),
  disposeSpy: vi.fn(),
  setSizeSpy: vi.fn(),
  rendererCount: 0,
  createdCanvases: [] as Array<HTMLCanvasElement | undefined>,
  loadedUrls: [] as string[],
  textureOnLoads: [] as Array<() => void>,
}));

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");
  return {
    ...actual,
    WebGLRenderer: class {
      domElement: HTMLCanvasElement;
      capabilities = { getMaxAnisotropy: () => 1 };
      setPixelRatio = vi.fn();
      setSize = mockThree.setSizeSpy;
      setClearColor = vi.fn();
      render = mockThree.renderSpy;
      dispose = mockThree.disposeSpy;
      outputColorSpace = "";

      constructor(params?: { canvas?: HTMLCanvasElement }) {
        if (mockThree.throwOnRenderer) {
          throw new Error("WebGL unavailable");
        }
        mockThree.rendererCount += 1;
        mockThree.createdCanvases.push(params?.canvas);
        this.domElement = params?.canvas ?? document.createElement("canvas");
      }
    },
    TextureLoader: class {
      load = vi.fn((url: string, onLoad?: (tex?: unknown) => void) => {
        mockThree.loadedUrls.push(url);
        const tex = {
          colorSpace: "",
          anisotropy: 1,
          image: { width: 1200, height: 800 },
          dispose: vi.fn(),
        };
        if (onLoad) {
          mockThree.textureOnLoads.push(() => onLoad(tex));
        }
        return tex;
      });
    },
  };
});

describe("SIG liquid-marble background", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;
  let mobileMatches = false;
  let mobileListeners: Array<() => void> = [];
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;
    mobileMatches = false;
    mobileListeners = [];

    mockThree.throwOnRenderer = false;
    mockThree.renderSpy.mockClear();
    mockThree.disposeSpy.mockClear();
    mockThree.setSizeSpy.mockClear();
    mockThree.rendererCount = 0;
    mockThree.createdCanvases.length = 0;
    mockThree.loadedUrls.length = 0;
    mockThree.textureOnLoads.length = 0;

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });

    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        get matches() {
          return query.includes("max-width: 767px") ? mobileMatches : false;
        },
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: (_ev: string, fn: () => void) => {
          if (query.includes("max-width: 767px")) mobileListeners.push(fn);
        },
        removeEventListener: (_ev: string, fn: () => void) => {
          mobileListeners = mobileListeners.filter((l) => l !== fn);
        },
        dispatchEvent: () => false,
      }),
    });

    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
  });

  const runFrame = (advanceMs = 16) => {
    now += advanceMs;
    const batch = [...rafQueue];
    rafQueue = [];
    act(() => {
      for (const item of batch) item.cb(now);
    });
  };

  it("initializes, updates deterministic scroll progression & local mouse ripples, and disposes", () => {
    const canvas = document.createElement("canvas");
    const onTextureLoad = vi.fn();
    const ctrl = createSigLiquidBackground(canvas, undefined, onTextureLoad);
    expect(ctrl).not.toBeNull();
    if (!ctrl) return;

    ctrl.resize(1280, 720);
    expect(mockThree.setSizeSpy).toHaveBeenCalledWith(1280, 720, false);
    expect(mockThree.loadedUrls).toContain("/sigs/sigs-acrylic-marble.webp");

    mockThree.textureOnLoads[0]?.();
    expect(onTextureLoad).toHaveBeenCalledTimes(1);

    ctrl.handlePointerMove(0.25, 0.75);
    ctrl.handlePointerMove(0.65, 0.35);
    const activeAfterMove = ctrl.update({
      timeSec: 1.25,
      scrollProgress: 0.45,
      reducedMotion: false,
    });
    expect(activeAfterMove).toBe(true);
    expect(mockThree.renderSpy).toHaveBeenCalledTimes(1);

    ctrl.handlePointerLeave();
    ctrl.dispose();
    expect(mockThree.disposeSpy).toHaveBeenCalledTimes(1);
  });

  it("mounts the background canvas and mobile static fallback inside Our SIGs", () => {
    const onNavigate = vi.fn();
    const { container } = render(<VanteRibbon onNavigate={onNavigate} />);

    expect(screen.getByRole("heading", { name: "Our SIGs" })).toBeInTheDocument();
    expect(container.querySelector("canvas.vante-bg-canvas")).toBeInTheDocument();
    expect(container.querySelector(".vante-bg-static")).toBeInTheDocument();
    expect(container.querySelector("canvas.vante-canvas")).toBeInTheDocument();

    const stage = container.querySelector(".vante-stage");
    expect(stage).not.toBeNull();
    if (stage) {
      fireEvent.pointerMove(stage, { clientX: 320, clientY: 220, pointerType: "mouse" });
      fireEvent.pointerLeave(stage);
    }
  });

  it("skips liquid WebGL context on mobile, creates and resizes on desktop switch, and disposes on mobile switch", () => {
    mobileMatches = true;
    const { container } = render(<VanteRibbon onNavigate={vi.fn()} />);

    const bgCanvas = container.querySelector("canvas.vante-bg-canvas");
    expect(bgCanvas).toBeInTheDocument();
    // Only the main ribbon WebGLRenderer is created on mobile (no liquid bg renderer)
    expect(mockThree.rendererCount).toBe(1);
    expect(mockThree.createdCanvases).not.toContain(bgCanvas);

    // Switch to desktop -> creates liquid background and resizes it
    mockThree.setSizeSpy.mockClear();
    mobileMatches = false;
    act(() => {
      for (const listener of mobileListeners) listener();
    });
    expect(mockThree.rendererCount).toBe(2);
    expect(mockThree.createdCanvases).toContain(bgCanvas);
    expect(mockThree.setSizeSpy).toHaveBeenCalled();

    // Switch back to mobile -> disposes liquid background
    mockThree.disposeSpy.mockClear();
    mobileMatches = true;
    act(() => {
      for (const listener of mobileListeners) listener();
    });
    expect(mockThree.disposeSpy).toHaveBeenCalledTimes(1);
  });

  it("runs rAF on demand, pauses in hidden tabs, and keeps running while ripples or easing are active", () => {
    const { container } = render(<VanteRibbon onNavigate={vi.fn()} />);

    // Initial mount schedules a frame and settles once idle
    expect(rafQueue).toHaveLength(1);
    runFrame(16);
    expect(rafQueue).toHaveLength(0);

    // Texture load wakes for a frame and settles
    act(() => {
      mockThree.textureOnLoads[0]?.();
    });
    expect(rafQueue).toHaveLength(1);
    runFrame(16);
    expect(rafQueue).toHaveLength(0);

    // Pointer move activates cursor easing and liquid ripples -> keeps running until settled
    const stage = container.querySelector(".vante-stage") as HTMLElement;
    act(() => {
      stage.dispatchEvent(
        new MouseEvent("pointermove", { bubbles: true, clientX: 250, clientY: 180 }),
      );
    });
    expect(rafQueue).toHaveLength(1);
    runFrame(16);
    // Still active while hovering / ripples live
    expect(rafQueue).toHaveLength(1);

    // Hiding the tab pauses rAF immediately
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    // Restoring tab wakes the loop
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(1);

    // Pointer leave lets hover/disturb/ripples decay and eventually settle to 0 queued rAFs
    act(() => {
      stage.dispatchEvent(new MouseEvent("pointerleave", { bubbles: true }));
    });
    for (let i = 0; i < 200 && rafQueue.length > 0; i++) {
      runFrame(50);
    }
    expect(rafQueue).toHaveLength(0);
  });

  it("renders semantic section landmark and HTML SIG card grid fallback when WebGL fails", async () => {
    mockThree.throwOnRenderer = true;
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onNavigate = vi.fn();
    const { container } = render(<VanteRibbon onNavigate={onNavigate} />);

    // Uses <section aria-label="Special Interest Groups"> instead of nested <main>
    expect(container.querySelector("main")).toBeNull();
    expect(screen.getByRole("region", { name: "Special Interest Groups" })).toBeInTheDocument();

    // Fallback card grid renders all 4 SIGs with images, titles, and working navigation buttons
    const aiButton = await screen.findByRole("button", { name: /Explore SIG AI/i });
    expect(screen.getByRole("heading", { level: 2, name: "SIG AI" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Web & App" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "SIG Cyber" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Glitch" })).toBeInTheDocument();
    expect(container.querySelectorAll(".vante-fallback-card img")).toHaveLength(4);

    fireEvent.click(aiButton);
    expect(onNavigate).toHaveBeenCalledWith("sig-ai");

    fireEvent.click(screen.getByRole("button", { name: /Explore SIG Cyber/i }));
    expect(onNavigate).toHaveBeenCalledWith("sig-cyber");

    errorSpy.mockRestore();
  });
});
