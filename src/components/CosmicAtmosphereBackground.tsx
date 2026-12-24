import { useEffect, useRef, type MutableRefObject } from "react";

interface StarParticle {
  xFrac: number;
  yFrac: number;
  radius: number;
  depth: number;
  alpha: number;
  driftX: number;
  driftY: number;
  twinkleSpeed: number;
  twinklePhase: number;
  hasHalo: boolean;
  tone: "ice" | "sky" | "cyan" | "acm";
}

function createMulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateStars(count: number): StarParticle[] {
  const rand = createMulberry32(0x41434d32); // Deterministic seed ("ACM2")
  const stars: StarParticle[] = [];
  for (let i = 0; i < count; i++) {
    const xFrac = rand();
    const yFrac = rand();
    const sizeRoll = rand();
    const toneRoll = rand();

    const tone: StarParticle["tone"] =
      toneRoll < 0.44 ? "ice" : toneRoll < 0.74 ? "sky" : toneRoll < 0.9 ? "cyan" : "acm";

    const radius = sizeRoll < 0.64 ? 0.65 + rand() * 0.55 : 1.15 + rand() * 0.95;
    const hasHalo = sizeRoll >= 0.68 || tone === "acm";

    // Slightly soften particles near the central reading band so typography stays effortless to read
    const centerDist = Math.hypot((xFrac - 0.5) * 1.1, (yFrac - 0.5) * 1.2);
    const edgeBoost = 0.62 + Math.min(0.38, centerDist * 0.75);
    const depth = 0.25 + rand() * 0.75;

    stars.push({
      xFrac,
      yFrac,
      radius,
      depth,
      alpha: (0.28 + rand() * 0.54) * edgeBoost,
      driftX: (rand() - 0.45) * 7.5 * depth,
      driftY: -(5.5 + rand() * 10.5) * depth,
      twinkleSpeed: 0.45 + rand() * 0.85,
      twinklePhase: rand() * Math.PI * 2,
      hasHalo,
      tone,
    });
  }
  return stars;
}

const DARK_TONES: Record<StarParticle["tone"], readonly [number, number, number]> = {
  ice: [226, 238, 255],
  sky: [110, 178, 252],
  cyan: [72, 198, 248],
  acm: [18, 148, 224],
};

const LIGHT_TONES: Record<StarParticle["tone"], readonly [number, number, number]> = {
  ice: [71, 85, 105],
  sky: [37, 99, 235],
  cyan: [14, 165, 233],
  acm: [0, 118, 184],
};

/**
 * Atmospheric cosmic backdrop inspired by deep obsidian-navy lighting and sparse
 * glowing blue/ice starfield particles. Renders smoothly behind Stage 2 onwards
 * without interfering with existing scroll-driven foreground scenes.
 */
export function CosmicAtmosphereBackground({
  progressRef,
  reducedMotion,
  forceDark = false,
}: {
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  forceDark?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;

    let width = 1280;
    let height = 800;
    let stars: StarParticle[] = [];
    let isDark =
      forceDark ||
      (typeof document === "undefined"
        ? true
        : document.documentElement.classList.contains("dark"));
    let rafId = 0;
    let inView = true;
    let running = false;

    const shouldRun = () => !reducedMotion && inView && !document.hidden;

    const stopLoop = () => {
      running = false;
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const syncDimensions = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(320, Math.round(rect.width || container.clientWidth || 1280));
      const nextH = Math.max(240, Math.round(rect.height || container.clientHeight || 800));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      if (
        nextW !== width ||
        nextH !== height ||
        canvas.width !== Math.round(nextW * dpr) ||
        canvas.height !== Math.round(nextH * dpr)
      ) {
        width = nextW;
        height = nextH;
        canvas.width = Math.round(nextW * dpr);
        canvas.height = Math.round(nextH * dpr);
      }

      const targetCount = Math.max(42, Math.min(110, Math.round((width * height) / 22000)));
      if (stars.length !== targetCount) {
        stars = generateStars(targetCount);
      }
    };

    const drawFrame = (timeMs: number) => {
      if (!ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (typeof ctx.clearRect === "function") {
        ctx.clearRect(0, 0, width, height);
      }

      const p = Math.min(1, Math.max(0, progressRef.current || 0));
      const tSec = reducedMotion ? 0 : timeMs * 0.001;
      const palette = isDark ? DARK_TONES : LIGHT_TONES;
      const baseScale = isDark ? 1 : 0.24;
      const pad = 14;
      const wrapW = width + pad * 2;
      const wrapH = height + pad * 2;

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i]!;
        // Gentle continuous ambient sprinkle drift + subtle scroll parallax, wrapping smoothly off-screen
        const rawX = star.xFrac * wrapW + tSec * star.driftX;
        const x = (((rawX % wrapW) + wrapW) % wrapW) - pad;
        const parallaxShift = p * star.depth * 110;
        const rawY = star.yFrac * wrapH + tSec * star.driftY - parallaxShift;
        const y = (((rawY % wrapH) + wrapH) % wrapH) - pad;

        const twinkle = reducedMotion
          ? 1
          : 0.72 + 0.28 * Math.sin(tSec * star.twinkleSpeed + star.twinklePhase);
        const alpha = Math.min(0.95, star.alpha * twinkle * baseScale);
        if (alpha <= 0.01) continue;

        const [r, g, b] = palette[star.tone];

        if (star.hasHalo) {
          const haloRadius = star.radius * (isDark ? 4.8 : 3.2);
          const halo = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
          halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.55).toFixed(3)})`);
          halo.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.16).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = halo;
          ctx.fillRect(x - haloRadius, y - haloRadius, haloRadius * 2, haloRadius * 2);
        }

        const coreSize = star.radius * 1.7;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fillRect(x - coreSize * 0.5, y - coreSize * 0.5, coreSize, coreSize);
      }
    };

    const renderLoop = (now: number) => {
      rafId = 0;
      if (!shouldRun()) {
        running = false;
        return;
      }
      drawFrame(now);
      rafId = requestAnimationFrame(renderLoop);
    };

    const startLoop = (renderNow = false) => {
      if (!shouldRun()) return;
      if (renderNow) {
        drawFrame(performance.now());
      }
      if (!running && rafId === 0) {
        running = true;
        rafId = requestAnimationFrame(renderLoop);
      }
    };

    const syncLoop = () => {
      if (shouldRun()) {
        startLoop(true);
      } else {
        stopLoop();
      }
    };

    syncDimensions();
    drawFrame(performance.now());
    startLoop(false);

    const onResize = () => {
      syncDimensions();
      if (reducedMotion) {
        drawFrame(performance.now());
      }
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[entries.length - 1];
              if (!entry) return;
              inView = entry.isIntersecting;
              syncLoop();
            },
            { threshold: 0 },
          )
        : null;
    io?.observe(container);

    const onVisibilityChange = () => {
      syncLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener("resize", onResize, { passive: true });

    const mo =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            isDark = forceDark || document.documentElement.classList.contains("dark");
            if (reducedMotion) {
              drawFrame(performance.now());
            }
          })
        : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      stopLoop();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [forceDark, progressRef, reducedMotion]);

  return (
    <div
      ref={containerRef}
      data-cosmic-atmosphere
      aria-hidden="true"
      className="acm-cosmic-atmosphere pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <div className="acm-cosmic-nebula" />
      <div className="acm-cosmic-beam" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="acm-cosmic-vignette" />
    </div>
  );
}
