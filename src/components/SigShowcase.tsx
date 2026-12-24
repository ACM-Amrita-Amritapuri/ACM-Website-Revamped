import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, Code2, Cpu, Gamepad2, Shield } from "lucide-react";
import { getTeamPhoto, SIG_GROUPS, type SigKey } from "@/lib/sigs";
import { CyberLock3D } from "./CyberLock3D";
import { GlitchConsole3D, type ConsoleMotionState } from "./GlitchConsole3D";
import { NextbotSlot } from "./NextbotWarmHost";
import { WebPhone3D } from "./WebPhone3D";
import { prefetchNextbotAssets } from "@/lib/splineNextbot";
import "./SigShowcase.css";

function warmNextbot() {
  prefetchNextbotAssets();
}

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
    pathAccent: "#ffbe0b",
    pathGlow: "rgba(255, 190, 11, 0.56)",
    pathGhost: "rgba(255, 190, 11, 0.2)",
    glyphAccent: "#ffbe0b",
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
  photoPosition?: string | undefined;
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
  connectors: Array<{ x1: number; y1: number; x2: number; y2: number }>;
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
 * Builds a centered S-curve passing through each milestone node and dashed
 * connector lines linking each node to its alternating left/right card.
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
  const last = sections[sections.length - 1]!;
  const swingX = isNarrow ? Math.min(W * 0.14, 72) : Math.min(W * 0.27, 300);

  const waypoints: PathPoint[] = [];
  const apexIndices = new Set<number>();

  // Lead-in sweeping from top-center around the right side into node 01
  const leadStart: PathPoint = {
    x: isNarrow ? first.node.x : W * 0.5,
    y: Math.max(0, first.node.y - Math.max(isNarrow ? 150 : 230, W * 0.17)),
  };
  waypoints.push(leadStart);
  if (!isNarrow) {
    apexIndices.add(waypoints.length);
    waypoints.push({
      x: Math.min(W - 36, first.node.x + swingX),
      y: leadStart.y + (first.node.y - leadStart.y) * 0.55,
    });
  }
  waypoints.push(first.node);

  // Smooth alternating S-curve arcs between consecutive nodes
  for (let i = 0; i < sections.length - 1; i++) {
    const curr = sections[i]!;
    const next = sections[i + 1]!;
    const midY = (curr.node.y + next.node.y) * 0.5;
    const dir = i % 2 === 0 ? -1 : 1; // 01->02 swings left, 02->03 swings right, 03->04 swings left
    const apexX = isNarrow
      ? Math.max(18, curr.node.x + Math.abs(dir) * swingX * 0.5)
      : Math.max(36, Math.min(W - 36, (curr.node.x + next.node.x) * 0.5 + dir * swingX));

    apexIndices.add(waypoints.length);
    waypoints.push({ x: apexX, y: midY }, next.node);
  }

  // Tail sweep below the final node
  const tailEnd: PathPoint = {
    x: isNarrow ? last.node.x : Math.max(36, last.node.x - swingX * 0.55),
    y: Math.max(rect.height + 24, last.node.y + Math.max(120, W * 0.1)),
  };
  waypoints.push(tailEnd);

  const tangents = waypoints.map((point, index) => {
    const previous = waypoints[Math.max(0, index - 1)]!;
    const following = waypoints[Math.min(waypoints.length - 1, index + 1)]!;
    const incomingLen = Math.hypot(point.x - previous.x, point.y - previous.y);
    const outgoingLen = Math.hypot(following.x - point.x, following.y - point.y);
    const validLens = [incomingLen, outgoingLen].filter((l) => l > 0);
    const maxHandle = (validLens.length > 0 ? Math.min(...validLens) : 0) * 0.45;

    if (apexIndices.has(index)) {
      const verticalDir = Math.sign(following.y - previous.y) || 1;
      return { x: 0, y: verticalDir * Math.min(maxHandle, Math.max(60, W * 0.11)) };
    }

    let tx = (following.x - previous.x) * 0.22;
    let ty = (following.y - previous.y) * 0.22;
    const len = Math.hypot(tx, ty);
    if (len > maxHandle && len > 0) {
      const scale = maxHandle / len;
      tx *= scale;
      ty *= scale;
    }
    return { x: tx, y: ty };
  });

  let d = `M ${leadStart.x.toFixed(1)} ${leadStart.y.toFixed(1)}`;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const current = waypoints[i]!;
    const next = waypoints[i + 1]!;
    const t0 = tangents[i]!;
    const t1 = tangents[i + 1]!;
    const c1x = current.x + t0.x;
    const c1y = current.y + t0.y;
    const c2x = next.x - t1.x;
    const c2y = next.y - t1.y;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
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

  const connectors = sections.map(({ node, card }) => {
    const cardIsLeft = card.right < node.x;
    return {
      x1: node.x,
      y1: node.y,
      x2: cardIsLeft ? card.right : card.left,
      y2: card.centerY,
    };
  });

  return {
    width: W,
    height: rect.height,
    d,
    nodeFractions,
    connectors,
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
  const [introVisible, setIntroVisible] = useState(true);
  const pathGeoRef = useRef<PathGeometry | null>(null);
  pathGeoRef.current = pathGeo;
  const introVisibleRef = useRef(true);
  const syncTargetsRef = useRef<(() => void) | null>(null);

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

  const crewMembers = useMemo(
    () => sig.members.filter((m) => Boolean(m.photo ?? getTeamPhoto(m.name))),
    [sig],
  );

  // Place each SIG member sequentially along the Z-axis from deep back to near
  const tunnelMembers = useMemo<TunnelMemberCard[]>(() => {
    const stepZ = 440;
    return crewMembers.map((member, idx) => {
      const quad = QUADRANT_OFFSETS[idx % QUADRANT_OFFSETS.length]!;
      return {
        key: `${sig.id}-${member.name}-${idx}`,
        name: member.name,
        role: member.role ?? member.tier,
        photo: (member.photo ?? getTeamPhoto(member.name))!,
        photoPosition: member.photoPosition,
        x: quad.x,
        y: quad.y,
        zStart: -460 - idx * stepZ,
      };
    });
  }, [sig.id, crewMembers]);

  const zTravelDistance = useMemo(() => {
    const count = Math.max(1, tunnelMembers.length);
    return 460 + count * 440 + 480;
  }, [tunnelMembers.length]);

  // Reset on SIG change
  useEffect(() => {
    setReachedCount(1);
    reachedRef.current = 1;
    introVisibleRef.current = true;
    setIntroVisible(true);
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

  // Recompute scroll targets when path geometry changes
  useEffect(() => {
    syncTargetsRef.current?.();
  }, [pathGeo]);

  // Main demand-driven scroll animation loop
  useEffect(() => {
    const scroller = scrollerRef.current;
    const stageTrack = stageTrackRef.current;
    const journey = journeyRef.current;
    if (!scroller || !stageTrack || !journey) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isAiSig = sig.id === "sig-ai";

    let raf = 0;
    let dead = false;
    let lastIntroOpacity = "";
    let lastIntroVisibility = "";
    let lastTunnelOpacity = "";
    let lastTunnelVisibility = "";
    let lastTunnelTransform = "";
    let tunnelActive = false;
    const lastCardOpacity: string[] = [];
    const lastCardTransform: string[] = [];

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
      // Act 1 (00:00): s in [0 .. 0.30] -> 3D prism / console / key-unlock lock / NEXBOT
      const introU = Math.min(1, s / 0.25);
      const introFade = s < 0.23 ? 1 : Math.max(0, 1 - (s - 0.23) / 0.09);
      const nextIntroOpacity = introFade.toFixed(3);
      const nextIntroVisible = introFade > 0.01;
      const nextIntroVisibility = nextIntroVisible ? "visible" : "hidden";

      if (introLayerRef.current) {
        if (nextIntroOpacity !== lastIntroOpacity) {
          lastIntroOpacity = nextIntroOpacity;
          introLayerRef.current.style.opacity = nextIntroOpacity;
        }
        if (nextIntroVisibility !== lastIntroVisibility) {
          lastIntroVisibility = nextIntroVisibility;
          introLayerRef.current.style.visibility = nextIntroVisibility;
        }
      }

      if (!isAiSig) {
        const zoomPhase = Math.max(0, (s - 0.22) / 0.1);
        consoleMotionRef.current.px = animRef.current.px;
        consoleMotionRef.current.py = animRef.current.py;
        consoleMotionRef.current.scrollU = introU;
        consoleMotionRef.current.scale = 1 + zoomPhase * 2.2;
      }

      if (nextIntroVisible !== introVisibleRef.current) {
        introVisibleRef.current = nextIntroVisible;
        setIntroVisible(nextIntroVisible);
      }

      // Act 2 (00:01 - 00:02): s in [0.23 .. 1.0] -> Members fly forward from Z-depth
      const tunnelIn = Math.min(1, Math.max(0, (s - 0.23) / 0.1));
      const tunnelOut = s > 0.9 ? Math.max(0, 1 - (s - 0.9) / 0.1) : 1;
      const tunnelAlpha = tunnelIn * tunnelOut;
      const isTunnelVisible = tunnelAlpha > 0.01;
      tunnelActive = isTunnelVisible;

      if (tunnelLayerRef.current) {
        if (!isTunnelVisible) {
          if (lastTunnelOpacity !== "0") {
            lastTunnelOpacity = "0";
            tunnelLayerRef.current.style.opacity = "0";
          }
          if (lastTunnelVisibility !== "hidden") {
            lastTunnelVisibility = "hidden";
            tunnelLayerRef.current.style.visibility = "hidden";
          }
          return;
        }

        const nextTunnelOpacity = tunnelAlpha.toFixed(3);
        if (nextTunnelOpacity !== lastTunnelOpacity) {
          lastTunnelOpacity = nextTunnelOpacity;
          tunnelLayerRef.current.style.opacity = nextTunnelOpacity;
        }
        if (lastTunnelVisibility !== "visible") {
          lastTunnelVisibility = "visible";
          tunnelLayerRef.current.style.visibility = "visible";
        }
      } else if (!isTunnelVisible) {
        return;
      }

      if (tunnelWorldRef.current) {
        const tiltY = animRef.current.px * 4;
        const tiltX = -animRef.current.py * 3;
        const nextTransform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
        if (nextTransform !== lastTunnelTransform) {
          lastTunnelTransform = nextTransform;
          tunnelWorldRef.current.style.transform = nextTransform;
        }
      }

      const tp = Math.min(1, Math.max(0, (s - 0.25) / 0.71));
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

        const nextOp = op.toFixed(3);
        const nextTransform = `translate3d(calc(-50% + ${card.x}vw), calc(-50% + ${card.y}vh), ${z.toFixed(1)}px)`;
        if (nextOp !== lastCardOpacity[idx]) {
          lastCardOpacity[idx] = nextOp;
          el.style.opacity = nextOp;
        }
        if (nextTransform !== lastCardTransform[idx]) {
          lastCardTransform[idx] = nextTransform;
          el.style.transform = nextTransform;
        }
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

    const scheduleTick = () => {
      if (dead || raf !== 0) return;
      raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      raf = 0;
      if (dead) return;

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

      const pointerRelevant = !isAiSig || tunnelActive;
      if (pointerRelevant && !reducedMotion) {
        const pxDiff = animRef.current.tx - animRef.current.px;
        const pyDiff = animRef.current.ty - animRef.current.py;
        animRef.current.px =
          Math.abs(pxDiff) < 0.001 ? animRef.current.tx : animRef.current.px + pxDiff * 0.08;
        animRef.current.py =
          Math.abs(pyDiff) < 0.001 ? animRef.current.ty : animRef.current.py + pyDiff * 0.08;
      }

      applyStage(animRef.current.stageCur);
      applyPath(animRef.current.pathCur);

      const stageSettled = animRef.current.stageCur === animRef.current.stageTgt;
      const pathSettled = animRef.current.pathCur === animRef.current.pathTgt;
      const nextPointerRelevant = !isAiSig || tunnelActive;
      const pointerSettled =
        reducedMotion ||
        !nextPointerRelevant ||
        (animRef.current.px === animRef.current.tx && animRef.current.py === animRef.current.ty);

      if (!stageSettled || !pathSettled || !pointerSettled) {
        scheduleTick();
      }
    };

    const syncTargets = () => {
      if (reducedMotion) {
        animRef.current.stageTgt = 1;
        animRef.current.stageCur = 1;
        animRef.current.pathTgt = 1;
        animRef.current.pathCur = 1;
        applyStage(1);
        applyPath(1);
        return;
      }
      animRef.current.stageTgt = computeStageTarget();
      animRef.current.pathTgt = computePathTarget();
      scheduleTick();
    };
    syncTargetsRef.current = syncTargets;

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || (isAiSig && !tunnelActive)) return;
      const r = scroller.getBoundingClientRect();
      animRef.current.tx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      animRef.current.ty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      scheduleTick();
    };
    const onPointerLeave = () => {
      animRef.current.tx = 0;
      animRef.current.ty = 0;
      if (reducedMotion || (isAiSig && !tunnelActive)) return;
      scheduleTick();
    };

    const onScroll = () => {
      syncTargets();
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("pointermove", onPointerMove, { passive: true });
    scroller.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", syncTargets);

    syncTargets();
    applyStage(animRef.current.stageCur);
    applyPath(animRef.current.pathCur);

    return () => {
      dead = true;
      syncTargetsRef.current = null;
      if (raf !== 0) cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("pointermove", onPointerMove);
      scroller.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", syncTargets);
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
              onPointerEnter={g.id === "sig-ai" ? warmNextbot : undefined}
              onFocus={g.id === "sig-ai" ? warmNextbot : undefined}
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
          {/* 00:00 — Video background, moving SIG banner, and 3D centerpiece */}
          <div ref={introLayerRef} className="sv-intro-layer">
            <div className="sv-intro-marquee" aria-hidden="true">
              <div className="sv-intro-band-scroll">
                <div className="sv-intro-band-track">
                  {[...bandText, ...bandText].map((label, idx) => (
                    <span key={`${label}-${idx}`}>{label}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="sv-prism-wrap">
              {sig.id === "sig-glitch" ? (
                <GlitchConsole3D motionRef={consoleMotionRef} active={introVisible} />
              ) : sig.id === "sig-cyber" ? (
                <CyberLock3D motionRef={consoleMotionRef} active={introVisible} />
              ) : sig.id === "sig-web" ? (
                <WebPhone3D motionRef={consoleMotionRef} active={introVisible} />
              ) : (
                <NextbotSlot visible={introVisible} />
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
            <h2 className="sv-tunnel-heading">SIG MEMBERS</h2>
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
                    loading="lazy"
                    decoding="async"
                    style={
                      member.photoPosition ? { objectPosition: member.photoPosition } : undefined
                    }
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
              {pathGeo.connectors.map((c, idx) => (
                <line
                  key={idx}
                  x1={c.x1}
                  y1={c.y1}
                  x2={c.x2}
                  y2={c.y2}
                  className="sv-path-connector"
                />
              ))}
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
