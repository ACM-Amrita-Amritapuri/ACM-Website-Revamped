import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ArrowLeft, Code2, Cpu, Gamepad2, Shield } from "lucide-react";
import { getTeamPhoto, SIG_GROUPS, type SigKey } from "@/lib/sigs";
import { CyberLock3D } from "./CyberLock3D";
import { GlitchConsole3D, type ConsoleMotionState } from "./GlitchConsole3D";
import { ScrollGlyphAnimation } from "./ScrollGlyphAnimation";
import { WebPhone3D } from "./WebPhone3D";
import "./SigShowcase.css";

const LazySplineNextbot = lazy(() => import("./SplineNextbot"));

function SigVector({ sigId }: { sigId: SigKey }) {
  if (sigId === "sig-ai") return <Cpu className="h-4 w-4" aria-hidden="true" />;
  if (sigId === "sig-cyber") return <Shield className="h-4 w-4" aria-hidden="true" />;
  if (sigId === "sig-glitch") return <Gamepad2 className="h-4 w-4" aria-hidden="true" />;
  return <Code2 className="h-4 w-4" aria-hidden="true" />;
}

const SIG_THEME: Record<
  SigKey,
  {
    accent: string;
    accentDeep: string;
    accentSoft: string;
    ghost: string;
    pathAccent: string;
    pathGlow: string;
    pathGhost: string;
    glyphAccent: string;
    statBig: string;
    statSub: string;
  }
> = {
  "sig-ai": {
    accent: "#d97706",
    accentDeep: "#1c1204",
    accentSoft: "rgba(217, 119, 6, 0.16)",
    ghost: "rgba(217, 119, 6, 0.14)",
    pathAccent: "#22d3ee",
    pathGlow: "rgba(34, 211, 238, 0.36)",
    pathGhost: "rgba(34, 211, 238, 0.14)",
    glyphAccent: "#22d3ee",
    statBig: "16+",
    statSub: "Industry & Research Internships",
  },
  "sig-web": {
    accent: "#50c878",
    accentDeep: "#092719",
    accentSoft: "rgba(80, 200, 120, 0.2)",
    ghost: "rgba(80, 200, 120, 0.16)",
    pathAccent: "#7fff00",
    pathGlow: "rgba(127, 255, 0, 0.36)",
    pathGhost: "rgba(127, 255, 0, 0.14)",
    glyphAccent: "#50c878",
    statBig: "07",
    statSub: "Shipped Full-Stack & Web3 Systems",
  },
  "sig-cyber": {
    accent: "#dc2626",
    accentDeep: "#1d0407",
    accentSoft: "rgba(220, 38, 38, 0.16)",
    ghost: "rgba(220, 38, 38, 0.14)",
    pathAccent: "#ef233c",
    pathGlow: "rgba(239, 35, 60, 0.36)",
    pathGhost: "rgba(239, 35, 60, 0.14)",
    glyphAccent: "#dc2626",
    statBig: "TOP 4",
    statSub: "National CTF Pedigree",
  },
  "sig-glitch": {
    accent: "#7c3aed",
    accentDeep: "#120624",
    accentSoft: "rgba(124, 58, 237, 0.16)",
    ghost: "rgba(124, 58, 237, 0.14)",
    pathAccent: "#d946ef",
    pathGlow: "rgba(217, 70, 239, 0.36)",
    pathGhost: "rgba(217, 70, 239, 0.14)",
    glyphAccent: "#7c3aed",
    statBig: "TOP 10",
    statSub: "National Hackathon Finalists",
  },
};

type TunnelMemberCard = {
  key: string;
  name: string;
  role: string;
  photo: string;
  photoPosition?: string;
  photoScale?: number;
  photoOrigin?: string;
  x: number;
  y: number;
  zStart: number;
};

// Staggered quadrant offsets so cards emerge small from the vanishing point
// and sweep cleanly past the user without overlapping each other or clipping edges.
const QUADRANT_OFFSETS: Array<{ x: number; y: number }> = [
  { x: -13, y: -9 },
  { x: 13, y: 9 },
  { x: -13, y: 9 },
  { x: 13, y: -9 },
];

type PathGeometry = {
  width: number;
  height: number;
  d: string;
  nodeFractions: number[];
};

