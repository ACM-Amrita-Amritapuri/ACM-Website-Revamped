import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CosmicAtmosphereBackground } from "@/components/CosmicAtmosphereBackground";

export type AlumniGalleryPerson = {
  name: string;
  role: string;
  area?: string;
  photo: string;
  photoPosition?: string;
  photoScale?: number;
};

type GalleryPhase = "revealing" | "complete";
type GalleryStage = "revealing" | "ring" | "showcase";

type ResponsiveMetrics = {
  centerW: number;
  centerH: number;
  ringW: number;
  ringH: number;
  radius: number;
  stripW: number;
  stripH: number;
};

const REVEAL_ENTER_MS = 400;
const REVEAL_HOLD_MS = 600;
const REVEAL_STEP_MS = REVEAL_ENTER_MS + REVEAL_HOLD_MS; // 1000ms (1 second) per alumnus
const SPRING_SETTLE_SEC = 1.1;
const RING_SETTLE_WAIT_MS = 1400; // Allow circular stack to settle completely before transition
const SHOWCASE_SETTLE_MS = 1150; // Smooth transition from settled ring -> final showcase
const RING_DEG_PER_SEC = 360 / 40; // Gentle ambient rotation while circular stack forms/settles
const DRAG_THRESHOLD_PX = 6;
const INERTIA_DECAY = 4.2;
const TOUCH_MOUSE_GUARD_MS = 700;

const preloadedCohortPhotos = new Set<string>();

