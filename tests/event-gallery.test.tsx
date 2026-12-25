import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventGallery, type GalleryEvent } from "@/components/EventGallery";

const threeMockState = vi.hoisted(() => ({
  throwOnRenderer: false,
  throwOnSetPixelRatio: false,
  renderSpy: vi.fn(),
  disposeSpy: vi.fn(),
  setSizeSpy: vi.fn(),
  compile: () => Promise.resolve() as Promise<unknown>,
  textureCallbacks: [] as Array<{
    url: string;
    onLoad?: (() => void) | undefined;
    onError?: (() => void) | undefined;
  }>,
}));

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement("canvas");
      capabilities = { getMaxAnisotropy: () => 4 };
      setPixelRatio = vi.fn(() => {
        if (threeMockState.throwOnSetPixelRatio) {
          throw new Error("Context lost during setup");
        }
      });
      setSize = threeMockState.setSizeSpy;
      compileAsync = () => threeMockState.compile();
      render = threeMockState.renderSpy;
      dispose = threeMockState.disposeSpy;
      outputColorSpace = "";
      toneMapping = 0;

      constructor() {
        if (threeMockState.throwOnRenderer) {
          throw new Error("WebGL context creation failed");
        }
      }
    },
    TextureLoader: class {
      load = vi.fn(
        (url: string, onLoad?: () => void, _onProgress?: unknown, onError?: () => void) => {
          threeMockState.textureCallbacks.push({ url, onLoad, onError });
          return { colorSpace: "", anisotropy: 1, dispose: vi.fn() };
        },
      );
    },
  };
});

const SAMPLE_EVENTS: GalleryEvent[] = [
  {
    title: "HackNight",
    type: "Hackathon",
    year: "2025",
    date: "12 Oct 2025",
    format: "24h Sprint",
    audience: "All Students",
    text: "Overnight build marathon.",
    tags: ["hackathon"],
    image: "/events/hacknight.webp",
    aspect: 1.5,
  },
  {
    title: "CTF Open",
    type: "Security",
    year: "2025",
    date: "20 Nov 2025",
    format: "Jeopardy CTF",
    audience: "Beginners & Pros",
    text: "Capture the flag tournament.",
    tags: ["ctf"],
  },
];

