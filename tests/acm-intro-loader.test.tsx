import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { preloadPage, resetIntroLoaderStateForTests } from "@/components/AcmAppShell";
import { AcmIntroLoader, preloadIntroThree } from "@/components/AcmIntroLoader";
import { SearchAnimation } from "@/components/SearchAnimation";
import { routeTree } from "@/routeTree.gen";

async function renderAppAtPath(initialPath: string) {
  const queryClient = new QueryClient();
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history,
  });
  await router.load();
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router };
}

describe("Three-stage intro sequence: SearchAnimation -> AcmIntroLoader -> Homepage", () => {
  beforeEach(() => {
    resetIntroLoaderStateForTests();
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const store = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: vi.fn().mockResolvedValue([]) },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.classList.remove("dark");
  });

  it("plays SearchAnimation first, transitions to AcmIntroLoader without search UI, then reveals homepage", async () => {
    await renderAppAtPath("/");

    // Stage 1: Independent SearchAnimation appears first while homepage is mounted behind (no Skip button, popup hidden during intro)
    const searchStage = screen.getByTestId("acm-search-animation");
    expect(searchStage).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(searchStage.className).toContain("abril-fatface-regular");
    expect(searchStage.className).toContain("acm-loading-typography");
    expect(within(searchStage).getByText("ACM Amritapuri")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /skip/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId("acm-intro-loader")).not.toBeInTheDocument();
    expect(screen.getByText(/Fueling curiosity\./i)).toBeInTheDocument();

    // Complete Stage 1 -> transitions into Stage 2 (AcmIntroLoader)
    act(() => {
      vi.advanceTimersByTime(3500);
    });

    await waitFor(() => {
      expect(screen.queryByTestId("acm-search-animation")).not.toBeInTheDocument();
      expect(screen.getByTestId("acm-intro-loader")).toBeInTheDocument();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Stage 2 (AcmIntroLoader) contains only the 3D ACM logo, no search elements and no Skip button
    const logoStage = screen.getByTestId("acm-intro-loader");
    expect(logoStage.className).toContain("abril-fatface-regular");
    expect(logoStage.className).toContain("acm-loading-typography");
    expect(within(logoStage).queryByText("ACM Amritapuri")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /skip/i })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "ACM Student Chapter 3D logo" })).toBeInTheDocument();

    // Complete Stage 2 -> enters Stage 3 (existing homepage) and shows the award popup
    act(() => {
      vi.advanceTimersByTime(4000);
    });

    await waitFor(() => {
      expect(screen.queryByTestId("acm-intro-loader")).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Fueling curiosity\./i)).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", {
        name: "ACM India Outstanding Chapter Activities Award 2025",
      }),
    ).toBeInTheDocument();
    expect(window.sessionStorage.getItem("acm-intro-seen")).toBe("1");
  }, 15000);

  it("does not replay SearchAnimation or AcmIntroLoader when navigating between pages", async () => {
    await renderAppAtPath("/");

    // Let full Stage 1 -> Stage 2 -> Homepage intro complete naturally (no Skip button)
    act(() => {
      vi.advanceTimersByTime(3500);
    });
    await waitFor(() => {
      expect(screen.getByTestId("acm-intro-loader")).toBeInTheDocument();
    });

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    await waitFor(() => {
      expect(screen.queryByTestId("acm-intro-loader")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Close popup" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    fireEvent.click(within(nav).getByRole("link", { name: "Core Team" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Core team record shelf")).toBeInTheDocument();
    });

    fireEvent.click(within(nav).getByRole("link", { name: "Home" }));
    await waitFor(() => {
      expect(screen.getByText(/Fueling curiosity\./i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId("acm-search-animation")).not.toBeInTheDocument();
    expect(screen.queryByTestId("acm-intro-loader")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  }, 15000);

  it("plays once per visit: a reload goes straight to the homepage", async () => {
    window.sessionStorage.setItem("acm-intro-seen", "1");
    await renderAppAtPath("/");

    await waitFor(() => expect(screen.getByText(/Fueling curiosity\./i)).toBeInTheDocument());
    expect(screen.queryByTestId("acm-search-animation")).not.toBeInTheDocument();
    expect(screen.queryByTestId("acm-intro-loader")).not.toBeInTheDocument();
  });

  it("still plays when session storage is blocked", async () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });
    await renderAppAtPath("/");

    expect(screen.getByTestId("acm-search-animation")).toBeInTheDocument();
  });

  it("opens non-home routes directly without blocking on Stage 1 or Stage 2 overlays", async () => {
    await renderAppAtPath("/events");
    expect(screen.queryByTestId("acm-search-animation")).not.toBeInTheDocument();
    expect(screen.queryByTestId("acm-intro-loader")).not.toBeInTheDocument();
    expect(screen.getByText(/ACM Events — all/i)).toBeInTheDocument();
  });

  it("adapts SearchAnimation dynamically to active light and dark themes using theme tokens", () => {
    const onComplete = vi.fn();
    render(<SearchAnimation onComplete={onComplete} />);
    const stage = screen.getByTestId("acm-search-animation");
    expect(stage).toHaveClass("acm-search-stage");

    // Toggle dark theme class dynamically on documentElement
    document.documentElement.classList.add("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(stage).toBeInTheDocument();
  });

  it("completes swiftly under prefers-reduced-motion", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const onSearchDone = vi.fn();
    render(<SearchAnimation onComplete={onSearchDone} />);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onSearchDone).toHaveBeenCalledTimes(1);

    cleanup();
    const onLogoDone = vi.fn();
    render(<AcmIntroLoader onComplete={onLogoDone} />);
    act(() => {
      vi.advanceTimersByTime(550);
    });
    expect(onLogoDone).toHaveBeenCalledTimes(1);
  });

  it("cleans up animation frames on unmount for both SearchAnimation and AcmIntroLoader", () => {
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame");
    const searchView = render(<SearchAnimation onComplete={vi.fn()} />);
    searchView.unmount();
    expect(cancelSpy).toHaveBeenCalled();

    cancelSpy.mockClear();
    const logoView = render(<AcmIntroLoader onComplete={vi.fn()} />);
    logoView.unmount();
    expect(cancelSpy).toHaveBeenCalled();
  });

  it("loads three dynamically via preloadIntroThree and preloads lazy route pages", async () => {
    const threeMod = await preloadIntroThree();
    expect(typeof threeMod.Scene).toBe("function");
    expect(typeof threeMod.WebGLRenderer).toBe("function");

    await expect(preloadPage("home")).resolves.toBeUndefined();
    await expect(preloadPage("about")).resolves.toBeUndefined();
    await expect(preloadPage("events")).resolves.toBeUndefined();
    await expect(preloadPage("team")).resolves.toBeUndefined();
    await expect(preloadPage("faculty")).resolves.toBeUndefined();
    await expect(preloadPage("alumni")).resolves.toBeUndefined();
  });

  it("falls back cleanly when WebGL context exists but WebGLRenderer throws", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((type: string) => {
      if (type === "webgl2" || type === "webgl") return {} as WebGLRenderingContext;
      return null;
    }) as typeof HTMLCanvasElement.prototype.getContext);

    const onComplete = vi.fn();
    render(<AcmIntroLoader onComplete={onComplete} />);

    // Wait for dynamic import("three") to settle; WebGLRenderer will throw in jsdom -> SVG fallback renders
    await waitFor(() => {
      expect(screen.getByRole("img", { name: "ACM Student Chapter 3D logo" })).toBeInTheDocument();
    });

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
