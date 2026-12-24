import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { CosmicAtmosphereBackground } from "@/components/CosmicAtmosphereBackground";
import { FACULTY_DATA, sortFacultyByHierarchy, type FacultyMember } from "@/data/faculty";

const AUTO_INTERVAL_MS = 1050;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapIndex(index: number, count: number): number {
  return ((index % count) + count) % count;
}

function wrapDelta(index: number, pos: number, count: number): number {
  let d = (index - pos) % count;
  if (d > count / 2) d -= count;
  if (d < -count / 2) d += count;
  return d;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function FacultyProfileFrame({
  member,
  index,
  isSelected,
  onFeatureInQueue,
}: {
  member: FacultyMember;
  index: number;
  isSelected: boolean;
  onFeatureInQueue: (index: number) => void;
}) {
  const frameRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
        }
      },
      { threshold: 0.16 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const isImageLeft = index % 2 === 0;

  return (
    <article
      ref={frameRef}
      data-faculty-profile
      data-layout={isImageLeft ? "image-left" : "details-left"}
      data-visible={visible ? "true" : "false"}
      aria-label={`${member.name} profile`}
      className="fac-profile-section relative w-full border-t border-border/50"
    >
      <div className="fac-profile-frame mx-auto grid w-full max-w-[860px] grid-cols-1 items-center gap-5 px-5 py-7 sm:px-8 sm:py-8 md:grid-cols-12 md:gap-8 lg:gap-10 lg:px-10">
        {/* Compact Landscape 4:3 Faculty Image (5 cols on desktop/tablet) */}
        <div
          className={`fac-profile-reveal ${
            isImageLeft
              ? "md:col-span-5 md:col-start-1 md:row-start-1"
              : "md:col-span-5 md:col-start-8 md:row-start-1"
          }`}
        >
          <div
            className={`group relative mx-auto aspect-[4/3] w-full max-w-[300px] overflow-hidden rounded-2xl border bg-muted shadow-soft transition-colors duration-300 md:max-w-none ${
              isSelected ? "border-primary/70" : "border-border/80"
            }`}
          >
            <img
              src={member.photo}
              alt={member.name}
              loading="lazy"
              decoding="async"
              className="fac-landscape-photo h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="fac-card-sheen pointer-events-none absolute inset-0"
            />
          </div>
        </div>

        {/* Compact Faculty Details (7 cols on desktop/tablet) */}
        <div
          className={`fac-profile-reveal flex min-w-0 flex-col justify-center space-y-3 ${
            isImageLeft
              ? "md:col-span-7 md:col-start-6 md:row-start-1"
              : "md:col-span-7 md:col-start-1 md:row-start-1"
          }`}
        >
          <div className="space-y-1.5">
            <h3 className="break-words text-2xl leading-[1.12] tracking-normal text-foreground dark:text-white sm:text-3xl lg:text-[36px]">
              {member.name}
            </h3>
            <p className="acm-subheading text-base leading-[1.25] text-foreground dark:text-white sm:text-xl lg:text-2xl">
              {member.designation}
            </p>
            <p className="text-xs font-medium leading-[1.55] text-muted-foreground sm:text-sm">
              {member.department} · Executive Committee
            </p>
          </div>

          <div className="pt-1"></div>
        </div>
      </div>
    </article>
  );
}

