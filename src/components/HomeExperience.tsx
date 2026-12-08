import { useEffect, useRef, useState, type ReactNode } from "react";

export type HomeNavTarget = "about" | "events" | "team" | "alumni";

const RINGS = 7;
const PER = 10;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function Reveal({ children, i = 0 }: { children: ReactNode; i?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="h-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{
        transitionDelay: `${(i % 8) * 70}ms`,
        opacity: seen ? 1 : 0,
        transform: seen ? "none" : "translateY(28px) scale(0.98)",
      }}
    >
      {children}
    </div>
  );
}

export function HomeExperience({
  tunnelPhotos,
  stats,
  goals,
  highlights,
  onNavigate,
}: {
  tunnelPhotos: string[];
  stats: readonly (readonly [string, string])[];
  goals: readonly (readonly [string, string])[];
  highlights: readonly (readonly [string, string, string])[];
  onNavigate: (page: HomeNavTarget) => void;
}) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const tunnelSceneRef = useRef<HTMLDivElement>(null);
  const tunnelAxisRef = useRef<HTMLDivElement>(null);
  const tunnelPerspectiveRef = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const statCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const rawScrollPxRef = useRef(0);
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
    const frameEl = frameRef.current;
    const sceneEl = tunnelSceneRef.current;
    if (!runwayEl || !stickyEl || !frameEl || !sceneEl) return;

    const scroller = runwayEl.closest(".overflow-y-auto") as HTMLElement | null;
    let vpW = stickyEl.clientWidth || 1280;
    let vpH = stickyEl.clientHeight || 680;

    const syncViewportSize = () => {
      if (scroller && scroller.clientHeight > 0) {
        stickyEl.style.height = `${scroller.clientHeight}px`;
      }
      vpW = stickyEl.clientWidth || window.innerWidth || 1280;
      vpH = stickyEl.clientHeight || window.innerHeight || 680;
      sceneEl.style.width = `${vpW}px`;
      sceneEl.style.height = `${vpH}px`;
    };

    const handleScroll = () => {
      const runwayRect = runwayEl.getBoundingClientRect();
      const containerTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const viewportH = scroller ? scroller.clientHeight : window.innerHeight || 800;
      const stickyH = stickyEl.offsetHeight || viewportH;
      const travel = Math.max(1, runwayEl.offsetHeight - stickyH);
      const scrolled = containerTop - runwayRect.top;
      rawScrollPxRef.current = Math.max(0, scrolled);
      targetProgressRef.current = clamp(scrolled / travel, 0, 1);
    };

    syncViewportSize();
    handleScroll();

    const scrollTarget: HTMLElement | Window = scroller ?? window;
    scrollTarget.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", syncViewportSize, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        syncViewportSize();
        handleScroll();
      });
      ro.observe(scroller ?? stickyEl);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const applyCompression = (p: number, isReduced: boolean) => {
      // Compress smoothly between progress 0.04 and 0.84, settling cleanly as a central frame
      const c = smoothstep(0.04, 0.84, p);
      const isDesktop = vpW >= 768;

      const compressedW = isDesktop
        ? clamp(Math.round(vpW * 0.44), 380, 560)
        : clamp(Math.round(vpW * 0.88), 280, 440);
      const compressedH = isDesktop
        ? clamp(Math.round(vpH * 0.56), 280, 400)
        : clamp(Math.round(vpH * 0.46), 240, 340);

      const frameW = lerp(vpW, compressedW, c);
      const frameH = lerp(vpH, compressedH, c);
      const radius = lerp(0, 26, c);

      // Scale the entire tunnel scene inside the frame proportionally so the tunnel
      // itself visually compresses together rather than being cropped by the container.
      const targetScale = Math.min(compressedW / Math.max(1, vpW), compressedH / Math.max(1, vpH));
      const sceneScale = lerp(1, Math.max(0.42, targetScale * 1.06), c);

      frameEl.style.width = `${frameW.toFixed(1)}px`;
      frameEl.style.height = `${frameH.toFixed(1)}px`;
      frameEl.style.borderRadius = `${radius.toFixed(1)}px`;
      frameEl.style.borderColor = `rgba(255, 255, 255, ${(c * 0.18).toFixed(3)})`;
      frameEl.style.boxShadow =
        c > 0.02
          ? `0 ${Math.round(28 * c)}px ${Math.round(70 * c)}px -16px rgba(0, 0, 0, ${(0.55 * c).toFixed(3)})`
          : "none";

      sceneEl.style.transform = `translate(-50%, -50%) scale(${sceneScale.toFixed(4)})`;

      if (tunnelAxisRef.current) {
        tunnelAxisRef.current.style.transform = `rotateZ(${(p * 36).toFixed(2)}deg)`;
      }
      if (tunnelPerspectiveRef.current) {
        const originY = 50 - p * 8;
        tunnelPerspectiveRef.current.style.perspectiveOrigin = `50% ${originY.toFixed(2)}%`;
      }

      if (heroCopyRef.current) {
        const copyScale = lerp(1, 0.9, c);
        heroCopyRef.current.style.transform = `scale(${copyScale.toFixed(4)})`;
      }

      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = (1 - smoothstep(0.02, 0.16, p)).toFixed(3);
      }

      // Gradually reveal the 4 existing STATS cards around the left and right flanks
      // once the tunnel has begun compressing away from the viewport edges.
      const blurScale = isReduced ? 0 : 1;
      for (let idx = 0; idx < statCardRefs.current.length; idx++) {
        const cardEl = statCardRefs.current[idx];
        if (!cardEl) continue;
        const start = 0.28 + idx * 0.06;
        const end = 0.68 + idx * 0.06;
        const enter = smoothstep(start, end, p);
        const isLeft = idx < 2;
        const slideX = (isLeft ? -1 : 1) * (1 - enter) * 34;
        const slideY = (1 - enter) * 18;
        const cardScale = 0.9 + enter * 0.1;
        const blur = (1 - enter) * 5 * blurScale;

        cardEl.style.opacity = enter.toFixed(3);
        cardEl.style.transform = `translate3d(${slideX.toFixed(1)}px, ${slideY.toFixed(1)}px, 0) scale(${cardScale.toFixed(4)})`;
        cardEl.style.filter = `blur(${blur.toFixed(2)}px)`;
        cardEl.style.pointerEvents = enter > 0.35 ? "auto" : "none";
      }
    };

    applyCompression(0, reducedMotion);

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const alpha = reducedMotion ? 1 : 1 - Math.exp(-9 * dtSec);
      smoothProgressRef.current += (targetProgressRef.current - smoothProgressRef.current) * alpha;

      applyCompression(smoothProgressRef.current, reducedMotion);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      scrollTarget.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", syncViewportSize);
      window.removeEventListener("resize", handleScroll);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  return (
    <div className="w-full bg-background text-foreground">
      {/* Scroll runway: full-screen tunnel smoothly compresses into a centered rounded frame */}
      <div
        ref={runwayRef}
        aria-label="ACM Amritapuri tunnel showcase"
        className="relative w-full"
        style={{ height: "clamp(1450px, 215dvh, 2200px)" }}
      >
        <div
          ref={stickyRef}
          className="sticky top-0 flex h-[calc(100dvh-86px)] min-h-[520px] w-full items-center justify-center overflow-hidden bg-background"
        >
          {/* Centered compressing tunnel frame */}
          <div
            ref={frameRef}
            data-tunnel-frame
            className="relative overflow-hidden border border-transparent bg-foreground text-background will-change-[width,height,border-radius]"
          >
            {/* Full-proportion tunnel scene scaled proportionally with the frame */}
            <div
              ref={tunnelSceneRef}
              data-tunnel-scene
              className="absolute left-1/2 top-1/2 flex items-center justify-center will-change-transform"
            >
              {/* Existing 3D Tunnel of flying photo cards */}
              <div
                ref={tunnelPerspectiveRef}
                className="pointer-events-none absolute inset-0"
                style={{ perspective: "700px", perspectiveOrigin: "50% 50%" }}
              >
                <div
                  ref={tunnelAxisRef}
                  className="absolute left-1/2 top-1/2 h-0 w-0"
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {Array.from({ length: RINGS }).map((_, r) => (
                    <div
                      key={r}
                      className="tunnel-ring absolute left-0 top-0"
                      style={{
                        transformStyle: "preserve-3d",
                        animationDelay: `${(-r * 14) / RINGS}s`,
                      }}
                    >
                      {Array.from({ length: PER }).map((_, k) => {
                        const ph = tunnelPhotos[(r * PER + k) % tunnelPhotos.length]!;
                        return (
                          <div
                            key={k}
                            className="absolute -left-[70px] -top-[45px] h-[90px] w-[140px] overflow-hidden rounded-lg shadow-soft"
                            style={{
                              transform: `rotateZ(${(360 / PER) * k + r * 18}deg) translateY(330px) rotateX(90deg)`,
                            }}
                          >
                            <img
                              src={ph}
                              alt=""
                              className="h-full w-full object-cover opacity-80"
                            />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Radial tunnel depth vignette */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--foreground)_0%,transparent_35%,transparent_60%,var(--foreground)_100%)]" />

              {/* Centered hero stack with compact balanced ACM logo integrated into the tunnel */}
              <div ref={heroCopyRef} className="relative z-10 max-w-3xl px-6 text-center">
                <div className="hero-in mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-black/25 p-2 shadow-[0_0_28px_rgba(14,165,233,0.22)] ring-1 ring-white/10 backdrop-blur-sm sm:h-16 sm:w-16">
                  <img
                    src="/team/acm-blue-white.png"
                    alt="ACM Student Chapter logo"
                    className="h-full w-full translate-x-[2%] object-contain"
                  />
                </div>
                <p className="hero-in mb-3 text-sm font-semibold text-primary">
                  ACM Student Chapter · Amrita Amritapuri
                </p>
                <h1
                  className="hero-in text-4xl font-bold leading-[1.1] tracking-tight sm:text-7xl"
                  style={{ animationDelay: "120ms" }}
                >
                  Fueling curiosity.
                  <br />
                  Igniting ideas.
                </h1>
                <p
                  className="hero-in mx-auto mt-5 max-w-xl text-base opacity-75 sm:text-xl"
                  style={{ animationDelay: "240ms" }}
                >
                  We&apos;re the campus community for people who want to build the future, break
                  things intelligently, and learn alongside a seriously talented crew.
                </p>
                <div
                  className="hero-in pointer-events-auto mt-7 flex flex-wrap justify-center gap-4"
                  style={{ animationDelay: "360ms" }}
                >
                  <button
                    type="button"
                    onClick={() => onNavigate("team")}
                    className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Meet the team
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("events")}
                    className="rounded-full px-6 py-2.5 text-sm font-medium text-primary hover:underline"
                  >
                    See events ›
                  </button>
                </div>
              </div>

              <div
                ref={scrollHintRef}
                className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.2em] opacity-60 sm:bottom-8"
              >
                Scroll to explore ↓
              </div>
            </div>
          </div>

          {/* Surrounding existing STATS cards appearing cleanly around the compressed centered tunnel */}
          <div className="pointer-events-none absolute inset-0 z-20 hidden md:block">
            {stats.map(([num, label], idx) => {
              const positions = [
                "left-[4%] top-[20%] lg:left-[7%]",
                "left-[6%] bottom-[20%] lg:left-[9%]",
                "right-[4%] top-[20%] lg:right-[7%]",
                "right-[6%] bottom-[20%] lg:right-[9%]",
              ];
              return (
                <div
                  key={label}
                  ref={(el) => {
                    statCardRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0 }}
                  className={`card-glow absolute ${positions[idx] ?? ""} w-44 rounded-2xl border border-border/80 bg-secondary/90 p-5 shadow-soft backdrop-blur-md lg:w-52`}
                >
                  <div className="text-gradient text-4xl font-bold">{num}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile STATS grid (shown below the compressed tunnel on compact screens) */}
      <section className="mx-auto max-w-5xl px-6 pb-16 pt-8 md:hidden">
        <div className="grid grid-cols-2 gap-4">
          {stats.map(([num, label]) => (
            <div key={`mobile-${label}`} className="card-glow rounded-2xl bg-secondary p-5">
              <div className="text-gradient text-3xl font-bold">{num}</div>
              <div className="mt-1 text-xs text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Remaining existing homepage content accessible via normal scrolling */}
      <div className="h-8 md:h-14" />
      <section className="relative mx-auto max-w-5xl px-6 pb-24">
        <h2 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">
          Not another club. A launchpad for the relentlessly curious.
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {goals.map(([title, desc], i) => (
            <Reveal key={title} i={i}>
              <div className="card-glow h-full rounded-2xl bg-secondary p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-soft">
                <div className="text-xl font-semibold">{title}</div>
                <p className="mt-2 text-muted-foreground">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-5xl px-6 pb-24">
        <h2 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">Highlights</h2>
        <div className="space-y-4">
          {highlights.map(([tag, title, meta]) => (
            <div
              key={title}
              className="card-glow h-full rounded-2xl bg-secondary p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-soft"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                {tag}
              </div>
              <div className="mt-1 text-xl font-semibold">{title}</div>
              <div className="text-sm text-muted-foreground">{meta}</div>
            </div>
          ))}
        </div>
        <p className="mt-16 text-center text-muted-foreground">
          Explore our{" "}
          <button
            type="button"
            onClick={() => onNavigate("about")}
            className="font-medium text-primary hover:underline"
          >
            special interest groups
          </button>
          , meet the{" "}
          <button
            type="button"
            onClick={() => onNavigate("team")}
            className="font-medium text-primary hover:underline"
          >
            core team
          </button>
          , or browse our{" "}
          <button
            type="button"
            onClick={() => onNavigate("alumni")}
            className="font-medium text-primary hover:underline"
          >
            alumni
          </button>
          .
        </p>
      </section>
    </div>
  );
}
