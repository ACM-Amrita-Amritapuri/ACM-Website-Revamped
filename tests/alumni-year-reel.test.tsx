import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AlumniYearReel, type AlumniYearCardData } from "@/components/AlumniYearReel";

const COHORTS: AlumniYearCardData[] = [
  {
    year: "2025-26",
    count: 11,
    photos: [
      "/team/vasu.webp",
      "/team/johan.webp",
      "/team/abhinav2.webp",
      "/team/ananthan.webp",
      "/team/keerthana.webp",
      "/team/advyth1.webp",
      "/team/vasihnav2.webp",
      "/team/shyam.webp",
      "/team/abhinavglitch.webp",
      "/team/aditi.webp",
      "/team/alumni-2025-26.jpg",
    ],
    photoPositions: ["50% 48%", ...Array(9).fill(undefined), "50% 12%"],
    photoScales: [0.88, ...Array(9).fill(undefined), 1.04],
    eraLabel: "Era IV",
  },
  {
    year: "2024-25",
    count: 7,
    photos: [
      "/team/akhil.webp",
      "/team/hari-blow.webp",
      "/team/gps-2.webp",
      "/team/ajan.webp",
      "/team/lokesh.webp",
      "/team/surya.webp",
      "/team/navneeth.webp",
    ],
    eraLabel: "Era III",
  },
  {
    year: "2023-24",
    count: 10,
    photos: [
      "/team/adithya.webp",
      "/team/akarsh2.webp",
      "/team/aadithyanraju.webp",
      "/team/dhruvrk.webp",
      "/team/krishna.webp",
      "/team/maanav.webp",
      "/team/kisore.webp",
      "/team/athul.webp",
      "/team/gautham.webp",
      "/team/ashwinsabu.webp",
    ],
    eraLabel: "Era II",
  },
  {
    year: "2022-23",
    count: 5,
    photos: [
      "/team/neeraja.webp",
      "/team/aby.webp",
      "/team/sudhin.webp",
      "/team/akhil-s-kumar.webp",
      "/team/vipin.webp",
    ],
    eraLabel: "Era I",
  },
];

