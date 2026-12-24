import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CyberLock3D } from "@/components/CyberLock3D";
import { GlitchConsole3D, type ConsoleMotionState } from "@/components/GlitchConsole3D";
import { SigShowcase } from "@/components/SigShowcase";
import { WebPhone3D } from "@/components/WebPhone3D";

const threeMock = vi.hoisted(() => ({
  throwOnRenderer: false,
  renderCalls: [] as Array<{ scene: unknown; camera: unknown }>,
  disposeSpy: vi.fn(),
  rendererCreated: 0,
}));

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement("canvas");
      outputColorSpace = "";
      toneMapping = 0;
      toneMappingExposure = 1;
      setPixelRatio = vi.fn();
      setSize = vi.fn();
      setClearColor = vi.fn();
      render = vi.fn((scene: unknown, camera: unknown) => {
        threeMock.renderCalls.push({ scene, camera });
      });
      dispose = threeMock.disposeSpy;

      constructor() {
        if (threeMock.throwOnRenderer) {
          throw new Error("WebGL unavailable");
        }
        threeMock.rendererCreated += 1;
      }
    },
    PMREMGenerator: class {
      compileEquirectangularShader = vi.fn();
      fromScene = vi.fn(() => ({ texture: {}, dispose: vi.fn() }));
      dispose = vi.fn();
    },
  };
});

function createFake2dContext(): Partial<CanvasRenderingContext2D> {
  const grad = { addColorStop: vi.fn() } as unknown as CanvasGradient;
  return {
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    clearRect: vi.fn(),
    setTransform: vi.fn(),
    measureText: vi.fn(() => ({ width: 40 }) as TextMetrics),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    globalAlpha: 1,
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
  };
}

describe("SigShowcase 3D hero active lifecycle", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;
    threeMock.throwOnRenderer = false;
    threeMock.renderCalls.length = 0;
    threeMock.disposeSpy.mockClear();
    threeMock.rendererCreated = 0;

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => createFake2dContext() as unknown as CanvasRenderingContext2D,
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
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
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

  it.each([
    ["GlitchConsole3D", GlitchConsole3D],
    ["CyberLock3D", CyberLock3D],
    ["WebPhone3D", WebPhone3D],
  ] as const)(
    "%s renders once on mount even when inactive, pauses when inactive or hidden without unmounting, and renders immediately on return",
    (_name, Component) => {
      const motionRef: { current: ConsoleMotionState } = {
        current: { px: 0, py: 0, scrollU: 0, scale: 1 },
      };

      // Mount with active={false}: renders one initial frame and does not spin rAF
      const { rerender, container } = render(<Component motionRef={motionRef} active={false} />);
      expect(threeMock.rendererCreated).toBe(1);
      expect(threeMock.renderCalls).toHaveLength(1);
      expect(rafQueue).toHaveLength(0);
      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Activate -> renders immediately and starts rAF loop
      motionRef.current.scale = 3.2;
      rerender(<Component motionRef={motionRef} active={true} />);
      expect(threeMock.rendererCreated).toBe(1);
      expect(threeMock.renderCalls).toHaveLength(2);
      expect(rafQueue).toHaveLength(1);

      // Next animation frame advances normally
      stepFrame(16);
      expect(threeMock.renderCalls).toHaveLength(3);
      expect(rafQueue).toHaveLength(1);

      // Deactivate (scrolled past) -> stops rAF without disposing or unmounting canvas
      rerender(<Component motionRef={motionRef} active={false} />);
      expect(rafQueue).toHaveLength(0);
      expect(threeMock.disposeSpy).not.toHaveBeenCalled();
      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Return to active with non-zoomed scale -> renders immediately before next rAF
      motionRef.current.scale = 1;
      const rendersBeforeReturn = threeMock.renderCalls.length;
      rerender(<Component motionRef={motionRef} active={true} />);
      expect(threeMock.renderCalls.length).toBe(rendersBeforeReturn + 1);
      expect(rafQueue).toHaveLength(1);

      // Tab hidden -> cancels rAF; tab visible -> renders immediately and resumes
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(rafQueue).toHaveLength(0);

      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      const rendersBeforeShow = threeMock.renderCalls.length;
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(threeMock.renderCalls.length).toBe(rendersBeforeShow + 1);
      expect(rafQueue).toHaveLength(1);
    },
  );

  it("handles WebGLRenderer failure gracefully without throwing", () => {
    threeMock.throwOnRenderer = true;
    const motionRef = { current: { px: 0, py: 0, scrollU: 0, scale: 1 } };
    expect(() => render(<GlitchConsole3D motionRef={motionRef} />)).not.toThrow();
    expect(() => render(<CyberLock3D motionRef={motionRef} />)).not.toThrow();
    expect(() => render(<WebPhone3D motionRef={motionRef} />)).not.toThrow();
  });

  it.each(["sig-glitch", "sig-cyber", "sig-web"] as const)(
    "SigShowcase pauses %s 3D hero when scrolled past intro and resumes on scroll back without unmounting",
    (sigId) => {
      const { container } = render(<SigShowcase id={sigId} onOpen={vi.fn()} />);

      const scroller = container.querySelector(".sv") as HTMLDivElement;
      const stageTrack = container.querySelector(".sv-stage-track") as HTMLElement;
      expect(scroller).toBeTruthy();
      expect(stageTrack).toBeTruthy();

      Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 800 });
      Object.defineProperty(scroller, "scrollHeight", { configurable: true, value: 4800 });
      Object.defineProperty(stageTrack, "offsetHeight", { configurable: true, value: 2800 });

      expect(threeMock.rendererCreated).toBe(1);
      expect(threeMock.renderCalls.length).toBeGreaterThanOrEqual(1);

      // Scroll well past intro (s > 0.32 -> introFade === 0 -> introVisible === false)
      scroller.scrollTop = 1200;
      fireEvent.scroll(scroller);
      for (let i = 0; i < 120 && rafQueue.length > 0; i++) {
        stepFrame(16);
      }

      // Both SigShowcase and the 3D hero should now be idle (0 queued rAFs), canvas still mounted
      expect(rafQueue).toHaveLength(0);
      expect(threeMock.disposeSpy).not.toHaveBeenCalled();
      expect(container.querySelector(".sv-prism-wrap canvas")).toBeInTheDocument();

      // Scroll back to top -> resumes 3D hero immediately without recreating WebGLRenderer
      const rendersBeforeReturn = threeMock.renderCalls.length;
      scroller.scrollTop = 0;
      fireEvent.scroll(scroller);
      for (let i = 0; i < 60; i++) {
        stepFrame(16);
      }
      expect(threeMock.rendererCreated).toBe(1);
      expect(threeMock.renderCalls.length).toBeGreaterThan(rendersBeforeReturn);
    },
  );
});
