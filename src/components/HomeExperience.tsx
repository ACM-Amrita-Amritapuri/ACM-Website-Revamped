import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  AmritaCampusAsciiCanvas,
  type BlueprintLuminanceSampler,
} from "@/components/AmritaCampusAsciiStage";
import { CosmicAtmosphereBackground } from "@/components/CosmicAtmosphereBackground";
import {
  ACM_LOGO_CONTOURS,
  ACM_VIEWBOX_HEIGHT,
  ACM_VIEWBOX_WIDTH,
  ringToSvgPath,
} from "@/components/acmLogoPaths";

export type HomeNavTarget = "about" | "events" | "team" | "alumni";

const HOME_NAV_PATHS: Record<HomeNavTarget, string> = {
  about: "/sigs",
  events: "/events",
  team: "/core",
  alumni: "/alumni",
};

type BlueprintMotionVariant = "white" | "starts" | "culture" | "outline";

const BLUEPRINT_WORD_PALETTES: Record<
  Exclude<BlueprintMotionVariant, "outline">,
  { fillRgb: string; strokeRgb: string }
> = {
  white: { fillRgb: "255, 255, 255", strokeRgb: "125, 211, 252" },
  starts: { fillRgb: "255, 78, 22", strokeRgb: "255, 168, 102" },
  culture: { fillRgb: "255, 78, 22", strokeRgb: "255, 168, 102" },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sineInOut = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function clearCharWireframeStyles(charEl: HTMLElement) {
  charEl.style.removeProperty("-webkit-text-fill-color");
  charEl.style.removeProperty("-webkit-text-stroke-width");
  charEl.style.removeProperty("-webkit-text-stroke-color");
  charEl.style.filter = "";
}

/**
 * Scroll-linked staggered wireframe-to-solid character reveal matching the blueprint reference video
 * without adding underlines under culture-related words.
 */
function applyBlueprintWordMotion(
  wordEl: HTMLElement | null | undefined,
  rawProgress: number,
  isReduced: boolean,
  variant: BlueprintMotionVariant,
) {
  if (!wordEl) return;
  const charEls = wordEl.querySelectorAll<HTMLElement>("[data-blueprint-char]");

  if (isReduced) {
    wordEl.dataset["blueprintSettled"] = "true";
    wordEl.style.opacity = "1";
    wordEl.style.transform = "translate3d(0px, 0px, 0px)";
    charEls.forEach((charEl) => {
      charEl.style.opacity = "1";
      charEl.style.transform = "translate3d(0px, 0px, 0px)";
      clearCharWireframeStyles(charEl);
    });
    return;
  }

  const u = clamp(rawProgress, 0, 1);
  if (u <= 0) {
    delete wordEl.dataset["blueprintSettled"];
    wordEl.style.opacity = "0";
    wordEl.style.transform = "translate3d(-12px, 6px, 0px)";
    charEls.forEach((charEl) => {
      charEl.style.opacity = "0";
      charEl.style.transform = "translate3d(-6px, 10px, 0px) scale(0.86)";
      clearCharWireframeStyles(charEl);
    });
    return;
  }

  if (u >= 1) {
    wordEl.dataset["blueprintSettled"] = "true";
    wordEl.style.opacity = "1";
    wordEl.style.transform = "translate3d(0px, 0px, 0px)";
    charEls.forEach((charEl) => {
      charEl.style.opacity = "1";
      charEl.style.transform = "translate3d(0px, 0px, 0px)";
      clearCharWireframeStyles(charEl);
    });
    return;
  }

  delete wordEl.dataset["blueprintSettled"];

  wordEl.style.opacity = smoothstep(0.0, 0.22, u).toFixed(3);
  const wordX = lerp(-12, 0, sineInOut(u));
  wordEl.style.transform = `translate3d(${wordX.toFixed(1)}px, 0px, 0px)`;

  const total = charEls.length;
  const span = total <= 1 ? 1 : Math.max(0.42, 1 / (total * 0.56));
  const palette = variant === "outline" ? null : BLUEPRINT_WORD_PALETTES[variant];

  charEls.forEach((charEl, idx) => {
    const start = total <= 1 ? 0 : (idx / (total - 1)) * (1 - span);
    const cu = clamp((u - start) / span, 0, 1);
    const eased = sineInOut(cu);
    const waveDir = idx % 2 === 0 ? -1 : 1;
    const ty = (1 - eased) * (7 + waveDir * 6.5);
    const tx = (1 - eased) * -8;
    const rot = (1 - eased) * (waveDir * 6.5);
    const sc = lerp(0.84, 1, eased);

    charEl.style.opacity = smoothstep(0.0, 0.34, cu).toFixed(3);
    charEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;

    const glowAlpha = smoothstep(0.0, 0.25, cu) * (1 - smoothstep(0.48, 0.98, cu));
    if (palette) {
      const fillAlpha = smoothstep(0.32, 0.92, cu);
      const strokeAlpha = smoothstep(0.0, 0.32, cu) * (1 - smoothstep(0.55, 0.96, cu));
      charEl.style.setProperty(
        "-webkit-text-fill-color",
        `rgba(${palette.fillRgb}, ${fillAlpha.toFixed(3)})`,
      );
      charEl.style.setProperty("-webkit-text-stroke-width", strokeAlpha > 0.01 ? "1.6px" : "0px");
      charEl.style.setProperty(
        "-webkit-text-stroke-color",
        `rgba(${palette.strokeRgb}, ${(strokeAlpha * 0.95).toFixed(3)})`,
      );
      charEl.style.filter =
        glowAlpha > 0.02
          ? `drop-shadow(0 0 8px rgba(${palette.strokeRgb}, ${(glowAlpha * 0.72).toFixed(3)}))`
          : "";
    } else {
      charEl.style.setProperty("-webkit-text-fill-color", "transparent");
      charEl.style.filter = "";
    }
  });
}

function renderBlueprintChars(word: string) {
  return Array.from(word).map((ch, idx) => (
    <span key={`${word}-${idx}`} data-blueprint-char className="inline-block">
      {ch}
    </span>
  ));
}

/** Formats counting statistics while preserving leading zeroes (e.g. "08") and suffixes (e.g. "+"). */
function formatAnimatedStat(raw: string, progress: number): string {
  const match = /^(\D*)(\d+)(.*)$/.exec(raw.trim());
  if (!match) return raw;
  const [, prefix = "", digits, suffix = ""] = match;
  if (!digits) return raw;
  const target = Number.parseInt(digits, 10);
  const current = Math.min(target, Math.max(0, Math.round(target * clamp(progress, 0, 1))));
  const padLen = digits.startsWith("0") && digits.length > 1 ? digits.length : 0;
  const formatted = padLen > 0 ? String(current).padStart(padLen, "0") : String(current);
  return `${prefix}${formatted}${suffix}`;
}

function SplitKineticText({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wIdx) => (
          <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap">
            {Array.from(word).map((ch, cIdx) => (
              <span
                key={`${wIdx}-${cIdx}-${ch}`}
                data-kinetic-char
                className="inline-block"
              >
                {ch}
              </span>
            ))}
            {wIdx < words.length - 1 ? "\u00A0" : ""}
          </span>
        ))}
      </span>
    </>
  );
}

const CHAPTER_PILLARS = [
  "SIG AI",
  "SIG Cyber",
  "Web & App Dev",
  "Glitch Gaming",
  "Self-Education",
  "Group-Based Learning",
  "Amritapuri Campus",
] as const;

