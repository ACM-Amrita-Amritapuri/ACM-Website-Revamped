import { useCallback, useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import {
  ACM_CENTER_X,
  ACM_CENTER_Y,
  ACM_LOGO_CONTOURS,
  ACM_VIEWBOX_HEIGHT,
  ACM_VIEWBOX_WIDTH,
  ringToSvgPath,
  toWorldPoints,
  type AcmShapeContour,
} from "@/components/acmLogoPaths";

type ThreeModule = typeof import("three");

let threeModulePromise: Promise<ThreeModule> | null = null;

/** Preloads Three.js asynchronously so Stage 2 starts immediately after SearchAnimation. */
export function preloadIntroThree(): Promise<ThreeModule> {
  if (!threeModulePromise) {
    threeModulePromise = import("three").catch((error) => {
      threeModulePromise = null;
      throw error;
    });
  }
  return threeModulePromise;
}

const WORLD_SCALE = 1 / 115;
const EXTRUDE_DEPTH = 0.15;

// Timeline (seconds): 3D wireframe & progressive stroke drawing -> 3D solid fill & light sweep -> static hold -> seamless handoff to homepage
const T_DRAW_START = 0.05;
const T_DRAW_END = 1.62;
const T_FILL_START = 1.52;
const T_FILL_END = 2.18;
const T_HOLD_END = 2.66;
const T_TOTAL = 3.04;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function signedArea(pts: readonly [number, number][]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[(i + 1) % pts.length]!;
    area += x1 * y2 - x2 * y1;
  }
  return area * 0.5;
}

function ensureWinding(pts: [number, number][], ccw: boolean): [number, number][] {
  const a = signedArea(pts);
  if ((ccw && a < 0) || (!ccw && a > 0)) {
    return [...pts].reverse();
  }
  return pts;
}

/**
 * Resamples a closed 2D polygon into evenly spaced points along its perimeter
 * so stroke animations trace at a uniform speed around corners and straight edges.
 */
function resampleClosedRing(
  pts: readonly [number, number][],
  sampleCount: number,
): [number, number][] {
  if (pts.length < 2) return [...pts];
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[(i + 1) % pts.length]!;
    total += Math.hypot(x2 - x1, y2 - y1);
    cumLen.push(total);
  }
  if (total < 1e-6) return [...pts];

  const out: [number, number][] = [];
  let segIdx = 0;
  for (let k = 0; k < sampleCount; k++) {
    const target = (k / sampleCount) * total;
    while (segIdx < pts.length - 1 && (cumLen[segIdx + 1] ?? total) < target) {
      segIdx++;
    }
    const d0 = cumLen[segIdx] ?? 0;
    const d1 = cumLen[segIdx + 1] ?? total;
    const frac = d1 > d0 ? (target - d0) / (d1 - d0) : 0;
    const [x1, y1] = pts[segIdx]!;
    const [x2, y2] = pts[(segIdx + 1) % pts.length]!;
    out.push([x1 + (x2 - x1) * frac, y1 + (y2 - y1) * frac]);
  }
  return out;
}

/**
 * Builds a crisp 3D ribbon BufferGeometry along a closed loop supporting progressive `setDrawRange`.
 */
function createStrokeRibbonGeometry(
  THREE: ThreeModule,
  loopPts: readonly [number, number][],
  halfWidth: number,
  zPos: number,
): {
  geometry: THREE.BufferGeometry;
  segmentCount: number;
  points: [number, number][];
} {
  const n = loopPts.length;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const prev = loopPts[(i - 1 + n) % n]!;
    const curr = loopPts[i % n]!;
    const next = loopPts[(i + 1) % n]!;

    let dx1 = curr[0] - prev[0];
    let dy1 = curr[1] - prev[1];
    const len1 = Math.hypot(dx1, dy1) || 1;
    dx1 /= len1;
    dy1 /= len1;

    let dx2 = next[0] - curr[0];
    let dy2 = next[1] - curr[1];
    const len2 = Math.hypot(dx2, dy2) || 1;
    dx2 /= len2;
    dy2 /= len2;

    let nx = -(dy1 + dy2);
    let ny = dx1 + dx2;
    const nLen = Math.hypot(nx, ny);
    if (nLen < 1e-4) {
      nx = -dy2;
      ny = dx2;
    } else {
      nx /= nLen;
      ny /= nLen;
    }

    const base = i * 6;
    positions[base] = curr[0] + nx * halfWidth;
    positions[base + 1] = curr[1] + ny * halfWidth;
    positions[base + 2] = zPos;

    positions[base + 3] = curr[0] - nx * halfWidth;
    positions[base + 4] = curr[1] - ny * halfWidth;
    positions[base + 5] = zPos;

    if (i < n) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, segmentCount: n, points: [...loopPts] };
}

