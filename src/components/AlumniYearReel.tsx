import { useEffect, useMemo, useRef, useState } from "react";
import { CosmicAtmosphereBackground } from "@/components/CosmicAtmosphereBackground";

export type AlumniYearCardData = {
  year: string;
  count: number;
  photos: string[];
  photoPositions?: Array<string | undefined>;
  photoScales?: Array<number | undefined>;
  eraLabel?: string;
};

type ReelMetrics = {
  cardW: number;
  cardH: number;
  gap: number;
};

const REEL_COPIES = 3;
const BASE_SPEED_PX_PER_SEC = 44;
const SPEED_DAMPING = 7.5;
const HOVER_DAMPING = 10;
const LOGO_BLINK_INTERVAL_MS = 450;
const LOGO_REVEAL_DELAY_MS = 3500;

type AlumniCompanyLogo = {
  id: string;
  name: string;
  src: string;
  sizeClass: string;
};

const ALUMNI_COMPANY_ROWS: readonly (readonly AlumniCompanyLogo[])[] = [
  [
    {
      id: "amazon",
      name: "Amazon",
      src: "/alumni-logos/01-amazon.webp",
      sizeClass: "h-[22px] sm:h-[30px]",
    },
    {
      id: "orange-chevrons",
      name: "Alumni partner company",
      src: "/alumni-logos/02-orange-chevrons.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "relanto",
      name: "Relanto",
      src: "/alumni-logos/03-relanto.webp",
      sizeClass: "h-[19px] sm:h-[26px]",
    },
    {
      id: "litmus7",
      name: "Litmus7",
      src: "/alumni-logos/04-litmus7.webp",
      sizeClass: "h-[23px] sm:h-[33px]",
    },
  ],
  [
    {
      id: "doctreen",
      name: "Doctreen",
      src: "/alumni-logos/05-doctreen.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "cube-mark",
      name: "Alumni partner company",
      src: "/alumni-logos/06-cube-mark.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "rockstar",
      name: "Rockstar Games",
      src: "/alumni-logos/07-rockstar.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "orange-spiral",
      name: "Alumni partner company",
      src: "/alumni-logos/08-orange-spiral.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "blue-circle",
      name: "Alumni partner company",
      src: "/alumni-logos/09-blue-circle.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "accenture",
      name: "Accenture",
      src: "/alumni-logos/10-accenture.webp",
      sizeClass: "h-[23px] sm:h-[33px]",
    },
  ],
  [
    {
      id: "allianz",
      name: "Allianz",
      src: "/alumni-logos/11-allianz.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "volvo",
      name: "Volvo",
      src: "/alumni-logos/12-volvo.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "s-mark",
      name: "Alumni partner company",
      src: "/alumni-logos/13-s-mark.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "ey",
      name: "EY",
      src: "/alumni-logos/14-ey.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "ust",
      name: "UST",
      src: "/alumni-logos/15-ust.webp",
      sizeClass: "h-[25px] sm:h-[36px]",
    },
    {
      id: "pwc",
      name: "PwC",
      src: "/alumni-logos/16-pwc.webp",
      sizeClass: "h-[21px] sm:h-[29px]",
    },
  ],
];

const TOTAL_COMPANY_LOGOS = ALUMNI_COMPANY_ROWS.reduce((sum, row) => sum + row.length, 0);

const TILE_TILTS = [-1.3, 1.1, -0.8, 1.4, -1.1, 0.9, -1.4, 1.2, -0.7, 1.3];

const CARD_SHELL_CLASS =
  "group relative h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-border/90 bg-card p-1.5 text-left shadow-[0_22px_50px_-16px_rgba(15,23,42,0.22)] transition-[border-color,box-shadow] duration-300 hover:border-primary/80 hover:shadow-[0_28px_60px_-16px_rgba(15,23,42,0.3),0_0_0_1px_color-mix(in_oklab,var(--primary)_35%,transparent)]";

const preloadedUrls = new Set<string>();