function preloadPhoto(src: string | undefined) {
  if (!src || typeof window === "undefined" || typeof Image === "undefined") return;
  if (preloadedCohortPhotos.has(src)) return;
  preloadedCohortPhotos.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutCubic = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** Normalizes an angular delta in degrees to (-180, 180]. */
function normalizeAngleDelta(deg: number): number {
  let d = ((((deg + 180) % 360) + 360) % 360) - 180;
  if (d <= -180) d += 360;
  return d;
}

/** Analytical unit step response for spring(stiffness = 120, damping = 16, mass = 1). */
function springStep(tSec: number): number {
  if (tSec <= 0) return 0;
  if (tSec >= SPRING_SETTLE_SEC) return 1;
  const w0 = Math.sqrt(120);
  const zeta = 16 / (2 * w0); // ~0.7303
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  const env = Math.exp(-zeta * w0 * tSec);
  return (
    1 - env * (Math.cos(wd * tSec) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tSec))
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

/** Responsive dimensions for Spotlight, Circular Stack, and Final Horizontal Showcase Strip. */
function getMetrics(w: number, h: number): ResponsiveMetrics {
  const minSide = Math.min(w, h);
  if (w >= 1024) {
    const ringW = 150;
    const ringH = 205;
    const targetR = Math.min(300, Math.round(minSide * 0.4));
    const maxVertR = Math.max(180, Math.floor(h / 2 - ringH / 2 - 44));
    return {
      centerW: 260,
      centerH: 350,
      ringW,
      ringH,
      radius: Math.min(targetR, maxVertR),
      stripW: 162,
      stripH: 222,
    };
  }
  if (w >= 640) {
    const ringW = 120;
    const ringH = 165;
    const targetR = Math.min(220, Math.round(minSide * 0.4));
    const maxVertR = Math.max(140, Math.floor(h / 2 - ringH / 2 - 42));
    return {
      centerW: 200,
      centerH: 270,
      ringW,
      ringH,
      radius: Math.min(targetR, maxVertR),
      stripW: 132,
      stripH: 180,
    };
  }
  // Mobile (<640px)
  const ringW = 80;
  const ringH = 110;
  const targetR = Math.min(130, Math.round(minSide * 0.4));
  const maxHorizR = Math.max(84, Math.floor((w - ringW - 16) / 2));
  const maxVertR = Math.max(84, Math.floor(h / 2 - ringH / 2 - 44));
  return {
    centerW: 160,
    centerH: 215,
    ringW,
    ringH,
    radius: Math.min(targetR, maxHorizR, maxVertR),
    stripW: 96,
    stripH: 132,
  };
}

export function AlumniCinematicGallery({
  year,
  people,
  onBack,
}: {
  year: string;
  people: AlumniGalleryPerson[];
  onBack: () => void;
}) {
  const clipId = useId().replace(/:/g, "");
  const stageRef = useRef<HTMLDivElement>(null);
  const ringLayerRef = useRef<HTMLDivElement>(null);
  const cohortTitleRef = useRef<HTMLDivElement>(null);
  const kineticTitleWrapRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<SVGGElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number>(0);

  const peopleRef = useRef(people);
  peopleRef.current = people;
  const cohortKey = useMemo(() => `${year}:${people.map((p) => p.name).join("|")}`, [year, people]);

  const ringJoinTimeRef = useRef<Record<number, number>>({});
  const hoveredRef = useRef<number | null>(null);
  const spotlightRef = useRef<number | null>(null);
  const phaseRef = useRef<GalleryPhase>("revealing");
  const galleryStageRef = useRef<GalleryStage>("revealing");
  const revealIndexRef = useRef<number>(0);
  const ringAngleRef = useRef<number>(0);
  const marqueePxRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const cosmicProgressRef = useRef<number>(0.24);
  const renderOnDemandRef = useRef<(() => void) | null>(null);

  // Pointer/touch/wheel interaction state
  const activePointerIdRef = useRef<number | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragCapturedRef = useRef<boolean>(false);
  const dragStartPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragLastPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragLastAngleRef = useRef<number>(0);
  const dragLastTimeRef = useRef<number>(0);
  const angularVelocityRef = useRef<number>(0);
  const suppressNextClickRef = useRef<boolean>(false);
  const suppressClickTimerRef = useRef<number>(0);
  const lastTouchTimeRef = useRef<number>(-Infinity);

  const [stageSize, setStageSize] = useState({ w: 1024, h: 760 });
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;

  const [phase, setPhase] = useState<GalleryPhase>("revealing");
  const [galleryStage, setGalleryStage] = useState<GalleryStage>("revealing");
  const [revealIndex, setRevealIndex] = useState<number>(0);
  const [ringCount, setRingCount] = useState<number>(0);
  const [spotlightIndex, setSpotlightIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [frontRingIndex, setFrontRingIndex] = useState<number>(0);
  const [failedMap, setFailedMap] = useState<Record<number, boolean>>({});
  const [reducedMotion, setReducedMotion] = useState(false);

  const metrics = useMemo(() => getMetrics(stageSize.w, stageSize.h), [stageSize.w, stageSize.h]);
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  useEffect(() => {
    spotlightRef.current = spotlightIndex;
  }, [spotlightIndex]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    for (const p of peopleRef.current) {
      preloadPhoto(p.photo);
    }
  }, [cohortKey]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize((prev) =>
          Math.abs(prev.w - rect.width) > 2 || Math.abs(prev.h - rect.height) > 2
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

  useEffect(() => {
    ringJoinTimeRef.current = {};
    hoveredRef.current = null;
    spotlightRef.current = null;
    phaseRef.current = "revealing";
    galleryStageRef.current = "revealing";
    revealIndexRef.current = 0;
    ringAngleRef.current = 0;
    marqueePxRef.current = 0;
    lastFrameTimeRef.current = null;
    activePointerIdRef.current = null;
    isDraggingRef.current = false;
    dragCapturedRef.current = false;
    angularVelocityRef.current = 0;
    suppressNextClickRef.current = false;
    setFailedMap({});
    setSpotlightIndex(null);
    setHoveredIndex(null);
    setFrontRingIndex(0);
    setRingCount(0);
    setRevealIndex(0);
    setPhase("revealing");
    setGalleryStage("revealing");
  }, [cohortKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (phaseRef.current === "complete" && spotlightRef.current !== null) {
          const prev = spotlightRef.current;
          ringJoinTimeRef.current[prev] = performance.now();
          spotlightRef.current = null;
          setSpotlightIndex(null);
        } else {
          onBack();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  useEffect(() => {
    const resetDragState = () => {
      activePointerIdRef.current = null;
      isDraggingRef.current = false;
      dragCapturedRef.current = false;
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      const pid = e.pointerId ?? 0;
      if (activePointerIdRef.current === pid) {
        resetDragState();
      }
    };
    window.addEventListener("blur", resetDragState);
    window.addEventListener("contextmenu", resetDragState);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    return () => {
      window.removeEventListener("blur", resetDragState);
      window.removeEventListener("contextmenu", resetDragState);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
      window.clearTimeout(suppressClickTimerRef.current);
    };
  }, []);

  // Main animation loop:
  // 1) Reveal 1-by-1 -> 2) Circular stack -> 3) Pinned video kinetic photo-masked cohort + horizontal strip
  useEffect(() => {
    let cancelled = false;
    cancelAnimationFrame(rafRef.current);

    const list = peopleRef.current;
    if (list.length === 0) {
      phaseRef.current = "complete";
      galleryStageRef.current = "showcase";
      setPhase("complete");
      setGalleryStage("showcase");
      return;
    }

    let startTime = performance.now();
    let hiddenAt: number | null = document.hidden ? startTime : null;
    let reducedTimer = 0;
    lastFrameTimeRef.current = startTime;
    ringAngleRef.current = 0;
    marqueePxRef.current = 0;
    const totalRevealMs = list.length * REVEAL_STEP_MS;
    let lastRevealIdx = 0;
    let lastRingCount = 0;
    let lastPhase: GalleryPhase = "revealing";
    let lastStage: GalleryStage = "revealing";
    let lastFrontIdx = 0;

    // SVG text mask strip tile dimensions (continuous horizontal photo marquee inside large cohort text)
    const tileW = 240;
    const totalTrackW = Math.max(tileW, list.length * tileW);

    const renderFrame = (now: number) => {
      if (cancelled) return;
      const currentPeople = peopleRef.current;
      const totalPeople = currentPeople.length;
      const elapsed = Math.max(0, now - startTime);
      const dtSec = Math.min(0.05, Math.max(0, (now - (lastFrameTimeRef.current ?? now)) / 1000));
      lastFrameTimeRef.current = now;

      const curMetrics = metricsRef.current;
      const curSize = stageSizeRef.current;
      const flyScaleStart = curMetrics.centerW / curMetrics.ringW;
      const stripScale = curMetrics.stripW / curMetrics.ringW;

      if (elapsed < totalRevealMs) {
        const idx = Math.min(totalPeople - 1, Math.floor(elapsed / REVEAL_STEP_MS));
        if (idx !== lastRevealIdx) {
          for (let k = lastRevealIdx; k < idx; k++) {
            if (ringJoinTimeRef.current[k] === undefined) {
              ringJoinTimeRef.current[k] = startTime + (k + 1) * REVEAL_STEP_MS;
            }
          }
          lastRevealIdx = idx;
          revealIndexRef.current = idx;
          setRevealIndex(idx);
        }
        if (idx !== lastRingCount) {
          lastRingCount = idx;
          setRingCount(idx);
        }
      } else {
        for (let k = lastRevealIdx; k < totalPeople; k++) {
          if (ringJoinTimeRef.current[k] === undefined) {
            ringJoinTimeRef.current[k] = startTime + (k + 1) * REVEAL_STEP_MS;
          }
        }
        if (lastRingCount !== totalPeople) {
          lastRingCount = totalPeople;
          setRingCount(totalPeople);
        }
        if (lastPhase !== "complete") {
          lastPhase = "complete";
          phaseRef.current = "complete";
          setPhase("complete");
        }
      }

      const tPost = Math.max(0, elapsed - totalRevealMs);
      let nextStage: GalleryStage = "revealing";
      if (lastPhase === "complete") {
        nextStage = reducedMotion || tPost >= RING_SETTLE_WAIT_MS ? "showcase" : "ring";
      }
      if (nextStage !== lastStage) {
        lastStage = nextStage;
        galleryStageRef.current = nextStage;
        setGalleryStage(nextStage);
      }

      const showcaseBlend =
        reducedMotion && lastPhase === "complete"
          ? 1
          : lastPhase === "complete" && tPost > RING_SETTLE_WAIT_MS
            ? easeInOutCubic((tPost - RING_SETTLE_WAIT_MS) / SHOWCASE_SETTLE_MS)
            : 0;

      const countInRing = lastPhase === "complete" ? totalPeople : lastRevealIdx;

      if (!reducedMotion && countInRing > 0 && !isDraggingRef.current) {
        if (Math.abs(angularVelocityRef.current) > 0.25) {
          ringAngleRef.current = (ringAngleRef.current + angularVelocityRef.current * dtSec) % 360;
          angularVelocityRef.current *= Math.exp(-INERTIA_DECAY * dtSec);
          if (Math.abs(angularVelocityRef.current) <= 0.25) {
            angularVelocityRef.current = 0;
          }
        } else {
          const autoRate = lerp(RING_DEG_PER_SEC, RING_DEG_PER_SEC * 1.4, showcaseBlend);
          ringAngleRef.current = (ringAngleRef.current + autoRate * dtSec) % 360;
        }
      }

      // Continuous horizontal marquee flow inside the kinetic photo-clipped typography (`ashmation` reference)
      if (!reducedMotion && showcaseBlend > 0.01) {
        const speedPx = lerp(65, 135, showcaseBlend) + Math.abs(angularVelocityRef.current) * 1.2;
        marqueePxRef.current = (marqueePxRef.current + speedPx * dtSec) % totalTrackW;
      }
      if (marqueeTrackRef.current) {
        marqueeTrackRef.current.setAttribute(
          "transform",
          `translate(${(-marqueePxRef.current).toFixed(1)}, 0)`,
        );
      }
      if (kineticTitleWrapRef.current) {
        kineticTitleWrapRef.current.style.opacity = showcaseBlend.toFixed(3);
        const yOff = lerp(24, -Math.min(115, curSize.h * 0.16), showcaseBlend);
        kineticTitleWrapRef.current.style.transform = `translate3d(0, ${yOff.toFixed(1)}px, 0) scale(${lerp(0.92, 1, showcaseBlend).toFixed(4)})`;
      }
      if (cohortTitleRef.current) {
        // Crossfade plain center year label cleanly out as photo-clipped kinetic title emerges
        cohortTitleRef.current.style.opacity = (1 - showcaseBlend).toFixed(3);
      }

      // Compute clean full-width horizontal ribbon geometry for foreground alumni cards (30px stage margins)
      const edgePad = curSize.w >= 640 ? 30 : 16;
      const usableW = Math.max(300, curSize.w - edgePad * 2);
      const cardStep = Math.max(
        curMetrics.stripW + (curSize.w >= 640 ? 22 : 12),
        usableW / Math.max(3, Math.min(totalPeople, 6)),
      );
      const totalRibbonW = Math.max(cardStep, totalPeople * cardStep);
      const halfRibbonW = totalRibbonW * 0.5;
      const ribbonY =
        curSize.h >= 680 ? Math.min(148, curSize.h * 0.2) : Math.min(110, curSize.h * 0.18);

      const isAnyHovered =
        lastPhase === "complete" && !isDraggingRef.current && hoveredRef.current !== null;
      let bestFrontIdx = lastFrontIdx;
      let bestFrontScore = Infinity;

      for (let k = 0; k < countInRing; k++) {
        const slotEl = slotRefs.current[k];
        const cardEl = cardRefs.current[k];
        if (!slotEl || !cardEl) continue;

        if (lastPhase === "complete" && spotlightRef.current === k) {
          cardEl.style.opacity = "0";
          cardEl.style.pointerEvents = "none";
          continue;
        }

        // Upright circular stack coordinates
        const angleDeg = (k / totalPeople) * 360 - 90 + ringAngleRef.current;
        const rad = (angleDeg * Math.PI) / 180;
        const ringTargetX = Math.cos(rad) * curMetrics.radius;
        const ringTargetY = Math.sin(rad) * curMetrics.radius - 14;

        const joinedAt = ringJoinTimeRef.current[k] ?? now;
        const flySec = (now - joinedAt) / 1000;
        const s = reducedMotion ? 1 : springStep(Math.max(0, flySec));
        const floatY = reducedMotion ? 0 : Math.sin(now * 0.0014 + k * 0.85) * 3.5 * s;

        const ringX = ringTargetX * s;
        const ringY = ringTargetY * s + floatY;
        const ringZ = Math.sin(rad) * 18 * s;

        // Clean horizontal looping showcase ribbon synchronized with ringAngleRef
        const linearRaw = (((k / totalPeople + ringAngleRef.current / 360) % 1) + 1) % 1;
        const ribbonX = linearRaw * totalRibbonW - halfRibbonW;
        const wrapMargin = halfRibbonW - cardStep * 0.5;
        const edgeFade =
          Math.abs(ribbonX) > usableW * 0.5 + cardStep * 0.2
            ? Math.max(
                0,
                1 - (Math.abs(ribbonX) - usableW * 0.5 - cardStep * 0.2) / (cardStep * 0.65),
              )
            : 1;
        const wrappingInvisible = Math.abs(ribbonX) > wrapMargin ? edgeFade : 1;

        const frontScore =
          showcaseBlend > 0.35 ? Math.abs(ribbonX) : Math.abs(normalizeAngleDelta(angleDeg + 90));
        if (frontScore < bestFrontScore) {
          bestFrontScore = frontScore;
          bestFrontIdx = k;
        }

        const x = lerp(ringX, ribbonX, showcaseBlend);
        const y = lerp(ringY, ribbonY, showcaseBlend);
        const z = lerp(ringZ, 0, showcaseBlend);
        const baseScale = lerp(lerp(flyScaleStart, 1, s), stripScale, showcaseBlend);
        const baseOpacity = lerp(1, clamp(wrappingInvisible, 0, 1), showcaseBlend);

        const isHovered =
          lastPhase === "complete" && !isDraggingRef.current && hoveredRef.current === k;
        const scale = isHovered ? Math.max(baseScale * 1.08, 1.12) : baseScale;

        cardEl.style.pointerEvents =
          lastPhase === "complete" && baseOpacity > 0.35 ? "auto" : "none";

        slotEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px)`;
        slotEl.style.zIndex = isHovered
          ? "70"
          : showcaseBlend > 0.45
            ? String(Math.max(10, Math.round(45 - Math.abs(ribbonX) * 0.04)))
            : s < 0.98
              ? "22"
              : String(Math.round(20 + Math.sin(rad) * 8));

        cardEl.style.transform = `rotate(0deg) scale(${scale.toFixed(4)})`;
        const finalOpacity = isAnyHovered && !isHovered ? baseOpacity * 0.7 : baseOpacity;
        cardEl.style.opacity = String(Number(finalOpacity.toFixed(3)));
        cardEl.style.boxShadow = isHovered
          ? "0 24px 48px -10px rgba(0, 0, 0, 0.52)"
          : "0 14px 30px -10px rgba(0, 0, 0, 0.36)";
      }

      if (lastPhase === "complete" && countInRing > 0 && bestFrontIdx !== lastFrontIdx) {
        lastFrontIdx = bestFrontIdx;
        setFrontRingIndex(bestFrontIdx);
      }
    };

    const scheduleReducedStep = () => {
      window.clearTimeout(reducedTimer);
      reducedTimer = 0;
      if (cancelled || !reducedMotion || document.hidden || lastPhase === "complete") return;
      const now = performance.now();
      const elapsed = Math.max(0, now - startTime);
      const nextStepIdx = Math.floor(elapsed / REVEAL_STEP_MS) + 1;
      const nextStepAt = startTime + Math.min(totalRevealMs, nextStepIdx * REVEAL_STEP_MS);
      const delay = Math.max(0, nextStepAt - now);
      reducedTimer = window.setTimeout(() => {
        reducedTimer = 0;
        if (cancelled || document.hidden) return;
        renderFrame(performance.now());
        scheduleReducedStep();
      }, delay);
    };

    const tick = (now: number) => {
      rafRef.current = 0;
      if (cancelled || document.hidden || reducedMotion) return;
      renderFrame(now);
      if (!cancelled && !document.hidden && !reducedMotion) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    renderOnDemandRef.current = () => {
      if (cancelled || document.hidden) return;
      renderFrame(performance.now());
    };

    const onVisibilityChange = () => {
      if (cancelled) return;
      if (document.hidden) {
        if (hiddenAt === null) hiddenAt = performance.now();
        if (rafRef.current !== 0) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        window.clearTimeout(reducedTimer);
        reducedTimer = 0;
        return;
      }
      const now = performance.now();
      if (hiddenAt !== null) {
        const hiddenDuration = Math.max(0, now - hiddenAt);
        startTime += hiddenDuration;
        for (const key of Object.keys(ringJoinTimeRef.current)) {
          const idx = Number(key);
          if (ringJoinTimeRef.current[idx] !== undefined) {
            ringJoinTimeRef.current[idx] += hiddenDuration;
          }
        }
        hiddenAt = null;
      }
      lastFrameTimeRef.current = now;
      if (reducedMotion) {
        renderFrame(now);
        scheduleReducedStep();
      } else if (rafRef.current === 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (reducedMotion) {
      if (!document.hidden) {
        renderFrame(startTime);
        scheduleReducedStep();
      }
    } else if (!document.hidden) {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      cancelled = true;
      renderOnDemandRef.current = null;
      window.clearTimeout(reducedTimer);
      reducedTimer = 0;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [cohortKey, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnDemandRef.current?.();
    }
  }, [reducedMotion, ringCount, phase, spotlightIndex, hoveredIndex, stageSize]);

  const isComplete = phase === "complete";
  const currentSpotlightIdx = isComplete ? spotlightIndex : revealIndex;
  const currentSpotlightPerson =
    currentSpotlightIdx !== null ? people[currentSpotlightIdx] : undefined;
  const activeBackdropIdx = clamp(
    phase === "revealing"
      ? revealIndex
      : spotlightIndex !== null
        ? spotlightIndex
        : hoveredIndex !== null
          ? hoveredIndex
          : frontRingIndex,
    0,
    Math.max(0, people.length - 1),
  );

  const isRecentTouch = () => performance.now() - lastTouchTimeRef.current < TOUCH_MOUSE_GUARD_MS;

  const getPointerAngleFromCenter = (
    clientX: number,
    clientY: number,
  ): { angle: number; dist: number } => {
    const el = ringLayerRef.current ?? stageRef.current;
    if (!el) return { angle: 0, dist: 0 };
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5 - 14;
    const dx = clientX - cx;
    const dy = clientY - cy;
    return {
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      dist: Math.hypot(dx, dy),
    };
  };

  const handleRingPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isComplete) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;

    const pid = e.pointerId ?? 0;
    if (activePointerIdRef.current !== null) return;

    if (e.pointerType !== "mouse") {
      lastTouchTimeRef.current = performance.now();
      hoveredRef.current = null;
      setHoveredIndex(null);
    }

    activePointerIdRef.current = pid;
    isDraggingRef.current = false;
    dragCapturedRef.current = false;
    angularVelocityRef.current = 0;

    dragStartPtRef.current = { x: e.clientX, y: e.clientY };
    dragLastPtRef.current = { x: e.clientX, y: e.clientY };
    dragLastTimeRef.current = performance.now();
    dragLastAngleRef.current = getPointerAngleFromCenter(e.clientX, e.clientY).angle;
  };

  const handleRingPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pid = e.pointerId ?? 0;
    if (!isComplete || activePointerIdRef.current !== pid) return;
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;

    if (e.pointerType !== "mouse") {
      lastTouchTimeRef.current = performance.now();
    }

    const dx = e.clientX - dragLastPtRef.current.x;

    if (!isDraggingRef.current) {
      if (
        Math.hypot(e.clientX - dragStartPtRef.current.x, e.clientY - dragStartPtRef.current.y) <
        DRAG_THRESHOLD_PX
      ) {
        return;
      }
      isDraggingRef.current = true;
      suppressNextClickRef.current = true;
      hoveredRef.current = null;
      setHoveredIndex(null);
      if (!dragCapturedRef.current) {
        try {
          e.currentTarget.setPointerCapture(pid);
          dragCapturedRef.current = true;
        } catch {
          // Pointer capture may be unavailable in synthetic environments
        }
      }
    }

    const now = performance.now();
    const dtSec = Math.max(0.004, (now - dragLastTimeRef.current) / 1000);
    const { angle, dist } = getPointerAngleFromCenter(e.clientX, e.clientY);

    let dAngle: number;
    if (galleryStageRef.current === "showcase" || dist <= 28) {
      const r = Math.max(110, metricsRef.current.radius);
      dAngle = (dx / r) * (180 / Math.PI) * 0.9;
    } else {
      dAngle = normalizeAngleDelta(angle - dragLastAngleRef.current);
    }

    if (Number.isFinite(dAngle)) {
      ringAngleRef.current = (ringAngleRef.current + dAngle) % 360;
      const instantVel = clamp(dAngle / dtSec, -420, 420);
      if (Number.isFinite(instantVel)) {
        angularVelocityRef.current = lerp(angularVelocityRef.current, instantVel, 0.45);
      }
    }

    if (Number.isFinite(angle)) {
      dragLastAngleRef.current = angle;
    }
    dragLastPtRef.current = { x: e.clientX, y: e.clientY };
    dragLastTimeRef.current = now;
    if (reducedMotion) {
      renderOnDemandRef.current?.();
    }
  };

  const endPointerInteraction = (e: React.PointerEvent<HTMLDivElement>) => {
    const pid = e.pointerId ?? 0;
    if (activePointerIdRef.current !== pid) return;

    if (e.pointerType !== "mouse") {
      lastTouchTimeRef.current = performance.now();
    }

    const wasDragging = isDraggingRef.current;
    if (dragCapturedRef.current) {
      try {
        if (e.currentTarget.hasPointerCapture?.(pid)) {
          e.currentTarget.releasePointerCapture(pid);
        }
      } catch {
        // Ignore release errors
      }
    }

    activePointerIdRef.current = null;
    isDraggingRef.current = false;
    dragCapturedRef.current = false;

    if (e.type === "pointercancel") {
      angularVelocityRef.current = 0;
    }

    if (wasDragging) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 80);
    } else {
      suppressNextClickRef.current = false;
    }
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (!isComplete || reducedMotion) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!Number.isFinite(delta) || delta === 0) return;
    const stepDeg = clamp(-delta * 0.085, -24, 24);
    ringAngleRef.current = (ringAngleRef.current + stepDeg) % 360;
    angularVelocityRef.current = clamp(stepDeg * 4.5, -260, 260);
  };

  const selectCardForSpotlight = (k: number) => {
    if (!isComplete || suppressNextClickRef.current) return;
    const prev = spotlightRef.current;
    if (prev !== null && prev !== k) {
      ringJoinTimeRef.current[prev] = performance.now();
    }
    hoveredRef.current = null;
    setHoveredIndex(null);
    spotlightRef.current = k;
    setSpotlightIndex(k);
  };

  const dismissSpotlightToRing = () => {
    if (!isComplete || spotlightRef.current === null || suppressNextClickRef.current) return;
    const prev = spotlightRef.current;
    ringJoinTimeRef.current[prev] = performance.now();
    spotlightRef.current = null;
    setSpotlightIndex(null);
  };

  // Duplicate year tiles twice seamlessly for continuous infinite horizontal text marquee clipping
  const doubledPeople = useMemo(() => [...people, ...people], [people]);
  const marqueeTileW = 240;

  return (
    <section
      ref={stageRef}
      aria-label={`${year} Alumni 3D Gallery`}
      data-gallery-stage={galleryStage}
      onWheel={handleStageWheel}
      onClick={(e) => {
        if (
          isComplete &&
          spotlightIndex !== null &&
          !(e.target as HTMLElement).closest("[data-alumni-ring-card]") &&
          !(e.target as HTMLElement).closest("[data-alumni-spotlight]") &&
          !(e.target as HTMLElement).closest("button")
        ) {
          dismissSpotlightToRing();
        }
      }}
      className="acm-alumni-cosmic-stage abril-fatface-regular acm-alumni-typography relative flex h-full min-h-[540px] w-full flex-col justify-between overflow-hidden bg-background text-foreground select-none"
    >
      <CosmicAtmosphereBackground progressRef={cosmicProgressRef} reducedMotion={reducedMotion} />

      {/* Enlarged, Clear Full-Screen Monochrome Portrait Backdrop framed cleanly (~30px desktop edges) */}
      <div
        aria-hidden="true"
        data-alumni-ambient-backdrop={String(activeBackdropIdx)}
        data-backdrop-photo={people[activeBackdropIdx]?.photo ?? ""}
        className="pointer-events-none absolute inset-4 z-[1] overflow-hidden rounded-2xl bg-[#070b14]/80 sm:inset-[30px]"
      >
        {people.map((person, idx) => {
          const isCurrent = idx === activeBackdropIdx && !failedMap[idx];
          const wasSeen = isComplete || idx <= revealIndex;
          if (!wasSeen || failedMap[idx]) return null;
          return (
            <img
              key={`${year}-backdrop-${person.name}`}
              src={person.photo}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
              style={{
                opacity: isCurrent ? 0.5 : 0,
                transform: isCurrent ? "scale(1.03)" : "scale(1.08)",
                filter: "blur(2.5px) grayscale(0.88) contrast(1.08) brightness(0.84)",
                transition: reducedMotion
                  ? "none"
                  : "opacity 650ms ease-in-out, transform 1050ms ease-out",
                willChange: "opacity, transform",
              }}
            />
          );
        })}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 76% 72% at 50% 42%, rgba(7, 11, 20, 0.14) 0%, rgba(7, 11, 20, 0.52) 68%, rgba(7, 11, 20, 0.88) 100%)",
          }}
        />
      </div>

      {/* Top HUD: Back Arrow */}
      <header className="relative z-40 flex items-center justify-between gap-4 px-5 py-5 sm:px-11 sm:py-10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Alumni years"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-4 py-2 text-xs font-semibold text-foreground shadow-soft backdrop-blur-md transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-primary" />
          <span>Back to Years</span>
        </button>
      </header>

      {/* Pinned Video Reference (`ashmation`): Kinetic Photo-Masked Cohort Display Typography */}
      {isComplete && spotlightIndex === null && people.length > 0 && (
        <div
          aria-hidden="true"
          ref={kineticTitleWrapRef}
          data-alumni-kinetic-title
          style={{ opacity: reducedMotion ? 1 : 0 }}
          className="pointer-events-none absolute inset-x-6 top-1/2 z-20 -translate-y-1/2 will-change-transform sm:inset-x-10"
        >
          <svg
            viewBox="0 0 1200 240"
            preserveAspectRatio="xMidYMid meet"
            className="mx-auto w-full max-w-[1160px] overflow-visible drop-shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
          >
            <defs>
              <clipPath id={`alumni-text-${clipId}`}>
                <text
                  x="600"
                  y="194"
                  textAnchor="middle"
                  fontWeight="400"
                  fontSize="204"
                  letterSpacing="-2"
                  style={{ fontFamily: '"Abril Fatface", serif' }}
                >
                  {`ACM ${year}`}
                </text>
              </clipPath>
            </defs>
            <text
              x="600"
              y="194"
              textAnchor="middle"
              fontWeight="400"
              fontSize="204"
              letterSpacing="-2"
              fill="currentColor"
              fillOpacity="0.14"
              style={{ fontFamily: '"Abril Fatface", serif' }}
            >
              {`ACM ${year}`}
            </text>
            <g clipPath={`url(#alumni-text-${clipId})`}>
              <g ref={marqueeTrackRef}>
                {doubledPeople.map((person, idx) => (
                  <image
                    key={`${year}-tile-${idx}-${person.name}`}
                    href={person.photo}
                    x={idx * marqueeTileW}
                    y={0}
                    width={marqueeTileW}
                    height={240}
                    preserveAspectRatio="xMidYMid slice"
                  />
                ))}
              </g>
            </g>
          </svg>
        </div>
      )}

      {/* FOREGROUND INTERACTIVE PHOTO STACK / SHOWCASE */}
      <div
        ref={ringLayerRef}
        data-testid="alumni-circular-ring"
        style={{
          touchAction: isComplete ? "none" : "auto",
          perspective: "1200px",
        }}
        className={`absolute inset-0 z-10 flex items-center justify-center ${
          isComplete
            ? "pointer-events-auto cursor-grab active:cursor-grabbing"
            : "pointer-events-none"
        }`}
        onPointerDown={handleRingPointerDown}
        onPointerMove={handleRingPointerMove}
        onPointerUp={endPointerInteraction}
        onPointerCancel={endPointerInteraction}
        onLostPointerCapture={endPointerInteraction}
        onMouseLeave={() => {
          if (isComplete) {
            hoveredRef.current = null;
            setHoveredIndex(null);
          }
        }}
      >
        <div
          className="relative flex items-center justify-center"
          style={{ width: 0, height: 0, transformStyle: "preserve-3d" }}
        >
          {people.map((person, k) => {
            const visibleInRing = isComplete || k < ringCount;
            if (!visibleInRing) return null;
            const failed = failedMap[k] ?? false;

            return (
              <div
                key={`${year}-slot-${person.name}`}
                ref={(el) => {
                  slotRefs.current[k] = el;
                }}
                style={{
                  position: "absolute",
                  left: -metrics.ringW / 2,
                  top: -metrics.ringH / 2,
                  width: metrics.ringW,
                  height: metrics.ringH,
                  willChange: "transform",
                }}
              >
                <div
                  ref={(el) => {
                    cardRefs.current[k] = el;
                  }}
                  data-alumni-ring-card
                  role={isComplete ? "button" : undefined}
                  tabIndex={isComplete && spotlightIndex !== k ? 0 : undefined}
                  aria-label={isComplete ? `${person.name}, ${person.role}` : undefined}
                  onMouseEnter={() => {
                    if (isComplete && !isRecentTouch() && !isDraggingRef.current) {
                      hoveredRef.current = k;
                      setHoveredIndex(k);
                    }
                  }}
                  onMouseLeave={() => {
                    if (isComplete && hoveredRef.current === k) {
                      hoveredRef.current = null;
                      setHoveredIndex(null);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectCardForSpotlight(k);
                  }}
                  onKeyDown={(e) => {
                    if (isComplete && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      selectCardForSpotlight(k);
                    }
                  }}
                  style={{
                    width: metrics.ringW,
                    height: metrics.ringH,
                    willChange: "transform, opacity",
                    boxShadow: "0 14px 30px -10px rgba(0, 0, 0, 0.36)",
                  }}
                  className={`h-full w-full overflow-hidden rounded-[20px] border-2 border-white/85 bg-zinc-200 transition-[box-shadow,opacity] duration-200 dark:border-white/25 dark:bg-zinc-800 ${
                    isComplete
                      ? "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      : ""
                  }`}
                >
                  {failed ? (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-400 text-[28px] text-zinc-700 dark:from-zinc-700 dark:to-zinc-900 dark:text-zinc-200 sm:text-[30px]">
                      {getInitials(person.name)}
                    </div>
                  ) : (
                    <img
                      src={person.photo}
                      alt={`${person.name} — ${person.role}`}
                      draggable={false}
                      decoding="async"
                      onError={() => setFailedMap((prev) => ({ ...prev, [k]: true }))}
                      className="h-full w-full object-cover object-top"
                      style={{
                        objectPosition: person.photoPosition ?? undefined,
                        transform: person.photoScale ? `scale(${person.photoScale})` : undefined,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CENTER SPOTLIGHT OR COHORT HEADLINE */}
      <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4">
        {currentSpotlightPerson && currentSpotlightIdx !== null ? (
          <div
            key={`spotlight-${year}-${currentSpotlightIdx}`}
            data-alumni-spotlight
            className="pointer-events-auto flex flex-col items-center text-center"
          >
            <div
              style={{
                width: metrics.centerW,
                height: metrics.centerH,
                boxShadow: "0 24px 56px -14px rgba(0, 0, 0, 0.4)",
              }}
              className="alumni-spotlight-enter overflow-hidden rounded-[24px] border-2 border-white/90 bg-zinc-200 dark:border-white/30 dark:bg-zinc-800"
            >
              {failedMap[currentSpotlightIdx] ? (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-400 text-[46px] text-zinc-700 dark:from-zinc-700 dark:to-zinc-900 dark:text-zinc-200">
                  {getInitials(currentSpotlightPerson.name)}
                </div>
              ) : (
                <img
                  src={currentSpotlightPerson.photo}
                  alt={`${currentSpotlightPerson.name} — ${currentSpotlightPerson.role}`}
                  draggable={false}
                  decoding="async"
                  onError={() => setFailedMap((prev) => ({ ...prev, [currentSpotlightIdx]: true }))}
                  className="h-full w-full object-cover object-top"
                  style={{
                    objectPosition: currentSpotlightPerson.photoPosition ?? undefined,
                    transform: currentSpotlightPerson.photoScale
                      ? `scale(${currentSpotlightPerson.photoScale})`
                      : undefined,
                  }}
                />
              )}
            </div>

            <div className="alumni-caption-enter mt-3 max-w-[92vw] rounded-xl bg-card/85 px-4 py-2 shadow-soft backdrop-blur-md">
              <div className="acm-subheading text-xl leading-[1.2] tracking-normal text-foreground dark:text-white sm:text-2xl">
                {currentSpotlightPerson.name}
              </div>
              <div className="mt-0.5 text-xs font-medium leading-[1.4] text-muted-foreground sm:text-sm">
                {currentSpotlightPerson.role}
                {currentSpotlightPerson.area ? ` · ${currentSpotlightPerson.area}` : ""} · {year}
              </div>
            </div>
          </div>
        ) : isComplete ? (
          <div
            ref={cohortTitleRef}
            style={{ transform: "translateY(-14px)" }}
            className="alumni-caption-enter flex flex-col items-center text-center"
          >
            <div className="acm-subheading text-[40px] leading-[1.05] tracking-normal text-foreground dark:text-white sm:text-[58px]">
              {year}
            </div>
            <div className="mt-1.5 font-mono text-xs font-medium leading-[1.4] text-muted-foreground sm:text-sm">
              {people.length} alumni
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom HUD: Slim completion pill */}
      <footer className="relative z-40 flex min-h-[52px] items-end justify-center px-5 pb-5 sm:px-11 sm:pb-10">
        {isComplete && (
          <div className="rounded-full border border-border bg-card/88 px-4 py-1.5 text-center text-xs font-medium leading-[1.4] text-muted-foreground shadow-soft backdrop-blur-md sm:text-sm">
            Cohort {year} complete ({people.length} alumni)
          </div>
        )}
      </footer>
    </section>
  );
}