function buildExtrudedShape(
  THREE: ThreeModule,
  contour: AcmShapeContour,
  bevelSegments: number,
): THREE.ExtrudeGeometry {
  const outer = ensureWinding(toWorldPoints(contour.outer, WORLD_SCALE), true);
  const shape = new THREE.Shape();
  shape.moveTo(outer[0]![0], outer[0]![1]);
  for (let i = 1; i < outer.length; i++) {
    shape.lineTo(outer[i]![0], outer[i]![1]);
  }
  shape.closePath();

  if (contour.holes) {
    for (const holePts of contour.holes) {
      const hole = ensureWinding(toWorldPoints(holePts, WORLD_SCALE), false);
      const path = new THREE.Path();
      path.moveTo(hole[0]![0], hole[0]![1]);
      for (let i = 1; i < hole.length; i++) {
        path.lineTo(hole[i]![0], hole[i]![1]);
      }
      path.closePath();
      shape.holes.push(path);
    }
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: EXTRUDE_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments,
    curveSegments: 6,
  });
}

function createGuideLoop(
  THREE: ThreeModule,
  loopPts: readonly [number, number][],
  zPos: number,
): THREE.BufferGeometry {
  const arr = new Float32Array(loopPts.length * 3);
  for (let i = 0; i < loopPts.length; i++) {
    arr[i * 3] = loopPts[i]![0];
    arr[i * 3 + 1] = loopPts[i]![1];
    arr[i * 3 + 2] = zPos;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  return geo;
}

/**
 * Resolves a CSS custom property (including oklch() colors) into an sRGB hex string
 * usable by Three.js materials without network dependencies.
 */
function resolveCssColorToRgb(varName: string, fallbackHex: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") return fallbackHex;
  try {
    const probe = document.createElement("span");
    probe.style.color = `var(${varName})`;
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    document.body.appendChild(probe);
    const computed = window.getComputedStyle(probe).color;
    probe.remove();

    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) return fallbackHex;
    ctx.fillStyle = computed || fallbackHex;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    const toHex = (n: number) => n.toString(16).padStart(2, "0");
    return `#${toHex(data[0] ?? 0)}${toHex(data[1] ?? 0)}${toHex(data[2] ?? 0)}`;
  } catch {
    return fallbackHex;
  }
}

function readThemeColors() {
  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return {
    isDark,
    background: resolveCssColorToRgb("--background", isDark ? "#131726" : "#f7f8fb"),
    foreground: resolveCssColorToRgb("--foreground", isDark ? "#eef1f8" : "#181d2a"),
    primary: resolveCssColorToRgb("--primary", isDark ? "#4ea8ff" : "#0084d6"),
  };
}

function getSansFontFamily(): string {
  return '"Abril Fatface", serif';
}

function drawSubtitleCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fgColor: string,
  fontFamily: string,
  strokeProgress: number,
  fillAlpha: number,
) {
  ctx.clearRect(0, 0, width, height);
  const text = "Student Chapter";
  ctx.font = `400 80px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const cx = width * 0.5;
  const cy = height * 0.52;

  if (strokeProgress > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width * clamp01(strokeProgress), height);
    ctx.clip();

    ctx.lineJoin = "round";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = fgColor;
    ctx.globalAlpha = clamp01(1 - fillAlpha * 0.65) * 0.92;
    ctx.strokeText(text, cx, cy);
    ctx.restore();
  }

  if (fillAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = fgColor;
    ctx.globalAlpha = clamp01(fillAlpha);
    ctx.fillText(text, cx, cy);
    ctx.restore();
  }
}

function hasWebGLSupport(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(testCanvas.getContext("webgl2") || testCanvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export interface AcmIntroLoaderProps {
  onComplete: () => void;
  onLogoCapture?: (snapshot: HTMLCanvasElement) => void;
}

/**
 * Computes the exact stage rectangle matching `AmritaCampusAsciiCanvas` inside the homepage
 * sticky viewport so the completed 3D ACM logo aligns pixel-for-pixel across handoff.
 */
function measureHomepageStageRect(): { left: number; top: number; width: number; height: number } {
  const stickyEl =
    typeof document !== "undefined"
      ? (document.querySelector("[data-blueprint-runway]")?.firstElementChild as HTMLElement | null)
      : null;
  const scrollerEl =
    typeof document !== "undefined"
      ? (document.querySelector(".overflow-y-auto") as HTMLElement | null)
      : null;

  const targetRect =
    stickyEl && stickyEl.getBoundingClientRect().height > 100
      ? stickyEl.getBoundingClientRect()
      : scrollerEl && scrollerEl.getBoundingClientRect().height > 100
        ? scrollerEl.getBoundingClientRect()
        : null;

  const vpLeft = targetRect ? targetRect.left : 0;
  const vpTop = targetRect ? targetRect.top : 0;
  const vpW = targetRect && targetRect.width > 0 ? targetRect.width : window.innerWidth || 1280;
  const vpH = targetRect && targetRect.height > 0 ? targetRect.height : window.innerHeight || 720;

  const width = Math.min(vpW * 0.92, 540);
  const height = Math.min(vpH * 0.58, 440);
  return {
    left: vpLeft + (vpW - width) * 0.5,
    top: vpTop + (vpH - height) * 0.5,
    width,
    height,
  };
}

/**
 * Independent Stage 2 3D ACM logo intro component.
 * Renders progressive 3D stroke writing, 3D beveled extrusion, studio lighting,
 * holds the completed 3D logo static, and transitions seamlessly into the homepage.
 */
export function AcmIntroLoader({ onComplete, onLogoCapture }: AcmIntroLoaderProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageHostRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onLogoCaptureRef = useRef(onLogoCapture);
  onLogoCaptureRef.current = onLogoCapture;

  const finishedRef = useRef(false);
  const [useFallback, setUseFallback] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [fallbackPhase, setFallbackPhase] = useState<"draw" | "fill">("draw");

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Hard safety net so users are never stuck on the loading screen
    const hardTimeoutId = window.setTimeout(
      () => {
        finishIntro();
      },
      prefersReduced ? 500 : 3900,
    );

    const applyStageRect = () => {
      const stageRect = measureHomepageStageRect();
      host.style.left = `${stageRect.left.toFixed(1)}px`;
      host.style.top = `${stageRect.top.toFixed(1)}px`;
      host.style.width = `${stageRect.width.toFixed(1)}px`;
      host.style.height = `${stageRect.height.toFixed(1)}px`;
      return stageRect;
    };

    if (prefersReduced) {
      applyStageRect();
      setUseFallback(true);
      setFallbackPhase("fill");
      const t1 = window.setTimeout(() => setExiting(true), 180);
      const t2 = window.setTimeout(finishIntro, 440);
      return () => {
        window.clearTimeout(hardTimeoutId);
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    if (!hasWebGLSupport()) {
      applyStageRect();
      setUseFallback(true);
      let rafId = 0;
      const start = performance.now();
      const tickFallback = (now: number) => {
        const elapsed = (now - start) / 1000;
        const p = clamp01(elapsed / 1.85);
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }
        if (elapsed < 1.05) {
          setFallbackPhase("draw");
        } else {
          setFallbackPhase("fill");
        }
        if (elapsed >= 1.65) {
          setExiting(true);
        }
        if (elapsed >= 2.1) {
          finishIntro();
          return;
        }
        rafId = requestAnimationFrame(tickFallback);
      };
      rafId = requestAnimationFrame(tickFallback);
      return () => {
        window.clearTimeout(hardTimeoutId);
        cancelAnimationFrame(rafId);
      };
    }

    // --- Full 3D Three.js WebGL scene (loaded dynamically so three stays out of the main bundle) ---
    let cancelled = false;
    let cleanupScene: (() => void) | null = null;
    let fallbackRafId = 0;

    const startFallbackAnimation = () => {
      applyStageRect();
      setUseFallback(true);
      const start = performance.now();
      const tickFallback = (now: number) => {
        if (cancelled) return;
        const elapsed = (now - start) / 1000;
        const p = clamp01(elapsed / 1.85);
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }
        if (elapsed < 1.05) {
          setFallbackPhase("draw");
        } else {
          setFallbackPhase("fill");
        }
        if (elapsed >= 1.65) {
          setExiting(true);
        }
        if (elapsed >= 2.1) {
          finishIntro();
          return;
        }
        fallbackRafId = requestAnimationFrame(tickFallback);
      };
      fallbackRafId = requestAnimationFrame(tickFallback);
    };

    const mountThreeScene = (THREE: ThreeModule) => {
      if (cancelled) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
      } catch {
        startFallbackAnimation();
        return;
      }

      const disposables: Array<{ dispose: () => void }> = [];
      const register = <T extends { dispose: () => void }>(item: T): T => {
        disposables.push(item);
        return item;
      };

      const isCompactViewport = window.innerWidth < 640;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, isCompactViewport ? 1.75 : 2);
      renderer.setPixelRatio(pixelRatio);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
      camera.position.set(0, 0, 9.2);

      const syncSize = () => {
        const stageRect = measureHomepageStageRect();
        host.style.left = `${stageRect.left.toFixed(1)}px`;
        host.style.top = `${stageRect.top.toFixed(1)}px`;
        host.style.width = `${stageRect.width.toFixed(1)}px`;
        host.style.height = `${stageRect.height.toFixed(1)}px`;
        const w = stageRect.width || window.innerWidth || 1280;
        const h = stageRect.height || window.innerHeight || 720;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        const aspectScale = camera.aspect < 1 ? 1 / Math.max(0.56, camera.aspect * 0.96) : 1;
        camera.position.z = 8.4 * aspectScale;
        camera.updateProjectionMatrix();
      };
      syncSize();

      let ro: ResizeObserver | null = null;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(syncSize);
        ro.observe(host);
      }
      window.addEventListener("resize", syncSize, { passive: true });

      let palette = readThemeColors();
      const fontFamily = getSansFontFamily();

      // Three-point studio lighting + dynamic specular sweep light
      const ambientLight = new THREE.AmbientLight(0xffffff, palette.isDark ? 1.15 : 1.45);
      const keyLight = new THREE.DirectionalLight(0xffffff, palette.isDark ? 1.65 : 1.35);
      keyLight.position.set(3.5, 4.5, 6.5);
      const rimLight = new THREE.DirectionalLight(palette.primary, palette.isDark ? 1.4 : 0.9);
      rimLight.position.set(-4.5, -2.5, 3.0);
      const sweepLight = new THREE.PointLight(palette.primary, 0, 9, 1.5);
      sweepLight.position.set(-3, 0.6, 2.8);
      scene.add(ambientLight, keyLight, rimLight, sweepLight);

      const logoGroup = new THREE.Group();
      scene.add(logoGroup);

      const primarySolidMat = register(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(palette.primary),
          roughness: 0.28,
          metalness: 0.18,
          transparent: true,
          opacity: 0,
        }),
      );
      const fgSolidMat = register(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(palette.foreground),
          roughness: 0.34,
          metalness: 0.12,
          transparent: true,
          opacity: 0,
        }),
      );

      const primaryStrokeMat = register(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(palette.primary),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.98,
        }),
      );
      const fgStrokeMat = register(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(palette.foreground),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.96,
        }),
      );

      const guidePrimaryMat = register(
        new THREE.LineBasicMaterial({
          color: new THREE.Color(palette.primary),
          transparent: true,
          opacity: 0.0,
        }),
      );
      const guideFgMat = register(
        new THREE.LineBasicMaterial({
          color: new THREE.Color(palette.foreground),
          transparent: true,
          opacity: 0.0,
        }),
      );

      const bevelSegs = isCompactViewport ? 2 : 3;
      const strokeZ = EXTRUDE_DEPTH + 0.025;

      interface AnimatedPiece {
        contour: AcmShapeContour;
        isPrimary: boolean;
        drawDelay: number;
        drawDuration: number;
        solidMesh: THREE.Mesh;
        ribbons: Array<{
          mesh: THREE.Mesh;
          geometry: THREE.BufferGeometry;
          segmentCount: number;
          points: [number, number][];
        }>;
        guides: THREE.LineLoop[];
      }

      const pieceSpecs: Array<{
        contour: AcmShapeContour;
        isPrimary: boolean;
        drawDelay: number;
        drawDuration: number;
        samples: number;
      }> = [
        {
          contour: ACM_LOGO_CONTOURS.topChevron,
          isPrimary: true,
          drawDelay: 0.0,
          drawDuration: 0.72,
          samples: 110,
        },
        {
          contour: ACM_LOGO_CONTOURS.bottomChevron,
          isPrimary: true,
          drawDelay: 0.08,
          drawDuration: 0.72,
          samples: 110,
        },
        {
          contour: ACM_LOGO_CONTOURS.leftChevron,
          isPrimary: false,
          drawDelay: 0.16,
          drawDuration: 0.72,
          samples: 110,
        },
        {
          contour: ACM_LOGO_CONTOURS.letterA,
          isPrimary: false,
          drawDelay: 0.34,
          drawDuration: 0.76,
          samples: 130,
        },
        {
          contour: ACM_LOGO_CONTOURS.letterC,
          isPrimary: false,
          drawDelay: 0.54,
          drawDuration: 0.68,
          samples: 105,
        },
        {
          contour: ACM_LOGO_CONTOURS.letterM,
          isPrimary: false,
          drawDelay: 0.7,
          drawDuration: 0.82,
          samples: 145,
        },
      ];

      const pieces: AnimatedPiece[] = [];
      for (const spec of pieceSpecs) {
        const solidGeo = register(buildExtrudedShape(THREE, spec.contour, bevelSegs));
        const solidMesh = new THREE.Mesh(solidGeo, spec.isPrimary ? primarySolidMat : fgSolidMat);
        solidMesh.visible = false;
        logoGroup.add(solidMesh);

        const ribbons: AnimatedPiece["ribbons"] = [];
        const guides: THREE.LineLoop[] = [];
        const rings = [spec.contour.outer, ...(spec.contour.holes ?? [])];

        for (const ring of rings) {
          const worldLoop = toWorldPoints(ring, WORLD_SCALE);
          const sampled = resampleClosedRing(worldLoop, spec.samples);
          const ribbon = createStrokeRibbonGeometry(THREE, sampled, 0.011, strokeZ);
          register(ribbon.geometry);
          ribbon.geometry.setDrawRange(0, 0);

          const ribbonMesh = new THREE.Mesh(
            ribbon.geometry,
            spec.isPrimary ? primaryStrokeMat : fgStrokeMat,
          );
          logoGroup.add(ribbonMesh);
          ribbons.push({
            mesh: ribbonMesh,
            geometry: ribbon.geometry,
            segmentCount: ribbon.segmentCount,
            points: ribbon.points,
          });

          const guideGeo = register(createGuideLoop(THREE, sampled, strokeZ - 0.004));
          const guideLoop = new THREE.LineLoop(
            guideGeo,
            spec.isPrimary ? guidePrimaryMat : guideFgMat,
          );
          logoGroup.add(guideLoop);
          guides.push(guideLoop);
        }

        pieces.push({
          contour: spec.contour,
          isPrimary: spec.isPrimary,
          drawDelay: spec.drawDelay,
          drawDuration: spec.drawDuration,
          solidMesh,
          ribbons,
          guides,
        });
      }

      // 3D "Student Chapter" plane using Abril Fatface font & foreground color
      if (typeof document !== "undefined" && "fonts" in document) {
        void document.fonts.load('400 80px "Abril Fatface"');
      }
      const subtitleCanvas = document.createElement("canvas");
      subtitleCanvas.width = 1024;
      subtitleCanvas.height = 180;
      const subtitleCtx = subtitleCanvas.getContext("2d");
      const subtitleTex = register(new THREE.CanvasTexture(subtitleCanvas));
      subtitleTex.colorSpace = THREE.SRGBColorSpace;
      subtitleTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

      const subtitleW = 318 * WORLD_SCALE * 1.02;
      const subtitleH = subtitleW * (180 / 1024);
      const subtitleGeo = register(new THREE.PlaneGeometry(subtitleW, subtitleH));
      const subtitleMat = register(
        new THREE.MeshBasicMaterial({
          map: subtitleTex,
          transparent: true,
          depthWrite: false,
        }),
      );
      const subtitleMesh = new THREE.Mesh(subtitleGeo, subtitleMat);
      subtitleMesh.position.set(
        (291.5 - ACM_CENTER_X) * WORLD_SCALE,
        (ACM_CENTER_Y - 293.5) * WORLD_SCALE,
        strokeZ + 0.006,
      );
      logoGroup.add(subtitleMesh);

      // Glowing tracer head dots at the active stroke tip
      const tracerCount = pieces.length;
      const tracerPositions = new Float32Array(tracerCount * 3);
      const tracerGeo = register(new THREE.BufferGeometry());
      tracerGeo.setAttribute("position", new THREE.BufferAttribute(tracerPositions, 3));
      const tracerMat = register(
        new THREE.PointsMaterial({
          color: new THREE.Color(palette.primary),
          size: 0.09,
          transparent: true,
          opacity: 0.9,
          sizeAttenuation: true,
          depthWrite: false,
        }),
      );
      const tracerPoints = new THREE.Points(tracerGeo, tracerMat);
      logoGroup.add(tracerPoints);

      // Sync live theme colors if `.dark` class changes
      const applyPalette = () => {
        palette = readThemeColors();
        primarySolidMat.color.set(palette.primary);
        fgSolidMat.color.set(palette.foreground);
        primaryStrokeMat.color.set(palette.primary);
        fgStrokeMat.color.set(palette.foreground);
        guidePrimaryMat.color.set(palette.primary);
        guideFgMat.color.set(palette.foreground);
        tracerMat.color.set(palette.primary);
        rimLight.color.set(palette.primary);
        sweepLight.color.set(palette.primary);
        ambientLight.intensity = palette.isDark ? 1.15 : 1.45;
        keyLight.intensity = palette.isDark ? 1.65 : 1.35;
      };

      const classObserver = new MutationObserver(applyPalette);
      classObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });

      let rafId = 0;
      let lastSubtitleKey = "";
      let snapshotCaptured = false;
      const startTime = performance.now();

      const renderFrame = (now: number) => {
        const t = (now - startTime) / 1000;

        // Bottom minimal hairline progress bar
        if (progressBarRef.current) {
          const barP = clamp01(t / T_FILL_END);
          progressBarRef.current.style.transform = `scaleX(${barP.toFixed(4)})`;
        }

        // 3D perspective angle during drawing, smoothly settling straight-on as solid extrudes
        const drawPhaseP = smoothstep(T_DRAW_START, T_FILL_END, t);
        const settleP = smoothstep(T_FILL_START, T_FILL_END + 0.1, t);
        const initialRotY = -0.32 + 0.06 * Math.sin(t * 2.1);
        logoGroup.rotation.y = initialRotY * (1 - settleP);
        logoGroup.rotation.x = 0.15 * (1 - settleP);
        logoGroup.position.z = -0.32 * (1 - drawPhaseP);

        // Subtle wireframe blueprint guide opacity
        const guideFadeIn = smoothstep(0.0, 0.25, t);
        const guideFadeOut = 1 - smoothstep(T_FILL_START + 0.12, T_FILL_END, t);
        guidePrimaryMat.opacity = 0.18 * guideFadeIn * guideFadeOut;
        guideFgMat.opacity = 0.14 * guideFadeIn * guideFadeOut;

        // Progressive 3D stroke drawing for each logo element
        let activeTracers = 0;
        for (let i = 0; i < pieces.length; i++) {
          const piece = pieces[i]!;
          const localDrawT = (t - (T_DRAW_START + piece.drawDelay)) / piece.drawDuration;
          const drawProgress = easeOutCubic(localDrawT);

          for (let rIdx = 0; rIdx < piece.ribbons.length; rIdx++) {
            const ribbon = piece.ribbons[rIdx]!;
            const totalIndices = ribbon.segmentCount * 6;
            const count = Math.floor(drawProgress * ribbon.segmentCount) * 6;
            ribbon.geometry.setDrawRange(0, Math.min(totalIndices, count));

            if (rIdx === 0 && drawProgress > 0.02 && drawProgress < 0.98) {
              const ptIdx = Math.min(
                ribbon.points.length - 1,
                Math.floor(drawProgress * ribbon.points.length),
              );
              const pt = ribbon.points[ptIdx];
              if (pt) {
                tracerPositions[activeTracers * 3] = pt[0];
                tracerPositions[activeTracers * 3 + 1] = pt[1];
                tracerPositions[activeTracers * 3 + 2] = strokeZ + 0.02;
                activeTracers++;
              }
            }
          }
        }

        tracerGeo.setDrawRange(0, activeTracers);
        const posAttr = tracerGeo.getAttribute("position") as THREE.BufferAttribute;
        posAttr.needsUpdate = true;

        // Progressive Manrope outline writing -> solid fill for "Student Chapter"
        const subStrokeP = smoothstep(T_DRAW_START + 0.56, T_DRAW_END - 0.02, t);
        const subFillP = smoothstep(T_FILL_START + 0.12, T_FILL_END, t);
        const subKey = `${Math.round(subStrokeP * 80)}-${Math.round(subFillP * 60)}-${palette.foreground}`;
        if (subtitleCtx && subKey !== lastSubtitleKey) {
          lastSubtitleKey = subKey;
          drawSubtitleCanvas(
            subtitleCtx,
            subtitleCanvas.width,
            subtitleCanvas.height,
            palette.foreground,
            fontFamily,
            subStrokeP,
            subFillP,
          );
          subtitleTex.needsUpdate = true;
        }

        // 3D Extruded Solid fill & specular sweep
        const fillP = smoothstep(T_FILL_START, T_FILL_END, t);
        const solidScaleZ = 0.08 + fillP * 0.92;
        primarySolidMat.opacity = fillP;
        fgSolidMat.opacity = fillP;

        const strokeFade = 1 - smoothstep(T_FILL_START + 0.25, T_FILL_END + 0.05, t) * 0.88;
        primaryStrokeMat.opacity = strokeFade;
        fgStrokeMat.opacity = strokeFade;

        for (const piece of pieces) {
          piece.solidMesh.visible = fillP > 0.01;
          piece.solidMesh.scale.z = solidScaleZ;
        }

        // Specular 3D light sweep finishes cleanly before static hold
        const specActive =
          smoothstep(T_FILL_START, T_FILL_START + 0.2, t) *
          (1 - smoothstep(T_FILL_END + 0.04, T_FILL_END + 0.18, t));
        sweepLight.intensity = specActive * 4.5;
        sweepLight.position.x = -2.8 + smoothstep(T_FILL_START, T_FILL_END + 0.14, t) * 5.6;

        // Gently fade chrome & subtitle once solid fill finishes so the completed 3D ACM logo
        // holds completely static before revealing the homepage behind it.
        const subOut = smoothstep(T_FILL_END, T_FILL_END + 0.18, t);
        if (subOut > 0 && subtitleMesh) {
          subtitleMesh.material.opacity = Math.max(0, 1 - subOut);
          subtitleMesh.visible = subOut < 0.99;
        }
        if (chromeRef.current && subOut > 0) {
          chromeRef.current.style.opacity = Math.max(0, 1 - subOut).toFixed(3);
        }

        renderer.render(scene, camera);

        // Capture exact static completed 3D logo frame during the static hold before fading the backdrop
        if (!snapshotCaptured && t >= T_FILL_END + 0.24) {
          snapshotCaptured = true;
          try {
            const snap = document.createElement("canvas");
            snap.width = renderer.domElement.width;
            snap.height = renderer.domElement.height;
            const snapCtx = snap.getContext("2d");
            if (snapCtx && snap.width > 0 && snap.height > 0) {
              snapCtx.drawImage(renderer.domElement, 0, 0);
              onLogoCaptureRef.current?.(snap);
            }
          } catch {
            // Graceful no-op in environments without 2D/WebGL readback
          }
        }

        // Fade ONLY the backdrop veil while keeping the static 3D ACM logo fixed in place
        const exitP = smoothstep(T_HOLD_END, T_TOTAL, t);
        if (exitP > 0 && backdropRef.current) {
          backdropRef.current.style.opacity = (1 - exitP).toFixed(3);
        }

        if (t >= T_TOTAL) {
          finishIntro();
          return;
        }
        rafId = requestAnimationFrame(renderFrame);
      };

      rafId = requestAnimationFrame(renderFrame);

      cleanupScene = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", syncSize);
        ro?.disconnect();
        classObserver.disconnect();
        for (const d of disposables) {
          d.dispose();
        }
        renderer.dispose();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    };

    void preloadIntroThree()
      .then((THREE) => {
        mountThreeScene(THREE);
      })
      .catch(() => {
        if (!cancelled) {
          startFallbackAnimation();
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(hardTimeoutId);
      cancelAnimationFrame(fallbackRafId);
      cleanupScene?.();
    };
  }, [finishIntro]);

  return (
    <div
      ref={overlayRef}
      data-testid="acm-intro-loader"
      role="status"
      aria-label="Loading ACM Amritapuri"
      className={`abril-fatface-regular acm-loading-typography fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden text-foreground ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{
        transition: exiting ? "opacity 320ms ease-out" : undefined,
      }}
    >
      {/* Fading backdrop veil aligned with homepage background so logo remains rock-solid static */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-background"
        style={{
          backgroundImage:
            "radial-gradient(900px 520px at 50% 45%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 70%)",
        }}
      />

      {/* Center 3D Stage (aligned pixel-for-pixel to homepage canvas slot) */}
      <div
        ref={stageHostRef}
        className="fixed z-10 flex h-[min(58vh,440px)] w-[min(92vw,540px)] items-center justify-center"
      >
        {useFallback && (
          <FallbackAcmLogo
            phase={fallbackPhase}
            viewBox={`0 0 ${ACM_VIEWBOX_WIDTH} ${ACM_VIEWBOX_HEIGHT}`}
          />
        )}
      </div>

      {/* Minimal progress hairline positioned outside logo center */}
      <div
        ref={chromeRef}
        className="pointer-events-none fixed inset-x-0 bottom-10 z-20 flex flex-col items-center"
      >
        <div className="h-[2px] w-32 overflow-hidden rounded-full bg-border/60 sm:w-44">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-primary"
            style={{
              transform: useFallback && fallbackPhase === "fill" ? "scaleX(1)" : "scaleX(0)",
              transition: useFallback ? "transform 500ms ease-out" : undefined,
            }}
          />
        </div>
      </div>
    </div>
  );
}