describe("EventGallery WebGL fallback", () => {
  beforeEach(() => {
    threeMockState.throwOnRenderer = false;
    threeMockState.throwOnSetPixelRatio = false;
    threeMockState.renderSpy.mockClear();
    threeMockState.disposeSpy.mockClear();
    threeMockState.setSizeSpy.mockClear();
    threeMockState.textureCallbacks.length = 0;
    threeMockState.compile = () => Promise.resolve();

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
  });

  it("falls back to list view, removes veil, and hides gallery controls when WebGLRenderer throws", async () => {
    threeMockState.throwOnRenderer = true;
    const { container } = render(<EventGallery events={SAMPLE_EVENTS} />);
    const root = container.firstElementChild as HTMLElement;

    await waitFor(() => {
      expect(root.getAttribute("data-view")).toBe("list");
      expect(root.hasAttribute("data-ready")).toBe(true);
    });

    // Gallery/List toggle and back-to-gallery controls are hidden so users cannot return to a dead canvas
    expect(screen.queryByRole("group", { name: "View" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Back to the gallery/i })).not.toBeInTheDocument();

    // Users can still open an event detail page and return to the list without seeing "View on the wall"
    const listSection = container.querySelector(".eg-list") as HTMLElement;
    const eventButton = listSection.querySelector("button.eg-card") as HTMLButtonElement;
    expect(eventButton).toBeTruthy();
    fireEvent.click(eventButton);

    expect(root.getAttribute("data-view")).toBe("page");
    expect(screen.queryByRole("button", { name: /View on the wall/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "View" })).not.toBeInTheDocument();

    const backBtn = screen.getByRole("button", { name: /Back to all events/i });
    fireEvent.click(backBtn);
    expect(root.getAttribute("data-view")).toBe("list");
  });

  it("cleans up a partially initialized renderer when async setup throws", async () => {
    threeMockState.throwOnSetPixelRatio = true;
    const { container } = render(<EventGallery events={SAMPLE_EVENTS} />);
    const root = container.firstElementChild as HTMLElement;

    await waitFor(() => {
      expect(root.getAttribute("data-view")).toBe("list");
      expect(root.hasAttribute("data-ready")).toBe(true);
    });

    expect(threeMockState.disposeSpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".eg-stage canvas")).toBeNull();
  });

  it.each([
    ["phone", 390, 844, true],
    ["desktop", 1600, 800, false],
  ])("lays out for a %s before the 3D scene has loaded", (_, width, height, small) => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(height);
    const { container } = render(<EventGallery events={SAMPLE_EVENTS} />);
    const root = container.firstElementChild as HTMLElement;

    expect(root.hasAttribute("data-sized")).toBe(true);
    expect(root.hasAttribute("data-small")).toBe(small);
  });

  it.each([
    ["finish", (done: () => void, _fail: () => void) => done()],
    ["fail", (_done: () => void, fail: () => void) => fail()],
  ])("draws nothing until the shaders %s compiling", async (_, settle) => {
    let done = () => {};
    let fail = () => {};
    const compiling = new Promise<void>((resolve, reject) => {
      done = resolve;
      fail = () => reject(new Error("context lost"));
    });
    threeMockState.compile = () => compiling;
    const { container } = render(<EventGallery events={SAMPLE_EVENTS} />);
    const root = container.firstElementChild as HTMLElement;
    await waitFor(() => expect(threeMockState.textureCallbacks).toHaveLength(1));

    // The photo arriving first must not start the gallery on unbuilt shaders.
    act(() => threeMockState.textureCallbacks[0]?.onLoad?.());
    await new Promise((r) => setTimeout(r, 50));
    expect(threeMockState.renderSpy).not.toHaveBeenCalled();
    expect(root.hasAttribute("data-ready")).toBe(false);

    await act(async () => settle(done, fail));
    await waitFor(() => expect(root.hasAttribute("data-ready")).toBe(true));
    await waitFor(() => expect(threeMockState.renderSpy).toHaveBeenCalled());
  });

  it("stays in gallery view and keeps gallery controls when WebGL initializes normally", async () => {
    const { container } = render(<EventGallery events={SAMPLE_EVENTS} />);
    const root = container.firstElementChild as HTMLElement;

    await waitFor(() => {
      expect(threeMockState.textureCallbacks).toHaveLength(1);
    });

    act(() => {
      threeMockState.textureCallbacks[0]?.onLoad?.();
    });

    await waitFor(() => {
      expect(root.hasAttribute("data-ready")).toBe(true);
    });

    expect(root.getAttribute("data-view")).toBe("gallery");
    expect(screen.getAllByRole("group", { name: "View" }).length).toBeGreaterThan(0);

    // Switch to list then open an event detail page: "View on the wall" is available
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(root.getAttribute("data-view")).toBe("list");
    const listSection = container.querySelector(".eg-list") as HTMLElement;
    fireEvent.click(listSection.querySelector("button.eg-card") as HTMLButtonElement);
    expect(root.getAttribute("data-view")).toBe("page");
    expect(screen.getByRole("button", { name: /View on the wall/i })).toBeInTheDocument();
  });
});