const CONFETTI_COLORS = [
  "#ef4444",
  "#facc15",
  "#38bdf8",
  "#3b82f6",
  "#22c55e",
  "#ec4899",
  "#fb923c",
  "#ffffff",
  "#a855f7",
] as const;

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  alpha: number;
  drag: number;
  gravity: number;
}

/**
 * Full-screen celebratory confetti burst + fluttering ribbon shower inspired by
 * the user's reference video, rendered cleanly on a transparent overlay canvas.
 */
function PopupConfettiCanvas({ reducedMotion }: { reducedMotion: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      width = window.innerWidth || 1280;
      height = window.innerHeight || 800;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    window.addEventListener("resize", syncSize, { passive: true });

    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const particles: ConfettiParticle[] = [];

    const spawnBurst = (count: number, originYFrac: number, speedScale: number) => {
      for (let i = 0; i < count; i++) {
        const angle = rand(-Math.PI * 0.9, -Math.PI * 0.1);
        const speed = rand(420, 1180) * speedScale;
        particles.push({
          x: width * rand(0.32, 0.68),
          y: height * originYFrac,
          vx: Math.cos(angle) * speed + rand(-140, 140),
          vy: Math.sin(angle) * speed,
          w: rand(5, 9),
          h: rand(10, 17),
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
          rotation: rand(0, Math.PI * 2),
          vRot: rand(-8, 8),
          tilt: rand(0, Math.PI * 2),
          vTilt: rand(6, 14),
          alpha: 1,
          drag: rand(0.975, 0.988),
          gravity: rand(420, 620),
        });
      }
    };

    const spawnShower = (count: number) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(-height * 0.45, -16),
          vx: rand(-90, 90),
          vy: rand(160, 340),
          w: rand(5, 9),
          h: rand(10, 16),
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
          rotation: rand(0, Math.PI * 2),
          vRot: rand(-7, 7),
          tilt: rand(0, Math.PI * 2),
          vTilt: rand(5, 13),
          alpha: rand(0.85, 1),
          drag: 0.994,
          gravity: rand(110, 190),
        });
      }
    };

    // Immediate opening burst + secondary burst + fluttering rain like the reference video
    spawnBurst(150, 0.72, 1.0);
    const secondBurstTimer = window.setTimeout(() => {
      spawnBurst(90, 0.66, 0.92);
      spawnShower(110);
    }, 320);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsedTotal = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsedTotal += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!;
        const frameDrag = Math.pow(p.drag, dt * 60);
        p.vx *= frameDrag;
        p.vy = p.vy * frameDrag + p.gravity * dt;
        p.x += p.vx * dt + Math.sin(p.tilt * 0.6) * 24 * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.tilt += p.vTilt * dt;

        // Keep raining gently during the celebratory window, then fade out naturally
        if (p.y > height + 30) {
          if (elapsedTotal < 5.5) {
            p.x = rand(0, width);
            p.y = rand(-40, -10);
            p.vx = rand(-80, 80);
            p.vy = rand(150, 310);
            p.gravity = rand(110, 180);
          } else {
            particles.splice(i, 1);
            continue;
          }
        }

        if (elapsedTotal > 6.2) {
          p.alpha = Math.max(0, p.alpha - dt * 0.9);
          if (p.alpha <= 0.01) {
            particles.splice(i, 1);
            continue;
          }
        }

        const scaleY = Math.cos(p.tilt);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.abs(scaleY) < 0.15 ? 0.15 : scaleY);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        ctx.restore();
      }

      if (particles.length > 0 || elapsedTotal < 0.5) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(secondBurstTimer);
      window.removeEventListener("resize", syncSize);
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-popup-confetti
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}

// Staged from the user's acm_home chapter & event photography folder
const GALLERY_EVENT_PHOTOS = [
  { src: "/home/home-01.webp", caption: "Amritapuri chapter members and award showcase" },
  { src: "/home/home-02.webp", caption: "ACM India Annual Event 2026 recognition" },
  { src: "/home/home-03.webp", caption: "Peer-led hands-on mentorship in the lab" },
  { src: "/home/home-04.webp", caption: "Active Directory cybersecurity workshop" },
  { src: "/home/home-05.webp", caption: "Full-house computer lab engineering session" },
  { src: "/home/home-06.webp", caption: "EpochOn 2.0 winners and chapter mentors" },
  { src: "/home/home-07.webp", caption: "Collaborative campus coding bootcamp" },
  { src: "/home/home-08.webp", caption: "Students building together in the lab" },
  { src: "/home/home-09.webp", caption: "Recognizing chapter achievers with faculty" },
  { src: "/home/home-10.webp", caption: "Celebrating student builders in the lab" },
] as const;

const ACM_LOGO_SVG_PATHS = [
  { id: "topChevron", role: "primary", d: ringToSvgPath(ACM_LOGO_CONTOURS.topChevron.outer) },
  {
    id: "bottomChevron",
    role: "primary",
    d: ringToSvgPath(ACM_LOGO_CONTOURS.bottomChevron.outer),
  },
  { id: "leftChevron", role: "primary", d: ringToSvgPath(ACM_LOGO_CONTOURS.leftChevron.outer) },
  { id: "letterA", role: "foreground", d: ringToSvgPath(ACM_LOGO_CONTOURS.letterA.outer) },
  { id: "letterC", role: "foreground", d: ringToSvgPath(ACM_LOGO_CONTOURS.letterC.outer) },
  { id: "letterM", role: "foreground", d: ringToSvgPath(ACM_LOGO_CONTOURS.letterM.outer) },
] as const;

/**
 * Unboxed, borderless editorial slideshow presenting the chapter's event photography
 * smoothly alongside the left-aligned "Fueling curiosity" composition.
 */