type PathPoint = { x: number; y: number };
type PathSection = {
  node: PathPoint;
  card: {
    left: number;
    right: number;
    bottom: number;
    centerY: number;
    width: number;
    height: number;
  };
};

/**
 * Builds a flowing cubic route through each node and behind its card.
 */
function buildVideoCurve(
  container: HTMLElement,
  nodeAnchors: Array<HTMLElement | null>,
  cardAnchors: Array<HTMLElement | null>,
): PathGeometry | null {
  const rect = container.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const W = rect.width;
  const isNarrow = W < 760;
  const sections: PathSection[] = [];

  for (let i = 0; i < Math.min(nodeAnchors.length, cardAnchors.length); i++) {
    const nodeEl = nodeAnchors[i];
    const cardEl = cardAnchors[i];
    if (!nodeEl || !cardEl) continue;

    const nodeRect = nodeEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    sections.push({
      node: {
        x: nodeRect.left - rect.left + nodeRect.width / 2,
        y: nodeRect.top - rect.top + nodeRect.height / 2,
      },
      card: {
        left: cardRect.left - rect.left,
        right: cardRect.right - rect.left,
        bottom: cardRect.bottom - rect.top,
        centerY: cardRect.top - rect.top + cardRect.height / 2,
        width: cardRect.width,
        height: cardRect.height,
      },
    });
  }

  if (sections.length === 0) return null;

  const first = sections[0]!;
  const firstTangent = {
    x: Math.max(24, W * 0.07),
    y: Math.max(12, W * 0.035),
  };
  const start = {
    x: -W * 0.08,
    y: first.node.y - Math.max(isNarrow ? 160 : 180, W * 0.18),
  };
  let d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)}`;

  const appendCurve = (control1: PathPoint, control2: PathPoint, end: PathPoint) => {
    d += ` C ${control1.x.toFixed(1)} ${control1.y.toFixed(1)}, ${control2.x.toFixed(1)} ${control2.y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  };

  const nodeToCard = (section: PathSection, tangent: PathPoint) => {
    const gap = Math.max(24, section.card.left - section.node.x);
    appendCurve(
      {
        x: section.node.x + tangent.x * 0.72,
        y: section.node.y + tangent.y * 0.72,
      },
      { x: section.card.left - gap * 0.24, y: section.card.centerY },
      { x: section.card.left, y: section.card.centerY },
    );

    const bend = Math.min(section.card.height * 0.08, Math.max(8, W * 0.018));
    appendCurve(
      { x: section.card.left + section.card.width * 0.28, y: section.card.centerY },
      { x: section.card.right - section.card.width * 0.28, y: section.card.centerY - bend },
      { x: section.card.right, y: section.card.centerY },
    );

    return { x: section.card.width * 0.28, y: bend };
  };

  appendCurve(
    { x: start.x + W * 0.2, y: start.y + Math.max(36, W * 0.05) },
    { x: first.node.x - firstTangent.x, y: first.node.y - firstTangent.y },
    first.node,
  );
  let exitTangent = nodeToCard(first, firstTangent);

  for (let i = 0; i < sections.length; i++) {
    const current = sections[i]!;
    const next = sections[i + 1];
    const handleX = Math.max(48, W * (isNarrow ? 0.18 : 0.22));
    const slope = exitTangent.y / Math.max(1, exitTangent.x);
    const rightRoom = Math.max(12, W - current.card.right);
    const runout = {
      x: current.card.right + Math.min(W * 0.1, rightRoom * 0.4),
      y: current.card.bottom + Math.max(64, W * 0.05),
    };
    const exitHandleX = Math.min(handleX, Math.max(12, (runout.x - current.card.right) * 0.55));
    const exitControl1 = {
      x: current.card.right + exitHandleX,
      y: current.card.centerY + exitHandleX * slope,
    };
    const exitControl2 = {
      x: runout.x + Math.max(12, W * 0.035),
      y: runout.y - Math.max(16, Math.min(32, (runout.y - current.card.bottom) * 0.4)),
    };
    appendCurve(exitControl1, exitControl2, runout);

    if (!next) {
      const tail = {
        x: Math.min(W * 0.78, runout.x - W * (isNarrow ? 0.32 : 0.38)),
        y: Math.max(rect.height + 40, runout.y + Math.max(100, W * 0.14)),
      };
      appendCurve(
        {
          x: runout.x + (runout.x - exitControl2.x) * 0.55,
          y: runout.y + (runout.y - exitControl2.y) * 0.55,
        },
        { x: tail.x + Math.max(30, W * 0.16), y: tail.y - Math.max(40, W * 0.08) },
        tail,
      );
      continue;
    }

    const verticalGap = Math.max(1, next.node.y - runout.y);
    const sweepY = Math.max(runout.y + 48, next.node.y - Math.max(140, verticalGap * 0.28));
    const sweepControl2 = {
      x: Math.max(-W * 0.12, next.node.x - W * (isNarrow ? 0.23 : 0.42)),
      y: runout.y + (sweepY - runout.y) * 0.72,
    };
    const sweepPoint = {
      x: next.node.x - Math.max(32, W * (isNarrow ? 0.1 : 0.12)),
      y: sweepY,
    };
    appendCurve(
      {
        x: runout.x + (runout.x - exitControl2.x) * 0.55,
        y: runout.y + (runout.y - exitControl2.y) * 0.55,
      },
      sweepControl2,
      sweepPoint,
    );

    const gap = Math.max(24, next.card.left - next.node.x);
    const arrivalTangent = {
      x: Math.max(18, Math.min(52, gap * 0.42)),
      y: Math.max(10, Math.min(24, W * 0.018)),
    };
    appendCurve(
      {
        x: sweepPoint.x + (sweepPoint.x - sweepControl2.x) * 0.55,
        y: sweepPoint.y + (sweepPoint.y - sweepControl2.y) * 0.55,
      },
      { x: next.node.x - arrivalTangent.x, y: next.node.y - arrivalTangent.y },
      next.node,
    );
    exitTangent = nodeToCard(next, arrivalTangent);
  }

  const nodeFractions: number[] = [];
  const svgNs = "http://www.w3.org/2000/svg";
  const probe = document.createElementNS(svgNs, "path");
  probe.setAttribute("d", d);
  const totalLen = probe.getTotalLength();

  if (totalLen > 0) {
    const samples = Math.max(320, sections.length * 160);
    const samplePts = Array.from({ length: samples + 1 }, (_, k) => {
      const len = (k / samples) * totalLen;
      const pt = probe.getPointAtLength(len);
      return { len, x: pt.x, y: pt.y };
    });

    for (const { node } of sections) {
      let bestLen = 0;
      let bestDist = Infinity;
      for (const sp of samplePts) {
        const dist = (sp.x - node.x) ** 2 + (sp.y - node.y) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          bestLen = sp.len;
        }
      }
      nodeFractions.push(bestLen / totalLen);
    }
  }

  return {
    width: W,
    height: rect.height,
    d,
    nodeFractions,
  };
}

