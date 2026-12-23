import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSigLiquidBackground } from "@/components/sigLiquidBackground";
import { VanteRibbon } from "@/components/VanteRibbon";

const renderSpy = vi.fn();
const disposeSpy = vi.fn();
const setSizeSpy = vi.fn();

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement("canvas");
      capabilities = { getMaxAnisotropy: () => 1 };
      setPixelRatio = vi.fn();
      setSize = setSizeSpy;
      setClearColor = vi.fn();
      render = renderSpy;
      dispose = disposeSpy;
      outputColorSpace = "";
    },
    TextureLoader: class {
      load = vi.fn((_url: string, onLoad?: () => void) => {
        if (onLoad) queueMicrotask(onLoad);
        return { colorSpace: "", anisotropy: 1, dispose: vi.fn() };
      });
    },
  };
});

describe("SIG liquid-marble background", () => {
  beforeEach(() => {
    renderSpy.mockClear();
    disposeSpy.mockClear();
    setSizeSpy.mockClear();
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
  });

  it("initializes, updates deterministic scroll progression & local mouse ripples, and disposes", () => {
    const canvas = document.createElement("canvas");
    const ctrl = createSigLiquidBackground(canvas);
    expect(ctrl).not.toBeNull();
    if (!ctrl) return;

    ctrl.resize(1280, 720);
    expect(setSizeSpy).toHaveBeenCalledWith(1280, 720, false);

    ctrl.handlePointerMove(0.25, 0.75);
    ctrl.handlePointerMove(0.65, 0.35);
    ctrl.update({
      timeSec: 1.25,
      scrollProgress: 0.45,
      reducedMotion: false,
    });
    expect(renderSpy).toHaveBeenCalledTimes(1);

    ctrl.handlePointerLeave();
    ctrl.dispose();
    expect(disposeSpy).toHaveBeenCalledTimes(1);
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
});
