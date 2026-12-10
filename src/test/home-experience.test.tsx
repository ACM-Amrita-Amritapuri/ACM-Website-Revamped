import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeExperience } from "@/components/HomeExperience";

const TUNNEL_PHOTOS = ["/team/anashwara.webp", "/team/sanjay.webp", "/team/vasu.webp"];

const STATS = [
  ["08", "Hackathon awards"],
  ["100+", "Projects shipped"],
  ["26", "Events hosted"],
  ["08", "Research papers"],
] as const;

const GOALS = [
  ["Vision", "Vision statement"],
  ["Mission", "Mission statement"],
  ["Values", "Values statement"],
] as const;

const HIGHLIGHTS = [
  ["National stage", "Adversary CTF winners at c0c0n", "SIG Cyber · 2023"],
  ["Competitive coding", "ICPC Asia-West regional finalists", "Team ACM Amritapuri"],
  ["Innovation", "Two teams awarded at Smart India Hackathon", "Student Projects · 2022"],
] as const;

describe("HomeExperience compressing 3D tunnel & bidirectional scroll", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;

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
  });

  const advanceFrames = (count: number, stepMs = 40) => {
    for (let i = 0; i < count; i++) {
      now += stepMs;
      const batch = [...rafQueue];
      rafQueue = [];
      act(() => {
        for (const item of batch) item.cb(now);
      });
    }
  };

  it("retains the 3D tunnel, compresses tunnel + logo smoothly on scroll down, reveals cards, and reverses on scroll up", () => {
    const onNavigate = vi.fn();
    const { container, unmount } = render(
      <div className="overflow-y-auto" style={{ height: 800 }}>
        <HomeExperience
          tunnelPhotos={TUNNEL_PHOTOS}
          stats={STATS}
          goals={GOALS}
          highlights={HIGHLIGHTS}
          onNavigate={onNavigate}
        />
      </div>,
    );

    const scroller = container.firstElementChild as HTMLElement;
    const runway = screen.getByLabelText("ACM Amritapuri tunnel showcase");
    const frame = container.querySelector("[data-tunnel-frame]") as HTMLElement;
    const scene = container.querySelector("[data-tunnel-scene]") as HTMLElement;
    const sticky = frame.parentElement as HTMLElement;

    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 1280 });
    Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 800 });
    Object.defineProperty(sticky, "clientWidth", { configurable: true, value: 1280 });
    Object.defineProperty(sticky, "clientHeight", { configurable: true, value: 800 });
    Object.defineProperty(sticky, "offsetHeight", { configurable: true, value: 800 });
    Object.defineProperty(runway, "offsetHeight", { configurable: true, value: 2000 });

    let runwayTop = 0;
    vi.spyOn(scroller, "getBoundingClientRect").mockImplementation(() => ({
      top: 0,
      left: 0,
      width: 1280,
      height: 800,
      right: 1280,
      bottom: 800,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }));
    vi.spyOn(runway, "getBoundingClientRect").mockImplementation(() => ({
      top: runwayTop,
      left: 0,
      width: 1280,
      height: 2000,
      right: 1280,
      bottom: runwayTop + 2000,
      x: 0,
      y: runwayTop,
      toJSON: () => ({}),
    }));

    // Initial state: full-width tunnel with 70 tunnel cards (7 rings x 10) and compact centered ACM logo
    fireEvent(window, new Event("resize"));
    advanceFrames(15);
    expect(container.querySelectorAll(".tunnel-ring")).toHaveLength(7);
    expect(screen.getByRole("img", { name: "ACM Student Chapter logo" })).toHaveAttribute(
      "src",
      "/team/acm-blue-white.png",
    );
    expect(parseFloat(frame.style.width)).toBe(1280);
    expect(parseFloat(frame.style.borderRadius)).toBe(0);
    expect(scene.style.transform).toContain("scale(1.0000)");

    // Scroll down to compressed state (travel = 1200 -> runwayTop = -1080 -> progress = 0.9)
    runwayTop = -1080;
    fireEvent.scroll(scroller);
    advanceFrames(30);

    const compressedWidth = parseFloat(frame.style.width);
    const compressedRadius = parseFloat(frame.style.borderRadius);
    const scaleMatch = /scale\(([\d.]+)\)/.exec(scene.style.transform);
    const compressedScale = scaleMatch ? Number(scaleMatch[1]) : 1;

    expect(compressedWidth).toBeLessThan(650);
    expect(compressedRadius).toBeGreaterThan(20);
    expect(compressedScale).toBeLessThan(0.75);

    // Surrounding STATS cards are visible around the compressed frame
    for (const [n, label] of STATS) {
      expect(screen.getAllByText(n).length).toBeGreaterThan(0);
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }

    // Scroll back up to top: tunnel & logo smoothly restore to full-screen hero
    runwayTop = 0;
    fireEvent.scroll(scroller);
    advanceFrames(35);

    expect(parseFloat(frame.style.width)).toBeGreaterThan(1270);
    expect(parseFloat(frame.style.borderRadius)).toBeLessThan(0.5);
    const restoredMatch = /scale\(([\d.]+)\)/.exec(scene.style.transform);
    expect(restoredMatch ? Number(restoredMatch[1]) : 0).toBeGreaterThan(0.99);

    // Navigation buttons work cleanly
    fireEvent.click(screen.getByRole("button", { name: "Meet the team" }));
    expect(onNavigate).toHaveBeenCalledWith("team");

    unmount();
    expect(rafQueue).toHaveLength(0);
  });
});