function EventEditorialSlideshow({ reducedMotion }: { reducedMotion: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reducedMotion || paused || GALLERY_EVENT_PHOTOS.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % GALLERY_EVENT_PHOTOS.length);
    }, 1100);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion]);

  const prevIndex = (activeIndex - 1 + GALLERY_EVENT_PHOTOS.length) % GALLERY_EVENT_PHOTOS.length;

  return (
    <div
      data-event-slideshow
      aria-label="ACM Amritapuri chapter event gallery slideshow"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="w-full"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {GALLERY_EVENT_PHOTOS.map((photo, idx) => {
          const isCurrent = idx === activeIndex;
          const isPrevious = idx === prevIndex;
          const isNext = idx === (activeIndex + 1) % GALLERY_EVENT_PHOTOS.length;
          const isNeighbor = isCurrent || isPrevious || isNext;
          if (!isNeighbor) return null;

          return (
            <div
              key={photo.src}
              data-event-photo-card={isCurrent ? "current" : isPrevious ? "previous" : "next"}
              className="absolute inset-0 flex items-center justify-center"
              style={{
                zIndex: isCurrent ? 3 : isPrevious ? 2 : 1,
                opacity: isCurrent ? 1 : 0.96,
                transform: reducedMotion
                  ? "none"
                  : isCurrent
                    ? "translate3d(0, 0, 0) rotate(-1deg)"
                    : isPrevious
                      ? "translate3d(-3%, 1%, 0) rotate(-5deg) scale(0.94)"
                      : "translate3d(3%, -1%, 0) rotate(4deg) scale(0.94)",
                transition: reducedMotion
                  ? "none"
                  : "opacity 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 820ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <div className="h-[88%] w-[90%] bg-[#f4f0e7] p-2 pb-[18px] shadow-[0_20px_40px_-16px_rgba(0,0,0,0.72)]">
                <img
                  src={photo.src}
                  alt={isCurrent ? photo.caption : ""}
                  loading={idx < 2 ? "eager" : "lazy"}
                  aria-hidden={!isCurrent}
                  className="h-full w-full object-cover object-[50%_28%]"
                  draggable={false}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HomeExperience({
  carriedLogoSnapshot = null,
  stats,
  goals,
  onNavigate,
  showPopup = true,
  onDismissPopup,
}: {
  startParticleMorph?: boolean;
  carriedLogoSnapshot?: HTMLCanvasElement | null;
  tunnelPhotos?: string[];
  stats: readonly (readonly [string, string])[];
  goals: readonly (readonly [string, string])[];
  highlights?: readonly (readonly [string, string, string])[];
  onNavigate: (page: HomeNavTarget) => void;
  showPopup?: boolean | undefined;
  onDismissPopup?: (() => void) | undefined;
}) {
  const [localPopupDismissed, setLocalPopupDismissed] = useState(false);
  const isPopupVisible = showPopup && !localPopupDismissed;
  const popupDialogRef = useRef<HTMLDivElement>(null);
  const popupCloseBtnRef = useRef<HTMLButtonElement>(null);
  const popupReturnFocusRef = useRef<HTMLElement | null>(null);
  const onDismissPopupRef = useRef(onDismissPopup);
  onDismissPopupRef.current = onDismissPopup;

  const dismissPopup = () => {
    setLocalPopupDismissed(true);
    onDismissPopupRef.current?.();
  };

  const handleInternalLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    target: HomeNavTarget,
  ) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onNavigate(target);
  };

  useEffect(() => {
    if (!isPopupVisible) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    popupReturnFocusRef.current = previouslyFocused;
    popupCloseBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLocalPopupDismissed(true);
        onDismissPopupRef.current?.();
        return;
      }
      if (e.key === "Tab") {
        const dialog = popupDialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      const prev = popupReturnFocusRef.current;
      popupReturnFocusRef.current = null;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [isPopupVisible]);
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const blueprintCosmicRef = useRef<HTMLDivElement>(null);
  const blueprintCanvasWrapRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const bottomStripRef = useRef<HTMLDivElement>(null);

  // Blueprint overlay text & top-right progressive ACM logo refs
  const blueprintRightLineRef = useRef<HTMLDivElement>(null);
  const topWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const blueprintAcmRef = useRef<HTMLDivElement>(null);
  const blueprintAcmImgRef = useRef<HTMLImageElement>(null);
  const blueprintAcmSvgRef = useRef<SVGSVGElement>(null);
  const blueprintLeftLineRef = useRef<HTMLDivElement>(null);
  const bottomWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const samplerRef = useRef<BlueprintLuminanceSampler | null>(null);
  const syncContrastRef = useRef<(() => void) | null>(null);
  const contrastModeRef = useRef<Record<"right" | "acm" | "left", "light" | "blue" | "dark">>({
    right: "light",
    acm: "light",
    left: "light",
  });

  // Diagonal alternating runway refs
  const diagRunwayRef = useRef<HTMLDivElement>(null);
  const diagStickyRef = useRef<HTMLDivElement>(null);
  const lineLeftRef = useRef<HTMLSpanElement>(null);
  const lineRightRef = useRef<HTMLSpanElement>(null);
  const diagSceneRefs = useRef<(HTMLElement | null)[]>([]);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const lastReportedProgressRef = useRef(0);

  const targetDiagPRef = useRef(0);
  const smoothDiagPRef = useRef(0);
  const targetFuelEnterRef = useRef(0);
  const smoothFuelEnterRef = useRef(0);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const runwayEl = runwayRef.current;
    const stickyEl = stickyRef.current;
    const diagRunwayEl = diagRunwayRef.current;
    const diagStickyEl = diagStickyRef.current;
    if (!runwayEl || !stickyEl) return;

    const scroller = runwayEl.closest(".overflow-y-auto") as HTMLElement | null;

    // Sole decision between pinned and stacked story scenes; CSS follows data-stacked
    const isStacked = (width: number, height: number) =>
      reducedMotion || width < 640 || height < 520;

    const syncViewportSize = () => {
      const vpH =
        scroller && scroller.clientHeight > 0 ? scroller.clientHeight : window.innerHeight || 800;
      const vpW =
        scroller && scroller.clientWidth > 0 ? scroller.clientWidth : window.innerWidth || 1280;
      stickyEl.style.height = `${vpH}px`;
      if (diagStickyEl && diagRunwayEl) {
        const stacked = isStacked(vpW, vpH);
        diagRunwayEl.toggleAttribute("data-stacked", stacked);
        diagStickyEl.style.height = stacked ? "auto" : `${vpH}px`;
        diagRunwayEl.style.height = stacked ? "auto" : "";
      }
    };

    const getViewportMetrics = () => {
      if (scroller) {
        const rect = scroller.getBoundingClientRect();
        return {
          top: rect.top,
          height: scroller.clientHeight || rect.height || window.innerHeight || 800,
          width: scroller.clientWidth || window.innerWidth || 1280,
        };
      }
      return {
        top: 0,
        height: window.innerHeight || 800,
        width: window.innerWidth || 1280,
      };
    };

    const computeTargets = () => {
      const vp = getViewportMetrics();
      const runwayRect = runwayEl.getBoundingClientRect();
      const stickyH = stickyEl.offsetHeight || vp.height;
      const travel = Math.max(1, runwayEl.offsetHeight - stickyH);
      const scrolled = vp.top - runwayRect.top;
      targetProgressRef.current = clamp(scrolled / travel, 0, 1);

      if (diagRunwayEl && diagStickyEl) {
        const diagRect = diagRunwayEl.getBoundingClientRect();
        // Entrance scrub for the "Fueling curiosity." / "Igniting ideas." opposing lines as Scene 0 rises into view
        const relTop = diagRect.top - vp.top;
        targetFuelEnterRef.current = clamp(
          (vp.height * 1.04 - relTop) / Math.max(1, vp.height * 1.04),
          0,
          1,
        );

        const diagStickyH = diagStickyEl.offsetHeight || vp.height;
        const diagTravel = Math.max(1, diagRunwayEl.offsetHeight - diagStickyH);
        const diagScrolled = vp.top - diagRect.top;
        targetDiagPRef.current = clamp(diagScrolled / diagTravel, 0, 1);
      }
    };

    const applyAdaptiveContrast = (key: "right" | "acm" | "left", el: HTMLDivElement | null) => {
      if (!el) return;
      const sampler = samplerRef.current;
      const eyebrow = el.querySelector<HTMLElement>("[data-blueprint-eyebrow]");
      const primary = el.querySelector<HTMLElement>("[data-blueprint-primary]");
      const textRects = [eyebrow, primary].flatMap((target) => {
        if (!target || typeof document === "undefined") return [];
        const range = document.createRange();
        range.selectNodeContents(target);
        return typeof range.getClientRects === "function"
          ? Array.from(range.getClientRects()).filter((rect) => rect.width > 0 && rect.height > 0)
          : [];
      });
      const sampleRects = textRects.length > 0 ? textRects : [el.getBoundingClientRect()];
      const weightedSamples = sampler
        ? sampleRects.map((rect) => ({
            sample: sampler(rect),
            weight: Math.max(1, rect.width * rect.height),
          }))
        : [];
      const totalSampleWeight = weightedSamples.reduce((sum, item) => sum + item.weight, 0);
      const sample =
        totalSampleWeight > 0
          ? weightedSamples.reduce(
              (total, item) => ({
                lum: total.lum + (item.sample.lum * item.weight) / totalSampleWeight,
                blue: total.blue + (item.sample.blue * item.weight) / totalSampleWeight,
                brightCoverage:
                  total.brightCoverage +
                  (item.sample.brightCoverage * item.weight) / totalSampleWeight,
              }),
              { lum: 0, blue: 0, brightCoverage: 0 },
            )
          : { lum: 0, blue: 0, brightCoverage: 0 };
      const prev = contrastModeRef.current[key];

      // 3-zone region detection from actual composited pixels behind the text:
      // - "dark" text (Deep ACM Midnight Navy): strictly over genuinely dense bright/white facade areas
      // - "blue" mode (Crisp Pure White + Pale Ice eyebrow): over the glowing ACM blue portico / gradient aura
      // - "light" mode (Crisp Ice Alabaster + ACM Sky Blue eyebrow): over black / dim blueprint space
      const isBrightHit = sample.lum >= 0.34 || sample.brightCoverage >= 0.2;
      const isBrightHold = sample.lum >= 0.27 || sample.brightCoverage >= 0.15;
      const isBlueZone = sample.blue >= 0.12;

      let next: "light" | "blue" | "dark";
      if (prev === "dark") {
        next = isBrightHold ? "dark" : isBlueZone ? "blue" : "light";
      } else {
        next = isBrightHit ? "dark" : isBlueZone ? "blue" : "light";
      }

      contrastModeRef.current[key] = next;
      el.setAttribute("data-blueprint-contrast", next);

      if (key === "acm" || !primary) return;

      // Both blueprint heading lines: solid crisp white with strong dark backdrop halo
      primary.style.color = "#ffffff";
      primary.style.setProperty("-webkit-text-fill-color", "#ffffff");
      primary.style.filter =
        next === "dark"
          ? "drop-shadow(0 2px 6px rgba(2, 6, 23, 0.98)) drop-shadow(0 0 16px rgba(2, 6, 23, 0.95)) drop-shadow(0 0 28px rgba(2, 6, 23, 0.86))"
          : next === "blue"
            ? "drop-shadow(0 2px 6px rgba(2, 6, 23, 0.98)) drop-shadow(0 0 16px rgba(2, 6, 23, 0.9)) drop-shadow(0 0 24px rgba(2, 6, 23, 0.78))"
            : "drop-shadow(0 2px 10px rgba(2, 6, 23, 0.96)) drop-shadow(0 0 22px rgba(2, 6, 23, 0.85))";
    };

    const applyVisuals = (isReduced: boolean) => {
      const vp = getViewportMetrics();
      const stacked = isStacked(vp.width, vp.height);
      const p = smoothProgressRef.current;

      // 1. Pinned 3D Logo -> Particle Scatter -> Building Blueprint -> Staggered Character Scroll Reveal
      // Top 3-line heading ("Innovation" / "Starts" / "Here") and bottom ("Curiosity is the Culture") animate character by character on scroll.
      if (blueprintRightLineRef.current) {
        blueprintRightLineRef.current.style.transform = "translate3d(0, 0, 0)";
        blueprintRightLineRef.current.style.opacity = "1";
        applyAdaptiveContrast("right", blueprintRightLineRef.current);
      }

      const [innovationEl, startsEl, hereEl] = topWordRefs.current;
      applyBlueprintWordMotion(innovationEl, (p - 0.42) / 0.11, isReduced, "outline");
      applyBlueprintWordMotion(startsEl, (p - 0.51) / 0.11, isReduced, "starts");
      applyBlueprintWordMotion(hereEl, (p - 0.61) / 0.11, isReduced, "outline");

      if (blueprintLeftLineRef.current) {
        blueprintLeftLineRef.current.style.transform = "translate3d(0, 0, 0)";
        blueprintLeftLineRef.current.style.opacity = "1";
        applyAdaptiveContrast("left", blueprintLeftLineRef.current);
      }

      const bottomSpecs: readonly {
        start: number;
        dur: number;
        variant: BlueprintMotionVariant;
      }[] = [
        { start: 0.73, dur: 0.07, variant: "white" },
        { start: 0.79, dur: 0.045, variant: "white" },
        { start: 0.83, dur: 0.045, variant: "white" },
        { start: 0.87, dur: 0.08, variant: "culture" },
      ];
      bottomWordRefs.current.forEach((wordEl, idx) => {
        const spec = bottomSpecs[idx];
        if (!wordEl || !spec) return;
        applyBlueprintWordMotion(wordEl, (p - spec.start) / spec.dur, isReduced, spec.variant);
      });

      // 2. Top-Right ACM Logo: initially empty (p <= 0.56), then progressively draws & reveals over p=0.56..0.90
      if (blueprintAcmRef.current) {
        const logoRevealP = isReduced ? 1 : clamp((p - 0.56) / 0.34, 0, 1);
        const containerScale = lerp(0.84, 1, sineInOut(logoRevealP));
        const containerOpacity = isReduced ? 1 : smoothstep(0.02, 0.24, logoRevealP);

        blueprintAcmRef.current.style.opacity = containerOpacity.toFixed(3);
        blueprintAcmRef.current.style.transform = `scale(${containerScale.toFixed(4)})`;

        if (blueprintAcmSvgRef.current) {
          const strokeDraw = isReduced ? 0 : smoothstep(0.0, 0.58, logoRevealP);
          const strokeFadeOut = isReduced ? 0 : 1 - smoothstep(0.55, 0.92, logoRevealP);
          blueprintAcmSvgRef.current.style.opacity = (strokeFadeOut * 0.92).toFixed(3);
          const paths = blueprintAcmSvgRef.current.querySelectorAll<SVGPathElement>("path");
          paths.forEach((pathEl) => {
            pathEl.style.strokeDashoffset = (100 * (1 - strokeDraw)).toFixed(2);
          });
        }

        if (blueprintAcmImgRef.current) {
          const imgReveal = isReduced ? 1 : smoothstep(0.28, 0.96, logoRevealP);
          const insetTop = ((1 - imgReveal) * 100).toFixed(1);
          blueprintAcmImgRef.current.style.opacity = imgReveal.toFixed(3);
          blueprintAcmImgRef.current.style.clipPath = `inset(${insetTop}% 0 0 0)`;
        }

        applyAdaptiveContrast("acm", blueprintAcmRef.current);
      }

      // Keep the 3D college blueprint sharp, clear, and un-dimmed throughout the entire animation.
      if (blueprintCosmicRef.current) {
        const cosmicReveal = isReduced ? 1 : smoothstep(0.04, 0.28, p);
        blueprintCosmicRef.current.style.opacity = cosmicReveal.toFixed(3);
        blueprintCosmicRef.current.style.setProperty("--cosmic-p", (p * 0.25).toFixed(4));
      }
      if (blueprintCanvasWrapRef.current) {
        blueprintCanvasWrapRef.current.style.opacity = "1";
        blueprintCanvasWrapRef.current.style.filter = "none";
      }

      // Smoothly bring in architectural vignette and top/bottom blueprint rails once building emerges
      const railReveal = isReduced ? 1 : smoothstep(0.36, 0.56, p);
      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = railReveal.toFixed(3);
      }
      if (topBarRef.current) {
        topBarRef.current.style.opacity = railReveal.toFixed(3);
        topBarRef.current.style.pointerEvents = railReveal > 0.25 ? "auto" : "none";
      }
      if (bottomStripRef.current) {
        bottomStripRef.current.style.opacity = railReveal.toFixed(3);
      }

      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = (1 - smoothstep(0.01, 0.12, p)).toFixed(3);
      }

      if (Math.abs(p - lastReportedProgressRef.current) > 0.002) {
        lastReportedProgressRef.current = p;
        setScrollProgress(p);
      }

      // 3. Fueling Curiosity heading opposing horizontal entrance (from -100vw & +100vw into LEFT column)
      const fuelEnterT = isReduced ? 1 : sineInOut(smoothFuelEnterRef.current);
      const fuelLineOpacity = isReduced ? 1 : smoothstep(0.02, 0.28, smoothFuelEnterRef.current);

      if (lineLeftRef.current) {
        const startLeftX = -(vp.width + 120);
        lineLeftRef.current.style.transform = `translate3d(${lerp(startLeftX, 0, fuelEnterT).toFixed(1)}px, 0, 0)`;
        lineLeftRef.current.style.opacity = fuelLineOpacity.toFixed(3);
      }
      if (lineRightRef.current) {
        const startRightX = vp.width + 120;
        lineRightRef.current.style.transform = `translate3d(${lerp(startRightX, 0, fuelEnterT).toFixed(1)}px, 0, 0)`;
        lineRightRef.current.style.opacity = fuelLineOpacity.toFixed(3);
      }

      // 4. Continuous Alternating Diagonal Scroll-Scrubbed Screen Transitions (Scenes 0 -> 1 -> 2)
      // Scene 0 exits TOP-LEFT, Scene 1 exits TOP-RIGHT, Scene 2 settles cleanly as the final section.
      const dp = isReduced ? 0 : smoothDiagPRef.current;
      diagStickyRef.current?.style.setProperty("--cosmic-p", dp.toFixed(4));
      const travelX = Math.max(vp.width * 0.62, 540);
      const travelY = Math.max(vp.height * 0.56, 420);

      // Windows: [enterStart, enterEnd, exitStart, exitEnd]
      // Smooth reading dwells with brisk, responsive transitions across the 3 homepage scenes
      const sceneWindows: readonly [number, number, number, number][] = [
        [0, 0, 0.17, 0.33], // Scene 0: dwells 0.00..0.17, exits TOP-LEFT over 0.17..0.33
        [0.25, 0.36, 0.52, 0.67], // Scene 1: enters 0.25..0.36, dwells 0.36..0.52, exits 0.52..0.67
        [0.62, 0.7, 1.05, 1.2], // Scene 2: heading + 4 staggered stats 0.62..0.88, settles cleanly at end
      ];

      for (let i = 0; i < diagSceneRefs.current.length; i++) {
        const sceneEl = diagSceneRefs.current[i];
        if (!sceneEl) continue;

        if (stacked) {
          sceneEl.style.opacity = "1";
          sceneEl.style.transform = "none";
          sceneEl.style.pointerEvents = "auto";
          if (i === 1) {
            sceneEl
              .querySelectorAll<HTMLElement>("[data-kinetic-char], [data-kinetic-line]")
              .forEach((el) => {
                el.style.opacity = "1";
                el.style.transform = "none";
              });
          }
          if (i === 2) {
            sceneEl
              .querySelectorAll<HTMLElement>("[data-stat-heading], [data-stat-item]")
              .forEach((el) => {
                el.style.opacity = "1";
                el.style.transform = "none";
              });
            sceneEl.querySelectorAll<HTMLElement>("[data-stat-num]").forEach((el) => {
              const targetVal = el.dataset["statNum"];
              if (targetVal) el.textContent = targetVal;
            });
          }
          continue;
        }

        if (i === 1) {
          // Scene 1 immediately after Fueling Curiosity: Pinned video kinetic character skew + horizontal wave
          const s1In = smoothstep(0.25, 0.34, dp);
          const s1Out = 1 - smoothstep(0.55, 0.67, dp);
          sceneEl.style.transform = "none";
          sceneEl.style.opacity = clamp(Math.min(s1In, s1Out), 0, 1).toFixed(3);
          sceneEl.style.pointerEvents = dp >= 0.29 && dp <= 0.61 ? "auto" : "none";

          const chars = sceneEl.querySelectorAll<HTMLElement>("[data-kinetic-char]");
          const totalChars = chars.length;
          chars.forEach((chEl, cIdx) => {
            // Propagate from trailing letters upward/backward like "A TEXT / ANIMATION" reference
            const reverseFrac = totalChars > 1 ? (totalChars - 1 - cIdx) / (totalChars - 1) : 0;
            if (dp < 0.49) {
              const enterP = clamp((dp - (0.25 + reverseFrac * 0.08)) / 0.1, 0, 1);
              const eased = sineInOut(enterP);
              const tx = (1 - eased) * 86;
              const skew = (1 - eased) * -18;
              const charOp = smoothstep(0, 0.55, enterP);
              chEl.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
              chEl.style.opacity = charOp.toFixed(3);
            } else {
              const exitP = clamp((dp - (0.51 + reverseFrac * 0.09)) / 0.1, 0, 1);
              const easedOut = exitP * exitP;
              const tx = easedOut * 115;
              const skew = -18 * smoothstep(0, 0.45, exitP);
              const charOp = 1 - smoothstep(0.16, 0.94, exitP);
              chEl.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
              chEl.style.opacity = clamp(charOp, 0, 1).toFixed(3);
            }
          });

          const lines = sceneEl.querySelectorAll<HTMLElement>("[data-kinetic-line]");
          const totalLines = lines.length;
          lines.forEach((lineEl, lIdx) => {
            const frac = totalLines > 1 ? (totalLines - 1 - lIdx) / (totalLines - 1) : 0;
            if (dp < 0.49) {
              const enterP = clamp((dp - (0.27 + frac * 0.07)) / 0.1, 0, 1);
              const eased = sineInOut(enterP);
              lineEl.style.transform = `translate3d(${((1 - eased) * 58).toFixed(1)}px, 0, 0) skewX(${((1 - eased) * -9).toFixed(2)}deg)`;
              lineEl.style.opacity = smoothstep(0, 0.65, enterP).toFixed(3);
            } else {
              const exitP = clamp((dp - (0.52 + frac * 0.08)) / 0.1, 0, 1);
              const easedOut = exitP * exitP;
              lineEl.style.transform = `translate3d(${(easedOut * 74).toFixed(1)}px, 0, 0) skewX(${(-9 * smoothstep(0, 0.5, exitP)).toFixed(2)}deg)`;
              lineEl.style.opacity = (1 - smoothstep(0.18, 0.95, exitP)).toFixed(3);
            }
          });
          continue;
        }

        if (i === 2) {
          // Scene 2: Heading enters first, then the 4 statistics animate one by one left-to-right and settle cleanly
          const statHeading = sceneEl.querySelector<HTMLElement>("[data-stat-heading]");
          const statItems = sceneEl.querySelectorAll<HTMLElement>("[data-stat-item]");

          const headingT = sineInOut(clamp((dp - 0.62) / 0.06, 0, 1));
          if (statHeading) {
            statHeading.style.opacity = smoothstep(0.62, 0.67, dp).toFixed(3);
            statHeading.style.transform = `translate3d(0, ${((1 - headingT) * 22).toFixed(1)}px, 0)`;
          }

          statItems.forEach((itemEl, idx) => {
            const segStart = 0.68 + idx * 0.05;
            const rawT = clamp((dp - segStart) / 0.05, 0, 1);
            const eased = sineInOut(rawT);
            itemEl.style.opacity = smoothstep(0, 0.72, rawT).toFixed(3);
            itemEl.style.transform = `translate3d(0, ${((1 - eased) * 26).toFixed(1)}px, 0)`;

            const numEl = itemEl.querySelector<HTMLElement>("[data-stat-num]");
            const targetVal = numEl?.dataset["statNum"];
            if (numEl && targetVal) {
              numEl.textContent = formatAnimatedStat(targetVal, eased);
            }
          });

          const op = dp >= 0.61 ? smoothstep(0.61, 0.66, dp) : 0;
          sceneEl.style.transform = "translate3d(0, 0, 0) scale(1)";
          sceneEl.style.opacity = clamp(op, 0, 1).toFixed(3);
          sceneEl.style.pointerEvents = op > 0.25 ? "auto" : "none";
          continue;
        }

        const [enterStart, enterEnd, exitStart, exitEnd] = sceneWindows[i]!;
        const exitDir = i % 2 === 0 ? -1 : 1; // -1 = TOP-LEFT, +1 = TOP-RIGHT
        const enterFromXDir = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;

        let tx = 0;
        let ty = 0;
        let sc = 1;
        let op = 1;

        if (i > 0 && dp < enterEnd) {
          const enterT = sineInOut(
            clamp((dp - enterStart) / Math.max(0.001, enterEnd - enterStart), 0, 1),
          );
          tx = lerp(enterFromXDir * vp.width * 0.34, 0, enterT);
          ty = lerp(vp.height * 0.28, 0, enterT);
          sc = lerp(0.93, 1, enterT);
          op = smoothstep(enterStart, enterStart + (enterEnd - enterStart) * 0.68, dp);
        } else if (dp > exitStart) {
          const exitT = sineInOut(
            clamp((dp - exitStart) / Math.max(0.001, exitEnd - exitStart), 0, 1),
          );
          tx = exitDir * travelX * exitT;
          ty = -travelY * exitT;
          sc = lerp(1, 0.9, exitT);
          op = 1 - smoothstep(0.18, 0.94, exitT);
        }

        sceneEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        sceneEl.style.opacity = clamp(op, 0, 1).toFixed(3);
        sceneEl.style.pointerEvents = op > 0.25 ? "auto" : "none";
      }
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      const dtSec = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const alpha = reducedMotion ? 1 : 1 - Math.exp(-7.2 * dtSec);
      let needsAnotherFrame = false;

      const stepRef = (
        targetRef: React.MutableRefObject<number>,
        smoothRef: React.MutableRefObject<number>,
      ) => {
        const diff = targetRef.current - smoothRef.current;
        if (Math.abs(diff) <= 0.0004 || alpha >= 1) {
          smoothRef.current = targetRef.current;
        } else {
          smoothRef.current += diff * alpha;
          needsAnotherFrame = true;
        }
      };

      stepRef(targetProgressRef, smoothProgressRef);
      stepRef(targetFuelEnterRef, smoothFuelEnterRef);
      stepRef(targetDiagPRef, smoothDiagPRef);

      applyVisuals(reducedMotion);
      if (needsAnotherFrame) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const ensureLoop = () => {
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScrollOrResize = () => {
      computeTargets();
      ensureLoop();
    };

    syncViewportSize();
    computeTargets();
    smoothProgressRef.current = targetProgressRef.current;
    smoothFuelEnterRef.current = targetFuelEnterRef.current;
    smoothDiagPRef.current = targetDiagPRef.current;
    applyVisuals(reducedMotion);

    const scrollTarget: HTMLElement | Window = scroller ?? window;
    scrollTarget.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", syncViewportSize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        syncViewportSize();
        onScrollOrResize();
      });
      ro.observe(scroller ?? stickyEl);
    }

    const syncAllContrast = () => {
      applyAdaptiveContrast("right", blueprintRightLineRef.current);
      applyAdaptiveContrast("left", blueprintLeftLineRef.current);
      applyAdaptiveContrast("acm", blueprintAcmRef.current);
    };
    syncContrastRef.current = syncAllContrast;

    return () => {
      syncContrastRef.current = null;
      cancelAnimationFrame(rafId);
      scrollTarget.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", syncViewportSize);
      window.removeEventListener("resize", onScrollOrResize);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  useEffect(() => {
    syncContrastRef.current?.();
  }, [scrollProgress]);

  return (
    <div className="acm-home-typography abril-fatface-regular w-full overflow-x-clip bg-background text-foreground">
      {isPopupVisible && (
        <div
          ref={popupDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="ACM India Outstanding Chapter Activities Award 2025"
          data-home-award-popup
          onClick={dismissPopup}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-5"
        >
          <PopupConfettiCanvas reducedMotion={reducedMotion} />
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative z-20 w-full max-w-[min(94vw,1120px)] rounded-2xl border border-sky-300/35 bg-card/95 p-1.5 shadow-[0_32px_90px_-16px_rgba(2,6,23,0.78),0_0_48px_-12px_rgba(56,189,248,0.32)] sm:rounded-3xl sm:p-2 ${
              reducedMotion ? "" : "acm-popup-pop"
            }`}
          >
            <button
              ref={popupCloseBtnRef}
              type="button"
              onClick={dismissPopup}
              aria-label="Close popup"
              className="absolute -right-2 -top-2 z-30 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-white text-xl font-semibold leading-none text-slate-900 shadow-[0_8px_24px_rgba(2,6,23,0.45)] transition-transform duration-200 hover:scale-105 hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:-right-3.5 sm:-top-3.5 sm:h-10 sm:w-10"
            >
              <span aria-hidden="true">×</span>
            </button>
            <div className="grid max-h-[88dvh] grid-cols-1 items-center gap-2 overflow-hidden rounded-xl bg-white p-2 shadow-inner sm:grid-cols-[minmax(0,0.34fr)_minmax(0,0.66fr)] sm:gap-3 sm:rounded-2xl sm:p-3">
              <img
                src="/home/acm-award-text.webp"
                alt="Proud Moment for ACM Amritapuri Team for winning the ACM India Outstanding Chapter Activities Award 2025"
                className="block h-auto max-h-[30dvh] w-full object-contain sm:max-h-[78dvh]"
                draggable={false}
              />
              <img
                src="/home/acm-award-photo.webp"
                alt="ACM Amritapuri team receiving the ACM India Outstanding Chapter Activities Award 2025 on stage"
                className="block h-auto max-h-[52dvh] w-full rounded-lg object-contain sm:max-h-[80dvh] sm:rounded-xl"
                draggable={false}
              />
            </div>
          </div>
        </div>
      )}
      {/* Stage 1: Carried-Forward 3D ACM Logo -> Scroll Particle Scatter -> Full-Screen Amritapuri CAD Building */}
      <div
        ref={runwayRef}
        data-blueprint-runway
        aria-label="ACM Amritapuri campus architecture showcase"
        className="acm-blueprint-runway relative w-full"
      >
        <div
          ref={stickyRef}
          className="sticky top-0 flex h-[calc(100dvh-88px)] min-h-[340px] w-full flex-col overflow-hidden bg-background text-foreground"
          style={{
            backgroundImage:
              "radial-gradient(900px 520px at 50% 45%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 70%)",
          }}
        >
          {/* Full-bleed Carried Logo -> 3D Particle Scatter -> Amrita Amritapuri Main Block Blueprint */}
          <div className="absolute inset-0">
            <div
              ref={blueprintCosmicRef}
              style={{ opacity: 0 }}
              className="dark pointer-events-none absolute inset-0"
            >
              <CosmicAtmosphereBackground
                progressRef={smoothProgressRef}
                reducedMotion={reducedMotion}
                forceDark
              />
            </div>
            <AmritaCampusAsciiCanvas
              progress={scrollProgress}
              carriedLogoSnapshot={carriedLogoSnapshot}
              reducedMotion={reducedMotion}
              samplerRef={samplerRef}
              buildingWrapRef={blueprintCanvasWrapRef}
              ariaLabel="Amrita Vishwa Vidyapeetham Amritapuri Main Block formed from ACM logo particles"
            />
            <div
              ref={vignetteRef}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_96%_92%_at_50%_46%,transparent_64%,rgba(0,0,0,0.22)_100%)]"
            />
          </div>

          {/* Minimal unboxed top bar fading in once building blueprint emerges */}
          <div
            ref={topBarRef}
            data-home-top-navbar
            style={{ opacity: 0, pointerEvents: "none" }}
            className="acm-home-nav relative z-20 flex items-center justify-between gap-4 bg-black/65 px-4 py-2 text-slate-100 backdrop-blur-sm sm:px-8 sm:py-2.5"
          >
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-[0.14em] text-slate-100 sm:text-sm">
                ACM Amritapuri
              </span>
            </div>
          </div>

          {/* Full-bleed composition frame keeping top and bottom lines close to screen edges */}
          <div className="pointer-events-none relative z-20 flex w-full flex-1 flex-col justify-between px-4 py-2 sm:px-6 sm:py-2.5 lg:px-8 lg:py-3">
            {/* Upper architectural band: Line 1 word-by-word scroll reveal, clear of top-right ACM logo */}
            <div className="flex items-start justify-between gap-2.5 sm:gap-8">
              <div
                ref={blueprintRightLineRef}
                data-blueprint-line="right"
                data-blueprint-contrast="light"
                className="min-w-0 max-w-[calc(100%-4.75rem)] text-left will-change-transform sm:max-w-[calc(100%-10rem)] lg:max-w-3xl xl:max-w-4xl"
              >
                <p
                  data-blueprint-primary
                  style={{ transition: "filter 320ms ease" }}
                  className="acm-home-heading acm-blueprint-heading acm-blueprint-solid-line overflow-visible pb-0.5 text-[clamp(1.75rem,7.8vw,2.2rem)] font-bold leading-[1.02] sm:text-[3.275rem] lg:text-[4.075rem] xl:text-[4.775rem]"
                >
                  <span className="block">
                    <span
                      ref={(el) => {
                        topWordRefs.current[0] = el;
                      }}
                      data-blueprint-word="innovation"
                      className="acm-blueprint-outline-word inline-block text-[clamp(1.5rem,6.8vw,2.2rem)] will-change-transform sm:text-[3.275rem] lg:text-[4.075rem] xl:text-[4.775rem]"
                      style={{ opacity: 0 }}
                    >
                      {renderBlueprintChars("INNOVATION")}
                    </span>
                  </span>
                  <span className="mt-0.5 block sm:mt-1">
                    <span
                      ref={(el) => {
                        topWordRefs.current[1] = el;
                      }}
                      data-blueprint-word="starts"
                      className="acm-blueprint-starts-word inline-block will-change-transform"
                      style={{ opacity: 0 }}
                    >
                      {renderBlueprintChars("Starts")}
                    </span>
                  </span>
                  <span className="mt-0.5 block sm:mt-1">
                    <span
                      ref={(el) => {
                        topWordRefs.current[2] = el;
                      }}
                      data-blueprint-word="here"
                      className="acm-blueprint-outline-word inline-block pr-1 pb-0.5 text-[clamp(2.45rem,10.8vw,3.1rem)] leading-[0.96] will-change-transform sm:text-[4.6rem] lg:text-[5.75rem] xl:text-[6.75rem]"
                      style={{ opacity: 0 }}
                    >
                      {renderBlueprintChars("HERE")}
                    </span>
                  </span>
                </p>
              </div>

              {/* Progressive Scroll-Revealed Official ACM Logo (starts hidden at p=0) */}
              <div
                ref={blueprintAcmRef}
                data-blueprint-acm
                data-blueprint-acm-logo
                data-blueprint-contrast="light"
                className="relative h-16 w-16 shrink-0 will-change-transform sm:h-32 sm:w-32 lg:h-40 lg:w-40 xl:h-44 xl:w-44"
                style={{ opacity: 0 }}
              >
                <svg
                  ref={blueprintAcmSvgRef}
                  viewBox={`0 0 ${ACM_VIEWBOX_WIDTH} ${ACM_VIEWBOX_HEIGHT}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {ACM_LOGO_SVG_PATHS.map((item) => (
                    <path
                      key={item.id}
                      d={item.d}
                      pathLength={100}
                      fill="none"
                      stroke={item.role === "primary" ? "#60a5fa" : "#e2e8f0"}
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={100}
                      strokeDashoffset={100}
                    />
                  ))}
                </svg>
                <img
                  ref={blueprintAcmImgRef}
                  src="/team/acm-blue-white.png"
                  alt="ACM Amritapuri official chapter logo"
                  className="relative h-full w-full object-contain drop-shadow-[0_2px_14px_rgba(15,23,42,0.45)]"
                  style={{ opacity: 0 }}
                />
              </div>
            </div>

            <div className="min-h-4 flex-1" />

            {/* Lower Blueprint Line: Words enter one by one from the right in one line */}
            <div>
              <div
                ref={blueprintLeftLineRef}
                data-blueprint-line="left"
                data-blueprint-contrast="light"
                className="ml-auto max-w-full text-right will-change-transform sm:max-w-3xl xl:max-w-4xl"
              >
                <p
                  data-blueprint-primary
                  style={{ transition: "filter 320ms ease" }}
                  className="acm-home-heading acm-blueprint-heading acm-blueprint-solid-line whitespace-nowrap pb-0.5 text-[clamp(1.05rem,4.7vw,1.5rem)] font-bold leading-[1.05] sm:text-[clamp(1.95rem,4.6vw,2.65rem)] lg:text-[3.45rem] xl:text-[4.15rem]"
                >
                  {(["Curiosity", "is", "the", "Culture"] as const).map((word, idx, arr) => (
                    <span key={word}>
                      <span
                        ref={(el) => {
                          bottomWordRefs.current[idx] = el;
                        }}
                        data-blueprint-bottom-word={word.toLowerCase()}
                        className={`inline-block will-change-transform${word === "Culture" ? " acm-blueprint-accent-word" : ""}`}
                        style={{ opacity: 0 }}
                      >
                        {renderBlueprintChars(word)}
                      </span>
                      {idx < arr.length - 1 ? " " : ""}
                    </span>
                  ))}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom architectural index strip */}
          <div
            ref={bottomStripRef}
            style={{ opacity: 0 }}
            className="acm-home-nav relative z-20 flex items-center justify-between gap-4 overflow-x-auto bg-black/75 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-300 backdrop-blur-sm sm:px-8 sm:py-2.5 sm:text-[11px]"
          >
            <div className="flex shrink-0 items-center gap-3.5 sm:gap-5">
              {CHAPTER_PILLARS.map((item) => (
                <span key={item} className="whitespace-nowrap">
                  {item}
                </span>
              ))}
            </div>
            <span className="hidden shrink-0 text-slate-300/75 lg:inline">
              <span className="text-orange-400 acm-vivid-orange-text">
                Amrita Vishwa Vidyapeetham
              </span>{" "}
              · Amritapuri
            </span>
          </div>
        </div>
      </div>

      {/* Stage 2: Continuous Alternating Diagonal Scroll-Scrubbed Showcase (No Cards) */}
      <div
        ref={diagRunwayRef}
        data-diagonal-showcase
        aria-label="ACM Amritapuri story and chapter highlights"
        className="acm-diag-runway relative w-full"
      >
        <div
          ref={diagStickyRef}
          className="acm-diag-sticky flex min-h-[420px] w-full items-center overflow-hidden px-5 py-6 sm:sticky sm:top-0 sm:min-h-[calc(100dvh-88px)] sm:px-10 sm:py-6 lg:px-16 lg:py-10"
        >
          <CosmicAtmosphereBackground progressRef={smoothDiagPRef} reducedMotion={reducedMotion} />
          <div className="relative z-10 mx-auto h-full w-full max-w-7xl">
            {/* Scene 0: Left-Aligned Fueling Curiosity + Right-Side Unboxed Event Slideshow (Exits TOP-LEFT) */}
            <section
              ref={(el) => {
                diagSceneRefs.current[0] = el;
              }}
              data-diagonal-scene="0"
              data-diagonal-exit="top-left"
              aria-label="Fueling curiosity introduction"
              className="flex flex-col justify-center sm:absolute sm:inset-0"
            >
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:gap-10">
                <div className="text-left">
                  <h1 className="acm-home-heading text-3xl leading-[1.1] text-foreground dark:text-white sm:text-5xl xl:text-[4.5rem]">
                    <span ref={lineLeftRef} className="block pb-0.5 will-change-transform">
                      Fueling curiosity.
                    </span>
                    <span
                      ref={lineRightRef}
                      className="mt-1 block pb-1.5 text-foreground dark:text-white will-change-transform"
                    >
                      Igniting ideas.
                    </span>
                  </h1>
                  <p className="mt-4 max-w-xl text-sm leading-[1.65] text-muted-foreground sm:mt-5 sm:text-base lg:text-lg">
                    We&apos;re the campus community for people who want to build the future, break
                    things intelligently, and learn alongside a seriously talented crew.
                  </p>
                  <div className="acm-home-nav mt-5 flex flex-wrap items-center gap-3 sm:mt-7 sm:gap-4">
                    <a
                      href={HOME_NAV_PATHS.team}
                      onClick={(e) => handleInternalLinkClick(e, "team")}
                      className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:px-6 sm:py-2.5"
                    >
                      Meet the team
                    </a>
                    <a
                      href="https://aseam.acm.org/join"
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 sm:px-6 sm:py-2.5"
                    >
                      Join ACM
                    </a>
                    <a
                      href={HOME_NAV_PATHS.events}
                      onClick={(e) => handleInternalLinkClick(e, "events")}
                      className="px-2 py-2 text-sm font-semibold text-primary hover:underline"
                    >
                      See events ›
                    </a>
                  </div>
                </div>

                <div className="mx-auto w-full max-w-[340px] sm:max-w-[380px] lg:max-w-none">
                  <EventEditorialSlideshow reducedMotion={reducedMotion} />
                </div>
              </div>
            </section>

            {/* Scene 1: Chapter Concept & Vision/Mission/Values with Pinned Kinetic Skew Wave */}
            <section
              ref={(el) => {
                diagSceneRefs.current[1] = el;
              }}
              data-diagonal-scene="1"
              data-kinetic-section
              aria-label="Chapter philosophy and vision"
              className="mt-14 flex flex-col justify-center sm:absolute sm:inset-0 sm:mt-0"
            >
              <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
                <div>
                  <h2 className="acm-home-heading mt-2 text-3xl font-bold leading-[1.1] text-foreground sm:mt-3 sm:text-4xl lg:text-5xl xl:text-6xl">
                    <SplitKineticText text="Architecture, from every angle." />
                  </h2>
                  <p
                    data-kinetic-line
                    className="mt-4 max-w-xl text-sm leading-[1.65] text-muted-foreground will-change-transform sm:mt-5 sm:text-base lg:text-lg"
                  >
                    ACM Amritapuri is a student chapter built around self-education, group-based
                    learning, and SIGs where students collaborate on AI, Cyber Security, Web and App
                    Dev, Glitch Gaming, and more.
                  </p>
                  <div
                    data-kinetic-line
                    className="acm-home-nav mt-5 flex flex-wrap items-center gap-3 will-change-transform sm:mt-7 sm:gap-4"
                  >
                    <a
                      href={HOME_NAV_PATHS.about}
                      onClick={(e) => handleInternalLinkClick(e, "about")}
                      className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:px-6 sm:py-2.5"
                    >
                      Explore SIGs
                    </a>
                    <a
                      href={HOME_NAV_PATHS.events}
                      onClick={(e) => handleInternalLinkClick(e, "events")}
                      className="px-2 py-2 text-sm font-semibold text-primary hover:underline"
                    >
                      See events ›
                    </a>
                  </div>
                </div>

                <div className="space-y-3.5 sm:space-y-4 lg:space-y-7">
                  {goals.map(([title, desc]) => (
                    <div key={title}>
                      <h3 className="acm-home-heading text-lg font-bold text-foreground sm:text-xl lg:text-2xl">
                        <SplitKineticText text={title} />
                      </h3>
                      <p
                        data-kinetic-line
                        className="mt-1.5 text-sm leading-[1.62] text-muted-foreground will-change-transform sm:mt-2 sm:text-base"
                      >
                        {desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Scene 2: Unboxed Numbers That Matter — Final Culminating Section */}
            <section
              ref={(el) => {
                diagSceneRefs.current[2] = el;
              }}
              data-diagonal-scene="2"
              aria-label="Chapter numbers and impact"
              className="mt-14 flex flex-col justify-center pb-10 sm:absolute sm:inset-0 sm:mt-0 sm:pb-0"
            >
              <div data-stat-heading className="max-w-3xl will-change-transform">
                <h2 className="acm-home-heading mt-2 text-3xl font-bold leading-[1.1] text-foreground sm:mt-3 sm:text-4xl lg:text-5xl xl:text-6xl">
                  Not another club. A launchpad for the relentlessly curious.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-[1.65] text-muted-foreground sm:mt-4 sm:text-base lg:text-lg">
                  Students across S1 through S8 shipping code, security research, and interactive
                  media every semester.
                </p>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-7 sm:mt-10 sm:grid-cols-4 sm:gap-x-8 sm:gap-y-10">
                {stats.map(([num, label], idx) => (
                  <div key={label} data-stat-item={idx} className="pt-2 will-change-transform">
                    <div
                      data-stat-num={num}
                      className="acm-home-numeral pb-1 text-4xl tracking-tight text-foreground dark:text-white sm:text-5xl lg:text-6xl"
                    >
                      {num}
                    </div>
                    <div className="mt-2 text-sm font-medium leading-relaxed text-muted-foreground sm:text-base">
                      {label}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
