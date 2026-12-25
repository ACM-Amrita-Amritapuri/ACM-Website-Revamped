import { Profiler } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AmritaCampusAsciiCanvas,
  getCampusAspectScale,
  getCampusCameraForProgress,
} from "@/components/AmritaCampusAsciiStage";
import { HomeExperience } from "@/components/HomeExperience";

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

function parseTranslateXY(transform: string): { x: number; y: number } {
  const m = /translate3d\(([-\d.]+)(?:px)?,\s*([-\d.]+)(?:px)?/.exec(transform);
  return {
    x: m ? Number(m[1]) : 0,
    y: m ? Number(m[2]) : 0,
  };
}

describe("HomeExperience particle morph, progressive ACM logo, slideshow, and diagonal transitions", () => {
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
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () =>
        ({
          setTransform: vi.fn(),
          clearRect: vi.fn(),
          save: vi.fn(),
          restore: vi.fn(),
          translate: vi.fn(),
          rotate: vi.fn(),
          scale: vi.fn(),
          createRadialGradient: () => ({ addColorStop: vi.fn() }),
          fillRect: vi.fn(),
          fillText: vi.fn(),
          beginPath: vi.fn(),
          moveTo: vi.fn(),
          lineTo: vi.fn(),
          stroke: vi.fn(),
          globalAlpha: 1,
          fillStyle: "",
          strokeStyle: "",
          font: "",
          textBaseline: "top",
          lineCap: "round",
          lineJoin: "round",
          lineWidth: 1,
        }) as unknown as CanvasRenderingContext2D,
    );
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

  const advanceFrames = (count: number, stepMs = 45) => {
    const runBatch = (n: number) => {
      act(() => {
        for (let i = 0; i < n; i++) {
          now += stepMs;
          const batch = [...rafQueue];
          rafQueue = [];
          for (const item of batch) item.cb(now);
        }
      });
    };
    runBatch(count);
    // Flush one extra tick after React effects redraw the canvas for the settled scrollProgress
    runBatch(1);
  };

  it.each([
    ["a tall, wide viewport", 1280, 800, false, false],
    ["the shortest pinned viewport", 640, 520, false, false],
    ["a zoomed viewport just under the height limit", 1280, 519, false, true],
    ["a narrow viewport", 639, 800, false, true],
    ["reduced motion", 1280, 800, true, true],
  ])("stacks the story scenes only when needed: %s", (_, width, height, reduce, stacked) => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(height);
    vi.stubGlobal("matchMedia", () => ({
      matches: reduce,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { container } = render(
      <div className="overflow-y-auto">
        <HomeExperience stats={STATS} goals={GOALS} onNavigate={vi.fn()} />
      </div>,
    );
    const showcase = container.querySelector("[data-diagonal-showcase]") as HTMLElement;
    expect(showcase.hasAttribute("data-stacked")).toBe(stacked);
  });

  it("morphs ACM logo particles into Amritapuri CAD building, reveals top-right logo on scroll, shows event slideshow, and alternates diagonal exits", () => {
    const onNavigate = vi.fn();
    const { container, unmount } = render(
      <div className="overflow-y-auto" style={{ height: 800 }}>
        <HomeExperience startParticleMorph stats={STATS} goals={GOALS} onNavigate={onNavigate} />
      </div>,
    );

    const scroller = container.firstElementChild as HTMLElement;
    const blueprintRunway = screen.getByLabelText("ACM Amritapuri campus architecture showcase");
    const blueprintSticky = blueprintRunway.firstElementChild as HTMLElement;
    const canvas = container.querySelector("[data-amrita-ascii-canvas]") as HTMLCanvasElement;
    const blueprintRight = container.querySelector('[data-blueprint-line="right"]') as HTMLElement;
    const blueprintAcmLogo = container.querySelector("[data-blueprint-acm-logo]") as HTMLElement;
    const blueprintLeft = container.querySelector('[data-blueprint-line="left"]') as HTMLElement;
    const diagShowcase = container.querySelector("[data-diagonal-showcase]") as HTMLElement;
    const diagSticky = diagShowcase.firstElementChild as HTMLElement;
    const scenes = Array.from(container.querySelectorAll<HTMLElement>("[data-diagonal-scene]"));

    expect(canvas).toBeInTheDocument();
    // At initial scroll=0, complete 3D ACM logo remains intact until user scrolls
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("logo");
    expect(blueprintRight).toBeInTheDocument();
    expect(blueprintAcmLogo).toBeInTheDocument();
    expect(blueprintLeft).toBeInTheDocument();
    expect(scenes).toHaveLength(3);
    expect(screen.queryByText("Selected Milestones")).not.toBeInTheDocument();
    // Top-right blueprint navbar removes SIGs and Join ACM tabs while preserving Scene 0 Join ACM link
    const topNav = container.querySelector("[data-home-top-navbar]") as HTMLElement;
    expect(topNav).toBeInTheDocument();
    expect(topNav.textContent).not.toContain("SIGs");
    expect(topNav.textContent).not.toContain("Join ACM");
    expect(screen.queryByText("Highlights")).not.toBeInTheDocument();

    // Standalone "ACM" text placeholder is replaced by actual ACM logo asset
    expect(screen.queryByText("ACM")).not.toBeInTheDocument();
    expect(screen.getByAltText("ACM Amritapuri official chapter logo")).toHaveAttribute(
      "src",
      "/team/acm-blue-white.png",
    );

    // No card boxes, tunnel effects, horizontal section dividers, or decorative section numbers ("01".."03")
    expect(container.querySelectorAll(".card-glow")).toHaveLength(0);
    expect(container.querySelectorAll(".tunnel-ring")).toHaveLength(0);
    expect(
      container.querySelectorAll(".divide-y, .border-y, .border-t, .border-b, .h-px"),
    ).toHaveLength(0);
    expect(screen.queryByText("01 / MAIN BLOCK")).not.toBeInTheDocument();
    expect(screen.queryByText("01")).not.toBeInTheDocument();
    expect(screen.queryByText("02")).not.toBeInTheDocument();
    expect(screen.queryByText("03")).not.toBeInTheDocument();

    // Right-side event slideshow uses brisk crossfade and gallery assets
    const slideshow = container.querySelector("[data-event-slideshow]") as HTMLElement;
    expect(slideshow).toBeInTheDocument();
    const galleryImgs = Array.from(slideshow.querySelectorAll("img"));
    expect(galleryImgs[0]?.getAttribute("src")).toMatch(/^\/home\/home-/);
    const activePhotoCard = galleryImgs[0]?.parentElement?.parentElement;
    expect(activePhotoCard?.getAttribute("data-event-photo-card")).toBe("current");
    expect(activePhotoCard?.style.transition).toContain("820ms");
    expect(slideshow.querySelectorAll("[data-event-photo-card]")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Previous event photo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next event photo" })).not.toBeInTheDocument();
    expect(screen.queryByText("01 / 10")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Amritapuri chapter members and award showcase"),
    ).not.toBeInTheDocument();

    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 1280 });
    Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 800 });
    Object.defineProperty(blueprintSticky, "clientWidth", { configurable: true, value: 1280 });
    Object.defineProperty(blueprintSticky, "clientHeight", { configurable: true, value: 800 });
    Object.defineProperty(blueprintSticky, "offsetHeight", { configurable: true, value: 800 });
    Object.defineProperty(blueprintRunway, "offsetHeight", { configurable: true, value: 2200 });

    Object.defineProperty(diagSticky, "clientWidth", { configurable: true, value: 1280 });
    Object.defineProperty(diagSticky, "clientHeight", { configurable: true, value: 800 });
    Object.defineProperty(diagSticky, "offsetHeight", { configurable: true, value: 800 });
    Object.defineProperty(diagShowcase, "offsetHeight", { configurable: true, value: 3200 });

    let scrollTopSim = 0;
    const mockRect = (top: number, height: number, left = 0, width = 1280): DOMRect => ({
      top,
      left,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    });

    vi.spyOn(scroller, "getBoundingClientRect").mockImplementation(() => mockRect(0, 800));
    vi.spyOn(canvas, "getBoundingClientRect").mockImplementation(() => mockRect(0, 800));
    vi.spyOn(blueprintRunway, "getBoundingClientRect").mockImplementation(() =>
      mockRect(-scrollTopSim, 2200),
    );
    vi.spyOn(diagShowcase, "getBoundingClientRect").mockImplementation(() =>
      mockRect(2200 - scrollTopSim, 3200),
    );
    vi.spyOn(blueprintRight, "getBoundingClientRect").mockImplementation(() =>
      mockRect(60, 80, 48, 420),
    );
    vi.spyOn(blueprintAcmLogo, "getBoundingClientRect").mockImplementation(() =>
      mockRect(60, 112, 1080, 112),
    );
    let leftZone: "sky" | "facade" | "blue" = "sky";
    vi.spyOn(blueprintLeft, "getBoundingClientRect").mockImplementation(() => {
      // Right sunlit wing facade is illuminated by LIGHT_DIR [+X, +Y]; center portico carries blue glow
      if (leftZone === "facade") return mockRect(275, 85, 760, 210);
      if (leftZone === "blue") return mockRect(380, 90, 520, 240);
      return mockRect(755, 40, 20, 220);
    });

    const innovationWord = blueprintRight.querySelector(
      '[data-blueprint-word="innovation"]',
    ) as HTMLElement;
    const startsWord = blueprintRight.querySelector(
      '[data-blueprint-word="starts"]',
    ) as HTMLElement;
    const hereWord = blueprintRight.querySelector('[data-blueprint-word="here"]') as HTMLElement;
    const bottomWords = Array.from(
      blueprintLeft.querySelectorAll<HTMLElement>("[data-blueprint-bottom-word]"),
    );

    // At scrollTop = 0: carried-forward logo holds intact, top-right ACM logo is hidden, and all blueprint words + chars wait at opacity 0
    fireEvent(window, new Event("resize"));
    advanceFrames(10, 50);
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("logo");
    expect(Number(blueprintAcmLogo.style.opacity)).toBe(0);
    expect(Number(innovationWord.style.opacity)).toBe(0);
    expect(Number(startsWord.style.opacity)).toBe(0);
    expect(Number(hereWord.style.opacity)).toBe(0);
    expect(startsWord.className).toContain("acm-blueprint-starts-word");
    expect(startsWord.textContent).toBe("Starts");
    expect(innovationWord.querySelectorAll<HTMLElement>("[data-blueprint-char]").length).toBe(
      "INNOVATION".length,
    );
    for (const ch of Array.from(
      innovationWord.querySelectorAll<HTMLElement>("[data-blueprint-char]"),
    )) {
      expect(Number(ch.style.opacity)).toBe(0);
      expect(ch.className).not.toContain("will-change-transform");
    }
    expect(bottomWords).toHaveLength(4);
    for (const bw of bottomWords) {
      expect(Number(bw.style.opacity)).toBe(0);
    }

    // Starting to scroll scatters the ACM logo into particles promptly (p ~ 0.08)
    scrollTopSim = 112;
    fireEvent.scroll(scroller);
    advanceFrames(34, 50);
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("scatter");
    expect(Number(blueprintAcmLogo.style.opacity)).toBe(0);

    // Scrolling backward reverses particle scatter cleanly back to intact 3D ACM logo
    scrollTopSim = 0;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("logo");

    // Scrolling through particle assembly (p ~ 0.42)
    scrollTopSim = 590;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("assemble");

    // Stage 1 word reveal (p ~ 0.435 -> scrollTopSim = 609): "Innovation" begins staggered character reveal while "Starts" and "Here" wait
    scrollTopSim = 609;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    const innovationChars = Array.from(
      innovationWord.querySelectorAll<HTMLElement>("[data-blueprint-char]"),
    );
    expect(Number(innovationWord.style.opacity)).toBeGreaterThan(0.05);
    expect(Number(innovationChars[0]!.style.opacity)).toBeGreaterThan(0.1);
    expect(Number(innovationChars[innovationChars.length - 1]!.style.opacity)).toBe(0);
    expect(Number(startsWord.style.opacity)).toBe(0);
    expect(Number(hereWord.style.opacity)).toBe(0);

    // Stage 1b word reveal (p ~ 0.47 -> scrollTopSim = 658): "Innovation" continues sequential char reveal while "Starts", "Here", and bottom words wait
    scrollTopSim = 658;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    expect(Number(innovationWord.style.opacity)).toBe(1);
    expect(Number(innovationChars[0]!.style.opacity)).toBe(1);
    expect(Number(innovationChars[innovationChars.length - 1]!.style.opacity)).toBe(0);
    expect(Number(startsWord.style.opacity)).toBe(0);
    expect(Number(hereWord.style.opacity)).toBe(0);
    for (const bw of bottomWords) {
      expect(Number(bw.style.opacity)).toBe(0);
    }

    // Stage 2 word reveal (p ~ 0.58 -> scrollTopSim = 812): "Innovation" settled, "Starts" mid-reveal, while "Here" + bottom words wait
    scrollTopSim = 812;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    const startsChars = Array.from(
      startsWord.querySelectorAll<HTMLElement>("[data-blueprint-char]"),
    );
    expect(Math.abs(parseTranslateXY(innovationWord.style.transform).x)).toBeLessThan(0.5);
    expect(Number(innovationWord.style.opacity)).toBe(1);
    expect(Number(startsWord.style.opacity)).toBe(1);
    expect(Number(startsChars[0]!.style.opacity)).toBe(1);
    expect(Number(startsChars[startsChars.length - 1]!.style.opacity)).toBeLessThan(1);
    expect(Number(hereWord.style.opacity)).toBe(0);
    for (const bw of bottomWords) {
      expect(Number(bw.style.opacity)).toBe(0);
    }

    // Stage 3 word reveal (p ~ 0.67 -> scrollTopSim = 938): "Here" reveals sequentially while bottom line still waits
    scrollTopSim = 938;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    const hereChars = Array.from(hereWord.querySelectorAll<HTMLElement>("[data-blueprint-char]"));
    expect(Number(hereWord.style.opacity)).toBe(1);
    expect(Number(hereChars[0]!.style.opacity)).toBe(1);
    expect(Number(hereChars[hereChars.length - 1]!.style.opacity)).toBeLessThan(1);
    for (const bw of bottomWords) {
      expect(Number(bw.style.opacity)).toBe(0);
    }

    // At p = 0.72 (scrollTopSim = 1008): "Innovation", "Starts", and "Here" have settled before "Curiosity is the Culture" starts
    scrollTopSim = 1008;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    for (const tw of [innovationWord, startsWord, hereWord]) {
      expect(Number(tw.style.opacity)).toBe(1);
      expect(Math.abs(parseTranslateXY(tw.style.transform).x)).toBeLessThan(0.5);
    }
    for (const bw of bottomWords) {
      expect(Number(bw.style.opacity)).toBe(0);
    }

    // Once building forms (p >= 0.56), adaptive 3-zone contrast, 3-line "Innovation / Starts / Here", staggered bottom character motion without underlines, and top-right ACM logo engage
    leftZone = "facade";
    scrollTopSim = 1120; // p = 1120 / 1400 = 0.80 -> "Curiosity" settled, "is" actively revealing, "Culture" still waiting
    fireEvent.scroll(scroller);
    advanceFrames(38, 50);
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("building");
    expect(blueprintLeft.getAttribute("data-blueprint-contrast")).toBe("dark");
    const rightPrimary = blueprintRight.querySelector("[data-blueprint-primary]") as HTMLElement;
    const leftPrimary = blueprintLeft.querySelector("[data-blueprint-primary]") as HTMLElement;
    expect(innovationWord.textContent?.trim()).toBe("INNOVATION");
    expect(startsWord.textContent).toBe("Starts");
    expect(Number(startsWord.style.opacity)).toBe(1);
    expect(Math.abs(parseTranslateXY(startsWord.style.transform).x)).toBeLessThan(0.5);
    expect(leftPrimary.textContent).toBe("Curiosity is the Culture");
    expect(hereWord.parentElement?.textContent?.trim()).toBe("HERE");
    expect(startsWord.parentElement).not.toBe(innovationWord.parentElement);
    expect(hereWord.parentElement).not.toBe(startsWord.parentElement);
    expect(hereWord.parentElement).not.toBe(innovationWord.parentElement);
    expect(hereWord.className).toContain("acm-blueprint-outline-word");
    expect(hereWord.className).toContain("xl:text-[6.75rem]");
    expect(hereWord.className).not.toContain("acm-blueprint-3d-outline");
    expect(hereWord.className).not.toContain("acm-blueprint-accent-word");
    expect(blueprintAcmLogo.className).toContain("lg:h-40");
    expect(blueprintAcmLogo.className).toContain("xl:h-44");
    expect(blueprintAcmLogo.parentElement?.parentElement?.className).not.toContain(
      "max-w-[1360px]",
    );
    expect(blueprintAcmLogo.parentElement?.parentElement?.className).not.toContain("my-auto");
    expect(innovationWord.className).toContain("acm-blueprint-outline-word");
    expect(innovationWord.className).not.toContain("acm-blueprint-3d-outline");
    expect(innovationWord.className).not.toContain("acm-blueprint-accent-word");
    expect(startsWord.className).not.toContain("acm-blueprint-3d-outline");
    expect(bottomWords[0]!.className).not.toContain("acm-blueprint-accent-word");
    expect(bottomWords[3]!.className).toContain("acm-blueprint-accent-word");
    expect(bottomWords[3]!.style.textDecoration).not.toContain("underline");
    expect(rightPrimary.className).toContain("acm-blueprint-heading");
    expect(rightPrimary.className).toContain("acm-blueprint-solid-line");
    expect(leftPrimary.className).toContain("acm-blueprint-heading");
    expect(leftPrimary.className).toContain("acm-blueprint-solid-line");
    expect(leftPrimary.className).toContain("whitespace-nowrap");
    expect(rightPrimary.style.color).toBe("rgb(255, 255, 255)");
    expect(leftPrimary.style.color).toBe("rgb(255, 255, 255)");
    expect(Math.abs(parseTranslateXY(bottomWords[0]!.style.transform).x)).toBeLessThan(0.5);
    expect(Number(bottomWords[0]!.style.opacity)).toBe(1);
    expect(Number(bottomWords[1]!.style.opacity)).toBeGreaterThan(0.5);
    expect(Number(bottomWords[3]!.style.opacity)).toBe(0);
    expect(Number(blueprintAcmLogo.style.opacity)).toBeGreaterThan(0.5);

    // At p = 0.96 (scrollTopSim = 1344): "Culture" and all culture-line words finish settling cleanly with no underlines
    scrollTopSim = 1344;
    fireEvent.scroll(scroller);
    advanceFrames(36, 50);
    expect(Number(bottomWords[3]!.style.opacity)).toBe(1);
    expect(Math.abs(parseTranslateXY(bottomWords[3]!.style.transform).x)).toBeLessThan(0.5);
    for (const ch of Array.from(
      bottomWords[3]!.querySelectorAll<HTMLElement>("[data-blueprint-char]"),
    )) {
      expect(Number(ch.style.opacity)).toBe(1);
      expect(ch.style.textDecoration).not.toContain("underline");
    }
    // College name is physically anchored in 3D building space on its own bright un-dimmed signage canvas
    expect(container.querySelector("[data-campus-title]")).toBeNull();
    expect(canvas.getAttribute("data-campus-signage")).toBe("attached");
    const signageCanvas = container.querySelector(
      "[data-campus-signage-canvas]",
    ) as HTMLCanvasElement;
    expect(signageCanvas).toBeInTheDocument();
    expect(screen.getByText("AMRITA VISHWA VIDYAPEETHAM, AMRITAPURI")).toBeInTheDocument();
    const bottomCollegeLabel = screen.getByText("Amrita Vishwa Vidyapeetham");
    expect(bottomCollegeLabel.className).toContain("text-orange-400");
    expect(bottomCollegeLabel.className).toContain("acm-vivid-orange-text");
    expect(startsWord.getAttribute("data-blueprint-settled")).toBe("true");
    expect(bottomWords[3]!.getAttribute("data-blueprint-settled")).toBe("true");
    expect(getCampusCameraForProgress(0).scrollZoom).toBe(1);
    expect(getCampusCameraForProgress(0.5).scrollZoom).toBeGreaterThan(1.1);
    expect(getCampusCameraForProgress(1).scrollZoom).toBeGreaterThan(
      getCampusCameraForProgress(0.5).scrollZoom,
    );
    // Mobile portrait screens stay closely framed (prominent building) while preserving desktop scale
    expect(getCampusAspectScale(390 / 756, 1)).toBeLessThan(1.6);
    expect(getCampusAspectScale(390 / 756, 1.32)).toBeLessThan(getCampusAspectScale(390 / 756, 1));
    expect(getCampusAspectScale(1280 / 800, 1)).toBeCloseTo(1.94 / (1280 / 800), 4);
    // Wide, short windows stop zooming before the building slides under the footer bar.
    expect(getCampusAspectScale(2.17, 1.32)).toBe(0.94);
    expect(getCampusAspectScale(2.17, 1)).toBe(1);
    const canvasWrap = canvas.parentElement as HTMLElement;
    expect(canvasWrap.getAttribute("data-blueprint-building-wrap")).not.toBeNull();
    expect(signageCanvas.parentElement).not.toBe(canvasWrap);
    expect(Number(canvasWrap.style.opacity)).toBe(1);
    expect(canvasWrap.style.filter).toBe("none");

    // Over blue radial aura / portico glow -> Crisp white contrast mode ("blue")
    leftZone = "blue";
    scrollTopSim = 1220;
    fireEvent.scroll(scroller);
    advanceFrames(38, 50);
    expect(["blue", "dark"]).toContain(blueprintLeft.getAttribute("data-blueprint-contrast"));

    // Scrolling upward across the facade restores dark ink as the text passes over bright geometry
    leftZone = "facade";
    scrollTopSim = 1100;
    fireEvent.scroll(scroller);
    advanceFrames(38, 50);
    expect(blueprintLeft.getAttribute("data-blueprint-contrast")).toBe("dark");

    // Over black sky margins -> luminous solid/outlined ink ("light") & all heading words settle cleanly at 0px
    leftZone = "sky";
    scrollTopSim = 1400; // p = 1.0
    fireEvent.scroll(scroller);
    advanceFrames(40, 50);
    expect(blueprintLeft.getAttribute("data-blueprint-contrast")).toBe("light");
    expect(rightPrimary.style.color).toBe("rgb(255, 255, 255)");
    expect(leftPrimary.style.color).toBe("rgb(255, 255, 255)");
    expect(Number(blueprintAcmLogo.style.opacity)).toBeGreaterThan(0.95);
    for (const w of [innovationWord, hereWord, ...bottomWords]) {
      expect(Number(w.style.opacity)).toBe(1);
      expect(Math.abs(parseTranslateXY(w.style.transform).x)).toBeLessThan(1);
      expect(Math.abs(parseTranslateXY(w.style.transform).y)).toBeLessThan(1);
    }
    // Blueprint remains sharp, crisp, and full-opacity throughout the remaining sequence (at p = 1.0 as well)
    expect(Number(canvasWrap.style.opacity)).toBe(1);
    expect(canvasWrap.style.filter).toBe("none");

    // Entering Scene 0: "Fueling curiosity." and "Igniting ideas." settle flush at 0px
    const line1 = screen.getByText("Fueling curiosity.");
    const line2 = screen.getByText("Igniting ideas.");
    expect(line2.className).not.toContain("text-gradient");
    expect(line2.className).toContain("dark:text-white");
    scrollTopSim = 2200;
    fireEvent.scroll(scroller);
    advanceFrames(38, 50);
    expect(Math.abs(parseTranslateXY(line1.style.transform).x)).toBeLessThan(2);
    expect(Math.abs(parseTranslateXY(line2.style.transform).x)).toBeLessThan(2);

    // Diagonal exit 1: Scene 0 exits toward TOP-LEFT while Scene 1 enters
    // diagTravel = 3200 - 800 = 2400 -> dp = 0.27 at scrollTopSim = 2200 + 648 = 2848
    scrollTopSim = 2848;
    fireEvent.scroll(scroller);
    advanceFrames(38, 50);
    const s0Pos = parseTranslateXY(scenes[0]!.style.transform);
    expect(s0Pos.x).toBeLessThan(-200);
    expect(s0Pos.y).toBeLessThan(-150);

    // Scene 1 settles upright (dp ~ 0.45 -> scrollTopSim = 2200 + 1080 = 3280), then skews & sweeps right per character (dp ~ 0.58 -> 3592)
    scrollTopSim = 3280;
    fireEvent.scroll(scroller);
    advanceFrames(44, 50);
    const kineticChars = Array.from(
      scenes[1]!.querySelectorAll<HTMLElement>("[data-kinetic-char]"),
    );
    expect(kineticChars.length).toBeGreaterThan(10);
    expect(kineticChars[0]!.className).not.toContain("will-change-transform");
    expect(kineticChars[0]!.style.transform).toMatch(/skewX\(0(?:\.00)?deg\)/);

    scrollTopSim = 3592;
    fireEvent.scroll(scroller);
    advanceFrames(44, 50);
    const lastChar = kineticChars[kineticChars.length - 1]!;
    expect(parseTranslateXY(lastChar.style.transform).x).toBeGreaterThan(15);
    expect(lastChar.style.transform).toContain("skewX(-");

    // Scene 2 staggered one-by-one stats entrance: at dp ~ 0.73 (scrollTopSim = 3952), stat #1 is in view while stat #4 has not entered yet
    const statItems = Array.from(scenes[2]!.querySelectorAll<HTMLElement>("[data-stat-item]"));
    expect(statItems).toHaveLength(4);
    expect(statItems[0]!.parentElement?.className).toContain("sm:grid-cols-4");

    scrollTopSim = 3952;
    fireEvent.scroll(scroller);
    advanceFrames(44, 50);
    expect(Number(statItems[0]!.style.opacity)).toBe(1);
    expect(Number(statItems[3]!.style.opacity)).toBe(0);

    // Bottom of runway (dp ~ 0.96 -> scrollTopSim = 4504): all four statistics settle cleanly in place as the final section
    scrollTopSim = 4504;
    fireEvent.scroll(scroller);
    advanceFrames(44, 50);
    for (const item of statItems) {
      expect(Number(item.style.opacity)).toBe(1);
    }
    expect(Number(scenes[2]!.style.opacity)).toBe(1);
    expect(parseTranslateXY(scenes[2]!.style.transform)).toEqual({ x: 0, y: 0 });

    // Both Stage 1 blueprint and Stage 2 diagonal showcase share the space-themed cosmic atmosphere and track scroll both down and up
    const blueprintCosmic = blueprintRunway.querySelector(
      "[data-cosmic-atmosphere]",
    ) as HTMLElement;
    expect(blueprintCosmic).toBeInTheDocument();
    expect(blueprintCosmic.querySelector("canvas")).toBeInTheDocument();
    const cosmicBackdrop = diagShowcase.querySelector("[data-cosmic-atmosphere]") as HTMLElement;
    expect(cosmicBackdrop).toBeInTheDocument();
    expect(cosmicBackdrop.querySelector("canvas")).toBeInTheDocument();
    expect(Number(diagSticky.style.getPropertyValue("--cosmic-p"))).toBeGreaterThan(0.92);

    // Preserved STATS, GOALS, and navigation links (Selected Milestones Highlight removed)
    for (const [n, label] of STATS) {
      expect(screen.getAllByText(n).length).toBeGreaterThan(0);
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    for (const [title, desc] of GOALS) {
      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText(desc)).toBeInTheDocument();
    }
    expect(screen.getAllByRole("link", { name: "Join ACM" })[0]).toHaveAttribute(
      "href",
      "https://aseam.acm.org/join",
    );

    // Scrolling upward smoothly reverses --cosmic-p back toward Scene 0
    scrollTopSim = 2200;
    fireEvent.scroll(scroller);
    advanceFrames(44, 50);
    expect(Number(diagSticky.style.getPropertyValue("--cosmic-p"))).toBeLessThan(0.05);

    // Abril Fatface homepage typography & expanded desktop scroll runway classes
    expect(blueprintRunway.parentElement?.className).toContain("acm-home-typography");
    expect(blueprintRunway.parentElement?.className).toContain("abril-fatface-regular");
    expect(blueprintRunway.className).toContain("acm-blueprint-runway");
    expect(diagShowcase.className).toContain("acm-diag-runway");
    expect(diagShowcase.style.height).toBe("");
    expect(scenes[1]!.querySelector("h2")?.className).toContain("acm-home-heading");
    expect(scenes[0]!.querySelector("h1")?.className).toContain("acm-home-heading");
    expect(scenes[1]!.querySelector("h3")?.className).toContain("acm-home-heading");

    const meetTeamLink = screen.getByRole("link", { name: "Meet the team" });
    expect(meetTeamLink).toHaveAttribute("href", "/core");
    const ctrlMeetTeam = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
    });
    meetTeamLink.dispatchEvent(ctrlMeetTeam);
    expect(ctrlMeetTeam.defaultPrevented).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();

    fireEvent.click(meetTeamLink);
    expect(onNavigate).toHaveBeenCalledWith("team");

    const exploreSigsLink = screen.getByRole("link", { name: "Explore SIGs" });
    expect(exploreSigsLink).toHaveAttribute("href", "/sigs");
    const seeEventsLinks = screen.getAllByRole("link", { name: "See events ›" });
    expect(seeEventsLinks).toHaveLength(2);
    for (const link of seeEventsLinks) {
      expect(link).toHaveAttribute("href", "/events");
    }

    // Mobile (< 640px) switches diagonal runway to natural stacked height & clears kinetic offsets
    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 390 });
    fireEvent(window, new Event("resize"));
    advanceFrames(4, 50);
    expect(diagShowcase.style.height).toBe("auto");
    expect(kineticChars[0]!.style.opacity).toBe("1");
    expect(kineticChars[0]!.style.transform).toBe("none");

    // Resizing back up to desktop restores CSS runway height automatically
    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 1280 });
    fireEvent(window, new Event("resize"));
    advanceFrames(4, 50);
    expect(diagShowcase.style.height).toBe("");

    unmount();
    expect(rafQueue).toHaveLength(0);
  }, 15000);

  it("displays the centered award popup card with a visible × close button and dismisses it cleanly", () => {
    const onDismissPopup = vi.fn();
    render(
      <HomeExperience
        stats={STATS}
        goals={GOALS}
        onNavigate={vi.fn()}
        onDismissPopup={onDismissPopup}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: "ACM India Outstanding Chapter Activities Award 2025",
    });
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain("fixed");
    expect(dialog.className).toContain("items-center");
    expect(dialog.className).toContain("justify-center");

    const confettiCanvas = dialog.querySelector("canvas[data-popup-confetti]") as HTMLCanvasElement;
    expect(confettiCanvas).toBeInTheDocument();

    const card = dialog.lastElementChild as HTMLElement;
    expect(card.className).toContain("acm-popup-pop");
    expect(card.className).toContain("max-w-[min(94vw,1120px)]");
    expect(card.className).not.toContain("backdrop-blur-xl");

    const layoutGrid = card.lastElementChild as HTMLElement;
    expect(layoutGrid.className).toContain("sm:grid-cols-[minmax(0,0.34fr)_minmax(0,0.66fr)]");

    const textImg = screen.getByAltText(
      /Proud Moment for ACM Amritapuri Team for winning the ACM India Outstanding Chapter Activities Award 2025/i,
    );
    const photoImg = screen.getByAltText(
      /ACM Amritapuri team receiving the ACM India Outstanding Chapter Activities Award 2025 on stage/i,
    );
    expect(textImg).toHaveAttribute("src", "/home/acm-award-text.webp");
    expect(photoImg).toHaveAttribute("src", "/home/acm-award-photo.webp");
    expect(textImg.className).toContain("object-contain");
    expect(photoImg.className).toContain("object-contain");
    expect(photoImg.className).toContain("sm:max-h-[80dvh]");
    expect(photoImg.style.objectPosition).toBe("");
    expect(photoImg.style.transform).toBe("");
    expect(screen.queryByText(/Chapter Recognition/i)).not.toBeInTheDocument();

    const closeBtn = screen.getByRole("button", { name: "Close popup" });
    expect(closeBtn).toHaveTextContent("×");

    fireEvent.click(closeBtn);
    expect(onDismissPopup).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("dialog", {
        name: "ACM India Outstanding Chapter Activities Award 2025",
      }),
    ).not.toBeInTheDocument();
  });

  it("dismisses the award popup on Escape key", () => {
    render(<HomeExperience stats={STATS} goals={GOALS} onNavigate={vi.fn()} />);

    expect(
      screen.getByRole("dialog", {
        name: "ACM India Outstanding Chapter Activities Award 2025",
      }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(
      screen.queryByRole("dialog", {
        name: "ACM India Outstanding Chapter Activities Award 2025",
      }),
    ).not.toBeInTheDocument();
  });

  it("moves focus into the award popup, traps Tab inside it, and restores focus on close", () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Before popup";
    document.body.appendChild(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    render(<HomeExperience stats={STATS} goals={GOALS} onNavigate={vi.fn()} />);

    const closeBtn = screen.getByRole("button", { name: "Close popup" });
    expect(document.activeElement).toBe(closeBtn);

    const tabEvent = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    window.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    const shiftTabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(shiftTabEvent);
    expect(shiftTabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.click(closeBtn);
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });

  it("does not throw if the previously focused element is removed before popup closes", () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();

    render(<HomeExperience stats={STATS} goals={GOALS} onNavigate={vi.fn()} />);
    trigger.remove();

    expect(() => fireEvent.keyDown(window, { key: "Escape" })).not.toThrow();
  });

  it("drives canvas imperatively on scroll without re-rendering HomeExperience, batches edges without shadowBlur, and redraws on reducedMotion or snapshot changes", () => {
    const strokeSpy = vi.fn();
    const clearRectSpy = vi.fn();
    const drawImageSpy = vi.fn();
    let maxShadowBlur = 0;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
      const ctx = {
        setTransform: vi.fn(),
        clearRect: clearRectSpy,
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        scale: vi.fn(),
        drawImage: drawImageSpy,
        createRadialGradient: () => ({ addColorStop: vi.fn() }),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        closePath: vi.fn(),
        fill: vi.fn(),
        stroke: strokeSpy,
        globalAlpha: 1,
        fillStyle: "",
        strokeStyle: "",
        font: "",
        textBaseline: "top",
        lineCap: "round",
        lineJoin: "round",
        lineWidth: 1,
        _shadowBlur: 0,
        get shadowBlur() {
          return this._shadowBlur;
        },
        set shadowBlur(v: number) {
          this._shadowBlur = v;
          if (v > maxShadowBlur) maxShadowBlur = v;
        },
      };
      return ctx as unknown as CanvasRenderingContext2D;
    });

    // 1. HomeExperience does not re-render when scrolling through the runway
    let homeCommits = 0;
    const { container, unmount } = render(
      <div className="overflow-y-auto" style={{ height: 800 }}>
        <Profiler
          id="home"
          onRender={() => {
            homeCommits += 1;
          }}
        >
          <HomeExperience showPopup={false} stats={STATS} goals={GOALS} onNavigate={vi.fn()} />
        </Profiler>
      </div>,
    );

    const scroller = container.firstElementChild as HTMLElement;
    const blueprintRunway = screen.getByLabelText("ACM Amritapuri campus architecture showcase");
    const blueprintSticky = blueprintRunway.firstElementChild as HTMLElement;
    const canvas = container.querySelector("[data-amrita-ascii-canvas]") as HTMLCanvasElement;

    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 1280 });
    Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 800 });
    Object.defineProperty(blueprintSticky, "offsetHeight", { configurable: true, value: 800 });
    Object.defineProperty(blueprintRunway, "offsetHeight", { configurable: true, value: 2200 });

    let scrollTopSim = 0;
    const mockRect = (top: number, height: number): DOMRect => ({
      top,
      left: 0,
      width: 1280,
      height,
      right: 1280,
      bottom: top + height,
      x: 0,
      y: top,
      toJSON: () => ({}),
    });
    vi.spyOn(scroller, "getBoundingClientRect").mockImplementation(() => mockRect(0, 800));
    vi.spyOn(canvas, "getBoundingClientRect").mockImplementation(() => mockRect(0, 800));
    vi.spyOn(blueprintRunway, "getBoundingClientRect").mockImplementation(() =>
      mockRect(-scrollTopSim, 2200),
    );

    const commitsBeforeScroll = homeCommits;
    strokeSpy.mockClear();
    maxShadowBlur = 0;

    for (const nextScroll of [120, 420, 900, 1260]) {
      scrollTopSim = nextScroll;
      fireEvent.scroll(scroller);
      advanceFrames(12, 50);
    }

    expect(homeCommits).toBe(commitsBeforeScroll);
    expect(canvas.getAttribute("data-amrita-ascii-canvas")).toBe("building");
    expect(maxShadowBlur).toBe(0);
    unmount();

    // 2. Direct AmritaCampusAsciiCanvas: batched strokes (<= 7 per frame), array reuse, and redraw on reducedMotion/snapshot
    strokeSpy.mockClear();
    clearRectSpy.mockClear();
    drawImageSpy.mockClear();
    const renderHandle: { current: ((p: number) => void) | null } = { current: null };

    const { rerender } = render(
      <AmritaCampusAsciiCanvas renderRef={renderHandle} reducedMotion={false} />,
    );

    act(() => {
      renderHandle.current?.(0.8);
    });
    const strokesForOneFrame = strokeSpy.mock.calls.length;
    expect(strokesForOneFrame).toBeGreaterThan(0);
    expect(strokesForOneFrame).toBeLessThanOrEqual(7);
    expect(maxShadowBlur).toBe(0);

    // Changing carriedLogoSnapshot at p=0 redraws using the snapshot canvas
    act(() => {
      renderHandle.current?.(0);
    });
    const fakeSnap = document.createElement("canvas");
    fakeSnap.width = 400;
    fakeSnap.height = 300;
    clearRectSpy.mockClear();
    drawImageSpy.mockClear();
    rerender(
      <AmritaCampusAsciiCanvas
        renderRef={renderHandle}
        carriedLogoSnapshot={fakeSnap}
        reducedMotion={false}
      />,
    );
    expect(clearRectSpy).toHaveBeenCalled();
    expect(drawImageSpy).toHaveBeenCalled();

    // Toggling reducedMotion redraws immediately into building phase
    clearRectSpy.mockClear();
    rerender(
      <AmritaCampusAsciiCanvas
        renderRef={renderHandle}
        carriedLogoSnapshot={fakeSnap}
        reducedMotion={true}
      />,
    );
    expect(clearRectSpy).toHaveBeenCalled();
    expect(screen.getByLabelText(/CAD campus architecture/i)).toHaveAttribute(
      "data-amrita-ascii-canvas",
      "building",
    );
  });
});