type ChapterSubcard = { title: string; sub: string };

function formatPointCard(point: string): ChapterSubcard {
  const match = point.match(/^(.+?)\s*\((.+)\)$/);
  if (match) return { title: match[1]!.trim(), sub: match[2]!.trim() };
  return { title: point, sub: "" };
}

function formatWinCard(win: string): ChapterSubcard {
  const parts = win.split(" — ");
  if (parts.length === 2) {
    const [eventName, result] = parts as [string, string];
    if (/national runner-up/i.test(result)) {
      return { title: "Runner-up", sub: `National result at ${eventName}` };
    }
    if (/top 10 team in india/i.test(result)) {
      return { title: "Top 10", sub: `Team in India at ${eventName}` };
    }
    const parenMatch = result.trim().match(/^(.+?)\s*\((.+)\)$/);
    if (parenMatch) {
      return {
        title: parenMatch[1]!.trim(),
        sub: `${parenMatch[2]!.trim()} · ${eventName.trim()}`,
      };
    }
    return { title: result.trim(), sub: eventName.trim() };
  }
  const gameBuildMatch = win.match(/^Shipped\s+(2D.*)$/i);
  if (gameBuildMatch) {
    return { title: "Shipped Game Builds", sub: gameBuildMatch[1]!.replace(/^2D,\s*/i, "2D ") };
  }
  const workshopMatch = win.match(/^(Agentic AI Workshop)\s+(.+)$/i);
  if (workshopMatch) {
    return { title: workshopMatch[1]!.trim(), sub: workshopMatch[2]!.trim() };
  }
  const pubMatch = win.match(/^(Publications)\s+(.+)$/i);
  if (pubMatch) {
    return { title: pubMatch[1]!.trim(), sub: pubMatch[2]!.trim() };
  }
  return { title: win, sub: "" };
}

