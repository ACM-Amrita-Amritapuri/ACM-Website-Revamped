import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AlumniCinematicGallery,
  type AlumniGalleryPerson,
} from "@/components/AlumniCinematicGallery";

const SAMPLE_PEOPLE: AlumniGalleryPerson[] = [
  { name: "Alice", role: "Chair", photo: "/team/vasu.webp" },
  { name: "Bob", role: "Vice Chair", photo: "/team/johan.webp" },
  { name: "Charlie", role: "Secretary", photo: "/team/keerthana.webp" },
];

describe("AlumniCinematicGallery visibility pause and reduced motion", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;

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
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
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

  const advanceTo = (ms: number) => {
    now = ms;
    const batch = [...rafQueue];
    rafQueue = [];
    act(() => {
      for (const item of batch) item.cb(now);
    });
  };

  it("pauses rAF when tab is hidden and shifts start/reveal timestamps by hidden duration", () => {
    render(<AlumniCinematicGallery year="2025-26" people={SAMPLE_PEOPLE} onBack={vi.fn()} />);

    // At t = 400ms, Alice (index 0) is still being revealed
    advanceTo(400);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(rafQueue).toHaveLength(1);

    // Tab becomes hidden at t = 400ms -> rAF stops
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    // 10 seconds pass while tab is hidden (without shifting, reveal would have jumped to complete!)
    now = 10400;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(1);

    // At t = 10600ms (600ms of visible time total), Alice should still be revealing
    advanceTo(10600);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.queryByText(/Cohort 2025-26 complete/)).not.toBeInTheDocument();

    // At t = 11100ms (1100ms visible time), Bob is revealed
    advanceTo(11100);
    expect(screen.getByText("Bob")).toBeInTheDocument();

    // At t = 13200ms (3200ms visible time), cohort completes
    advanceTo(13200);
    expect(screen.getByText("Cohort 2025-26 complete (3 alumni)")).toBeInTheDocument();
  });

  it("advances reveal without rAF loop under prefers-reduced-motion and updates hover/spotlight on demand", () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });

    render(<AlumniCinematicGallery year="2025-26" people={SAMPLE_PEOPLE} onBack={vi.fn()} />);

    // No continuous rAF scheduled under reduced motion
    expect(rafQueue).toHaveLength(0);
    expect(screen.getByText("Alice")).toBeInTheDocument();

    // Steps through all 3 alumni on timer without rAF and reaches showcase cleanly
    act(() => {
      now = 1000;
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(rafQueue).toHaveLength(0);

    act(() => {
      now = 2000;
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("Charlie")).toBeInTheDocument();

    act(() => {
      now = 3000;
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("Cohort 2025-26 complete (3 alumni)")).toBeInTheDocument();
    expect(rafQueue).toHaveLength(0);

    const gallery = screen.getByRole("region", { name: "2025-26 Alumni 3D Gallery" });
    expect(gallery.getAttribute("data-gallery-stage")).toBe("showcase");

    // Hovering a card updates its scale on demand with 0 rAF calls
    const cards = screen.getAllByRole("button", { name: /Alice|Bob|Charlie/ });
    expect(cards).toHaveLength(3);
    fireEvent.mouseEnter(cards[0]!);
    expect(cards[0]!.style.transform).toContain("scale(1.1");
    expect(rafQueue).toHaveLength(0);

    // Clicking opens spotlight cleanly
    fireEvent.click(cards[1]!);
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(rafQueue).toHaveLength(0);
  });
});