describe("EventGallery demand-driven render loop", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;
  let roCallback: ResizeObserverCallback | null = null;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;
    roCallback = null;
    threeMockState.throwOnRenderer = false;
    threeMockState.throwOnSetPixelRatio = false;
    threeMockState.renderSpy.mockClear();
    threeMockState.disposeSpy.mockClear();
    threeMockState.setSizeSpy.mockClear();
    threeMockState.textureCallbacks.length = 0;
    threeMockState.compile = () => Promise.resolve();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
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
        constructor(cb: ResizeObserverCallback) {
          roCallback = cb;
        }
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

  const stepFrame = (advanceMs: number) => {
    now += advanceMs;
    const batch = [...rafQueue];
    rafQueue = [];
    act(() => {
      for (const item of batch) item.cb(now);
    });
  };

  it("settles after intro glide and wakes on texture load, resize, wheel, drag, and step", async () => {
    const events: GalleryEvent[] = [
      ...SAMPLE_EVENTS,
      {
        title: "AI Summit",
        type: "Conference",
        year: "2026",
        date: "14 Feb 2026",
        format: "Talks",
        audience: "All",
        text: "Applied AI sessions.",
        tags: ["ai"],
        image: "/events/ai-summit.webp",
      },
    ];
    const { container } = render(<EventGallery events={events} />);

    await waitFor(() => {
      expect(threeMockState.textureCallbacks).toHaveLength(2);
    });

    // Initial render settles while waiting for textures
    stepFrame(16);
    expect(rafQueue).toHaveLength(0);

    // First texture load wakes loop to render the loaded texture, then settles
    const rendersBeforeTex1 = threeMockState.renderSpy.mock.calls.length;
    act(() => {
      threeMockState.textureCallbacks[0]?.onLoad?.();
    });
    expect(rafQueue).toHaveLength(1);
    stepFrame(16);
    expect(threeMockState.renderSpy.mock.calls.length).toBeGreaterThan(rendersBeforeTex1);
    expect(rafQueue).toHaveLength(0);

    // Second texture load triggers start() intro glide (1400ms)
    act(() => {
      threeMockState.textureCallbacks[1]?.onLoad?.();
    });
    expect(rafQueue).toHaveLength(1);

    // Mid-glide keeps scheduling frames
    stepFrame(500);
    expect(rafQueue).toHaveLength(1);

    // Complete intro glide -> settles and stops rAF
    stepFrame(1000);
    expect(rafQueue).toHaveLength(0);

    // Resize wakes for a frame and settles
    const rendersBeforeResize = threeMockState.renderSpy.mock.calls.length;
    act(() => {
      roCallback?.(
        [
          {
            contentRect: { width: 1200, height: 800 },
          } as ResizeObserverEntry,
        ],
        {} as ResizeObserver,
      );
    });
    expect(rafQueue).toHaveLength(1);
    stepFrame(16);
    expect(threeMockState.renderSpy.mock.calls.length).toBeGreaterThan(rendersBeforeResize);
    expect(rafQueue).toHaveLength(0);

    // Wheel wakes and eventually settles
    const stage = container.querySelector(".eg-stage") as HTMLElement;
    fireEvent.wheel(stage, { deltaY: 120 });
    expect(rafQueue).toHaveLength(1);
    for (let i = 0; i < 400 && rafQueue.length > 0; i++) {
      stepFrame(50);
    }
    expect(rafQueue).toHaveLength(0);

    // Step button wakes and settles
    fireEvent.click(screen.getByRole("button", { name: "Next event" }));
    expect(rafQueue).toHaveLength(1);
    for (let i = 0; i < 400 && rafQueue.length > 0; i++) {
      stepFrame(50);
    }
    expect(rafQueue).toHaveLength(0);

    // Drag wakes and settles
    act(() => {
      stage.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true, clientX: 200, clientY: 200 }),
      );
      window.dispatchEvent(
        new MouseEvent("pointermove", { bubbles: true, clientX: 260, clientY: 200 }),
      );
      window.dispatchEvent(
        new MouseEvent("pointerup", { bubbles: true, clientX: 260, clientY: 200 }),
      );
    });
    expect(rafQueue).toHaveLength(1);
    for (let i = 0; i < 400 && rafQueue.length > 0; i++) {
      stepFrame(50);
    }
    expect(rafQueue).toHaveLength(0);
  });

  it("pauses when view switches away or document becomes hidden, and offsets glide time on resume", async () => {
    render(<EventGallery events={SAMPLE_EVENTS} />);

    await waitFor(() => {
      expect(threeMockState.textureCallbacks).toHaveLength(1);
    });

    // Trigger start() intro glide (dur = 1400ms) at now = 100
    now = 100;
    act(() => {
      threeMockState.textureCallbacks[0]?.onLoad?.();
    });
    expect(rafQueue).toHaveLength(1);

    // Run 300ms into glide (now = 400 -> 300/1400 done)
    stepFrame(300);
    expect(rafQueue).toHaveLength(1);

    // Hide tab -> cancels rAF immediately
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    // Wait 5000ms while hidden, then become visible again
    now += 5000;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(1);

    // Advancing 100ms should STILL be mid-glide (400/1400), proving glide.t0 was offset
    stepFrame(100);
    expect(rafQueue).toHaveLength(1);

    // Pause by switching to List view -> cancels rAF
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(rafQueue).toHaveLength(0);

    // Wait 3000ms in list view, then return to gallery -> resumes glide cleanly
    now += 3000;
    fireEvent.click(screen.getAllByRole("button", { name: "Gallery" })[0]!);
    expect(rafQueue).toHaveLength(1);

    // Still mid-glide after 100ms
    stepFrame(100);
    expect(rafQueue).toHaveLength(1);

    // Finishes remaining ~900ms and settles
    stepFrame(1200);
    expect(rafQueue).toHaveLength(0);
  });
});
