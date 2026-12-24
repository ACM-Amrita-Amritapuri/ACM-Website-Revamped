import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventGallery, type GalleryEvent } from "@/components/EventGallery";

const threeMockState = vi.hoisted(() => ({
  throwOnRenderer: false,
  throwOnSetPixelRatio: false,
  renderSpy: vi.fn(),
  disposeSpy: vi.fn(),
  setSizeSpy: vi.fn(),
  textureCallbacks: [] as Array<{ url: string; onLoad?: () => void; onError?: () => void }>,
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