export function SigShowcase({
  id,
  onOpen,
  onBack,
}: {
  id: SigKey;
  onOpen: (id: SigKey) => void;
  onBack?: () => void;
}) {
  const sig = useMemo(() => SIG_GROUPS.find((g) => g.id === id) ?? SIG_GROUPS[0]!, [id]);
  const theme = SIG_THEME[sig.id];

  const scrollerRef = useRef<HTMLDivElement>(null);
  const stageTrackRef = useRef<HTMLDivElement>(null);
  const introLayerRef = useRef<HTMLDivElement>(null);
  const introTextRef = useRef<HTMLDivElement>(null);
  const consoleMotionRef = useRef<ConsoleMotionState>({ px: 0, py: 0, scrollU: 0, scale: 1 });
  const tunnelLayerRef = useRef<HTMLDivElement>(null);
  const tunnelWorldRef = useRef<HTMLDivElement>(null);
  const tunnelCardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const journeyRef = useRef<HTMLDivElement>(null);
  const nodeAnchorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cardAnchorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const stopRowRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);

  const [pathGeo, setPathGeo] = useState<PathGeometry | null>(null);
  const [reachedCount, setReachedCount] = useState(1);
  const pathGeoRef = useRef<PathGeometry | null>(null);
  pathGeoRef.current = pathGeo;

  const animRef = useRef({
    stageCur: 0,
    stageTgt: 0,
    pathCur: 0.08,
    pathTgt: 0.08,
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
  });
  const reachedRef = useRef(1);

  const coreMembers = useMemo(
    () => sig.members.filter((m) => m.tier === "Core" && Boolean(m.photo ?? getTeamPhoto(m.name))),
    [sig],
  );

  // Place each SIG member sequentially along the Z-axis from deep back to near
  const tunnelMembers = useMemo<TunnelMemberCard[]>(() => {
    const stepZ = 440;
    return coreMembers.map((member, idx) => {
      const quad = QUADRANT_OFFSETS[idx % QUADRANT_OFFSETS.length]!;
      return {
        key: `${sig.id}-${member.name}-${idx}`,
        name: member.name,
        role: member.role ?? member.tier,
        photo: (member.photo ?? getTeamPhoto(member.name))!,
        photoPosition: member.photoPosition,
        photoScale: member.photoScale,
        photoOrigin: member.photoOrigin,
        x: quad.x,
        y: quad.y,
        zStart: -460 - idx * stepZ,
      };
    });
  }, [sig.id, coreMembers]);

  const zTravelDistance = useMemo(() => {
    const count = Math.max(1, tunnelMembers.length);
    return 460 + count * 440 + 480;
  }, [tunnelMembers.length]);

  // Reset on SIG change
  useEffect(() => {
    setReachedCount(1);
    reachedRef.current = 1;
    animRef.current = {
      stageCur: 0,
      stageTgt: 0,
      pathCur: 0.08,
      pathTgt: 0.08,
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
    };
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  }, [sig.id]);

  // Sync exact tab viewport height
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const sync = () => scroller.style.setProperty("--sj-vp-h", `${scroller.clientHeight}px`);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(scroller);
    return () => ro.disconnect();
  }, []);

  // Measure curve anchors on resize
  const measurePath = useCallback(() => {
    const journey = journeyRef.current;
    if (!journey) return;
    const next = buildVideoCurve(journey, nodeAnchorRefs.current, cardAnchorRefs.current);
    if (next) setPathGeo(next);
  }, []);

  useEffect(() => {
    const journey = journeyRef.current;
    if (!journey) return;
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measurePath);
    };
    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(journey);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [measurePath, sig.id]);

  // Main scroll-driven animation loop
  useEffect(() => {
    const scroller = scrollerRef.current;
    const stageTrack = stageTrackRef.current;
    const journey = journeyRef.current;
    if (!scroller || !stageTrack || !journey) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onPointerMove = (e: PointerEvent) => {
      const r = scroller.getBoundingClientRect();
      animRef.current.tx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      animRef.current.ty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    };
    const onPointerLeave = () => {
      animRef.current.tx = 0;
      animRef.current.ty = 0;
    };
    scroller.addEventListener("pointermove", onPointerMove, { passive: true });
    scroller.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const computeStageTarget = () => {
      const range = Math.max(1, stageTrack.offsetHeight - scroller.clientHeight);
      return Math.min(1, Math.max(0, scroller.scrollTop / range));
    };

    const computePathTarget = () => {
      const geo = pathGeoRef.current;
      if (!geo) return 0.08;
      const scrollerRect = scroller.getBoundingClientRect();
      const journeyRect = journey.getBoundingClientRect();
      const focalY = scrollerRect.top + scrollerRect.height * 0.58;
      const raw = (focalY - journeyRect.top) / Math.max(1, journeyRect.height);

      const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      const scrollRatio = scroller.scrollTop / maxScroll;
      const blended =
        scrollRatio > 0.88 ? Math.max(raw, ((scrollRatio - 0.88) / 0.12) * 0.25 + 0.75) : raw;
      return Math.min(1, Math.max(0.06, blended));
    };

    const applyStage = (s: number) => {
      // Act 1 (00:00): s in [0 .. 0.30] -> Repeating band + 3D prism / console / key-unlock lock
      const introU = Math.min(1, s / 0.25);
      if (introLayerRef.current) {
        const introFade = s < 0.23 ? 1 : Math.max(0, 1 - (s - 0.23) / 0.09);
        introLayerRef.current.style.opacity = introFade.toFixed(3);
        introLayerRef.current.style.visibility = introFade > 0.01 ? "visible" : "hidden";
      }
      if (introTextRef.current) {
        introTextRef.current.style.transform = `translate3d(${(-introU * 14).toFixed(2)}vw, 0, 0)`;
      }
      const zoomPhase = Math.max(0, (s - 0.22) / 0.1);
      consoleMotionRef.current.px = animRef.current.px;
      consoleMotionRef.current.py = animRef.current.py;
      consoleMotionRef.current.scrollU = introU;
      consoleMotionRef.current.scale = 1 + zoomPhase * 2.2;

      // Act 2 (00:01 - 00:02): s in [0.23 .. 1.0] -> Lock unlocks & members fly forward from Z-depth
      const tunnelIn = Math.min(1, Math.max(0, (s - 0.23) / 0.1));
      const tunnelOut = s > 0.9 ? Math.max(0, 1 - (s - 0.9) / 0.1) : 1;
      const tunnelAlpha = tunnelIn * tunnelOut;
      const tp = Math.min(1, Math.max(0, (s - 0.25) / 0.71));

      if (tunnelLayerRef.current) {
        tunnelLayerRef.current.style.opacity = tunnelAlpha.toFixed(3);
        tunnelLayerRef.current.style.visibility = tunnelAlpha > 0.01 ? "visible" : "hidden";
      }

      if (tunnelWorldRef.current) {
        const tiltY = animRef.current.px * 4;
        const tiltX = -animRef.current.py * 3;
        tunnelWorldRef.current.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
      }

      const zTravel = tp * zTravelDistance;
      tunnelCardRefs.current.forEach((el, idx) => {
        const card = tunnelMembers[idx];
        if (!el || !card) return;
        const z = Math.min(540, card.zStart + zTravel);

        // Fade smoothly as card emerges from the deep distance (-2200 -> -1100)
        // and fade out as it flies past the camera (+160 -> +480).
        const fadeIn = Math.min(1, Math.max(0, (z + 2100) / 850));
        const fadeOut = z > 160 ? Math.max(0, 1 - (z - 160) / 300) : 1;
        const op = fadeIn * fadeOut;

        el.style.opacity = op.toFixed(3);
        el.style.transform = `translate3d(calc(-50% + ${card.x}vw), calc(-50% + ${card.y}vh), ${z.toFixed(1)}px)`;
      });
    };

    const applyPath = (p: number) => {
      const geo = pathGeoRef.current;
      if (!geo) return;

      const clamped = Math.min(1, Math.max(0, p));

      let nextReached = 1;
      geo.nodeFractions.forEach((frac, idx) => {
        if (clamped >= frac - 0.03) nextReached = Math.max(nextReached, idx + 1);
      });
      if (nextReached !== reachedRef.current) {
        reachedRef.current = nextReached;
        setReachedCount(nextReached);
      }
    };

    let raf = 0;
    let dead = false;

    const tick = () => {
      if (dead) return;
      animRef.current.stageTgt = reducedMotion ? 1 : computeStageTarget();
      animRef.current.pathTgt = reducedMotion ? 1 : computePathTarget();

      const sDiff = animRef.current.stageTgt - animRef.current.stageCur;
      animRef.current.stageCur =
        reducedMotion || Math.abs(sDiff) < 0.0006
          ? animRef.current.stageTgt
          : animRef.current.stageCur + sDiff * 0.14;

      const pDiff = animRef.current.pathTgt - animRef.current.pathCur;
      animRef.current.pathCur =
        reducedMotion || Math.abs(pDiff) < 0.0006
          ? animRef.current.pathTgt
          : animRef.current.pathCur + pDiff * 0.3;

      animRef.current.px += (animRef.current.tx - animRef.current.px) * 0.08;
      animRef.current.py += (animRef.current.ty - animRef.current.py) * 0.08;

      applyStage(animRef.current.stageCur);
      applyPath(animRef.current.pathCur);

      raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      animRef.current.stageTgt = reducedMotion ? 1 : computeStageTarget();
      animRef.current.pathTgt = reducedMotion ? 1 : computePathTarget();
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("pointermove", onPointerMove);
      scroller.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [sig.id, tunnelMembers, zTravelDistance]);

  const chapters = useMemo(
    () => [
      {
        num: "01",
        title: "Briefing",
        desc: sig.briefing?.paragraphs[0] ?? sig.details,
        cta: `${sig.briefing?.points.length ?? sig.focus.length} core principles`,
      },
      {
        num: "02",
        title: "Tracks",
        desc: sig.domainsDescription,
        cta: `Explore ${sig.domains.length} tracks`,
      },
      {
        num: "03",
        title: "Builds",
        desc: `Shipped systems, prototypes, and lab builds engineered inside ${sig.title}.`,
        cta: `Inspect ${sig.projects.length} builds`,
      },
      {
        num: "04",
        title: "Proof",
        desc: sig.whyJoin.description,
        cta: "View wins, papers & crew",
      },
    ],
    [sig],
  );

  const bandText = useMemo(() => {
    const label =
      sig.id === "sig-glitch"
        ? "ACM GLITCH"
        : sig.id === "sig-web"
          ? "ACM WEB & APP"
          : `ACM ${sig.title.toUpperCase()}`;
    return Array.from({ length: 8 }, () => label);
  }, [sig.id, sig.title]);

  const stageMultiplier = Math.max(3.2, 2.0 + tunnelMembers.length * 0.45);

  return (
    <div
      ref={scrollerRef}
      className="sv"
      data-sig={sig.id}
      style={
        {
          "--sv-accent": theme.accent,
          "--sv-accent-deep": theme.accentDeep,
          "--sv-accent-soft": theme.accentSoft,
          "--sv-ghost": theme.ghost,
          "--sv-path-accent": theme.pathAccent,
          "--sv-path-glow": theme.pathGlow,
          "--sv-path-ghost": theme.pathGhost,
          "--sv-stage-mult": stageMultiplier,
        } as CSSProperties
      }
    >
      {/* Minimal Floating Top Bar inside tab viewport */}
      <header className="sv-topbar">
        <div>
          {onBack && (
            <button type="button" className="sv-back" onClick={onBack}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All SIGs</span>
            </button>
          )}
        </div>
        <div className="sv-switch-row">
          {SIG_GROUPS.filter((g) => g.id !== sig.id).map((g) => (
            <button
              key={g.id}
              type="button"
              className="sv-switch-vec"
              data-sig-label={g.title}
              aria-label={`Open ${g.title}`}
              title={g.title}
              style={{ "--vec-accent": SIG_THEME[g.id].accent } as CSSProperties}
              onClick={() => onOpen(g.id)}
            >
              <SigVector sigId={g.id} />
            </button>
          ))}
        </div>
      </header>

      {/* STICKY VIDEO SEQUENCE: 00:00 (3D Prism) -> 00:01-00:02 (Members flying forward from Z-depth) */}
      <section ref={stageTrackRef} className="sv-stage-track">
        <div className="sv-stage">
          <ScrollGlyphAnimation
            key={`${sig.id}-stage`}
            scrollerRef={scrollerRef}
            accentColor={theme.glyphAccent}
          />

          {/* 00:00 — White Canvas, Repeating SIG Color Band & 3D Centerpiece */}
          <div ref={introLayerRef} className="sv-intro-layer">
            <div className="sv-intro-marquee" aria-hidden="true">
              <div ref={introTextRef} className="sv-intro-band-scroll">
                <div className="sv-intro-band-track">
                  {[...bandText, ...bandText].map((label, idx) => (
                    <span key={`${label}-${idx}`}>{label}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="sv-prism-wrap">
              {sig.id === "sig-glitch" ? (
                <GlitchConsole3D motionRef={consoleMotionRef} />
              ) : sig.id === "sig-cyber" ? (
                <CyberLock3D motionRef={consoleMotionRef} />
              ) : sig.id === "sig-web" ? (
                <WebPhone3D motionRef={consoleMotionRef} />
              ) : (
                <Suspense
                  fallback={
                    <div className="sv-nextbot-loading" role="status">
                      Loading NEXBOT...
                    </div>
                  }
                >
                  <LazySplineNextbot />
                </Suspense>
              )}
            </div>
            <button
              type="button"
              className="sv-scroll-hint sv-mono"
              onClick={() => {
                const scroller = scrollerRef.current;
                if (scroller)
                  scroller.scrollTo({ top: scroller.clientHeight * 0.72, behavior: "smooth" });
              }}
            >
              Scroll ↓
            </button>
          </div>

          {/* 00:01 - 00:02 — Pitch-Black 3D Z-Depth Member Tunnel */}
          <div ref={tunnelLayerRef} className="sv-tunnel-layer">
            <div ref={tunnelWorldRef} className="sv-tunnel-world">
              {tunnelMembers.map((member, idx) => (
                <div
                  key={member.key}
                  ref={(el) => {
                    tunnelCardRefs.current[idx] = el;
                  }}
                  className="sv-tcard sv-tcard-photo"
                >
                  <img
                    src={member.photo}
                    alt={member.name}
                    style={{
                      objectPosition: member.photoPosition,
                      transform: member.photoScale ? `scale(${member.photoScale})` : undefined,
                      transformOrigin: member.photoOrigin ?? "center center",
                    }}
                  />
                  <div className="sv-tcard-scrim" />
                  <div className="sv-tcard-text">
                    <strong>{member.name}</strong>
                    <span className="sv-mono">{member.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 00:03 - 00:04 — Clean Editorial Canvas + Flowing Neon Pathway */}
      <section className="sv-curve-section">
        <ScrollGlyphAnimation
          key={`${sig.id}-pathway`}
          scrollerRef={scrollerRef}
          accentColor={theme.glyphAccent}
          sticky
        />
        <div className="sv-curve-top">
          <p className="sv-curve-blurb">{sig.details}</p>
          <h2 className="sv-curve-headline">
            <span>Four chapters,</span>
            <em>one {sig.title.toLowerCase()} craft.</em>
          </h2>
        </div>

        <div ref={journeyRef} className="sv-journey">
          {pathGeo && (
            <svg
              className="sv-svg"
              viewBox={`0 0 ${pathGeo.width} ${pathGeo.height}`}
              width={pathGeo.width}
              height={pathGeo.height}
              aria-hidden="true"
            >
              <path d={pathGeo.d} className="sv-path-ghost" />
              <path d={pathGeo.d} className="sv-path-active" />
              <path d={pathGeo.d} pathLength={1000} className="sv-path-glint" />
            </svg>
          )}

          {/* Node 01 & Stop 01 */}
          <div
            ref={(el) => {
              stopRowRefs.current[0] = el;
            }}
            className={`sv-stop sv-stop-1 ${reachedCount >= 1 ? "is-reached" : ""}`}
          >
            <div className="sv-node-wrap sv-node-wrap-1">
              <div
                ref={(el) => {
                  nodeAnchorRefs.current[0] = el;
                }}
                className={`sv-node ${reachedCount >= 1 ? "is-reached" : ""}`}
                aria-label="01 Briefing"
              >
                01
              </div>
            </div>
            <div
              ref={(el) => {
                cardAnchorRefs.current[0] = el;
              }}
              className="sv-copy sv-copy-1"
            >
              <h3>{chapters[0]!.title}</h3>
              <p>{chapters[0]!.desc}</p>
              {sig.briefing?.stats?.length || sig.briefing?.points?.length ? (
                <ul className="sv-flow-list">
                  {(sig.briefing?.stats?.length
                    ? sig.briefing.stats.slice(0, 2).map((s) => ({ title: s.value, sub: s.label }))
                    : (sig.briefing?.points ?? []).slice(0, 2).map(formatPointCard)
                  ).map((item) => (
                    <li key={item.title}>
                      <strong className="sv-sub-title">{item.title}</strong>
                      {item.sub && <span className="sv-sub-desc">{item.sub}</span>}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          {/* Node 02 & Stop 02 */}
          <div
            ref={(el) => {
              stopRowRefs.current[1] = el;
            }}
            className={`sv-stop sv-stop-2 ${reachedCount >= 2 ? "is-reached" : ""}`}
          >
            <div className="sv-node-wrap sv-node-wrap-2">
              <div
                ref={(el) => {
                  nodeAnchorRefs.current[1] = el;
                }}
                className={`sv-node ${reachedCount >= 2 ? "is-reached" : ""}`}
                aria-label="02 Tracks"
              >
                02
              </div>
            </div>
            <div
              ref={(el) => {
                cardAnchorRefs.current[1] = el;
              }}
              className="sv-copy sv-copy-2"
            >
              <h3>{chapters[1]!.title}</h3>
              <p>{chapters[1]!.desc}</p>
              <div className="sv-flow-tracks">
                {sig.domains.map((domain) => (
                  <div key={domain.title} className="sv-subcard">
                    <strong className="sv-sub-title">{domain.title}</strong>
                    <span className="sv-sub-desc">{domain.tags.join(" · ")}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Node 03 & Stop 03 */}
          <div
            ref={(el) => {
              stopRowRefs.current[2] = el;
            }}
            className={`sv-stop sv-stop-3 ${reachedCount >= 3 ? "is-reached" : ""}`}
          >
            <div
              ref={(el) => {
                cardAnchorRefs.current[2] = el;
              }}
              className="sv-copy sv-copy-3"
            >
              <h3>{chapters[2]!.title}</h3>
              <p>{chapters[2]!.desc}</p>
              <div className="sv-flow-builds">
                {sig.projects.slice(0, 3).map((project) => (
                  <div key={project.title} className="sv-subcard">
                    <strong className="sv-sub-title">{project.title}</strong>
                    <span className="sv-sub-desc">{project.desc}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sv-node-wrap sv-node-wrap-3">
              <div
                ref={(el) => {
                  nodeAnchorRefs.current[2] = el;
                }}
                className={`sv-node ${reachedCount >= 3 ? "is-reached" : ""}`}
                aria-label="03 Builds"
              >
                03
              </div>
            </div>
          </div>

          {/* Node 04 and its Proof content */}
          <div
            ref={(el) => {
              stopRowRefs.current[3] = el;
            }}
            className={`sv-stop sv-stop-4 ${reachedCount >= 4 ? "is-reached" : ""}`}
          >
            <div className="sv-node-wrap sv-node-wrap-4">
              <div
                ref={(el) => {
                  nodeAnchorRefs.current[3] = el;
                }}
                className={`sv-node ${reachedCount >= 4 ? "is-reached" : ""}`}
                aria-label="04 Proof"
              >
                04
              </div>
            </div>
            <div
              ref={(el) => {
                cardAnchorRefs.current[3] = el;
              }}
              className="sv-copy sv-copy-4"
            >
              <h3>{chapters[3]!.title}</h3>
              <p>{chapters[3]!.desc}</p>
              {sig.competitionWins.length > 0 && (
                <ul className="sv-flow-list">
                  {sig.competitionWins
                    .slice(0, 2)
                    .map(formatWinCard)
                    .map((item) => (
                      <li key={item.title}>
                        <strong className="sv-sub-title">{item.title}</strong>
                        {item.sub && <span className="sv-sub-desc">{item.sub}</span>}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <footer className="sv-footer">
          <span className="sv-footer-note">© ACM Amritapuri · {sig.fullName}</span>
        </footer>
      </section>
    </div>
  );
}
