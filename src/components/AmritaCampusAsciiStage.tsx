import { useEffect, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { ACM_LOGO_CONTOURS, toWorldPoints } from "@/components/acmLogoPaths";

type Vec3 = [number, number, number];

type SurfaceKind = "facade" | "roof" | "portico" | "accent" | "ground" | "lawn";

type Tri = {
  a: Vec3;
  b: Vec3;
  c: Vec3;
  n: Vec3;
  kind: SurfaceKind;
  floors?: number;
  bays?: number;
};

type Edge = [Vec3, Vec3, SurfaceKind];

export type CampusCameraPreset = {
  pos: Vec3;
  target: Vec3;
  fovDeg: number;
  accentStrength: number;
  scrollZoom: number;
};

const ASCII_RAMP = " .:-=+*#%@";
const LIGHT_DIR = normalize([0.52, 0.78, 0.45]);

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function makeTri(a: Vec3, b: Vec3, c: Vec3, kind: SurfaceKind, floors = 0, bays = 0): Tri {
  const n = normalize(cross(sub(b, a), sub(c, a)));
  return { a, b, c, n, kind, floors, bays };
}

function pushQuad(
  tris: Tri[],
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  kind: SurfaceKind,
  floors = 0,
  bays = 0,
) {
  tris.push(makeTri(p0, p1, p2, kind, floors, bays));
  tris.push(makeTri(p0, p2, p3, kind, floors, bays));
}

function pushBox(
  tris: Tri[],
  edges: Edge[],
  cx: number,
  y0: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  kind: SurfaceKind,
  floors = 0,
  bays = 0,
) {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const y1 = y0 + h;

  const flb: Vec3 = [cx - hw, y0, cz + hd];
  const frb: Vec3 = [cx + hw, y0, cz + hd];
  const frt: Vec3 = [cx + hw, y1, cz + hd];
  const flt: Vec3 = [cx - hw, y1, cz + hd];

  const blb: Vec3 = [cx - hw, y0, cz - hd];
  const brb: Vec3 = [cx + hw, y0, cz - hd];
  const brt: Vec3 = [cx + hw, y1, cz - hd];
  const blt: Vec3 = [cx - hw, y1, cz - hd];

  pushQuad(tris, flb, frb, frt, flt, kind, floors, bays);
  pushQuad(tris, brb, blb, blt, brt, kind, floors, bays);
  pushQuad(tris, blb, flb, flt, blt, kind, floors, Math.max(1, Math.round(bays * 0.5)));
  pushQuad(tris, frb, brb, brt, frt, kind, floors, Math.max(1, Math.round(bays * 0.5)));
  pushQuad(tris, flt, frt, brt, blt, kind, 0, 0);

  edges.push(
    [flb, frb, kind],
    [frb, frt, kind],
    [frt, flt, kind],
    [flt, flb, kind],
    [blb, brb, kind],
    [brb, brt, kind],
    [brt, blt, kind],
    [blt, blb, kind],
    [flb, blb, kind],
    [frb, brb, kind],
    [flt, blt, kind],
    [frt, brt, kind],
  );
}

/** Pitched hipped/gabled Kerala-style roof volume sitting on top of a rectangular block. */
function pushHippedRoof(
  tris: Tri[],
  edges: Edge[],
  cx: number,
  y0: number,
  cz: number,
  w: number,
  d: number,
  peakH: number,
  ridgeShrink: number,
  kind: SurfaceKind = "roof",
) {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const rhw = Math.max(0.25, hw - ridgeShrink);
  const y1 = y0 + peakH;

  const fl: Vec3 = [cx - hw, y0, cz + hd];
  const fr: Vec3 = [cx + hw, y0, cz + hd];
  const br: Vec3 = [cx + hw, y0, cz - hd];
  const bl: Vec3 = [cx - hw, y0, cz - hd];

  const rl: Vec3 = [cx - rhw, y1, cz];
  const rr: Vec3 = [cx + rhw, y1, cz];

  pushQuad(tris, fl, fr, rr, rl, kind);
  pushQuad(tris, br, bl, rl, rr, kind);
  tris.push(makeTri(bl, fl, rl, kind));
  tris.push(makeTri(fr, br, rr, kind));

  edges.push(
    [fl, fr, kind],
    [fr, br, kind],
    [br, bl, kind],
    [bl, fl, kind],
    [rl, rr, kind],
    [fl, rl, kind],
    [bl, rl, kind],
    [fr, rr, kind],
    [br, rr, kind],
  );
}

/** Front triangular gable pediment running along Z. */
function pushFrontGable(
  tris: Tri[],
  edges: Edge[],
  cx: number,
  y0: number,
  zFront: number,
  zBack: number,
  w: number,
  h: number,
  kind: SurfaceKind = "roof",
) {
  const hw = w * 0.5;
  const fl: Vec3 = [cx - hw, y0, zFront];
  const fr: Vec3 = [cx + hw, y0, zFront];
  const fp: Vec3 = [cx, y0 + h, zFront];
  const bl: Vec3 = [cx - hw, y0, zBack];
  const br: Vec3 = [cx + hw, y0, zBack];
  const bp: Vec3 = [cx, y0 + h, zBack];

  tris.push(makeTri(fl, fr, fp, kind));
  tris.push(makeTri(br, bl, bp, kind));
  pushQuad(tris, fl, fp, bp, bl, kind);
  pushQuad(tris, fp, fr, br, bp, kind);

  edges.push(
    [fl, fr, kind],
    [fr, fp, kind],
    [fp, fl, kind],
    [fp, bp, kind],
    [fl, bl, kind],
    [fr, br, kind],
  );
}

/** Four-sided lawn pyramid mound (iconic feature in front of Amritapuri main block). */
function pushPyramid(
  tris: Tri[],
  edges: Edge[],
  cx: number,
  y0: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  kind: SurfaceKind = "lawn",
) {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const fl: Vec3 = [cx - hw, y0, cz + hd];
  const fr: Vec3 = [cx + hw, y0, cz + hd];
  const br: Vec3 = [cx + hw, y0, cz - hd];
  const bl: Vec3 = [cx - hw, y0, cz - hd];
  const top: Vec3 = [cx, y0 + h, cz];

  tris.push(makeTri(fl, fr, top, kind));
  tris.push(makeTri(fr, br, top, kind));
  tris.push(makeTri(br, bl, top, kind));
  tris.push(makeTri(bl, fl, top, kind));

  edges.push(
    [fl, fr, kind],
    [fr, br, kind],
    [br, bl, kind],
    [bl, fl, kind],
    [fl, top, kind],
    [fr, top, kind],
    [br, top, kind],
    [bl, top, kind],
  );
}

/**
 * Builds the 3D geometry of the Amrita Vishwa Vidyapeetham, Amritapuri Main Block:
 * - Central 5-story tower with pitched terracotta roof & central gable pediment
 * - Projecting colonnaded entrance portico with triangular gable & steps
 * - Symmetrical stepped inner 4-story wings & outer 3-story wings with pitched roofs
 * - Rear cloister wing, front lawn geometric mounds, and entrance gate pavilion
 */
function buildAmritaMainBlock(): { tris: Tri[]; edges: Edge[] } {
  const tris: Tri[] = [];
  const edges: Edge[] = [];

  // Base plinth / campus terrace
  pushBox(tris, edges, 0, -0.25, 0.2, 21.0, 0.25, 7.6, "ground");

  // 1. Central 5-story Main Tower
  pushBox(tris, edges, 0, 0, 0.0, 6.2, 5.2, 3.8, "facade", 4, 4);
  pushBox(tris, edges, 0, 5.2, 0.0, 6.45, 0.45, 4.05, "facade", 1, 5);
  pushHippedRoof(tris, edges, 0, 5.65, 0.0, 6.9, 4.4, 1.35, 1.3, "roof");
  pushFrontGable(tris, edges, 0, 5.65, 2.25, 0.4, 3.0, 1.45, "roof");

  // 2. Grand Entrance Portico (focal accent zone)
  pushBox(tris, edges, 0, 1.85, 2.95, 6.8, 0.42, 2.2, "accent");
  pushFrontGable(tris, edges, 0, 2.27, 4.05, 2.35, 2.6, 0.95, "accent");
  pushBox(tris, edges, 0, 0, 3.0, 7.2, 0.22, 2.4, "accent");
  for (const px of [-3.05, -1.85, -0.65, 0.65, 1.85, 3.05]) {
    pushBox(tris, edges, px, 0.22, 3.88, 0.24, 1.63, 0.24, "portico");
  }

  // 3. Symmetrical Stepped Inner Wings (4 stories, projecting slightly forward)
  for (const dir of [-1, 1] as const) {
    const wx = dir * 4.75;
    pushBox(tris, edges, wx, 0, 0.45, 3.3, 4.35, 4.1, "facade", 4, 3);
    pushHippedRoof(tris, edges, wx, 4.35, 0.45, 3.65, 4.45, 1.1, 0.95, "roof");
    pushFrontGable(tris, edges, wx, 3.6, 2.5, 1.5, 2.1, 0.72, "facade");
  }

  // 4. Symmetrical Outer Stepped Wings (3 stories)
  for (const dir of [-1, 1] as const) {
    const ox = dir * 8.1;
    pushBox(tris, edges, ox, 0, -0.25, 3.4, 3.25, 3.2, "facade", 3, 3);
    pushHippedRoof(tris, edges, ox, 3.25, -0.25, 3.75, 3.55, 0.95, 0.9, "roof");
    pushFrontGable(tris, edges, ox, 2.65, 1.35, 0.5, 1.9, 0.65, "facade");
  }

  // 5. Rear Courtyard Cloister Wings
  pushBox(tris, edges, 0, 0, -3.1, 13.0, 3.5, 2.2, "facade", 3, 7);
  pushHippedRoof(tris, edges, 0, 3.5, -3.1, 13.4, 2.55, 0.85, 1.1, "roof");

  // 6. Iconic Front Lawn Geometric Pyramids
  pushPyramid(tris, edges, -1.55, 0, 6.2, 2.1, 0.78, 1.75, "lawn");
  pushPyramid(tris, edges, 1.45, 0, 6.55, 2.45, 0.88, 2.0, "lawn");

  // 7. Front Entrance Gatehouse Pavilion & Connecting Balustrade
  pushBox(tris, edges, 6.45, 0, 8.6, 2.5, 1.55, 2.1, "portico");
  pushHippedRoof(tris, edges, 6.45, 1.55, 8.6, 2.95, 2.5, 0.95, 0.65, "roof");
  pushFrontGable(tris, edges, 6.45, 1.55, 9.85, 8.6, 1.65, 0.72, "roof");
  pushBox(tris, edges, 2.25, 0, 9.65, 5.9, 0.55, 0.25, "portico");

  return { tris, edges };
}

export const CAMPUS_MODEL = buildAmritaMainBlock();

const EDGES_GROUND: Edge[] = [];
const EDGES_FACADE: Edge[] = [];
const EDGES_ROOF: Edge[] = [];
const EDGES_ACCENT: Edge[] = [];

for (const edge of CAMPUS_MODEL.edges) {
  const kind = edge[2];
  if (kind === "ground" || kind === "lawn") {
    EDGES_GROUND.push(edge);
  } else if (kind === "roof") {
    EDGES_ROOF.push(edge);
  } else if (kind === "accent") {
    EDGES_ACCENT.push(edge);
  } else {
    EDGES_FACADE.push(edge);
  }
}

const LOGO_WORLD_SCALE = 1 / 115;

type MorphParticle = {
  lx: number;
  ly: number;
  lz: number;
  sx: number;
  sy: number;
  sz: number;
  bx: number;
  by: number;
  bz: number;
  bKind: SurfaceKind;
  isChevron: boolean;
  delay: number;
  sizeJitter: number;
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInRing(x: number, y: number, pts: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i]![0];
    const yi = pts[i]![1];
    const xj = pts[j]![0];
    const yj = pts[j]![1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function buildLogoToCampusParticles(totalCount = 2400): MorphParticle[] {
  const rand = mulberry32(202604);

  type RawLogoPt = { x: number; y: number; z: number; isChevron: boolean };
  const logoPool: RawLogoPt[] = [];

  const logoEntries = [
    { contour: ACM_LOGO_CONTOURS.topChevron, isChevron: true },
    { contour: ACM_LOGO_CONTOURS.bottomChevron, isChevron: true },
    { contour: ACM_LOGO_CONTOURS.leftChevron, isChevron: true },
    { contour: ACM_LOGO_CONTOURS.letterA, isChevron: false },
    { contour: ACM_LOGO_CONTOURS.letterC, isChevron: false },
    { contour: ACM_LOGO_CONTOURS.letterM, isChevron: false },
  ] as const;

  for (const entry of logoEntries) {
    const isChevron = entry.isChevron;
    const worldOuter = toWorldPoints(entry.contour.outer, LOGO_WORLD_SCALE);
    const worldHoles = (entry.contour.holes ?? []).map((h) => toWorldPoints(h, LOGO_WORLD_SCALE));

    // Bounding box in world coordinates for crisp interior fill
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [px, py] of worldOuter) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    // Perimeter ridge particles (~45% per contour)
    const ringBudget = Math.round(totalCount / logoEntries.length);
    const edgeCount = Math.floor(ringBudget * 0.45);
    for (let k = 0; k < edgeCount; k++) {
      const idx = Math.floor((k / edgeCount) * worldOuter.length) % worldOuter.length;
      const next = worldOuter[(idx + 1) % worldOuter.length]!;
      const curr = worldOuter[idx]!;
      const f = rand();
      logoPool.push({
        x: curr[0] + (next[0] - curr[0]) * f,
        y: curr[1] + (next[1] - curr[1]) * f,
        z: (rand() - 0.5) * 0.16,
        isChevron,
      });
    }

    // Interior solid extrusion particles
    let filled = 0;
    let guard = 0;
    const fillTarget = ringBudget - edgeCount;
    while (filled < fillTarget && guard < fillTarget * 28) {
      guard++;
      const rx = minX + rand() * (maxX - minX);
      const ry = minY + rand() * (maxY - minY);
      if (!pointInRing(rx, ry, worldOuter)) continue;
      let inHole = false;
      for (const h of worldHoles) {
        if (pointInRing(rx, ry, h)) {
          inHole = true;
          break;
        }
      }
      if (inHole) continue;
      logoPool.push({
        x: rx,
        y: ry,
        z: (rand() - 0.5) * 0.16,
        isChevron,
      });
      filled++;
    }
  }

  // Sample target 3D building points along CAD edges + architectural faces
  const count = logoPool.length;
  type RawBuildingPt = { x: number; y: number; z: number; kind: SurfaceKind };
  const bPool: RawBuildingPt[] = [];

  const edgeTargetCount = Math.floor(count * 0.68);
  const edgeLengths: number[] = [];
  let totalEdgeLen = 0;
  for (const [a, b] of CAMPUS_MODEL.edges) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    edgeLengths.push(len);
    totalEdgeLen += len;
  }

  for (let i = 0; i < CAMPUS_MODEL.edges.length; i++) {
    const [a, b, kind] = CAMPUS_MODEL.edges[i]!;
    const share = Math.max(1, Math.round((edgeLengths[i]! / totalEdgeLen) * edgeTargetCount));
    for (let s = 0; s < share; s++) {
      const t = (s + rand() * 0.85) / share;
      bPool.push({
        x: lerp(a[0], b[0], t),
        y: lerp(a[1], b[1], t),
        z: lerp(a[2], b[2], t),
        kind,
      });
    }
  }

  while (bPool.length < count) {
    const tri = CAMPUS_MODEL.tris[Math.floor(rand() * CAMPUS_MODEL.tris.length)]!;
    let u = rand();
    let v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    bPool.push({
      x: tri.a[0] * u + tri.b[0] * v + tri.c[0] * w,
      y: tri.a[1] * u + tri.b[1] * v + tri.c[1] * w,
      z: tri.a[2] * u + tri.b[2] * v + tri.c[2] * w,
      kind: tri.kind,
    });
  }

  // Sort both pools smoothly by horizontal + vertical sweeps so morph feels like an organic tide rather than noise
  logoPool.sort((p, q) => p.x * 0.85 + p.y * 0.35 - (q.x * 0.85 + q.y * 0.35));
  bPool.length = count;
  bPool.sort((p, q) => p.x * 0.14 + p.y * 0.08 - (q.x * 0.14 + q.y * 0.08));

  const out: MorphParticle[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const lp = logoPool[i]!;
    const bp = bPool[i]!;
    const angle = Math.atan2(lp.y, lp.x) + (rand() - 0.5) * 0.95;
    const radial = 1.45 + rand() * 3.1;
    const zScatter = (rand() - 0.42) * 5.2;
    const distFromCenter = Math.hypot(lp.x, lp.y);

    out[i] = {
      lx: lp.x,
      ly: lp.y,
      lz: lp.z,
      sx: Math.cos(angle) * radial + lp.x * 1.15,
      sy: Math.sin(angle) * (radial * 0.72) + lp.y * 1.05,
      sz: zScatter,
      bx: bp.x,
      by: bp.y,
      bz: bp.z,
      bKind: bp.kind,
      isChevron: lp.isChevron,
      delay: Math.min(0.06, distFromCenter * 0.02 + rand() * 0.02),
      sizeJitter: 0.72 + rand() * 0.75,
    };
  }
  return out;
}

const MORPH_PARTICLES = buildLogoToCampusParticles(2400);

/**
 * Computes responsive camera scale for the campus canvas: preserves desktop framing
 * (aspect >= 1.2) while zooming portrait mobile/tablet screens closer so the campus stays prominent.
 */
export function getCampusAspectScale(aspect: number, scrollZoom = 1): number {
  const safeAspect = Math.max(0.45, aspect);
  const rawAspectScale = Math.max(1, 1.94 / safeAspect);
  const portraitCap = lerp(1.46, 1.78, clamp01((safeAspect - 0.45) / 0.75));
  const baseAspectScale = safeAspect < 1.2 ? Math.min(portraitCap, rawAspectScale) : rawAspectScale;
  const aspectMaxScrollZoom = Math.min(1.32, Math.max(1.18, 1.1 + safeAspect * 0.14));
  const growProgress = clamp01((scrollZoom - 1.0) / 0.32);
  const effectiveScrollZoom = lerp(1.0, aspectMaxScrollZoom, growProgress);
  const fitted = baseAspectScale / effectiveScrollZoom;
  // On wide screens the zoom would push the base of the building under the footer bar.
  return safeAspect >= 1.2 ? Math.max(0.94, fitted) : fitted;
}

/**
 * Smooth continuous architectural orbit scaled to fill nearly the full viewport width
 * with minimal balanced side margins while gradually enlarging the campus during scroll.
 */
export function getCampusCameraForProgress(progress: number): CampusCameraPreset {
  const p = Math.min(1, Math.max(0, progress));
  const scrollZoom = lerp(1.0, 1.32, smoothstep(0, 1, p));

  if (p < 0.5) {
    const t = smoothstep(0, 0.5, p);
    return {
      pos: lerpVec3([10.9, 6.2, 21.6], [2.45, 6.2, 22.1], t),
      target: lerpVec3([0.0, 2.55, 0.5], [0.0, 2.58, 0.5], t),
      fovDeg: lerp(46.5, 47, t),
      accentStrength: lerp(0.52, 0.98, t),
      scrollZoom,
    };
  }
  const t = smoothstep(0.5, 1.0, p);
  return {
    pos: lerpVec3([2.45, 6.2, 22.1], [-10.3, 6.6, 20.1], t),
    target: lerpVec3([0.0, 2.58, 0.5], [0.22, 2.58, 0.5], t),
    fovDeg: lerp(47, 46.5, t),
    accentStrength: lerp(0.98, 0.85, t),
    scrollZoom,
  };
}

function buildCameraBasis(pos: Vec3, target: Vec3) {
  const forward = normalize(sub(target, pos));
  const worldUp: Vec3 = [0, 1, 0];
  const right = normalize(cross(forward, worldUp));
  const up = cross(right, forward);
  return { forward, right, up };
}

export type BlueprintSample = {
  lum: number;
  blue: number;
  brightCoverage: number;
};

export type BlueprintLuminanceSampler = (rect: DOMRect) => BlueprintSample;

type LuminanceSnapshot = {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  visLumBuf: Float32Array;
  visBlueBuf: Float32Array;
};

const FACADE_SIGN_MIN_X = -2.86;
const FACADE_SIGN_MAX_X = 2.86;
const FACADE_SIGN_BOT_Y = 3.58;
const FACADE_SIGN_TOP_Y = 4.92;
const FACADE_SIGN_DEPTH_Z = 1.915;
const FACADE_SIGN_FACE_Z = 1.98;
const FACADE_SIGN_TEX_W = 1144;
const FACADE_SIGN_TEX_H = 268;
const FACADE_SIGN_STRIPS = 28;

type CampusSignageTextures = {
  shadowCanvas: HTMLCanvasElement;
  faceCanvas: HTMLCanvasElement;
};

let cachedSignageTextures: CampusSignageTextures | null | undefined;
let cachedSignageWithAbril = false;

/**
 * Generates high-DPI offscreen canvases for the surface-mounted architectural college signage
 * (extruded depth backing + vibrant illuminated orange face) without boxes or borders.
 */
function getCampusSignageTextures(): CampusSignageTextures | null {
  const abrilReady =
    typeof document !== "undefined" &&
    "fonts" in document &&
    typeof document.fonts.check === "function" &&
    document.fonts.check('400 44px "Abril Fatface"');

  if (cachedSignageTextures && (cachedSignageWithAbril || !abrilReady)) {
    return cachedSignageTextures;
  }
  if (typeof document === "undefined") return null;

  const paintLayer = (variant: "shadow" | "face"): HTMLCanvasElement | null => {
    const c = document.createElement("canvas");
    c.width = FACADE_SIGN_TEX_W;
    c.height = FACADE_SIGN_TEX_H;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = c.getContext("2d");
    } catch {
      ctx = null;
    }
    if (
      !ctx ||
      typeof ctx.measureText !== "function" ||
      typeof ctx.strokeText !== "function" ||
      typeof ctx.fillText !== "function"
    ) {
      return null;
    }

    const cx = FACADE_SIGN_TEX_W * 0.5;
    const line1 = "AMRITA VISHWA VIDYAPEETHAM,";
    const line2 = "AMRITAPURI";
    const fontFamily = '"Abril Fatface", serif';

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    const drawTrackedLine = (
      text: string,
      y: number,
      fontSpec: string,
      letterSpacingPx: number,
      tone: "orange" | "ice",
    ) => {
      ctx.font = fontSpec;
      const widths = Array.from(text).map((ch) => ctx.measureText(ch).width);
      const totalW =
        widths.reduce((acc, w) => acc + w, 0) + Math.max(0, text.length - 1) * letterSpacingPx;
      let cursorX = cx - totalW * 0.5;

      for (let i = 0; i < text.length; i++) {
        const ch = text[i]!;
        const cw = widths[i]!;
        const drawX = cursorX + cw * 0.5;

        if (variant === "shadow") {
          ctx.strokeStyle = tone === "orange" ? "rgba(4, 8, 18, 0.94)" : "rgba(2, 10, 24, 0.95)";
          ctx.lineWidth = 10;
          ctx.strokeText(ch, drawX, y);
          ctx.fillStyle = tone === "orange" ? "#5c2107" : "#082442";
          ctx.fillText(ch, drawX, y);
        } else {
          ctx.save();
          ctx.shadowColor =
            tone === "orange" ? "rgba(255, 68, 16, 0.78)" : "rgba(56, 189, 248, 0.65)";
          ctx.shadowBlur = tone === "orange" ? 18 : 14;
          if (tone === "orange" && typeof ctx.createLinearGradient === "function") {
            const grad = ctx.createLinearGradient(0, y - 22, 0, y + 22);
            grad.addColorStop(0, "#ff1e1e");
            grad.addColorStop(0.36, "#ff4800");
            grad.addColorStop(0.68, "#ff7d0a");
            grad.addColorStop(0.84, "#ffc15e");
            grad.addColorStop(1, "#ff6b00");
            ctx.fillStyle = grad;
          } else {
            ctx.fillStyle = tone === "orange" ? "#ff5a14" : "#d8f1ff";
          }
          ctx.fillText(ch, drawX, y);
          ctx.restore();

          ctx.fillStyle = tone === "orange" ? "#ffd28a" : "#f0f9ff";
          ctx.globalAlpha = tone === "orange" ? 0.36 : 0.78;
          ctx.fillText(ch, drawX, y - (tone === "orange" ? 1.1 : 0.6));
          ctx.globalAlpha = 1;
        }
        cursorX += cw + letterSpacingPx;
      }
    };

    // Solid name board, so the letters are not lost in the ASCII characters behind them.
    if (variant === "shadow" && typeof ctx.fillRect === "function") {
      ctx.fillStyle = "rgba(3, 9, 22, 0.96)";
      ctx.fillRect(0, 20, FACADE_SIGN_TEX_W, FACADE_SIGN_TEX_H - 40);
    }
    drawTrackedLine(line1, 90, `400 52px ${fontFamily}`, 3, "orange");
    drawTrackedLine(line2, 184, `400 84px ${fontFamily}`, 10, "ice");
    return c;
  };

  const shadowCanvas = paintLayer("shadow");
  const faceCanvas = paintLayer("face");
  if (!shadowCanvas || !faceCanvas) {
    return null;
  }
  cachedSignageWithAbril = abrilReady;
  cachedSignageTextures = { shadowCanvas, faceCanvas };
  return cachedSignageTextures;
}

