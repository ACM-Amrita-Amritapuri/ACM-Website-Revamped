import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";

export type AlumniGalleryPerson = {
  name: string;
  role: string;
  area?: string;
  photo: string;
};

type GalleryPhase = "revealing" | "complete";

type ResponsiveMetrics = {
  centerW: number;
  centerH: number;
  ringW: number;
  ringH: number;
  radius: number;
};

const REVEAL_ENTER_MS = 400;
const REVEAL_HOLD_MS = 600;
const REVEAL_STEP_MS = REVEAL_ENTER_MS + REVEAL_HOLD_MS; // 1000ms (1 second) per alumnus
const SPRING_SETTLE_SEC = 1.1;
const RING_DEG_PER_SEC = 360 / 40; // Gentle ambient drift: 360deg per ~40s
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

/** Responsive dimensions for Center Spotlight and Background Ring across desktop, tablet, and mobile. */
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
  const stageRef = useRef<HTMLDivElement>(null);
  const ringLayerRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number>(0);

  // Stable references so parent re-renders never restart the reveal sequence
  const peopleRef = useRef(people);
  peopleRef.current = people;
  const cohortKey = useMemo(() => `${year}:${people.map((p) => p.name).join("|")}`, [year, people]);

  // Per-card timestamp (performance.now()) when card k entered/returned to the ring
  const ringJoinTimeRef = useRef<Record<number, number>>({});
  const hoveredRef = useRef<number | null>(null);
  const spotlightRef = useRef<number | null>(null);
  const phaseRef = useRef<GalleryPhase>("revealing");
  const revealIndexRef = useRef<number>(0);
  const ringAngleRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number | null>(null);

  // Pointer/touch drag & inertia state (stored in refs for zero per-frame React re-renders)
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
  const [phase, setPhase] = useState<GalleryPhase>("revealing");
  const [revealIndex, setRevealIndex] = useState<number>(0);
  const [ringCount, setRingCount] = useState<number>(0);
  const [spotlightIndex, setSpotlightIndex] = useState<number | null>(null);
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

  // Preload cohort photographs asynchronously so transitions remain stutter-free
  useEffect(() => {
    for (const p of peopleRef.current) {
      preloadPhoto(p.photo);
    }
  }, [cohortKey]);

  // Track responsive stage dimensions without firing redundant state updates on minor jitter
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

  // Reset state strictly when the selected cohort changes (never on parent re-renders)
  useEffect(() => {
    ringJoinTimeRef.current = {};
    hoveredRef.current = null;
    spotlightRef.current = null;
    phaseRef.current = "revealing";
    revealIndexRef.current = 0;
    ringAngleRef.current = 0;
    lastFrameTimeRef.current = null;
    activePointerIdRef.current = null;
    isDraggingRef.current = false;
    dragCapturedRef.current = false;
    angularVelocityRef.current = 0;
    suppressNextClickRef.current = false;
    setFailedMap({});
    setSpotlightIndex(null);
    setRingCount(0);
    setRevealIndex(0);
    setPhase("revealing");
  }, [cohortKey]);

  // Escape closes spotlight selection first if active, otherwise returns to year tabs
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

  // Ensure window blur / off-element release / contextmenu never leaves drag state stuck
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

  // Main reveal sequence, spring-to-ring animation, pointer inertia, and continuous rotation loop
  useEffect(() => {
    let cancelled = false;
    cancelAnimationFrame(rafRef.current);

    const list = peopleRef.current;
    if (list.length === 0) {
      phaseRef.current = "complete";
      setPhase("complete");
      return;
    }

    const startTime = performance.now();
    lastFrameTimeRef.current = startTime;
    ringAngleRef.current = 0;
    const totalRevealMs = list.length * REVEAL_STEP_MS;
    let lastRevealIdx = 0;
    let lastRingCount = 0;
    let lastPhase: GalleryPhase = "revealing";

    const tick = (now: number) => {
      if (cancelled) return;
      const currentPeople = peopleRef.current;
      const totalPeople = currentPeople.length;
      const elapsed = now - startTime;
      const dtSec = Math.min(0.05, Math.max(0, (now - (lastFrameTimeRef.current ?? now)) / 1000));
      lastFrameTimeRef.current = now;

      const curMetrics = metricsRef.current;
      const flyScaleStart = curMetrics.centerW / curMetrics.ringW;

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

      const countInRing = lastPhase === "complete" ? totalPeople : lastRevealIdx;

      // Continuous rotation:
      // - While dragging: pointermove updates ringAngleRef directly with zero fighting.
      // - After release: inertia decays smoothly back into continuous ambient rotation.
      // - Moving the cursor or hovering never freezes or interrupts rotation.
      if (!reducedMotion && countInRing > 0 && !isDraggingRef.current) {
        if (Math.abs(angularVelocityRef.current) > 0.25) {
          ringAngleRef.current = (ringAngleRef.current + angularVelocityRef.current * dtSec) % 360;
          angularVelocityRef.current *= Math.exp(-INERTIA_DECAY * dtSec);
          if (Math.abs(angularVelocityRef.current) <= 0.25) {
            angularVelocityRef.current = 0;
          }
        } else {
          ringAngleRef.current = (ringAngleRef.current + RING_DEG_PER_SEC * dtSec) % 360;
        }
      }

      const isAnyHovered =
        lastPhase === "complete" && !isDraggingRef.current && hoveredRef.current !== null;

      for (let k = 0; k < countInRing; k++) {
        const slotEl = slotRefs.current[k];
        const cardEl = cardRefs.current[k];
        if (!slotEl || !cardEl) continue;

        if (lastPhase === "complete" && spotlightRef.current === k) {
          cardEl.style.opacity = "0";
          cardEl.style.pointerEvents = "none";
          continue;
        }
        cardEl.style.pointerEvents = lastPhase === "complete" ? "auto" : "none";

        const angleDeg = (k / totalPeople) * 360 - 90 + ringAngleRef.current;
        const rad = (angleDeg * Math.PI) / 180;
        const targetX = Math.cos(rad) * curMetrics.radius;
        const targetY = Math.sin(rad) * curMetrics.radius - 14;

        const joinedAt = ringJoinTimeRef.current[k] ?? now;
        const flySec = (now - joinedAt) / 1000;
        const s = reducedMotion ? 1 : springStep(Math.max(0, flySec));

        // Subtle vertical float & depth offset once card settles into the circular formation
        const floatY = reducedMotion ? 0 : Math.sin(now * 0.0014 + k * 0.85) * 3.5 * s;
        const depthZ = Math.sin(rad) * 18 * s;

        const x = targetX * s;
        const y = targetY * s + floatY;
        const isHovered =
          lastPhase === "complete" && !isDraggingRef.current && hoveredRef.current === k;

        const baseScale = lerp(flyScaleStart, 1, s);
        const scale = isHovered ? 1.12 : baseScale;

        slotEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${depthZ.toFixed(2)}px)`;
        slotEl.style.zIndex = isHovered
          ? "60"
          : s < 0.98
            ? "22"
            : String(Math.round(20 + Math.sin(rad) * 8));

        // Keep every card strictly upright (0deg) at every rotation angle
        cardEl.style.transform = `rotate(0deg) scale(${scale.toFixed(4)})`;
        cardEl.style.opacity = isAnyHovered && !isHovered ? "0.7" : "1";
        cardEl.style.boxShadow = isHovered
          ? "0 22px 44px -10px rgba(0, 0, 0, 0.36)"
          : "0 10px 24px -8px rgba(0, 0, 0, 0.22)";
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [cohortKey, reducedMotion]);

  const isComplete = phase === "complete";
  const currentSpotlightIdx = isComplete ? spotlightIndex : revealIndex;
  const currentSpotlightPerson =
    currentSpotlightIdx !== null ? people[currentSpotlightIdx] : undefined;

  const isRecentTouch = () => performance.now() - lastTouchTimeRef.current < TOUCH_MOUSE_GUARD_MS;

  /** Computes pointer angle (deg) around the ring center for natural circular dragging. */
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
    // Ignore secondary multi-touch fingers while an active drag pointer is held
    if (activePointerIdRef.current !== null) return;

    if (e.pointerType !== "mouse") {
      lastTouchTimeRef.current = performance.now();
      // Never let a touch start leave synthetic hover set
      hoveredRef.current = null;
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
    if (dist > 28) {
      dAngle = normalizeAngleDelta(angle - dragLastAngleRef.current);
    } else {
      // Near the center point, convert horizontal drag smoothly to rotation degrees
      const r = Math.max(80, metricsRef.current.radius);
      dAngle = (dx / r) * (180 / Math.PI);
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
        // Ignore release errors if pointer is already gone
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

  const selectCardForSpotlight = (k: number) => {
    if (!isComplete || suppressNextClickRef.current) return;
    const prev = spotlightRef.current;
    if (prev !== null && prev !== k) {
      ringJoinTimeRef.current[prev] = performance.now();
    }
    hoveredRef.current = null;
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

  return (
    <section
      ref={stageRef}
      aria-label={`${year} Alumni 3D Gallery`}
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
      className="relative flex h-full min-h-[540px] w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-background via-background to-secondary/60 text-foreground select-none"
    >
      {/* Subtle ACM Ambient Accent Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
      </div>

      {/* Top HUD: Back Arrow + Cohort Counter */}
      <header className="relative z-40 flex items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Alumni years"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-4 py-2 text-xs font-medium text-foreground shadow-soft backdrop-blur-md transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4 text-primary" />
          <span>Back to Years</span>
        </button>

        <div className="flex items-center gap-2 rounded-full border border-border bg-card/85 px-3.5 py-1.5 font-mono text-[11px] tracking-wider text-muted-foreground shadow-soft backdrop-blur-md">
          <span className="font-semibold text-primary">{year}</span>
          <span>·</span>
          <span>
            {isComplete
              ? `${people.length} / ${people.length}`
              : `${revealIndex + 1} / ${people.length}`}
          </span>
        </div>
      </header>

      {/* ZONE 2: BACKGROUND RING (interactive circular stack; cards stay upright; touch-action: none when ready) */}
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
                    }
                  }}
                  onMouseLeave={() => {
                    if (isComplete && hoveredRef.current === k) {
                      hoveredRef.current = null;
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
                    boxShadow: "0 10px 24px -8px rgba(0, 0, 0, 0.22)",
                  }}
                  className={`h-full w-full overflow-hidden rounded-[20px] border-2 border-white bg-zinc-200 transition-[box-shadow,opacity] duration-200 dark:bg-zinc-800 ${
                    isComplete
                      ? "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      : ""
                  }`}
                >
                  {failed ? (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-400 text-lg font-bold text-zinc-700 dark:from-zinc-700 dark:to-zinc-900 dark:text-zinc-200 sm:text-xl">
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
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ZONE 1: CENTER SPOTLIGHT (current alumnus OR final cohort label) */}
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
                boxShadow: "0 24px 56px -14px rgba(0, 0, 0, 0.28)",
              }}
              className="alumni-spotlight-enter overflow-hidden rounded-[24px] border-2 border-white bg-zinc-200 dark:bg-zinc-800"
            >
              {failedMap[currentSpotlightIdx] ? (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-400 text-4xl font-bold text-zinc-700 dark:from-zinc-700 dark:to-zinc-900 dark:text-zinc-200">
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
                />
              )}
            </div>

            <div className="alumni-caption-enter mt-3 rounded-xl bg-card/85 px-4 py-1.5 shadow-soft backdrop-blur-md">
              <div className="text-sm font-bold tracking-tight text-foreground sm:text-base">
                {currentSpotlightPerson.name}
              </div>
              <div className="text-xs text-muted-foreground">
                {currentSpotlightPerson.role}
                {currentSpotlightPerson.area ? ` · ${currentSpotlightPerson.area}` : ""} · {year}
              </div>
            </div>
          </div>
        ) : isComplete ? (
          <div
            style={{ transform: "translateY(-14px)" }}
            className="alumni-caption-enter flex flex-col items-center text-center"
          >
            <div className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              {year}
            </div>
            <div className="mt-1 font-mono text-xs text-muted-foreground sm:text-sm">
              {people.length} alumni
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom HUD: Slim completion pill with drag hint */}
      <footer className="relative z-40 flex min-h-[52px] items-end justify-center px-4 pb-4 sm:px-8 sm:pb-5">
        {isComplete && (
          <div className="rounded-full border border-border bg-card/88 px-4 py-1.5 text-center text-xs font-medium text-muted-foreground shadow-soft backdrop-blur-md">
            Cohort {year} complete ({people.length} alumni)
          </div>
        )}
      </footer>
    </section>
  );
}