function preloadImage(src: string | undefined) {
  if (!src || typeof window === "undefined" || typeof Image === "undefined") return;
  if (preloadedUrls.has(src)) return;
  preloadedUrls.add(src);
  const loader = new Image();
  loader.decoding = "async";
  loader.src = src;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Computes large landscape card dimensions tuned to fill the viewport width & height cleanly. */
function getReelMetrics(w: number, h: number): ReelMetrics {
  const maxCardH = Math.max(180, Math.round(h * 0.78));
  if (w >= 1280) {
    const gap = 28;
    const cardW = clamp(Math.round((w - 90) / 3.55), 320, 460);
    const cardH = Math.min(Math.round(cardW * 0.65), maxCardH);
    return { cardW, cardH, gap };
  }
  if (w >= 640) {
    const gap = 22;
    const cardW = clamp(Math.round(w * 0.44), 280, 380);
    const cardH = Math.min(Math.round(cardW * 0.65), maxCardH);
    return { cardW, cardH, gap };
  }
  const gap = 16;
  const cardW = clamp(Math.round(w * 0.78), 250, 320);
  const cardH = Math.min(Math.round(cardW * 0.64), maxCardH);
  return { cardW, cardH, gap };
}

/** Splits a cohort's alumni photos into two balanced mosaic rows matching the print-collage composition. */
function splitMosaicRows(photos: string[]): [string[], string[]] {
  const topCount = Math.ceil(photos.length / 2);
  return [photos.slice(0, topCount), photos.slice(topCount)];
}

export function AlumniYearReel({
  cohorts,
  onSelectYear,
}: {
  cohorts: AlumniYearCardData[];
  onSelectYear: (year: string) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const collageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number>(0);
  const cosmicProgressRef = useRef<number>(0.18);

  const scrollOffsetRef = useRef<number>(0);
  const speedRef = useRef<number>(BASE_SPEED_PX_PER_SEC);
  const lastFrameRef = useRef<number | null>(null);
  const hoveredSlotRef = useRef<number | null>(null);
  const focusedSlotRef = useRef<number | null>(null);
  const hoverMixRef = useRef<number[]>([]);
  const lastTouchTimeRef = useRef<number>(-Infinity);
  const wakeReelRef = useRef<(() => void) | null>(null);

  const [stageSize, setStageSize] = useState({ w: 1280, h: 460 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highlightedLogoIdx, setHighlightedLogoIdx] = useState<number | null>(null);
  const [allLogosVisible, setAllLogosVisible] = useState(false);

  const metrics = useMemo(
    () => getReelMetrics(stageSize.w, stageSize.h),
    [stageSize.w, stageSize.h],
  );
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;
  const stageWRef = useRef(stageSize.w);
  stageWRef.current = stageSize.w;

  const preloadCohort = (cohort: AlumniYearCardData | undefined) => {
    if (!cohort) return;
    for (const photo of cohort.photos) {
      preloadImage(photo);
    }
  };

  // Preload only the primary cohort on mount; other cohorts preload on hover/focus/touch so lazy loading works
  useEffect(() => {
    preloadCohort(cohorts[0]);
  }, [cohorts]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Randomly highlight one company logo at a time like a blinking light, then show all together after 3.5s
  useEffect(() => {
    if (reducedMotion || TOTAL_COMPANY_LOGOS === 0) {
      setHighlightedLogoIdx(null);
      setAllLogosVisible(true);
      return;
    }

    setAllLogosVisible(false);
    let current = Math.floor(Math.random() * TOTAL_COMPANY_LOGOS);
    setHighlightedLogoIdx(current);

    const intervalId = window.setInterval(() => {
      let next = Math.floor(Math.random() * TOTAL_COMPANY_LOGOS);
      if (TOTAL_COMPANY_LOGOS > 1 && next === current) {
        next =
          (current + 1 + Math.floor(Math.random() * (TOTAL_COMPANY_LOGOS - 1))) %
          TOTAL_COMPANY_LOGOS;
      }
      current = next;
      setHighlightedLogoIdx(next);
    }, LOGO_BLINK_INTERVAL_MS);

    const revealId = window.setTimeout(() => {
      window.clearInterval(intervalId);
      setHighlightedLogoIdx(null);
      setAllLogosVisible(true);
    }, LOGO_REVEAL_DELAY_MS);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(revealId);
    };
  }, [reducedMotion]);

  // Track responsive stage width & available vertical height via ResizeObserver (no per-frame layout reads)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize((prev) =>
          Math.abs(prev.w - rect.width) > 1 || Math.abs(prev.h - rect.height) > 1
            ? { w: rect.width, h: rect.height }
            : prev,
        );
      }
    };
    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build seamless multi-copy slot list (first set holds accessible <button> elements)
  const slots = useMemo(() => {
    const items: Array<{
      slotIdx: number;
      cohortIdx: number;
      isPrimary: boolean;
      cohort: AlumniYearCardData;
    }> = [];
    for (let copy = 0; copy < REEL_COPIES; copy++) {
      for (let c = 0; c < cohorts.length; c++) {
        items.push({
          slotIdx: copy * cohorts.length + c,
          cohortIdx: c,
          isPrimary: copy === 0,
          cohort: cohorts[c]!,
        });
      }
    }
    return items;
  }, [cohorts]);

  // Continuous GPU-composited rAF marquee with smooth velocity damping, 3D arc depth, and collage parallax
  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    const count = cohorts.length;
    const totalSlots = count * REEL_COPIES;
    if (count === 0) return;

    if (hoverMixRef.current.length !== totalSlots) {
      hoverMixRef.current = new Array<number>(totalSlots).fill(0);
    }

    let cancelled = false;

    const applyTransforms = (dtSec: number): boolean => {
      const cur = metricsRef.current;
      const curW = Math.max(cur.cardW * 2, stageWRef.current);
      const step = cur.cardW + cur.gap;
      const cycleWidth = count * step;
      const totalWidth = totalSlots * step;
      const halfSpan = Math.max(curW * 0.55, step * 2);

      const isPaused = hoveredSlotRef.current !== null || focusedSlotRef.current !== null;
      const targetSpeed = reducedMotion || isPaused ? 0 : BASE_SPEED_PX_PER_SEC;
      const speedAlpha = reducedMotion ? 1 : 1 - Math.exp(-SPEED_DAMPING * dtSec);
      speedRef.current += (targetSpeed - speedRef.current) * speedAlpha;
      if (Math.abs(targetSpeed - speedRef.current) < 0.05) {
        speedRef.current = targetSpeed;
      }

      if (!reducedMotion && cycleWidth > 0) {
        scrollOffsetRef.current = (scrollOffsetRef.current + speedRef.current * dtSec) % cycleWidth;
      } else if (reducedMotion) {
        scrollOffsetRef.current = 0;
      }

      const hoverAlpha = reducedMotion ? 1 : 1 - Math.exp(-HOVER_DAMPING * dtSec);
      const activeSlot = hoveredSlotRef.current ?? focusedSlotRef.current;
      const centerAnchor = (count - 1) / 2;
      let hoverSettled = true;

      for (let i = 0; i < totalSlots; i++) {
        const slotEl = slotRefs.current[i];
        const collageEl = collageRefs.current[i];
        if (!slotEl) continue;

        const targetMix = activeSlot === i ? 1 : 0;
        const prevMix = hoverMixRef.current[i] ?? 0;
        let mix = prevMix + (targetMix - prevMix) * hoverAlpha;
        if (Math.abs(targetMix - mix) < 0.001) {
          mix = targetMix;
        } else {
          hoverSettled = false;
        }
        hoverMixRef.current[i] = mix;

        const rawPos = (i - centerAnchor) * step - scrollOffsetRef.current;
        let dx = ((rawPos % totalWidth) + totalWidth) % totalWidth;
        if (dx > totalWidth / 2) dx -= totalWidth;

        const norm = clamp(dx / halfSpan, -1.35, 1.35);
        const absNorm = Math.abs(norm);

        const baseRotY = -norm * 8.5;
        const baseY = Math.pow(absNorm, 1.6) * 14;
        const baseZ = -Math.pow(absNorm, 1.4) * 56;
        const baseScale = 1.03 - Math.min(0.11, absNorm * 0.08);

        const scale = lerp(baseScale, 1.085, mix);
        const z = lerp(baseZ, 44, mix);
        const y = lerp(baseY, -6, mix);
        const rotY = lerp(baseRotY, 0, mix);

        slotEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        slotEl.style.zIndex = mix > 0.15 ? "50" : String(Math.round(30 - absNorm * 12));

        if (collageEl) {
          const parallaxX = reducedMotion ? 0 : -norm * 12 * (1 - mix * 0.6);
          const collageScale = lerp(1.04, 1.09, mix);
          collageEl.style.transform = `translate3d(${parallaxX.toFixed(2)}px, 0, 0) scale(${collageScale.toFixed(4)})`;
        }
      }

      if (reducedMotion) return false;
      const speedSettled = isPaused && speedRef.current === 0;
      return !(speedSettled && hoverSettled);
    };

    const tick = (now: number) => {
      rafRef.current = 0;
      if (cancelled || document.hidden || reducedMotion) return;
      const dtSec = Math.min(0.05, Math.max(0, (now - (lastFrameRef.current ?? now)) / 1000));
      lastFrameRef.current = now;
      const needsMore = applyTransforms(dtSec);
      if (needsMore && !cancelled && !document.hidden) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (cancelled) return;
      if (reducedMotion) {
        applyTransforms(0);
        return;
      }
      if (document.hidden) return;
      if (rafRef.current === 0) {
        lastFrameRef.current = performance.now();
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    wakeReelRef.current = wake;

    const onVisibilityChange = () => {
      if (cancelled) return;
      if (document.hidden) {
        if (rafRef.current !== 0) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
      } else {
        lastFrameRef.current = performance.now();
        if (reducedMotion) {
          applyTransforms(0);
        } else {
          const needsMore = applyTransforms(0);
          if (needsMore && rafRef.current === 0) {
            rafRef.current = requestAnimationFrame(tick);
          }
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    lastFrameRef.current = performance.now();
    const needsInitialLoop = applyTransforms(0);
    if (!reducedMotion && !document.hidden && needsInitialLoop) {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      cancelled = true;
      wakeReelRef.current = null;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [cohorts.length, reducedMotion]);

  useEffect(() => {
    wakeReelRef.current?.();
  }, [metrics, stageSize.w]);

  const handleCardSelect = (year: string) => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    hoveredSlotRef.current = null;
    focusedSlotRef.current = null;
    onSelectYear(year);
  };

  const handlePrimaryFocus = (slotIdx: number, cohort: AlumniYearCardData) => {
    focusedSlotRef.current = slotIdx;
    preloadCohort(cohort);
    const count = cohorts.length;
    if (count === 0) return;
    const step = metricsRef.current.cardW + metricsRef.current.gap;
    const cycleWidth = count * step;
    const centerAnchor = (count - 1) / 2;
    const totalWidth = count * REEL_COPIES * step;
    const rawPos = (slotIdx - centerAnchor) * step - scrollOffsetRef.current;
    let dx = ((rawPos % totalWidth) + totalWidth) % totalWidth;
    if (dx > totalWidth / 2) dx -= totalWidth;

    if (Math.abs(dx) > stageWRef.current * 0.44 && cycleWidth > 0) {
      const centeredOffset = ((slotIdx - centerAnchor) * step) % cycleWidth;
      scrollOffsetRef.current = (centeredOffset + cycleWidth) % cycleWidth;
    }
    wakeReelRef.current?.();
  };

  const renderMosaicRow = (
    rowPhotos: string[],
    rowOffset: number,
    eagerLoad: boolean,
    year: string,
    cohort: AlumniYearCardData,
  ) => (
    <div
      className="grid flex-1 gap-1.5"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, rowPhotos.length)}, minmax(0, 1fr))` }}
    >
      {rowPhotos.map((src, idx) => {
        const tilt = TILE_TILTS[(rowOffset + idx) % TILE_TILTS.length] ?? 0;
        const photoIndex = rowOffset + idx;
        const photoScale = cohort.photoScales?.[photoIndex];
        return (
          <div
            key={`${year}-tile-${rowOffset + idx}`}
            style={{ transform: `rotate(${tilt}deg)` }}
            className="relative h-full w-full overflow-hidden rounded-[6px] border border-slate-900/90 bg-slate-950 shadow-[0_3px_10px_rgba(2,6,23,0.45)]"
          >
            <img
              src={src}
              alt=""
              loading={eagerLoad ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
              style={{
                objectPosition: cohort.photoPositions?.[photoIndex] ?? "50% 20%",
                transform: photoScale ? `scale(${photoScale})` : undefined,
              }}
            />
          </div>
        );
      })}
    </div>
  );

  const renderCardBody = (cohort: AlumniYearCardData, slotIdx: number, eagerLoad: boolean) => {
    const [topRow, bottomRow] = splitMosaicRows(cohort.photos);

    return (
      <div className="relative h-full w-full overflow-hidden rounded-[11px] bg-slate-950">
        {/* Multi-member cohort print collage */}
        <div
          ref={(el) => {
            collageRefs.current[slotIdx] = el;
          }}
          style={{ willChange: "transform" }}
          className="absolute inset-0 flex flex-col gap-1.5 p-2 brightness-100 contrast-[1.03] transition-[filter] duration-300 group-hover:brightness-105 group-hover:saturate-110"
        >
          {renderMosaicRow(topRow, 0, eagerLoad, cohort.year, cohort)}
          {bottomRow.length > 0 &&
            renderMosaicRow(bottomRow, topRow.length, eagerLoad, cohort.year, cohort)}
        </div>

        {/* Focused lower scrim so year label stays crisp without darkening upper portraits */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/82 via-slate-950/24 to-transparent transition-opacity duration-300 group-hover:opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 50% at 14% 100%, rgba(2, 6, 23, 0.78) 0%, transparent 68%)",
          }}
        />

        <div className="relative z-10 flex h-full w-full flex-col justify-end p-4 sm:p-5">
          <div>
            <div className="acm-subheading text-[40px] leading-none tracking-normal text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] sm:text-[46px] lg:text-[50px]">
              {cohort.year}
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="h-[2px] w-7 rounded-full bg-primary transition-all duration-300 group-hover:w-12" />
              <span className="font-sans text-xs font-semibold tracking-[0.16em] uppercase text-white/95 transition-colors duration-300 group-hover:text-sky-300 sm:text-sm">
                Explore cohort
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="ACM Alumni Cohorts"
      className="acm-alumni-cosmic-stage abril-fatface-regular acm-alumni-typography relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-background via-background to-secondary/50 text-foreground select-none"
    >
      {/* Cosmic obsidian-navy & starfield atmosphere matching the Home showcase */}
      <CosmicAtmosphereBackground progressRef={cosmicProgressRef} reducedMotion={reducedMotion} />

      {/* Compact editorial header matching ACM site typography */}
      <header className="relative z-20 mx-auto w-full max-w-5xl px-4 pt-4 pb-0.5 text-center sm:px-6 sm:pt-6 sm:pb-1">
        <h1 className="mt-1 pb-1 text-[32px] leading-[1.08] tracking-normal text-foreground dark:text-white sm:mt-2 sm:text-[56px] lg:text-[62px]">
          Once ACM. Always ACM.
        </h1>
        <p className="mx-auto mt-1.5 max-w-2xl text-sm leading-[1.55] text-foreground/80 dark:text-white sm:mt-2 sm:text-lg">
          The builders and leaders who shaped each chapter era and carried that energy into what
          came next.
        </p>
      </header>

      {/* Short alumni community introduction between header and years reel */}
      <div className="relative z-20 mx-auto w-full max-w-3xl px-4 pt-1 pb-1.5 text-center sm:px-6 sm:pt-1.5 sm:pb-2">
        <h2 className="text-[19px] leading-[1.25] tracking-[0.04em] text-foreground dark:text-white sm:text-[26px]">
          A Living Legacy of Builders &amp; Mentors
        </h2>
        <div
          aria-label="Companies our alumni have joined"
          data-alumni-companies
          data-logos-settled={allLogosVisible ? "true" : "false"}
          className="mx-auto mt-3 flex w-fit max-w-full flex-col items-center gap-y-2 rounded-xl border border-border/60 bg-[#050b18] px-4 py-2.5 shadow-[0_16px_40px_-14px_rgba(2,6,23,0.45)] sm:mt-4 sm:gap-y-2.5 sm:rounded-2xl sm:px-9 sm:py-3.5"
        >
          {ALUMNI_COMPANY_ROWS.map((row, rowIdx) => {
            const rowOffset = ALUMNI_COMPANY_ROWS.slice(0, rowIdx).reduce(
              (sum, prev) => sum + prev.length,
              0,
            );
            return (
              <div
                key={`company-row-${rowIdx}`}
                data-company-row={rowIdx + 1}
                className="flex items-center justify-center gap-x-3 sm:gap-x-8"
              >
                {row.map((logo, colIdx) => {
                  const flatIdx = rowOffset + colIdx;
                  const isHighlighted = !allLogosVisible && highlightedLogoIdx === flatIdx;
                  const isLit = allLogosVisible || isHighlighted;

                  return (
                    <span
                      key={logo.id}
                      data-company-logo={logo.id}
                      data-logo-highlighted={isHighlighted ? "true" : "false"}
                      style={{
                        opacity: isLit ? 1 : 0.32,
                        transform: isHighlighted
                          ? "scale(1.16)"
                          : allLogosVisible
                            ? "scale(1)"
                            : "scale(0.96)",
                        filter: isHighlighted
                          ? "drop-shadow(0 0 10px rgba(56, 189, 248, 0.72)) drop-shadow(0 0 3px rgba(255, 255, 255, 0.45))"
                          : "none",
                        transition: reducedMotion
                          ? "none"
                          : "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 360ms cubic-bezier(0.22, 1, 0.36, 1), filter 320ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      className="inline-flex shrink-0 items-center justify-center will-change-transform"
                    >
                      <img
                        src={logo.src}
                        alt={logo.name}
                        loading="eager"
                        decoding="async"
                        draggable={false}
                        className={`${logo.sizeClass} w-auto object-contain select-none`}
                      />
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Full-bleed horizontal cinematic 3D reel */}
      <div className="relative z-10 flex w-full flex-1 items-center justify-center py-1.5 sm:py-2">
        <div
          ref={stageRef}
          className="relative flex min-h-[250px] w-full flex-1 items-center justify-center overflow-hidden border-y border-border/35"
          style={{
            perspective: "1450px",
            perspectiveOrigin: "50% 50%",
          }}
        >
          {/* Soft theme-matched edge vignettes */}
          <div
            aria-hidden="true"
            className="acm-alumni-reel-edge-left pointer-events-none absolute inset-y-0 left-0 z-40 w-8 sm:w-20"
          />
          <div
            aria-hidden="true"
            className="acm-alumni-reel-edge-right pointer-events-none absolute inset-y-0 right-0 z-40 w-8 sm:w-20"
          />

          <div
            className="relative flex items-center justify-center"
            style={{ width: 0, height: 0, transformStyle: "preserve-3d" }}
          >
            {slots.map(({ slotIdx, cohortIdx, isPrimary, cohort }) => (
              <div
                key={`reel-slot-${slotIdx}`}
                ref={(el) => {
                  slotRefs.current[slotIdx] = el;
                }}
                style={{
                  position: "absolute",
                  left: -metrics.cardW / 2,
                  top: -metrics.cardH / 2,
                  width: metrics.cardW,
                  height: metrics.cardH,
                  willChange: "transform",
                  transformStyle: "preserve-3d",
                }}
              >
                {isPrimary ? (
                  <button
                    type="button"
                    aria-label={cohort.year}
                    onClick={() => handleCardSelect(cohort.year)}
                    onPointerDown={(e) => {
                      preloadCohort(cohort);
                      if (e.pointerType !== "mouse") {
                        lastTouchTimeRef.current = performance.now();
                        hoveredSlotRef.current = null;
                        wakeReelRef.current?.();
                      }
                    }}
                    onMouseEnter={() => {
                      preloadCohort(cohort);
                      if (performance.now() - lastTouchTimeRef.current >= 700) {
                        hoveredSlotRef.current = slotIdx;
                        wakeReelRef.current?.();
                      }
                    }}
                    onMouseLeave={() => {
                      if (hoveredSlotRef.current === slotIdx) {
                        hoveredSlotRef.current = null;
                        wakeReelRef.current?.();
                      }
                    }}
                    onFocus={() => handlePrimaryFocus(slotIdx, cohort)}
                    onBlur={() => {
                      if (focusedSlotRef.current === slotIdx) {
                        focusedSlotRef.current = null;
                        wakeReelRef.current?.();
                      }
                    }}
                    className={`${CARD_SHELL_CLASS} focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring`}
                  >
                    {renderCardBody(cohort, slotIdx, cohortIdx === 0)}
                  </button>
                ) : (
                  <div
                    aria-hidden="true"
                    onClick={() => handleCardSelect(cohort.year)}
                    onPointerDown={(e) => {
                      preloadCohort(cohort);
                      if (e.pointerType !== "mouse") {
                        lastTouchTimeRef.current = performance.now();
                        hoveredSlotRef.current = null;
                        wakeReelRef.current?.();
                      }
                    }}
                    onMouseEnter={() => {
                      preloadCohort(cohort);
                      if (performance.now() - lastTouchTimeRef.current >= 700) {
                        hoveredSlotRef.current = slotIdx;
                        wakeReelRef.current?.();
                      }
                    }}
                    onMouseLeave={() => {
                      if (hoveredSlotRef.current === slotIdx) {
                        hoveredSlotRef.current = null;
                        wakeReelRef.current?.();
                      }
                    }}
                    className={CARD_SHELL_CLASS}
                  >
                    {renderCardBody(cohort, slotIdx, false)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