function drawProjectedSignageLayer(
  ctx: CanvasRenderingContext2D,
  tex: HTMLCanvasElement,
  zPlane: number,
  alpha: number,
  projectWorldPx: (v: Vec3) => [number, number, number] | null,
) {
  if (
    alpha <= 0.01 ||
    typeof ctx.save !== "function" ||
    typeof ctx.transform !== "function" ||
    typeof ctx.drawImage !== "function" ||
    typeof ctx.clip !== "function"
  ) {
    return;
  }

  const sw = FACADE_SIGN_TEX_W / FACADE_SIGN_STRIPS;
  const sh = FACADE_SIGN_TEX_H;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (let k = 0; k < FACADE_SIGN_STRIPS; k++) {
    const u0 = k / FACADE_SIGN_STRIPS;
    const u1 = (k + 1) / FACADE_SIGN_STRIPS;
    const x0 = lerp(FACADE_SIGN_MIN_X, FACADE_SIGN_MAX_X, u0);
    const x1 = lerp(FACADE_SIGN_MIN_X, FACADE_SIGN_MAX_X, u1);

    const p00 = projectWorldPx([x0, FACADE_SIGN_TOP_Y, zPlane]);
    const p10 = projectWorldPx([x1, FACADE_SIGN_TOP_Y, zPlane]);
    const p01 = projectWorldPx([x0, FACADE_SIGN_BOT_Y, zPlane]);
    const p11 = projectWorldPx([x1, FACADE_SIGN_BOT_Y, zPlane]);
    if (!p00 || !p10 || !p01 || !p11) continue;

    const sx = k * sw;
    const a = (p10[0] - p00[0]) / sw;
    const b = (p10[1] - p00[1]) / sw;
    const c = (p01[0] - p00[0]) / sh;
    const d = (p01[1] - p00[1]) / sh;
    if (!Number.isFinite(a) || !Number.isFinite(d) || Math.abs(a * d - b * c) < 1e-4) continue;

    const e = p00[0] - a * sx;
    const f = p00[1] - b * sx;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p00[0] - 0.45, p00[1] - 0.45);
    ctx.lineTo(p10[0] + 0.45, p10[1] - 0.45);
    ctx.lineTo(p11[0] + 0.45, p11[1] + 0.45);
    ctx.lineTo(p01[0] - 0.45, p01[1] + 0.45);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(tex, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}

export function buildAmritaCampusSignageGeometry() {
  return {
    minX: FACADE_SIGN_MIN_X,
    maxX: FACADE_SIGN_MAX_X,
    botY: FACADE_SIGN_BOT_Y,
    topY: FACADE_SIGN_TOP_Y,
    depthZ: FACADE_SIGN_DEPTH_Z,
    faceZ: FACADE_SIGN_FACE_Z,
  };
}

function drawVectorAcmLogoFallback(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scaleFactor: number,
  isDarkDoc: boolean,
  alpha: number,
) {
  if (
    alpha <= 0.004 ||
    typeof ctx.save !== "function" ||
    typeof ctx.fill !== "function" ||
    typeof ctx.closePath !== "function"
  ) {
    return;
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  const paintContour = (
    contour: (typeof ACM_LOGO_CONTOURS)[keyof typeof ACM_LOGO_CONTOURS],
    fill: string,
  ) => {
    const outerPts = toWorldPoints(contour.outer, LOGO_WORLD_SCALE);
    if (outerPts.length === 0) return;

    ctx.beginPath();
    ctx.moveTo(centerX + outerPts[0]![0] * scaleFactor, centerY - outerPts[0]![1] * scaleFactor);
    for (let i = 1; i < outerPts.length; i++) {
      ctx.lineTo(centerX + outerPts[i]![0] * scaleFactor, centerY - outerPts[i]![1] * scaleFactor);
    }
    ctx.closePath();

    for (const hole of contour.holes ?? []) {
      const hPts = toWorldPoints(hole, LOGO_WORLD_SCALE);
      if (hPts.length === 0) continue;
      ctx.moveTo(centerX + hPts[0]![0] * scaleFactor, centerY - hPts[0]![1] * scaleFactor);
      for (let i = 1; i < hPts.length; i++) {
        ctx.lineTo(centerX + hPts[i]![0] * scaleFactor, centerY - hPts[i]![1] * scaleFactor);
      }
      ctx.closePath();
    }

    ctx.fillStyle = fill;
    ctx.fill("evenodd");
  };

  paintContour(ACM_LOGO_CONTOURS.topChevron, "#0085ca");
  paintContour(ACM_LOGO_CONTOURS.bottomChevron, "#0085ca");
  paintContour(ACM_LOGO_CONTOURS.leftChevron, "#0284c7");

  const ink = isDarkDoc ? "#f1f5f9" : "#0f172a";
  paintContour(ACM_LOGO_CONTOURS.letterA, ink);
  paintContour(ACM_LOGO_CONTOURS.letterC, ink);
  paintContour(ACM_LOGO_CONTOURS.letterM, ink);

  ctx.restore();
}

type MorphPhase = "logo" | "scatter" | "assemble" | "building";

function getPhaseLabel(p: number, isReduced: boolean): MorphPhase {
  if (isReduced || p >= 0.54) return "building";
  if (p <= 0.02) return "logo";
  if (p < 0.3) return "scatter";
  return "assemble";
}

type FrameBuffers = {
  total: number;
  zBuf: Float32Array;
  lumBuf: Float32Array;
  accBuf: Float32Array;
  kindBuf: Uint8Array;
  visLumBuf: Float32Array;
  visBlueBuf: Float32Array;
};

/**
 * Unified 3D Carried-Forward ACM Logo + Scroll-Scrubbed Particle Scatter + Architectural CAD Canvas:
 * Preserves the completed 3D ACM logo at scroll = 0, breaks it apart into 3D particles
 * strictly as the user scrolls, reorganizes those exact particles into the Amrita
 * Vishwa Vidyapeetham Amritapuri Main Block blueprint, and supports smooth backward reversal.
 */
export function AmritaCampusAsciiCanvas({
  progress,
  progressRef: externalProgressRef,
  renderRef,
  carriedLogoSnapshot = null,
  reducedMotion = false,
  samplerRef,
  buildingWrapRef,
  className = "",
  ariaLabel = "Amrita Amritapuri 3D logo, particle scatter, and CAD campus architecture",
}: {
  progress?: number;
  progressRef?: MutableRefObject<number>;
  renderRef?: MutableRefObject<((nextProgress: number) => void) | null>;
  carriedLogoSnapshot?: HTMLCanvasElement | null;
  reducedMotion?: boolean;
  samplerRef?: MutableRefObject<BlueprintLuminanceSampler | null>;
  buildingWrapRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  ariaLabel?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signageCanvasRef = useRef<HTMLCanvasElement>(null);
  const initialProgress = progress ?? externalProgressRef?.current ?? 0;
  const progressRef = useRef(initialProgress);
  if (progress !== undefined) {
    progressRef.current = progress;
  }
  const snapshotLogoRef = useRef<HTMLCanvasElement | null>(carriedLogoSnapshot);
  snapshotLogoRef.current = carriedLogoSnapshot;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [initialPhase] = useState<MorphPhase>(() => getPhaseLabel(initialProgress, reducedMotion));
  const phaseRef = useRef<MorphPhase>(initialPhase);
  const drawRef = useRef<(() => void) | null>(null);
  const snapshotRef = useRef<LuminanceSnapshot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }

    if (samplerRef) {
      samplerRef.current = (rect: DOMRect): BlueprintSample => {
        const snap = snapshotRef.current;
        if (!snap || rect.width <= 0 || rect.height <= 0) {
          return { lum: 0, blue: 0, brightCoverage: 0 };
        }
        const cRect = canvas.getBoundingClientRect();
        if (cRect.width <= 0 || cRect.height <= 0) {
          return { lum: 0, blue: 0, brightCoverage: 0 };
        }

        const relLeft = rect.left - cRect.left;
        const relRight = rect.right - cRect.left;
        const relTop = rect.top - cRect.top;
        const relBottom = rect.bottom - cRect.top;

        if (relRight <= 0 || relLeft >= cRect.width || relBottom <= 0 || relTop >= cRect.height) {
          return { lum: 0, blue: 0, brightCoverage: 0 };
        }

        const c0 = Math.max(0, Math.floor(relLeft / snap.cellW));
        const c1 = Math.min(snap.cols - 1, Math.ceil(relRight / snap.cellW));
        const r0 = Math.max(0, Math.floor(relTop / snap.cellH));
        const r1 = Math.min(snap.rows - 1, Math.ceil(relBottom / snap.cellH));
        if (c0 > c1 || r0 > r1) {
          return { lum: 0, blue: 0, brightCoverage: 0 };
        }

        let count = 0;
        let brightHits = 0;
        let lumSum = 0;
        let blueSum = 0;
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const idx = r * snap.cols + c;
            count++;
            const l = snap.visLumBuf[idx]!;
            const b = snap.visBlueBuf[idx]!;
            lumSum += l;
            blueSum += b;
            if (l >= 0.45) brightHits++;
          }
        }
        if (count === 0) return { lum: 0, blue: 0, brightCoverage: 0 };
        return {
          lum: Math.min(1, lumSum / count),
          blue: Math.min(1, blueSum / count),
          brightCoverage: brightHits / count,
        };
      };
    }

    if (!ctx) {
      return () => {
        if (samplerRef) samplerRef.current = null;
      };
    }

    let buffers: FrameBuffers | null = null;
    type AsciiGlyph = { x: number; y: number; ch: string };
    const buckets: {
      dim: AsciiGlyph[];
      mid: AsciiGlyph[];
      bright: AsciiGlyph[];
      accentSoft: AsciiGlyph[];
      accentBright: AsciiGlyph[];
    } = {
      dim: [],
      mid: [],
      bright: [],
      accentSoft: [],
      accentBright: [],
    };
    type ParticleDot = { x: number; y: number; s: number };
    const chevPts: ParticleDot[] = [];
    const letterPts: ParticleDot[] = [];
    const blueDust: ParticleDot[] = [];
    const crispDust: ParticleDot[] = [];

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width || canvas.clientWidth || 1024));
      const h = Math.max(240, Math.round(rect.height || canvas.clientHeight || 640));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const signageCanvas = signageCanvasRef.current;
      let signageCtx: CanvasRenderingContext2D | null = null;
      if (signageCanvas) {
        if (
          signageCanvas.width !== Math.round(w * dpr) ||
          signageCanvas.height !== Math.round(h * dpr)
        ) {
          signageCanvas.width = Math.round(w * dpr);
          signageCanvas.height = Math.round(h * dpr);
        }
        try {
          signageCtx = signageCanvas.getContext("2d");
        } catch {
          signageCtx = null;
        }
        if (signageCtx && typeof signageCtx.setTransform === "function") {
          signageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (typeof signageCtx.clearRect === "function") {
            signageCtx.clearRect(0, 0, w, h);
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rawP = reducedMotionRef.current ? 1 : Math.min(1, Math.max(0, progressRef.current));
      // Scroll phases:
      // 0.00..0.02: carried-forward solid 3D ACM logo holds still
      // 0.02..0.30: logo granularizes and scatters swiftly into 3D particles
      // 0.30..0.54: scattered particles reorganize into Amrita Building Blueprint
      // 0.54..1.00: assembled building smoothly orbits + blueprint text & logo reveal
      const morph = smoothstep(0.01, 0.54, rawP);
      const solidAlpha = reducedMotionRef.current ? 0 : 1 - smoothstep(0.01, 0.075, rawP);
      const particleReveal = smoothstep(0.008, 0.042, rawP);
      const bgReveal = reducedMotionRef.current ? 1 : smoothstep(0.04, 0.28, rawP);
      const buildingReveal = reducedMotionRef.current ? 1 : smoothstep(0.42, 0.58, rawP);
      const campusOrbitProgress = reducedMotionRef.current
        ? 0.5
        : Math.min(1, Math.max(0, (rawP - 0.54) / 0.46));

      const isDarkDoc =
        typeof document !== "undefined" && document.documentElement.classList.contains("dark");

      // Keep canvas transparent so the shared CosmicAtmosphereBackground renders cleanly behind the 3D blueprint.
      if (typeof ctx.clearRect === "function") {
        ctx.clearRect(0, 0, w, h);
      }

      const cellW = w < 480 ? 4.2 : w < 640 ? 4.8 : 7.0;
      const cellH = w < 480 ? 6.8 : w < 640 ? 7.8 : 11.0;
      const cols = Math.max(40, Math.min(380, Math.floor(w / cellW)));
      const rows = Math.max(24, Math.min(180, Math.floor(h / cellH)));
      const total = cols * rows;

      if (!buffers || buffers.total !== total) {
        buffers = {
          total,
          zBuf: new Float32Array(total),
          lumBuf: new Float32Array(total),
          accBuf: new Float32Array(total),
          kindBuf: new Uint8Array(total),
          visLumBuf: new Float32Array(total),
          visBlueBuf: new Float32Array(total),
        };
      }
      const { zBuf, lumBuf, accBuf, kindBuf, visLumBuf, visBlueBuf } = buffers;
      zBuf.fill(Infinity);
      lumBuf.fill(0);
      accBuf.fill(0);
      kindBuf.fill(0);

      // Seed composited visual buffers with true canvas background (black ground + central blue aura)
      const auraCenterX = w * 0.5;
      const auraCenterY = h * 0.52;
      const auraRadius = Math.max(1, Math.max(w, h) * 0.42);
      const baseBgLum = bgReveal < 0.5 ? (isDarkDoc ? 0.05 : 0.94) : 0.0;
      for (let py = 0; py < rows; py++) {
        const cy = (py + 0.5) * cellH;
        for (let px = 0; px < cols; px++) {
          const cx = (px + 0.5) * cellW;
          const idx = py * cols + px;
          const d = Math.hypot(cx - auraCenterX, cy - auraCenterY);
          const auraW = Math.max(0, 1 - d / auraRadius) * bgReveal;
          visLumBuf[idx] = baseBgLum * (1 - bgReveal) + auraW * auraW * 0.12;
          visBlueBuf[idx] = auraW * auraW * 0.26;
        }
      }

      const cam = getCampusCameraForProgress(campusOrbitProgress);
      const aspect = (cols * cellW) / Math.max(1, rows * cellH);
      const aspectScale = getCampusAspectScale(aspect, cam.scrollZoom);
      const camPos: Vec3 = add(cam.target, scale(sub(cam.pos, cam.target), aspectScale));
      const { forward, right, up } = buildCameraBasis(camPos, cam.target);
      const f = 1 / Math.tan((cam.fovDeg * Math.PI) / 360);

      const projectCell = (v: Vec3): [number, number, number] | null => {
        const rel = sub(v, camPos);
        const cz = dot(rel, forward);
        if (cz <= 0.4) return null;
        const cx = dot(rel, right);
        const cy = dot(rel, up);
        const ndcX = (cx * f) / (cz * aspect);
        const ndcY = (cy * f) / cz;
        const sx = (ndcX * 0.5 + 0.5) * cols;
        const sy = (0.5 - ndcY * 0.5) * rows;
        return [sx, sy, cz];
      };

      const projectWorldPx = (v: Vec3): [number, number, number] | null => {
        const cell = projectCell(v);
        if (!cell) return null;
        return [cell[0] * cellW, cell[1] * cellH, cell[2]];
      };

      // Rasterize CAD ASCII structural body once particles organize around the building
      if (buildingReveal > 0.02) {
        const KIND_CODE: Record<SurfaceKind, number> = {
          facade: 1,
          roof: 2,
          portico: 3,
          accent: 4,
          ground: 5,
          lawn: 6,
        };

        for (const tri of CAMPUS_MODEL.tris) {
          const center = scale(add(add(tri.a, tri.b), tri.c), 1 / 3);
          if (dot(tri.n, sub(camPos, center)) <= -0.05) continue;

          const pa = projectCell(tri.a);
          const pb = projectCell(tri.b);
          const pc = projectCell(tri.c);
          if (!pa || !pb || !pc) continue;

          const minX = Math.max(0, Math.floor(Math.min(pa[0], pb[0], pc[0])));
          const maxX = Math.min(cols - 1, Math.ceil(Math.max(pa[0], pb[0], pc[0])));
          const minY = Math.max(0, Math.floor(Math.min(pa[1], pb[1], pc[1])));
          const maxY = Math.min(rows - 1, Math.ceil(Math.max(pa[1], pb[1], pc[1])));

          if (minX > maxX || minY > maxY) continue;

          const area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
          if (Math.abs(area) < 1e-4) continue;
          const invArea = 1 / area;

          const ndotl = Math.max(0, dot(tri.n, LIGHT_DIR));
          const baseLum =
            tri.kind === "roof"
              ? 0.34 + ndotl * 0.46
              : tri.kind === "accent"
                ? 0.54 + ndotl * 0.44
                : tri.kind === "lawn"
                  ? 0.25 + ndotl * 0.38
                  : tri.kind === "ground"
                    ? 0.2 + ndotl * 0.22
                    : 0.38 + ndotl * 0.58;

          const kindCode = KIND_CODE[tri.kind];

          for (let py = minY; py <= maxY; py++) {
            const yCenter = py + 0.5;
            for (let px = minX; px <= maxX; px++) {
              const xCenter = px + 0.5;
              const w0 =
                ((pb[0] - xCenter) * (pc[1] - yCenter) - (pb[1] - yCenter) * (pc[0] - xCenter)) *
                invArea;
              const w1 =
                ((pc[0] - xCenter) * (pa[1] - yCenter) - (pc[1] - yCenter) * (pa[0] - xCenter)) *
                invArea;
              const w2 = 1 - w0 - w1;

              if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;

              const z = w0 * pa[2] + w1 * pb[2] + w2 * pc[2];
              const idx = py * cols + px;
              if (z >= zBuf[idx]!) continue;

              zBuf[idx] = z;

              const wx = w0 * tri.a[0] + w1 * tri.b[0] + w2 * tri.c[0];
              const wy = w0 * tri.a[1] + w1 * tri.b[1] + w2 * tri.c[1];
              const wz = w0 * tri.a[2] + w1 * tri.b[2] + w2 * tri.c[2];

              let lum = baseLum;
              if (tri.kind === "facade" && (tri.floors ?? 0) > 0 && wy > 0.25) {
                const floorBand = (wy * 0.92) % 1;
                const absX = Math.abs(wx);
                let localCoord: number;
                let maxHalfSpan: number;
                if (Math.abs(tri.n[2]) > 0.5) {
                  if (absX < 3.12) {
                    localCoord = wx;
                    maxHalfSpan = 2.72;
                  } else if (absX < 6.42) {
                    localCoord = absX - 4.75;
                    maxHalfSpan = 1.32;
                  } else {
                    localCoord = absX - 8.1;
                    maxHalfSpan = 1.36;
                  }
                } else {
                  if (absX < 3.2) {
                    localCoord = wz;
                    maxHalfSpan = 1.5;
                  } else if (absX < 6.5) {
                    localCoord = wz - 0.45;
                    maxHalfSpan = 1.65;
                  } else {
                    localCoord = wz + 0.25;
                    maxHalfSpan = 1.25;
                  }
                }

                const inSignageFrieze = absX < 2.95 && wy > 3.45 && wy < 5.05 && wz > 1.65;
                const bayPhase = (((localCoord * 0.96 + 0.5) % 1) + 1) % 1;
                const isWindow =
                  !inSignageFrieze &&
                  Math.abs(localCoord) < maxHalfSpan &&
                  floorBand > 0.26 &&
                  floorBand < 0.72 &&
                  bayPhase > 0.22 &&
                  bayPhase < 0.78;
                if (isWindow) {
                  lum *= 0.14;
                } else if (floorBand < 0.12) {
                  lum = Math.min(1, lum + 0.16);
                }
              }

              const distFade = Math.max(0.38, 1 - Math.max(0, z - 18.0) * 0.018);
              lumBuf[idx] = Math.min(1, lum * distFade);
              kindBuf[idx] = kindCode;

              const focalDist = Math.hypot(wx * 0.8, (wy - 1.35) * 1.15, (wz - 2.95) * 0.9);
              const focalGlow = Math.max(0, 1 - focalDist / 4.0) * cam.accentStrength;
              accBuf[idx] =
                tri.kind === "accent"
                  ? Math.max(focalGlow, cam.accentStrength * 0.78)
                  : focalGlow * 0.65;
            }
          }
        }

        ctx.font = `600 ${Math.round(cellH * 0.92)}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textBaseline = "top";

        buckets.dim.length = 0;
        buckets.mid.length = 0;
        buckets.bright.length = 0;
        buckets.accentSoft.length = 0;
        buckets.accentBright.length = 0;

        for (let py = 0; py < rows; py++) {
          for (let px = 0; px < cols; px++) {
            const idx = py * cols + px;
            const kind = kindBuf[idx]!;
            if (kind === 0) {
              continue;
            }

            const z = zBuf[idx]!;
            let lum = lumBuf[idx]!;
            let edge = false;
            if (px > 0 && px < cols - 1 && py > 0 && py < rows - 1) {
              const dz =
                Math.abs(z - zBuf[idx - 1]!) +
                Math.abs(z - zBuf[idx + 1]!) +
                Math.abs(z - zBuf[idx - cols]!) +
                Math.abs(z - zBuf[idx + cols]!);
              const dk =
                kind !== kindBuf[idx - 1] ||
                kind !== kindBuf[idx + 1] ||
                kind !== kindBuf[idx - cols] ||
                kind !== kindBuf[idx + cols];
              if (dz > 1.1 || dk) {
                edge = true;
                lum = Math.min(1, lum + 0.3);
              }
            }

            const rampIdx = Math.min(
              ASCII_RAMP.length - 1,
              Math.max(1, Math.round(lum * (ASCII_RAMP.length - 1))),
            );
            let ch = ASCII_RAMP[rampIdx]!;
            if (edge && kind === 2) ch = "/";
            else if (edge && kind !== 5) ch = lum > 0.65 ? "#" : "+";
            else if (kind === 5) ch = (px + py) % 2 === 0 ? "-" : ".";

            const item = { x: px * cellW, y: py * cellH, ch };
            const acc = accBuf[idx]!;
            if (acc > 0.4) {
              buckets.accentBright!.push(item);
              visLumBuf[idx] = Math.min(1, visLumBuf[idx]! + buildingReveal * 0.28);
              visBlueBuf[idx] = Math.min(1, visBlueBuf[idx]! + buildingReveal * 0.72);
            } else if (acc > 0.16) {
              buckets.accentSoft!.push(item);
              visLumBuf[idx] = Math.min(1, visLumBuf[idx]! + buildingReveal * 0.22);
              visBlueBuf[idx] = Math.min(1, visBlueBuf[idx]! + buildingReveal * 0.58);
            } else if (lum > 0.65 || edge) {
              buckets.bright!.push(item);
              visLumBuf[idx] = Math.min(1, visLumBuf[idx]! + buildingReveal * 0.68);
            } else if (lum > 0.34) {
              buckets.mid!.push(item);
              visLumBuf[idx] = Math.min(1, visLumBuf[idx]! + buildingReveal * 0.34);
            } else {
              buckets.dim!.push(item);
              visLumBuf[idx] = Math.min(1, visLumBuf[idx]! + buildingReveal * 0.12);
            }
          }
        }

        const paintBucket = (
          r: number,
          g: number,
          b: number,
          a: number,
          list: Array<{ x: number; y: number; ch: string }>,
        ) => {
          if (list.length === 0) return;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(a * buildingReveal).toFixed(3)})`;
          for (const item of list) {
            ctx.fillText(item.ch, item.x, item.y);
          }
        };

        paintBucket(68, 142, 208, 0.32, buckets.dim!);
        paintBucket(112, 192, 238, 0.62, buckets.mid!);
        paintBucket(178, 232, 255, 0.92, buckets.bright!);
        paintBucket(72, 158, 238, 0.84, buckets.accentSoft!);
        paintBucket(125, 211, 252, 0.98, buckets.accentBright!);

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const EDGE_SEGS = 14;
        const isCellVisible = (cx: number, cy: number, cz: number): boolean => {
          const gx = Math.floor(cx);
          const gy = Math.floor(cy);
          if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return true;
          return cz <= zBuf[gy * cols + gx]! + 0.65;
        };

        const strokeEdgeGroup = (
          group: readonly Edge[],
          coreStyle: string,
          coreWidth: number,
          glowStyle?: string,
          glowWidth?: number,
        ) => {
          if (group.length === 0) return;
          ctx.beginPath();
          let hasSegments = false;
          for (const [a, b] of group) {
            const ca = projectCell(a);
            const cb = projectCell(b);
            if (!ca || !cb) continue;

            let drawing = false;
            for (let s = 0; s < EDGE_SEGS; s++) {
              const t0 = s / EDGE_SEGS;
              const t1 = (s + 1) / EDGE_SEGS;
              const tMid = (s + 0.5) / EDGE_SEGS;
              const vis = isCellVisible(
                lerp(ca[0], cb[0], tMid),
                lerp(ca[1], cb[1], tMid),
                lerp(ca[2], cb[2], tMid),
              );
              if (!vis) {
                drawing = false;
                continue;
              }
              const x0 = lerp(ca[0], cb[0], t0) * cellW;
              const y0 = lerp(ca[1], cb[1], t0) * cellH;
              const x1 = lerp(ca[0], cb[0], t1) * cellW;
              const y1 = lerp(ca[1], cb[1], t1) * cellH;
              if (!drawing) {
                ctx.moveTo(x0, y0);
                drawing = true;
              }
              ctx.lineTo(x1, y1);
              hasSegments = true;
            }
          }
          if (!hasSegments) return;

          if (glowStyle && glowWidth) {
            ctx.strokeStyle = glowStyle;
            ctx.lineWidth = glowWidth;
            ctx.stroke();
          }
          ctx.strokeStyle = coreStyle;
          ctx.lineWidth = coreWidth;
          ctx.stroke();
        };

        strokeEdgeGroup(
          EDGES_GROUND,
          `rgba(82, 152, 216, ${(0.36 * buildingReveal).toFixed(3)})`,
          1.15,
        );
        strokeEdgeGroup(
          EDGES_FACADE,
          `rgba(116, 200, 248, ${(0.58 * buildingReveal).toFixed(3)})`,
          1.45,
          `rgba(56, 189, 248, ${(0.16 * buildingReveal).toFixed(3)})`,
          4.2,
        );
        strokeEdgeGroup(
          EDGES_ROOF,
          `rgba(162, 228, 255, ${(0.78 * buildingReveal).toFixed(3)})`,
          1.75,
          `rgba(56, 189, 248, ${(0.24 * buildingReveal).toFixed(3)})`,
          6.0,
        );
        strokeEdgeGroup(
          EDGES_ACCENT,
          `rgba(88, 178, 252, ${((0.55 + cam.accentStrength * 0.4) * buildingReveal).toFixed(3)})`,
          1.95,
          `rgba(56, 189, 248, ${(0.24 * buildingReveal).toFixed(3)})`,
          5.5,
        );
        ctx.restore();

        // 3D Surface-Mounted Architectural Signage drawn on its own bright un-dimmed canvas layer
        // using the exact same 3D building world-space projection (`projectWorldPx`).
        const signReveal = reducedMotionRef.current ? 1 : smoothstep(0.46, 0.62, rawP);
        if (signReveal > 0.01) {
          const signageTex = getCampusSignageTextures();
          const targetSignCtx = signageCtx ?? ctx;
          if (signageTex) {
            drawProjectedSignageLayer(
              targetSignCtx,
              signageTex.shadowCanvas,
              FACADE_SIGN_DEPTH_Z,
              signReveal * 0.88,
              projectWorldPx,
            );
            drawProjectedSignageLayer(
              targetSignCtx,
              signageTex.faceCanvas,
              FACADE_SIGN_FACE_Z,
              signReveal,
              projectWorldPx,
            );
          }
        }
      }

      // Match AcmIntroLoader stage dimensions (`min(92vw, 540)` x `min(58vh, 440)`)
      const stageW = Math.min(w * 0.92, 540);
      const stageH = Math.min(h * 0.58, 440);
      const logoAspect = stageW / Math.max(1, stageH);
      const logoAspectScale = logoAspect < 1 ? 1 / Math.max(0.56, logoAspect * 0.96) : 1;
      const logoCamZ = 8.4 * logoAspectScale;
      const logoFocal = (stageH * 0.5) / Math.tan((34 * Math.PI) / 360);

      // Draw carried-forward solid 3D ACM logo intact at p=0 before dissolving into particles
      if (solidAlpha > 0.004) {
        const snap = snapshotLogoRef.current;
        if (
          snap &&
          snap.width > 0 &&
          snap.height > 0 &&
          typeof ctx.save === "function" &&
          typeof ctx.drawImage === "function"
        ) {
          const snapRatio = snap.width / Math.max(1, snap.height);
          const drawH = Math.min(stageH, stageW / snapRatio);
          const drawW = drawH * snapRatio;
          ctx.save();
          ctx.globalAlpha = solidAlpha;
          ctx.drawImage(snap, (w - drawW) * 0.5, (h - drawH) * 0.5, drawW, drawH);
          ctx.restore();
        } else {
          drawVectorAcmLogoFallback(
            ctx,
            w * 0.5,
            h * 0.5,
            logoFocal / logoCamZ,
            isDarkDoc,
            solidAlpha,
          );
        }
      }

      // Scroll-driven particle swarm: emerges from solid logo -> scatters -> forms Amrita building
      if (particleReveal > 0.004) {
        const particleAlphaBase = particleReveal * lerp(0.96, 0.0, smoothstep(0.84, 0.98, morph));
        chevPts.length = 0;
        letterPts.length = 0;
        blueDust.length = 0;
        crispDust.length = 0;

        const stepStride = morph >= 0.96 ? 4 : 1;
        for (let i = 0; i < MORPH_PARTICLES.length; i += stepStride) {
          const pt = MORPH_PARTICLES[i]!;
          const localM = smoothstep(pt.delay, 1.0 - (0.06 - pt.delay), morph);

          const logoDenom = Math.max(0.8, logoCamZ - pt.lz);
          const lScreenX = w * 0.5 + (pt.lx * logoFocal) / logoDenom;
          const lScreenY = h * 0.5 - (pt.ly * logoFocal) / logoDenom;

          const bScreen = projectWorldPx([pt.bx, pt.by, pt.bz]);
          const bScreenX = bScreen ? bScreen[0] : w * 0.5;
          const bScreenY = bScreen ? bScreen[1] : h * 0.5;

          // Scatter spread across the full viewport
          const sDenom = Math.max(1.5, logoCamZ + pt.sz);
          const scatterGain = Math.max(w * 0.24, logoFocal * 0.65);
          const sScreenX = w * 0.5 + (pt.sx * scatterGain * 2.2) / sDenom;
          const sScreenY = h * 0.5 - (pt.sy * scatterGain * 1.95) / sDenom;

          let px: number;
          let py: number;
          let depthScale = 1;

          if (localM < 0.44) {
            // Phase 1: Gradual scroll-driven outward scatter from the ACM Logo
            const u = localM / 0.44;
            const easeOut = 1 - Math.pow(1 - u, 2.2);
            px = lerp(lScreenX, sScreenX, easeOut);
            py = lerp(lScreenY, sScreenY, easeOut);
            depthScale = 1 + (0.65 - pt.sz * 0.08) * easeOut;
          } else {
            // Phase 2: Swirling reassembly into the Amrita Amritapuri Main Block
            const v = (localM - 0.44) / 0.56;
            const easeInOut = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
            const arcSwirl = Math.sin(v * Math.PI);
            const swirlX = -pt.sy * 28 * arcSwirl;
            const swirlY = pt.sx * 18 * arcSwirl;
            px = lerp(sScreenX, bScreenX, easeInOut) + swirlX;
            py = lerp(sScreenY, bScreenY, easeInOut) + swirlY;
            depthScale = lerp(1.3, bScreen ? Math.max(0.65, 22 / bScreen[2]) : 1, easeInOut);
          }

          const dotSize = Math.max(
            1.3,
            2.4 * pt.sizeJitter * Math.min(2.1, Math.max(0.6, depthScale)),
          );

          if (localM < 0.5) {
            if (pt.isChevron) chevPts.push({ x: px, y: py, s: dotSize });
            else letterPts.push({ x: px, y: py, s: dotSize });
          } else if (pt.bKind === "accent" || pt.bKind === "portico" || pt.isChevron) {
            blueDust.push({ x: px, y: py, s: dotSize });
          } else {
            crispDust.push({ x: px, y: py, s: dotSize });
          }
        }

        const drawParticleBatch = (
          color: string,
          list: Array<{ x: number; y: number; s: number }>,
        ) => {
          if (list.length === 0) return;
          ctx.fillStyle = color;
          for (const p of list) {
            ctx.fillRect(p.x - p.s * 0.5, p.y - p.s * 0.5, p.s, p.s);
          }
        };

        const letterColor =
          bgReveal < 0.45 && !isDarkDoc
            ? `rgba(15, 23, 42, ${particleAlphaBase.toFixed(2)})`
            : `rgba(241, 245, 249, ${particleAlphaBase.toFixed(2)})`;

        drawParticleBatch(`rgba(0, 133, 202, ${particleAlphaBase.toFixed(2)})`, chevPts);
        drawParticleBatch(letterColor, letterPts);
        drawParticleBatch(`rgba(96, 185, 250, ${(particleAlphaBase * 0.88).toFixed(2)})`, blueDust);
        drawParticleBatch(
          `rgba(178, 232, 255, ${(particleAlphaBase * 0.56).toFixed(2)})`,
          crispDust,
        );
      }

      snapshotRef.current = { cols, rows, cellW, cellH, visLumBuf, visBlueBuf };
    };

    const syncPhaseAndDraw = (nextProgress?: number) => {
      if (nextProgress !== undefined) {
        progressRef.current = nextProgress;
      }
      const nextLabel = getPhaseLabel(progressRef.current, reducedMotionRef.current);
      if (nextLabel !== phaseRef.current) {
        phaseRef.current = nextLabel;
        canvas.setAttribute("data-amrita-ascii-canvas", nextLabel);
      }
      draw();
    };

    drawRef.current = () => syncPhaseAndDraw();
    if (renderRef) {
      renderRef.current = (nextProgress: number) => {
        syncPhaseAndDraw(nextProgress);
      };
    }
    syncPhaseAndDraw();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            draw();
          })
        : null;
    ro?.observe(canvas);

    let cancelled = false;
    if (typeof document !== "undefined" && "fonts" in document && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) {
          cachedSignageTextures = undefined;
          draw();
        }
      });
    }

    return () => {
      cancelled = true;
      drawRef.current = null;
      if (renderRef) renderRef.current = null;
      snapshotRef.current = null;
      if (samplerRef) samplerRef.current = null;
      ro?.disconnect();
    };
  }, [samplerRef, renderRef]);

  useEffect(() => {
    if (progress !== undefined) {
      progressRef.current = progress;
    }
    const nextLabel = getPhaseLabel(progressRef.current, reducedMotion);
    if (nextLabel !== phaseRef.current) {
      phaseRef.current = nextLabel;
      canvasRef.current?.setAttribute("data-amrita-ascii-canvas", nextLabel);
    }
    drawRef.current?.();
  }, [progress, reducedMotion, carriedLogoSnapshot]);

  return (
    <>
      <div ref={buildingWrapRef} data-blueprint-building-wrap className="absolute inset-0">
        <canvas
          ref={canvasRef}
          aria-label={ariaLabel}
          data-amrita-ascii-canvas={initialPhase}
          data-campus-signage="attached"
          className={`block h-full w-full ${className}`}
        />
      </div>
      <canvas
        ref={signageCanvasRef}
        aria-hidden="true"
        data-campus-signage-canvas
        className="pointer-events-none absolute inset-0 block h-full w-full"
      />
      <span className="sr-only">AMRITA VISHWA VIDYAPEETHAM, AMRITAPURI</span>
    </>
  );
}