function FallbackAcmLogo({ phase, viewBox }: { phase: "draw" | "fill"; viewBox: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const isFill = phase === "fill";

  if (imgFailed) {
    return (
      <div className="text-center">
        <div className="text-[58px] leading-[1.05] tracking-tight text-foreground">acm</div>
        <div className="mt-1 text-[24px] leading-[1.25] text-primary">Student Chapter</div>
      </div>
    );
  }

  return (
    <div
      className="relative flex flex-col items-center justify-center"
      style={{
        perspective: "900px",
        transform: isFill
          ? "rotateY(0deg) rotateX(0deg) scale(1)"
          : "rotateY(-12deg) rotateX(7deg) scale(0.96)",
        transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <svg
        viewBox={viewBox}
        role="img"
        aria-label="ACM Student Chapter 3D logo"
        className="h-56 w-56 drop-shadow-[0_18px_36px_color-mix(in_oklab,var(--primary)_22%,transparent)] sm:h-72 sm:w-72"
      >
        <path
          d={ringToSvgPath(ACM_LOGO_CONTOURS.topChevron.outer)}
          fill={isFill ? "var(--primary)" : "transparent"}
          stroke="var(--primary)"
          strokeWidth={isFill ? 1.5 : 3}
          style={{ transition: "fill 450ms ease, stroke-width 450ms ease" }}
        />
        <path
          d={ringToSvgPath(ACM_LOGO_CONTOURS.bottomChevron.outer)}
          fill={isFill ? "var(--primary)" : "transparent"}
          stroke="var(--primary)"
          strokeWidth={isFill ? 1.5 : 3}
          style={{ transition: "fill 450ms ease, stroke-width 450ms ease" }}
        />
        <path
          d={ringToSvgPath(ACM_LOGO_CONTOURS.leftChevron.outer)}
          fill={isFill ? "var(--foreground)" : "transparent"}
          stroke="var(--foreground)"
          strokeWidth={isFill ? 1.5 : 3}
          style={{ transition: "fill 450ms ease, stroke-width 450ms ease" }}
        />
        <path
          d={`${ringToSvgPath(ACM_LOGO_CONTOURS.letterA.outer)} ${ringToSvgPath(
            ACM_LOGO_CONTOURS.letterA.holes?.[0] ?? [],
          )}`}
          fillRule="evenodd"
          fill={isFill ? "var(--foreground)" : "transparent"}
          stroke="var(--foreground)"
          strokeWidth={isFill ? 1 : 2.5}
          style={{ transition: "fill 450ms ease, opacity 450ms ease" }}
        />
        <path
          d={ringToSvgPath(ACM_LOGO_CONTOURS.letterC.outer)}
          fill={isFill ? "var(--foreground)" : "transparent"}
          stroke="var(--foreground)"
          strokeWidth={isFill ? 1 : 2.5}
          style={{ transition: "fill 450ms ease, opacity 450ms ease" }}
        />
        <path
          d={ringToSvgPath(ACM_LOGO_CONTOURS.letterM.outer)}
          fill={isFill ? "var(--foreground)" : "transparent"}
          stroke="var(--foreground)"
          strokeWidth={isFill ? 1 : 2.5}
          style={{ transition: "fill 450ms ease, opacity 450ms ease" }}
        />
        <text
          x="291"
          y="302"
          textAnchor="middle"
          fontFamily="var(--font-sans)"
          fontSize="36"
          fontWeight="700"
          fill={isFill ? "var(--foreground)" : "transparent"}
          stroke="var(--foreground)"
          strokeWidth={isFill ? 0 : 1.2}
          style={{ transition: "fill 450ms ease, opacity 450ms ease" }}
        >
          Student Chapter
        </text>
      </svg>
      <img
        src="/team/acm-blue-white.png"
        alt=""
        aria-hidden="true"
        className="sr-only"
        onError={() => setImgFailed(true)}
      />
    </div>
  );
}