export function FacultyExperience({ faculty = FACULTY_DATA }: { faculty?: FacultyMember[] }) {
  const orderedFaculty = useMemo(() => sortFacultyByHierarchy(faculty), [faculty]);
  const count = orderedFaculty.length;

  const rootRef = useRef<HTMLDivElement>(null);
  const runwayRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [stageSize, setStageSize] = useState({ w: 1200, h: 390 });
  const [activeIndex, setActiveIndex] = useState(0);
  const autoPlay = true;
  const [inView, setInView] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const targetPosRef = useRef(0);
  const prevScrollFloatRef = useRef(0);
  const suppressScrollUntilRef = useRef(0);
  const dragDeltaRef = useRef(0);
  const renderedPosRef = useRef(0);
  const activeIndexRef = useRef(0);
  const lastScrollTsRef = useRef(0);
  const cosmicProgressRef = useRef(0.14);
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const renderOnDemandRef = useRef<(() => void) | null>(null);

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    axis: "pending" | "x" | "y";
    moved: boolean;
  } | null>(null);

  const reducedMotionRef = useRef(prefersReducedMotion());
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedMotionRef.current = mq.matches;
      setReducedMotion(mq.matches);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Track overall page scroll smoothly for subtle cosmic starfield parallax across queue + profiles
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const scroller = rootEl.closest(".overflow-y-auto") as HTMLElement | null;

    const syncPageScroll = () => {
      const rootRect = rootEl.getBoundingClientRect();
      const vpTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const vpH = scroller ? scroller.clientHeight : window.innerHeight || 800;
      const travel = Math.max(1, rootEl.offsetHeight - vpH);
      cosmicProgressRef.current = clamp((vpTop - rootRect.top) / travel, 0, 1);
    };

    syncPageScroll();
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener("scroll", syncPageScroll, { passive: true });
    window.addEventListener("resize", syncPageScroll, { passive: true });
    return () => {
      target.removeEventListener("scroll", syncPageScroll);
      window.removeEventListener("resize", syncPageScroll);
    };
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof ResizeObserver === "undefined") return;

    const updateSize = () => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0) {
        setStageSize({ w: rect.width, h: rect.height || 390 });
      }
    };
    updateSize();

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0) {
        setStageSize({ w: width, h: height || 390 });
      }
    });
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const runwayEl = runwayRef.current;
    if (!runwayEl) return;

    const updateVisibility = () => {
      if (document.hidden) {
        setInView(false);
        return;
      }
      if (typeof IntersectionObserver === "undefined") {
        setInView(true);
        return;
      }
      const rect = runwayEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      setInView(rect.bottom > 0 && rect.top < vh);
    };

    if (document.hidden) {
      setInView(false);
    }

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              setInView(Boolean(entry?.isIntersecting) && !document.hidden);
            },
            { threshold: 0.04 },
          )
        : null;
    io?.observe(runwayEl);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (count <= 1) return;
    const runwayEl = runwayRef.current;
    if (!runwayEl) return;

    const scroller = runwayEl.closest(".overflow-y-auto") as HTMLElement | null;

    const handleScroll = () => {
      const runwayRect = runwayEl.getBoundingClientRect();
      const viewportH = scroller ? scroller.clientHeight : window.innerHeight || 800;
      const containerTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const stickyEl = runwayEl.querySelector<HTMLElement>("[data-fac-sticky]");
      const stickyH = stickyEl ? stickyEl.offsetHeight : viewportH;
      const travel = Math.max(1, runwayEl.offsetHeight - stickyH);
      const scrolledPastTop = containerTop - runwayRect.top;
      const progress = clamp(scrolledPastTop / travel, 0, 1);
      const nextScrollFloat = progress * (count - 1);

      const delta = nextScrollFloat - prevScrollFloatRef.current;
      prevScrollFloatRef.current = nextScrollFloat;

      if (performance.now() < suppressScrollUntilRef.current) {
        return;
      }

      if (Math.abs(delta) > 0.0005) {
        targetPosRef.current += delta;
        lastScrollTsRef.current = performance.now();
        if (reducedMotionRef.current) {
          renderOnDemandRef.current?.();
        }
      }
    };

    handleScroll();
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      target.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [count]);

  // Continuous ~1s cadence through the 3D queue without long pauses
  useEffect(() => {
    if (!autoPlay || !inView || count <= 1 || reducedMotion) return;

    const id = window.setInterval(() => {
      const now = performance.now();
      if (dragStateRef.current) return;
      if (now - lastScrollTsRef.current < 800) return;
      targetPosRef.current += 1;
    }, AUTO_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [autoPlay, inView, count, reducedMotion]);

  useEffect(() => {
    if (count === 0) return;
    let rafId = 0;
    let lastTs = performance.now();

    const applyTransforms = (pos: number, nowTs: number) => {
      const { w, h } = stageSizeRef.current;
      const isNarrow = w < 640;
      const isTablet = w >= 640 && w < 1024;

      const maxCardWByHeight = Math.max(150, Math.floor((h * 0.72) / 0.75));
      const desiredCardW = clamp(w * (isNarrow ? 0.56 : isTablet ? 0.34 : 0.255), 172, 360);
      const cardW = Math.min(desiredCardW, maxCardWByHeight);
      const cardH = Math.round(cardW * 0.75);

      const maxSpan = isNarrow
        ? Math.max(w * 0.46, cardW * 0.94)
        : Math.max(w * 0.43, cardW * 1.48);

      const featuredScale = isNarrow ? 1.1 : isTablet ? 1.18 : 1.24;
      const ambientTime = nowTs * 0.002;

      for (let i = 0; i < count; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        const d = wrapDelta(i, pos, count);
        const absD = Math.abs(d);
        const focus = Math.exp(-(d * d) / 0.36);

        const x = Math.tanh(d * 0.62) * maxSpan;
        const z = focus * 175 - (1 - focus) * (absD * 120 + 25);
        const floatY = reducedMotionRef.current
          ? 0
          : Math.sin(ambientTime + i * 0.9) * (3 * (1 - focus * 0.5));
        const y = focus * 8 - (1 - focus) * (absD * 10) + floatY;

        const scale = featuredScale * focus + (1 - focus) * Math.max(0.32, 0.72 - absD * 0.13);

        const rotY = -Math.tanh(d * 0.85) * 28 * (1 - focus * 0.94);
        const rotX = (1 - focus) * 4.5;

        const edgeFade = absD > 3.0 ? clamp((3.65 - absD) / 0.65, 0, 1) : 1;
        const depthOpacity = Math.max(0.22, 1 - Math.pow(absD / 3.8, 1.5) * 0.76);
        const opacity = absD > 3.65 ? 0 : depthOpacity * edgeFade;

        const zIndex = Math.round(100 - absD * 20);
        const brightness = 0.74 + 0.26 * focus;

        cardEl.style.width = `${cardW}px`;
        cardEl.style.height = `${cardH}px`;
        cardEl.style.zIndex = String(zIndex);
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.pointerEvents = opacity > 0.15 ? "auto" : "none";
        cardEl.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        cardEl.style.filter = `brightness(${brightness.toFixed(3)})`;
        cardEl.dataset["featured"] = focus > 0.65 ? "true" : "false";

        const shadowEl = shadowRefs.current[i];
        if (shadowEl) {
          shadowEl.style.opacity = (0.14 + 0.42 * focus).toFixed(3);
        }
      }
    };

    const syncActiveIndex = () => {
      const nearest = wrapIndex(Math.round(renderedPosRef.current), count);
      if (nearest !== activeIndexRef.current) {
        activeIndexRef.current = nearest;
        setActiveIndex(nearest);
      }
    };

    const renderSnap = () => {
      renderedPosRef.current = targetPosRef.current + dragDeltaRef.current;
      applyTransforms(renderedPosRef.current, performance.now());
      syncActiveIndex();
    };
    renderOnDemandRef.current = renderSnap;

    const tick = (ts: number) => {
      rafId = 0;
      if (!inView || document.hidden || reducedMotion) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const target = targetPosRef.current + dragDeltaRef.current;
      const speed = dragStateRef.current ? 12 : 6.8;
      const ease = 1 - Math.exp(-speed * dt);
      renderedPosRef.current += (target - renderedPosRef.current) * ease;

      applyTransforms(renderedPosRef.current, ts);
      syncActiveIndex();

      if (inView && !document.hidden && !reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    renderedPosRef.current = targetPosRef.current + dragDeltaRef.current;
    applyTransforms(renderedPosRef.current, lastTs);
    syncActiveIndex();

    if (inView && !document.hidden && !reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      renderOnDemandRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [count, inView, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnDemandRef.current?.();
    }
  }, [reducedMotion, stageSize]);

  const bringToFeatured = useCallback(
    (index: number) => {
      if (count <= 1) return;
      const targetIndex = wrapIndex(index, count);
      const currentNearest = wrapIndex(Math.round(targetPosRef.current), count);
      const delta = wrapDelta(targetIndex, currentNearest, count);
      targetPosRef.current = Math.round(targetPosRef.current) + delta;
      if (reducedMotionRef.current) {
        renderOnDemandRef.current?.();
      }
    },
    [count],
  );

  const stepBy = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      targetPosRef.current = Math.round(targetPosRef.current) + delta;
      if (reducedMotionRef.current) {
        renderOnDemandRef.current?.();
      }
    },
    [count],
  );

  const scrollToEl = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const scroller = el.closest(".overflow-y-auto") as HTMLElement | null;
    const behavior: ScrollBehavior = reducedMotionRef.current ? "auto" : "smooth";
    if (scroller && typeof scroller.scrollTo === "function") {
      const offset =
        el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      scroller.scrollTo({ top: Math.max(0, offset), behavior });
    } else if (typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior, block: "start" });
    }
  }, []);

  const scrollToStageAndFeature = useCallback(
    (index: number) => {
      suppressScrollUntilRef.current = performance.now() + 900;
      bringToFeatured(index);
      scrollToEl(runwayRef.current);
    },
    [bringToFeatured, scrollToEl],
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || count <= 1) return;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      axis: "pending",
      moved: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.axis === "pending") {
      if (Math.hypot(dx, dy) < 8) return;
      drag.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      if (drag.axis === "x") setIsDragging(true);
    }
    if (drag.axis !== "x") return;

    drag.moved = true;
    const pxPerStep = Math.max(100, stageSize.w * 0.2);
    dragDeltaRef.current = -dx / pxPerStep;
    if (reducedMotionRef.current) {
      renderOnDemandRef.current?.();
    }
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (drag.axis === "x") {
      const snapped = Math.round(dragDeltaRef.current);
      if (snapped !== 0) {
        targetPosRef.current = Math.round(targetPosRef.current) + snapped;
      }
    }
    dragDeltaRef.current = 0;
    dragStateRef.current = null;
    setIsDragging(false);
    if (reducedMotionRef.current) {
      renderOnDemandRef.current?.();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    }
  };

  const featuredMember = useMemo(
    () => orderedFaculty[wrapIndex(activeIndex, Math.max(1, count))],
    [orderedFaculty, activeIndex, count],
  );

  if (count === 0 || !featuredMember) {
    return (
      <section className="fac-page abril-fatface-regular acm-faculty-typography relative mx-auto max-w-4xl overflow-hidden px-6 py-24 text-center">
        <CosmicAtmosphereBackground progressRef={cosmicProgressRef} reducedMotion={reducedMotion} />
        <div className="relative z-10">
          <h1 className="mt-3 text-[46px] leading-[1.08] tracking-normal sm:text-[58px]">
            Mentors who make it possible.
          </h1>
          <p className="mt-4 text-base leading-[1.6] text-muted-foreground sm:text-lg">
            The executive committee guiding ACM Amritapuri.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div
      ref={rootRef}
      className="fac-page abril-fatface-regular acm-faculty-typography relative w-full overflow-x-clip"
    >
      {/* Pinned cosmic obsidian-navy & gently drifting sprinkles backdrop across queue + profiles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
          <CosmicAtmosphereBackground
            progressRef={cosmicProgressRef}
            reducedMotion={reducedMotion}
          />
        </div>
      </div>

      {/* ================================================================= */}
      {/* FULL-PAGE 3D PERSPECTIVE QUEUE SHOWCASE (~1s continuous cadence)  */}
      {/* ================================================================= */}
      <section
        ref={runwayRef}
        aria-label="Faculty 3D perspective showcase"
        onKeyDown={handleKeyDown}
        tabIndex={0}
        className="fac-queue-runway relative z-10 w-full focus:outline-none"
      >
        <div
          data-fac-sticky
          className="fac-queue-sticky flex w-full flex-col justify-between overflow-hidden px-4 pb-5 pt-5 sm:px-8 sm:pb-8 sm:pt-7"
        >
          <div aria-hidden="true" className="fac-stage-glow pointer-events-none" />

          <header className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="mt-0.5 text-[28px] leading-[1.08] tracking-normal text-foreground dark:text-white sm:text-[46px]">
                Mentors who make it possible.
              </h1>
              <p className="mt-1 text-xs leading-[1.55] text-foreground/80 dark:text-white sm:mt-1.5 sm:text-base">
                The executive committee guiding ACM Amritapuri.
              </p>
            </div>
          </header>

          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
            className={`fac-queue-stage relative my-auto w-full select-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <div aria-hidden="true" className="fac-perspective-floor" />

            <div className="fac-perspective-space">
              {orderedFaculty.map((member, index) => {
                const isFeatured = index === activeIndex;
                return (
                  <button
                    key={member.id}
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    type="button"
                    onClick={() => {
                      if (dragStateRef.current?.moved) return;
                      bringToFeatured(index);
                    }}
                    aria-label={`${member.name}, ${member.designation}`}
                    aria-current={isFeatured ? "true" : undefined}
                    className="fac-queue-card group absolute left-1/2 top-1/2 rounded-2xl border bg-card p-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[12px] bg-muted">
                      <img
                        src={member.photo}
                        alt={member.name}
                        loading="eager"
                        decoding="async"
                        draggable={false}
                        className="fac-landscape-photo h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="fac-card-sheen pointer-events-none absolute inset-0"
                      />
                    </div>
                    <div
                      ref={(el) => {
                        shadowRefs.current[index] = el;
                      }}
                      aria-hidden="true"
                      className="fac-card-contact-shadow pointer-events-none"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center gap-2.5 text-center sm:gap-4">
            <div key={featuredMember.id} aria-live="polite" className="fac-detail-rise space-y-1">
              <h2 className="text-[28px] leading-[1.08] tracking-normal text-foreground dark:text-white sm:text-[52px] lg:text-[68px]">
                {featuredMember.name}
              </h2>
              <p className="acm-subheading text-[19px] leading-[1.2] text-foreground dark:text-white sm:text-[28px]">
                {featuredMember.designation}
              </p>
              <p className="text-sm font-medium leading-[1.5] text-muted-foreground sm:text-base">
                {featuredMember.department}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-0.5 sm:gap-3">
              <button
                type="button"
                onClick={() => stepBy(-1)}
                aria-label="Previous faculty member"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-soft backdrop-blur transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div
                role="tablist"
                aria-label="Faculty queue positions"
                className="flex flex-wrap items-center justify-center gap-1.5"
              >
                {orderedFaculty.map((member, index) => {
                  const selected = index === activeIndex;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Feature ${member.name}`}
                      onClick={() => bringToFeatured(index)}
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        selected ? "w-7 bg-primary" : "w-2.5 bg-border hover:bg-muted-foreground"
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => stepBy(1)}
                aria-label="Next faculty member"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-soft backdrop-blur transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollToEl(detailsRef.current)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-secondary/90 px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary sm:h-11 sm:px-5"
              >
                <span>Faculty Profiles</span>
                <ArrowDown className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FULL-SCREEN ALTERNATING FACULTY PROFILES (Ordered by Role)        */}
      {/* ================================================================= */}
      <section
        ref={detailsRef}
        aria-label="Detailed faculty profiles"
        className="relative z-10 w-full"
      >
        {orderedFaculty.map((member, index) => (
          <FacultyProfileFrame
            key={member.id}
            member={member}
            index={index}
            isSelected={index === activeIndex}
            onFeatureInQueue={scrollToStageAndFeature}
          />
        ))}
      </section>
    </div>
  );
}