function extractTranslateX(transform: string): number {
  const match = /translate3d\((-?[\d.]+)px,/.exec(transform);
  return match ? Number(match[1]) : NaN;
}

describe("AlumniYearReel", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;
  let cancelSpy: ReturnType<typeof vi.spyOn>;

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
    cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const advanceFrames = (stepMs: number, count: number) => {
    for (let i = 0; i < count; i++) {
      now += stepMs;
      const batch = [...rafQueue];
      rafQueue = [];
      act(() => {
        for (const item of batch) item.cb(now);
      });
    }
  };

  it("renders all four landscape year cards immediately with each cohort's full member collage", () => {
    const onSelectYear = vi.fn();
    render(<AlumniYearReel cohorts={COHORTS} onSelectYear={onSelectYear} />);

    const region = screen.getByRole("region", { name: "ACM Alumni Cohorts" });
    expect(region.className).toContain("abril-fatface-regular");
    expect(region.className).toContain("acm-alumni-typography");
    expect(region.className).not.toContain("acm-alumni-light");
    expect(region.className).toContain("from-background");
    expect(region.className).not.toContain("bg-black");
    expect(region.querySelector("[data-cosmic-atmosphere]")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /A Living Legacy of Builders & Mentors/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Across research labs and engineering teams/i),
    ).not.toBeInTheDocument();

    const companiesContainer = region.querySelector("[data-alumni-companies]") as HTMLElement;
    expect(companiesContainer).toBeInTheDocument();
    expect(companiesContainer.className).toContain("bg-[#050b18]");
    expect(companiesContainer.className).toContain("border");
    expect(companiesContainer.className).toContain("rounded-xl");
    const rows = companiesContainer.querySelectorAll("[data-company-row]");
    expect(rows).toHaveLength(3);
    const companyLogos = companiesContainer.querySelectorAll("[data-company-logo] img");
    expect(companyLogos).toHaveLength(16);
    for (const img of Array.from(companyLogos)) {
      expect(img.getAttribute("src")).toMatch(/^\/alumni-logos\/.+\.webp$/);
    }

    for (const cohort of COHORTS) {
      const button = screen.getByRole("button", { name: cohort.year });
      expect(button).toBeInTheDocument();
      expect(screen.queryByText(`${cohort.count} alumni`)).not.toBeInTheDocument();
      if (cohort.eraLabel) {
        expect(screen.queryByText(cohort.eraLabel)).not.toBeInTheDocument();
      }

      const slot = button.parentElement!;
      const width = parseFloat(slot.style.width);
      const height = parseFloat(slot.style.height);
      expect(width).toBeGreaterThan(height);

      const imgs = Array.from(button.querySelectorAll("img"));
      expect(imgs).toHaveLength(cohort.photos.length);
      expect(imgs.map((el) => el.getAttribute("src"))).toEqual(cohort.photos);
      expect(button.querySelector("[data-alumni-year-backdrop]")).toBeNull();
      if (cohort.year === "2025-26") {
        expect(imgs).toHaveLength(11);
        expect(imgs[0]?.style.objectPosition).toBe("50% 48%");
        expect(imgs[0]?.style.transform).toBe("scale(0.88)");
        expect(imgs[10]?.getAttribute("src")).toBe("/team/alumni-2025-26.jpg");
        expect(imgs[10]?.style.objectPosition).toBe("50% 12%");
      }
    }
  });

  it("animates smoothly across frames, pauses on hover, and stops cleanly on selection", () => {
    const onSelectYear = vi.fn();
    const { unmount } = render(<AlumniYearReel cohorts={COHORTS} onSelectYear={onSelectYear} />);

    const card0 = screen.getByRole("button", { name: "2025-26" });
    const slot0 = card0.parentElement!;
    const initialX = extractTranslateX(slot0.style.transform);
    expect(Number.isFinite(initialX)).toBe(true);

    // Advance 10 frames (~160ms): card glides continuously left
    advanceFrames(16, 10);
    const movedX = extractTranslateX(slot0.style.transform);
    expect(movedX).toBeLessThan(initialX);

    // Hover card 0: velocity eases to pause and hover scale increases
    fireEvent.mouseEnter(card0);
    advanceFrames(20, 40);
    const pausedX1 = extractTranslateX(slot0.style.transform);
    advanceFrames(20, 10);
    const pausedX2 = extractTranslateX(slot0.style.transform);
    expect(Math.abs(pausedX2 - pausedX1)).toBeLessThan(0.05);
    expect(slot0.style.transform).toContain("scale(1.08");

    // Leave card 0: movement resumes smoothly
    fireEvent.mouseLeave(card0);
    advanceFrames(20, 25);
    const resumedX = extractTranslateX(slot0.style.transform);
    expect(resumedX).toBeLessThan(pausedX2);

    // Clicking card selects year and cancels animation frame
    fireEvent.click(screen.getByRole("button", { name: "2023-24" }));
    expect(onSelectYear).toHaveBeenCalledWith("2023-24");
    expect(cancelSpy).toHaveBeenCalled();

    unmount();
    expect(rafQueue).toHaveLength(0);
  });

  it("highlights one random company logo at a time like a blinking light, then shows all logos together after 3.5s", () => {
    vi.useFakeTimers();
    try {
      const onSelectYear = vi.fn();
      render(<AlumniYearReel cohorts={COHORTS} onSelectYear={onSelectYear} />);

      const companies = document.querySelector("[data-alumni-companies]") as HTMLElement;
      expect(companies.getAttribute("data-logos-settled")).toBe("false");

      const logoWrappers = Array.from(
        companies.querySelectorAll<HTMLElement>("[data-company-logo]"),
      );
      expect(logoWrappers).toHaveLength(16);

      // Initially exactly one logo is highlighted and the rest remain readable (opacity 0.32)
      const initialHighlighted = logoWrappers.filter(
        (el) => el.getAttribute("data-logo-highlighted") === "true",
      );
      expect(initialHighlighted).toHaveLength(1);
      expect(initialHighlighted[0]?.style.opacity).toBe("1");
      expect(logoWrappers.filter((el) => el.style.opacity === "0.32")).toHaveLength(15);

      // Advance 500ms: another single random logo is highlighted
      act(() => {
        vi.advanceTimersByTime(500);
      });
      const nextHighlighted = logoWrappers.filter(
        (el) => el.getAttribute("data-logo-highlighted") === "true",
      );
      expect(nextHighlighted).toHaveLength(1);
      expect(nextHighlighted[0]).not.toBe(initialHighlighted[0]);

      // Advance past 3.5s total: all 16 logos illuminate together
      act(() => {
        vi.advanceTimersByTime(3200);
      });
      expect(companies.getAttribute("data-logos-settled")).toBe("true");
      for (const el of logoWrappers) {
        expect(el.getAttribute("data-logo-highlighted")).toBe("false");
        expect(el.style.opacity).toBe("1");
        expect(el.style.transform).toBe("scale(1)");
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("pauses in hidden tabs, rests after hover speed and mix settle, and renders on demand under reduced motion", () => {
    const onSelectYear = vi.fn();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });

    const { unmount } = render(<AlumniYearReel cohorts={COHORTS} onSelectYear={onSelectYear} />);
    expect(rafQueue).toHaveLength(1);

    // Hide tab -> pauses rAF
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    // Show tab -> resumes rAF
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(1);

    // Hover card 0: stays running while speed and hoverMix ease, then settles to 0 queued rAFs
    const card0 = screen.getByRole("button", { name: "2025-26" });
    const slot0 = card0.parentElement!;
    fireEvent.mouseEnter(card0);
    advanceFrames(20, 2);
    expect(rafQueue).toHaveLength(1);

    for (let i = 0; i < 80 && rafQueue.length > 0; i++) {
      advanceFrames(20, 1);
    }
    expect(rafQueue).toHaveLength(0);
    expect(slot0.style.transform).toContain("scale(1.0850)");

    // Leaving hover wakes the marquee again
    fireEvent.mouseLeave(card0);
    expect(rafQueue).toHaveLength(1);
    unmount();

    // Under prefers-reduced-motion: no continuous rAF loop, hover updates on demand
    const originalMatchMedia = window.matchMedia;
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

    try {
      render(<AlumniYearReel cohorts={COHORTS} onSelectYear={onSelectYear} />);
      expect(rafQueue).toHaveLength(0);

      const reducedCard = screen.getByRole("button", { name: "2025-26" });
      const reducedSlot = reducedCard.parentElement!;
      fireEvent.mouseEnter(reducedCard);
      expect(rafQueue).toHaveLength(0);
      expect(reducedSlot.style.transform).toContain("scale(1.0850)");

      fireEvent.mouseLeave(reducedCard);
      expect(rafQueue).toHaveLength(0);
      expect(reducedSlot.style.transform).not.toContain("scale(1.0850)");
    } finally {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
    }
  });

  it("preloads only the primary cohort on mount and other cohorts on hover or focus", () => {
    const preloadedSrcs: string[] = [];
    const OriginalImage = window.Image;
    class TrackingImage {
      decoding = "";
      set src(value: string) {
        preloadedSrcs.push(value);
      }
    }
    vi.stubGlobal("Image", TrackingImage);

    const uniqueCohorts: AlumniYearCardData[] = [
      { year: "2029-30", count: 2, photos: ["/preload-test/p0-a.webp", "/preload-test/p0-b.webp"] },
      { year: "2028-29", count: 2, photos: ["/preload-test/p1-a.webp", "/preload-test/p1-b.webp"] },
      { year: "2027-28", count: 1, photos: ["/preload-test/p2-a.webp"] },
    ];

    try {
      render(<AlumniYearReel cohorts={uniqueCohorts} onSelectYear={vi.fn()} />);

      // On mount, only the primary cohort's photos are preloaded
      expect(preloadedSrcs).toEqual(["/preload-test/p0-a.webp", "/preload-test/p0-b.webp"]);

      // Hovering cohort 1 preloads its photos (and not cohort 2)
      fireEvent.mouseEnter(screen.getByRole("button", { name: "2028-29" }));
      expect(preloadedSrcs).toEqual([
        "/preload-test/p0-a.webp",
        "/preload-test/p0-b.webp",
        "/preload-test/p1-a.webp",
        "/preload-test/p1-b.webp",
      ]);

      // Focusing cohort 2 preloads its photos
      fireEvent.focus(screen.getByRole("button", { name: "2027-28" }));
      expect(preloadedSrcs).toEqual([
        "/preload-test/p0-a.webp",
        "/preload-test/p0-b.webp",
        "/preload-test/p1-a.webp",
        "/preload-test/p1-b.webp",
        "/preload-test/p2-a.webp",
      ]);
    } finally {
      vi.stubGlobal("Image", OriginalImage);
    }
  });
});
