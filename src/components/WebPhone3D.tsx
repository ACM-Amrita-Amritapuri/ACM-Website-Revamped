import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type PhoneMotionState = {
  px: number;
  py: number;
  scrollU: number;
  scale: number;
};

type AppSpec = {
  id: string;
  label: string;
  tintTop: string;
  tintBottom: string;
  glowColor: string;
  col: number;
  row: number;
  isDock?: boolean;
  badge?: string;
  explode: { x: number; y: number; z: number; rx: number; ry: number; rz: number; scale: number };
};

// 12 larger iPhone apps (3x3 home grid + 3-icon dock)
const APP_SPECS: AppSpec[] = [
  // Row 0
  {
    id: "messages",
    label: "Messages",
    tintTop: "#22c55e",
    tintBottom: "#15803d",
    glowColor: "#4ade80",
    col: 0,
    row: 0,
    explode: { x: -1.74, y: 1.28, z: 1.25, rx: 0.18, ry: 0.4, rz: -0.14, scale: 1.26 },
  },
  {
    id: "calendar",
    label: "Calendar",
    tintTop: "#ffffff",
    tintBottom: "#e2e8f0",
    glowColor: "#ff3b30",
    col: 1,
    row: 0,
    badge: "8",
    explode: { x: -0.12, y: 1.54, z: 1.62, rx: 0.24, ry: 0.08, rz: -0.05, scale: 1.3 },
  },
  {
    id: "photos",
    label: "Photos",
    tintTop: "#ffffff",
    tintBottom: "#e2e8f0",
    glowColor: "#ff2d55",
    col: 2,
    row: 0,
    explode: { x: 1.68, y: 1.26, z: 1.28, rx: 0.18, ry: -0.4, rz: 0.14, scale: 1.26 },
  },

  // Row 1
  {
    id: "weather",
    label: "Weather",
    tintTop: "#0ea5e9",
    tintBottom: "#1e3a8a",
    glowColor: "#38bdf8",
    col: 0,
    row: 1,
    explode: { x: -1.96, y: 0.22, z: 1.46, rx: 0.04, ry: 0.44, rz: -0.1, scale: 1.32 },
  },
  {
    id: "appstore",
    label: "App Store",
    tintTop: "#0284c7",
    tintBottom: "#1e3a8a",
    glowColor: "#38bdf8",
    col: 1,
    row: 1,
    explode: { x: 0.18, y: 0.34, z: 2.08, rx: -0.06, ry: -0.1, rz: 0.05, scale: 1.44 },
  },
  {
    id: "instagram",
    label: "Instagram",
    tintTop: "#f97316",
    tintBottom: "#7e22ce",
    glowColor: "#fb7185",
    col: 2,
    row: 1,
    badge: "1",
    explode: { x: 1.94, y: 0.18, z: 1.48, rx: 0.04, ry: -0.44, rz: 0.1, scale: 1.32 },
  },

  // Row 2
  {
    id: "maps",
    label: "Maps",
    tintTop: "#22c55e",
    tintBottom: "#0284c7",
    glowColor: "#4ade80",
    col: 0,
    row: 2,
    explode: { x: -1.78, y: -0.78, z: 1.34, rx: -0.14, ry: 0.38, rz: -0.12, scale: 1.28 },
  },
  {
    id: "xcode",
    label: "Xcode",
    tintTop: "#059669",
    tintBottom: "#064e3b",
    glowColor: "#34d399",
    col: 1,
    row: 2,
    explode: { x: -0.26, y: -0.62, z: 1.88, rx: -0.14, ry: 0.14, rz: -0.06, scale: 1.38 },
  },
  {
    id: "settings",
    label: "Settings",
    tintTop: "#334155",
    tintBottom: "#0f172a",
    glowColor: "#60a5fa",
    col: 2,
    row: 2,
    badge: "1",
    explode: { x: 1.78, y: -0.76, z: 1.36, rx: -0.14, ry: -0.38, rz: 0.12, scale: 1.28 },
  },

  // 3-Icon Dock
  {
    id: "phone",
    label: "Phone",
    tintTop: "#16a34a",
    tintBottom: "#14532d",
    glowColor: "#4ade80",
    col: 0,
    row: 3,
    isDock: true,
    badge: "1",
    explode: { x: -1.24, y: -1.52, z: 1.44, rx: -0.22, ry: 0.3, rz: -0.1, scale: 1.26 },
  },
  {
    id: "safari",
    label: "Safari",
    tintTop: "#0284c7",
    tintBottom: "#1d4ed8",
    glowColor: "#38bdf8",
    col: 1,
    row: 3,
    isDock: true,
    explode: { x: 0.04, y: -1.58, z: 1.76, rx: -0.24, ry: 0.04, rz: 0.04, scale: 1.34 },
  },
  {
    id: "music",
    label: "Music",
    tintTop: "#f43f5e",
    tintBottom: "#9f1239",
    glowColor: "#fb7185",
    col: 2,
    row: 3,
    isDock: true,
    explode: { x: 1.28, y: -1.5, z: 1.44, rx: -0.22, ry: -0.3, rz: 0.1, scale: 1.26 },
  },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function easeOutBack(t: number, overshoot = 1.14) {
  const u = clamp01(t) - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}

function smoothstep(t: number) {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

/** Builds a continuous Apple-style superellipse (squircle) THREE.Shape. */
function createSquircleShape(width: number, height: number, exponent = 4.4, segments = 56) {
  const shape = new THREE.Shape();
  const a = width / 2;
  const b = height / 2;
  const invExp = 2 / exponent;
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const x = a * Math.sign(cosT) * Math.abs(cosT) ** invExp;
    const y = b * Math.sign(sinT) * Math.abs(sinT) ** invExp;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createRoundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function normalizePlanarUVs(geometry: THREE.BufferGeometry, width: number, height: number) {
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  const hw = width / 2;
  const hh = height / 2;
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + hw) / width;
    uv[i * 2 + 1] = (pos.getY(i) + hh) / height;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/** Procedural brushed Natural Titanium map for realistic Blender-like metallic surface grain. */
function createBrushedTitaniumMap() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#888888";
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 2400; i++) {
    const v = Math.round(98 + rand() * 78);
    const alpha = 0.08 + rand() * 0.14;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(0, rand() * 512, 512, 0.7 + rand() * 1.4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Creates a bright Cycles-style multi-softbox studio PMREM environment for crisp titanium & Liquid Glass reflections. */
function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#222b36");

  const tempGeo: THREE.BufferGeometry[] = [];
  const tempMat: THREE.Material[] = [];

  const addPanel = (
    w: number,
    h: number,
    color: string,
    intensity: number,
    pos: [number, number, number],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    tempGeo.push(geo);
    tempMat.push(mat);
  };

  addPanel(4, 16, "#ffffff", 4.6, [-8.0, 0.6, 5.2]);
  addPanel(4, 16, "#ffffff", 4.4, [8.0, 0.6, 5.2]);
  addPanel(16, 7, "#ffffff", 4.0, [0, 9.0, 4.0]);
  addPanel(11, 5.5, "#fff7ed", 3.0, [-2.6, 4.4, 9.5]);
  addPanel(14, 6, "#34d399", 1.8, [0, -7.5, 2.5]);
  addPanel(10, 12, "#e2e8f0", 2.2, [0, 2.0, -9.5]);

  const rt = pmrem.fromScene(envScene, 0.028);
  tempGeo.forEach((g) => g.dispose());
  tempMat.forEach((m) => m.dispose());
  pmrem.dispose();
  return rt;
}

function createFloorShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const g = ctx.createRadialGradient(256, 128, 16, 256, 128, 236);
  g.addColorStop(0, "rgba(4, 15, 12, 0.36)");
  g.addColorStop(0.5, "rgba(4, 15, 12, 0.14)");
  g.addColorStop(1, "rgba(4, 15, 12, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getSlotCoords(spec: AppSpec) {
  const startX = (spec.col - 1) * 0.445;
  const startY = spec.isDock ? -1.26 : 0.36 - spec.row * 0.49;
  return { startX, startY };
}

/** Creates the 1024x2048 vibrant iOS coral-orange-magenta wave wallpaper with large Date & Time at top. */
function createScreenTexture() {
  const W = 1024;
  const H = 2048;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Vibrant flowing coral-orange-magenta-cream iOS wallpaper
  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "#be123c");
  base.addColorStop(0.32, "#ea580c");
  base.addColorStop(0.65, "#e11d48");
  base.addColorStop(1, "#9d174d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  // Flowing orange & gold wave ribbon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W * 0.12, 0);
  ctx.bezierCurveTo(W * 0.92, H * 0.18, W * 1.1, H * 0.56, W * 0.72, H * 0.8);
  ctx.bezierCurveTo(W * 0.36, H * 0.95, W * 0.1, H * 0.65, W * 0.08, H * 0.42);
  ctx.bezierCurveTo(W * 0.06, H * 0.2, W * 0.25, H * 0.06, W * 0.12, 0);
  ctx.closePath();
  const wave1 = ctx.createLinearGradient(W * 0.2, 0, W, H * 0.8);
  wave1.addColorStop(0, "#fb923c");
  wave1.addColorStop(0.45, "#f97316");
  wave1.addColorStop(1, "#facc15");
  ctx.fillStyle = wave1;
  ctx.fill();
  ctx.restore();

  // Warm cream-rose wave across lower-middle
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, H * 0.34);
  ctx.bezierCurveTo(W * 0.42, H * 0.44, W * 0.38, H * 0.72, W * 0.88, H * 0.77);
  ctx.lineTo(W, H * 0.9);
  ctx.bezierCurveTo(W * 0.52, H * 0.98, W * 0.18, H * 0.85, 0, H * 0.74);
  ctx.closePath();
  const wave2 = ctx.createLinearGradient(0, H * 0.35, W * 0.9, H * 0.92);
  wave2.addColorStop(0, "#fef3c7");
  wave2.addColorStop(0.45, "#fda4af");
  wave2.addColorStop(1, "#fb7185");
  ctx.fillStyle = wave2;
  ctx.fill();
  ctx.restore();

  // Deep magenta swirl behind dock
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, H * 0.72);
  ctx.bezierCurveTo(W * 0.38, H * 0.68, W * 0.68, H * 0.88, W, H * 0.82);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  const wave3 = ctx.createLinearGradient(0, H * 0.7, W, H);
  wave3.addColorStop(0, "#f43f5e");
  wave3.addColorStop(0.55, "#db2777");
  wave3.addColorStop(1, "#7e22ce");
  ctx.fillStyle = wave3;
  ctx.fill();
  ctx.restore();

  // Top iOS Status Bar flanking Dynamic Island
  const now = new Date();
  const timeText = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  });
  const dateText = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.font = "600 34px -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("5G", 88, 96);

  const bx = 824;
  const by = 70;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.roundRect(bx + i * 10, by + 20 - i * 4.5, 6.5, 8 + i * 4.5, 3);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bx + 68, by + 6, 48, 22, 6);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(bx + 72, by + 10, 38, 14, 3);
  ctx.fill();

  // Large iOS Date & Time Hero at top of the screen
  ctx.save();
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(120, 20, 40, 0.38)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  ctx.font = "600 42px -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
  ctx.fillText(dateText, W / 2, 248);

  ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
  ctx.font = "700 184px -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
  ctx.fillText(timeText, W / 2, 422);
  ctx.restore();

  const toPx = (wx: number, wy: number) => ({
    x: ((wx + 0.76) / 1.52) * W,
    y: (1 - (wy + 1.645) / 3.29) * H,
  });

  // Soft ambient drop shadow & crisp white labels under each large app icon
  APP_SPECS.forEach((app) => {
    const { startX, startY } = getSlotCoords(app);
    const pt = toPx(startX, startY);

    ctx.save();
    const sh = ctx.createRadialGradient(pt.x, pt.y + 12, 14, pt.x, pt.y + 12, 128);
    sh.addColorStop(0, "rgba(0, 0, 0, 0.28)");
    sh.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y + 12, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!app.isDock) {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.48)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
      ctx.font = "500 28px -apple-system, BlinkMacSystemFont, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(app.label, pt.x, pt.y + 142);
      ctx.restore();
    }
  });

  // Page dots above Dock
  const dotsPos = toPx(0, -0.96);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 1 ? "rgba(255,255,255,0.96)" : "rgba(255,255,255,0.44)";
    ctx.beginPath();
    ctx.arc(dotsPos.x + (i - 2) * 26, dotsPos.y, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frosted Liquid Glass Dock pill
  const dockCenter = toPx(0, -1.26);
  ctx.save();
  const dockGrad = ctx.createLinearGradient(0, dockCenter.y - 128, 0, dockCenter.y + 128);
  dockGrad.addColorStop(0, "rgba(255, 255, 255, 0.42)");
  dockGrad.addColorStop(1, "rgba(255, 255, 255, 0.18)");
  ctx.fillStyle = dockGrad;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(68, dockCenter.y - 126, W - 136, 252, 74);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Home indicator bar
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.roundRect(W / 2 - 165, H - 46, 330, 11, 5.5);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Draws authentic iPhone app icons with Apple Liquid Glass translucency & top specular glaze. */
function createIphoneAppTexture(spec: AppSpec) {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, spec.tintTop);
  grad.addColorStop(1, spec.tintBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const bloom = ctx.createRadialGradient(S * 0.3, S * 0.22, 16, S * 0.5, S * 0.5, S * 0.72);
  bloom.addColorStop(0, "rgba(255, 255, 255, 0.14)");
  bloom.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
  bloom.addColorStop(1, "rgba(0, 0, 0, 0.16)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, S, S);

  ctx.save();
  ctx.translate(256, 256);
  ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;

  switch (spec.id) {
    case "messages":
    case "phone": {
      ctx.fillStyle = "#ffffff";
      if (spec.id === "messages") {
        ctx.beginPath();
        ctx.ellipse(0, -10, 148, 116, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-78, 74);
        ctx.quadraticCurveTo(-104, 128, -146, 134);
        ctx.quadraticCurveTo(-70, 124, -32, 92);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.rotate(-Math.PI / 4);
        ctx.beginPath();
        ctx.roundRect(-126, -34, 72, 68, 22);
        ctx.roundRect(54, -34, 72, 68, 22);
        ctx.fill();
        ctx.lineWidth = 44;
        ctx.strokeStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 74, 114, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
      }
      break;
    }
    case "calendar": {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ff3b30";
      ctx.fillRect(-256, -256, 512, 164);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 66px -apple-system, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("WED", 0, -144);
      ctx.fillStyle = "#0f172a";
      ctx.font = "400 220px -apple-system, system-ui, sans-serif";
      ctx.fillText("9", 0, 128);
      break;
    }
    case "photos": {
      const petals = [
        "#ff5e00",
        "#ffd60a",
        "#30d158",
        "#00c7be",
        "#0a84ff",
        "#5e5ce6",
        "#bf5af2",
        "#ff375f",
      ];
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.9;
      petals.forEach((color, idx) => {
        ctx.save();
        ctx.rotate((idx * Math.PI) / 4);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(-34, -154, 68, 126, 34);
        ctx.fill();
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      break;
    }
    case "weather": {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(-44, -44, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.beginPath();
      ctx.arc(-32, 34, 56, 0, Math.PI * 2);
      ctx.arc(32, 12, 68, 0, Math.PI * 2);
      ctx.arc(92, 42, 48, 0, Math.PI * 2);
      ctx.roundRect(-84, 30, 224, 60, 30);
      ctx.fill();
      break;
    }
    case "appstore": {
      ctx.strokeStyle = "#ffffff";
      ctx.lineCap = "round";
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(-88, 92);
      ctx.lineTo(14, -98);
      ctx.moveTo(88, 92);
      ctx.lineTo(-14, -98);
      ctx.moveTo(-104, 34);
      ctx.lineTo(104, 34);
      ctx.stroke();
      break;
    }
    case "instagram": {
      const igGrad = ctx.createLinearGradient(-220, 220, 220, -220);
      igGrad.addColorStop(0, "#f59e0b");
      igGrad.addColorStop(0.45, "#e11d48");
      igGrad.addColorStop(1, "#6d28d9");
      ctx.fillStyle = igGrad;
      ctx.fillRect(-256, -256, 512, 512);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.roundRect(-124, -124, 248, 248, 66);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(74, -74, 18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "maps": {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(-256, -256, 280, 260);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(24, -256, 232, 512);
      ctx.fillStyle = "#facc15";
      ctx.save();
      ctx.rotate(-0.55);
      ctx.fillRect(-320, -24, 640, 48);
      ctx.restore();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(54, -46, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -22);
      ctx.lineTo(54, 76);
      ctx.lineTo(102, -22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(54, -46, 22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "xcode": {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 30;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-64, -56);
      ctx.lineTo(-124, 0);
      ctx.lineTo(-64, 56);
      ctx.moveTo(64, -56);
      ctx.lineTo(124, 0);
      ctx.lineTo(64, 56);
      ctx.moveTo(22, -78);
      ctx.lineTo(-22, 78);
      ctx.stroke();
      break;
    }
    case "settings": {
      ctx.strokeStyle = "#f8fafc";
      ctx.fillStyle = "#e2e8f0";
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 6);
        ctx.beginPath();
        ctx.roundRect(-18, -156, 36, 48, 8);
        ctx.fill();
        ctx.restore();
      }
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.arc(0, 0, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "safari": {
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 166, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r1 = i % 3 === 0 ? 132 : 144;
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = i % 3 === 0 ? 5 : 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * 156, Math.sin(a) * 156);
        ctx.stroke();
      }
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#ff3b30";
      ctx.beginPath();
      ctx.moveTo(0, -124);
      ctx.lineTo(26, 0);
      ctx.lineTo(-26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(0, 124);
      ctx.lineTo(26, 0);
      ctx.lineTo(-26, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "music": {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-42, -112);
      ctx.lineTo(104, -138);
      ctx.lineTo(104, -92);
      ctx.lineTo(-42, -66);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-42, -106, 26, 188);
      ctx.fillRect(78, -132, 26, 188);
      ctx.beginPath();
      ctx.ellipse(-62, 82, 46, 34, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(58, 56, 46, 34, -0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();

  // Subtle Apple Liquid Glass top specular rim highlight (kept light so icon colors stay rich)
  const glaze = ctx.createLinearGradient(0, 0, 0, S * 0.34);
  glaze.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  glaze.addColorStop(0.65, "rgba(255, 255, 255, 0.03)");
  glaze.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glaze;
  ctx.beginPath();
  ctx.ellipse(S * 0.5, S * 0.08, S * 0.54, S * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createBadgeTexture(text: string) {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, "#fb7185");
  g.addColorStop(0.35, "#ef4444");
  g.addColorStop(1, "#b91c1c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.46, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${text.length > 1 ? 52 : 64}px -apple-system, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, S / 2, S / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates the Fresnel caustic rim ShaderMaterial for Apple Liquid Glass refracted edges. */
function createLiquidGlassRimMaterial(glowHex: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uRimColor: { value: new THREE.Color(glowHex) },
      uOpacity: { value: 0.9 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.2);
        float topSheen = pow(max(0.0, dot(N, normalize(vec3(-0.45, 0.85, 0.4)))), 7.0);
        float bottomBounce = pow(max(0.0, dot(N, normalize(vec3(0.48, -0.75, 0.4)))), 6.0);
        vec3 chroma = mix(vec3(0.95, 0.99, 1.0), uRimColor, 0.78);
        vec3 col = chroma * fresnel * 1.05 + vec3(1.0) * topSheen * 0.42 + uRimColor * bottomBounce * 0.34;
        float alpha = clamp((fresnel * 0.9 + topSheen * 0.32 + bottomBounce * 0.22) * uOpacity, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Renders a Blender-Cycles-styled Natural Titanium iPhone with a vibrant iOS wave screen,
 * top date & time display, and 12 larger Apple Liquid Glass iPhone apps emerging on scroll.
 */
export function WebPhone3D({
  motionRef,
  active = true,
}: {
  motionRef: React.MutableRefObject<PhoneMotionState>;
  active?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const syncActiveRef = useRef<(() => void) | null>(null);
  activeRef.current = active;

  useIsomorphicLayoutEffect(() => {
    activeRef.current = active;
    syncActiveRef.current?.();
  }, [active]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
    camera.position.set(0, 0.04, 9.4);

    const disposables: Array<{ dispose: () => void }> = [];
    const keep = <T extends { dispose: () => void }>(item: T) => {
      disposables.push(item);
      return item;
    };

    const envRT = keep(createStudioEnvironment(renderer));
    scene.environment = envRT.texture;

    scene.add(new THREE.AmbientLight("#fff7ed", 0.72));
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.4);
    keyLight.position.set(4.0, 5.5, 6.5);
    scene.add(keyLight);

    const leftRim = new THREE.PointLight("#f8fafc", 9.0, 16);
    leftRim.position.set(-4.2, 0.8, 2.5);
    scene.add(leftRim);

    const rightRim = new THREE.PointLight("#fed7aa", 6.0, 15);
    rightRim.position.set(4.2, -0.8, 3.2);
    scene.add(rightRim);

    const phone = new THREE.Group();
    scene.add(phone);

    // Bright Natural Titanium brushed chassis + polished chamfered steel ring so the phone pops cleanly
    const brushTex = keep(createBrushedTitaniumMap());
    const titaniumMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#9aa3b0",
        metalness: 0.9,
        roughness: 0.22,
        bumpMap: brushTex,
        bumpScale: 0.004,
        roughnessMap: brushTex,
        clearcoat: 0.68,
        clearcoatRoughness: 0.12,
        envMapIntensity: 2.0,
      }),
    );
    const chromeTrimMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#d4dce6",
        metalness: 0.96,
        roughness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.06,
        envMapIntensity: 2.3,
      }),
    );
    const darkTitaniumMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#4b5563",
        metalness: 0.85,
        roughness: 0.28,
        clearcoat: 0.5,
        envMapIntensity: 1.6,
      }),
    );
    const obsidianBezelMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#090b10",
        metalness: 0.2,
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.4,
      }),
    );
    const frostedBackMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#8f98a6",
        metalness: 0.42,
        roughness: 0.34,
        clearcoat: 0.78,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.7,
      }),
    );
    const sapphireLensMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#0b172a",
        metalness: 0.18,
        roughness: 0.04,
        clearcoat: 1.0,
        iridescence: 0.95,
        iridescenceIOR: 1.42,
        envMapIntensity: 2.2,
      }),
    );

    // 1. Sculpted Natural Titanium iPhone Chassis
    const shellGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(1.68, 3.48, 0.27), {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.028,
        bevelSegments: 7,
        curveSegments: 24,
      }),
    );
    shellGeo.center();
    phone.add(new THREE.Mesh(shellGeo, titaniumMat));

    // Polished metallic front chamfer ring framing the OLED screen
    const trimRingGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(1.65, 3.45, 0.255), {
        depth: 0.01,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 3,
        curveSegments: 20,
      }),
    );
    trimRingGeo.center();
    const trimRing = new THREE.Mesh(trimRingGeo, chromeTrimMat);
    trimRing.position.z = 0.095;
    phone.add(trimRing);

    const addSideBtn = (x: number, y: number, h: number, w = 0.04) => {
      const btnGeo = keep(new THREE.CapsuleGeometry(0.018, h, 4, 10));
      const btn = new THREE.Mesh(btnGeo, chromeTrimMat);
      btn.position.set(x, y, 0);
      btn.scale.set(w / 0.036, 1, 1);
      phone.add(btn);
    };
    addSideBtn(-0.87, 0.86, 0.11);
    addSideBtn(-0.87, 0.54, 0.22);
    addSideBtn(-0.87, 0.22, 0.22);
    addSideBtn(0.87, 0.44, 0.32);
    addSideBtn(0.865, -0.58, 0.22, 0.024);

    const usbPort = new THREE.Mesh(
      keep(new THREE.BoxGeometry(0.26, 0.025, 0.075)),
      obsidianBezelMat,
    );
    usbPort.position.set(0, -1.768, 0);
    phone.add(usbPort);

    // 2. Front Obsidian Bezel (z front = 0.108) -> Screen (z = 0.112) -> Cover Glass (z = 0.116)
    const bezelGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(1.61, 3.41, 0.24), {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 3,
        curveSegments: 20,
      }),
    );
    bezelGeo.center();
    const bezelMesh = new THREE.Mesh(bezelGeo, obsidianBezelMat);
    bezelMesh.position.z = 0.098;
    phone.add(bezelMesh);

    const screenGeo = keep(
      normalizePlanarUVs(
        new THREE.ShapeGeometry(createRoundedRectShape(1.52, 3.29, 0.205), 24),
        1.52,
        3.29,
      ),
    );
    const screenTex = keep(createScreenTexture());
    const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex }));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = 0.112;
    phone.add(screenMesh);

    const coverGlassGeo = keep(
      new THREE.ShapeGeometry(createRoundedRectShape(1.58, 3.36, 0.22), 20),
    );
    const coverGlassMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.09,
        roughness: 0.025,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.2,
        depthWrite: false,
      }),
    );
    const coverGlass = new THREE.Mesh(coverGlassGeo, coverGlassMat);
    coverGlass.position.z = 0.116;
    phone.add(coverGlass);

    // Solid obsidian Dynamic Island pill cleanly in front of coverGlass
    const islandGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(0.38, 0.1, 0.05), {
        depth: 0.006,
        bevelEnabled: false,
        curveSegments: 16,
      }),
    );
    islandGeo.center();
    const islandMesh = new THREE.Mesh(islandGeo, obsidianBezelMat);
    islandMesh.position.set(0, 1.49, 0.121);
    phone.add(islandMesh);

    const frontCam = new THREE.Mesh(keep(new THREE.SphereGeometry(0.024, 14, 14)), sapphireLensMat);
    frontCam.scale.set(1, 1, 0.35);
    frontCam.position.set(0.11, 1.49, 0.125);
    phone.add(frontCam);

    // 3. Rear Frosted Titanium Glass + Triple Pro Camera Plateau
    const backGlassGeo = keep(
      new THREE.ShapeGeometry(createRoundedRectShape(1.58, 3.36, 0.23), 20),
    );
    const backGlass = new THREE.Mesh(backGlassGeo, frostedBackMat);
    backGlass.rotation.y = Math.PI;
    backGlass.position.z = -0.105;
    phone.add(backGlass);

    const camBumpGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(0.7, 0.74, 0.16), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 4,
      }),
    );
    camBumpGeo.center();
    const camBump = new THREE.Mesh(camBumpGeo, darkTitaniumMat);
    camBump.position.set(-0.36, 1.12, -0.125);
    phone.add(camBump);

    const lensRingGeo = keep(new THREE.CylinderGeometry(0.14, 0.145, 0.045, 28));
    const lensDiscGeo = keep(new THREE.CylinderGeometry(0.105, 0.105, 0.048, 24));
    [
      [-0.52, 1.28],
      [-0.52, 0.96],
      [-0.2, 1.12],
    ].forEach(([lx, ly]) => {
      const ring = new THREE.Mesh(lensRingGeo, chromeTrimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx!, ly!, -0.148);
      const disc = new THREE.Mesh(lensDiscGeo, sapphireLensMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(lx!, ly!, -0.152);
      phone.add(ring, disc);
    });

    // Studio floor shadow beneath the iPhone
    const floorShadowTex = keep(createFloorShadowTexture());
    const floorShadowMat = keep(
      new THREE.MeshBasicMaterial({
        map: floorShadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const floorShadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.6, 0.72)), floorShadowMat);
    floorShadow.rotation.x = -Math.PI / 2.6;
    floorShadow.position.set(0, -1.94, -0.08);
    scene.add(floorShadow);

    // 4. 12 Larger Sculpted 3D iPhone Apps with Apple Liquid Glass Effect
    const iconSize = 0.305;
    const squircleShape = createSquircleShape(iconSize, iconSize, 4.4, 52);
    const artworkGeo = keep(
      normalizePlanarUVs(new THREE.ShapeGeometry(squircleShape), iconSize, iconSize),
    );

    const glassShellGeo = keep(
      new THREE.ExtrudeGeometry(squircleShape, {
        depth: 0.034,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.02,
        bevelSegments: 6,
        curveSegments: 18,
      }),
    );
    glassShellGeo.center();

    const glassCapMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.04,
        roughness: 0.015,
        metalness: 0.04,
        ior: 1.5,
        clearcoat: 1.0,
        clearcoatRoughness: 0.015,
        iridescence: 0.9,
        iridescenceIOR: 1.4,
        iridescenceThicknessRange: [130, 520],
        specularIntensity: 1.5,
        specularColor: "#ffffff",
        envMapIntensity: 2.3,
        depthWrite: false,
      }),
    );

    const badgeGeo = keep(new THREE.CircleGeometry(0.056, 24));

    const apps = APP_SPECS.map((spec, index) => {
      const group = new THREE.Group();

      const tex = keep(createIphoneAppTexture(spec));
      const artMat = keep(
        new THREE.MeshBasicMaterial({
          map: tex,
          toneMapped: false,
        }),
      );
      const artMesh = new THREE.Mesh(artworkGeo, artMat);
      artMesh.position.z = 0.012;
      group.add(artMesh);

      const glassMesh = new THREE.Mesh(glassShellGeo, glassCapMat);
      group.add(glassMesh);

      const rimMat = keep(createLiquidGlassRimMaterial(spec.glowColor));
      const rimMesh = new THREE.Mesh(glassShellGeo, rimMat);
      rimMesh.scale.setScalar(1.016);
      group.add(rimMesh);

      if (spec.badge) {
        const badgeTex = keep(createBadgeTexture(spec.badge));
        const badgeMat = keep(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true }));
        const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
        badgeMesh.position.set(iconSize * 0.45, iconSize * 0.45, 0.048);
        group.add(badgeMesh);
      }

      const { startX, startY } = getSlotCoords(spec);
      const startZ = 0.16;
      group.position.set(startX, startY, startZ);
      phone.add(group);

      return { group, rimMat, spec, index, startX, startY, startZ };
    });

    // 5. Floating Liquid Glass Specular Droplets
    const dropletGeo = keep(new THREE.SphereGeometry(0.034, 16, 16));
    const dropletMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#fff7ed",
        transparent: true,
        opacity: 0,
        roughness: 0.03,
        metalness: 0.06,
        clearcoat: 1.0,
        iridescence: 1.0,
        envMapIntensity: 2.5,
        depthWrite: false,
      }),
    );
    const droplets = Array.from({ length: 14 }, (_, idx) => {
      const mesh = new THREE.Mesh(dropletGeo, dropletMat);
      const angle = (idx / 14) * Math.PI * 2 + 0.25;
      const radius = 1.35 + (idx % 3) * 0.5;
      const startX = Math.cos(angle) * 0.4;
      const startY = Math.sin(angle) * 0.78;
      const targetX = Math.cos(angle) * radius;
      const targetY = Math.sin(angle) * (radius * 0.88);
      const targetZ = 0.65 + (idx % 4) * 0.4;
      const baseScale = 0.45 + (idx % 3) * 0.36;
      mesh.scale.setScalar(baseScale);
      phone.add(mesh);
      return { mesh, idx, startX, startY, targetX, targetY, targetZ, baseScale };
    });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const drag = { yaw: 0, pitch: 0 };
    const onDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      host.setPointerCapture?.(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      drag.yaw += (event.clientX - lastX) * 0.01;
      drag.pitch += (event.clientY - lastY) * 0.008;
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onUp = () => {
      dragging = false;
    };
    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smooth = { x: 0, y: 0, rotX: 0.04, rotY: -0.16, scale: 1 };
    let animationFrame = 0;
    let disposed = false;
    let running = false;

    const renderFrame = (now: number, snap = false) => {
      const time = now * 0.001;
      if (!dragging) {
        drag.yaw *= 0.94;
        drag.pitch *= 0.94;
      }

      const motion = motionRef.current;
      const u = clamp01(motion.scrollU);
      const spreadXFactor = Math.min(1.14, Math.max(0.6, camera.aspect * 0.85));
      const spreadYFactor = Math.min(1.06, Math.max(0.76, 0.96));

      const pointerX = motion.px * 0.24;
      const pointerY = -motion.py * 0.16;
      const targetYaw = -0.16 + smoothstep(u) * 0.42 + motion.px * 0.34 + drag.yaw;
      const targetPitch = 0.04 - smoothstep(u) * 0.14 - motion.py * 0.22 + drag.pitch;
      const targetScale = 1 + Math.min(0.65, Math.max(0, motion.scale - 1) * 0.18);

      if (snap) {
        smooth.x = pointerX;
        smooth.y = pointerY;
        smooth.rotX = targetPitch;
        smooth.rotY = targetYaw;
        smooth.scale = targetScale;
      } else {
        smooth.x += (pointerX - smooth.x) * 0.1;
        smooth.y += (pointerY - smooth.y) * 0.1;
        smooth.rotX += (targetPitch - smooth.rotX) * 0.1;
        smooth.rotY += (targetYaw - smooth.rotY) * 0.1;
        smooth.scale += (targetScale - smooth.scale) * 0.1;
      }

      const idleBob = reducedMotion ? 0 : Math.sin(time * 1.45) * 0.032;
      phone.position.set(smooth.x, smooth.y + idleBob, 0);
      phone.rotation.set(smooth.rotX, smooth.rotY, -smooth.x * 0.1);
      phone.scale.setScalar(smooth.scale);

      floorShadow.position.x = smooth.x;
      floorShadowMat.opacity = Math.max(0, 1 - u * 0.85);

      let maxAppProgress = 0;
      apps.forEach(({ group, rimMat, spec, index, startX, startY, startZ }) => {
        const rawT = clamp01((u - index * 0.042) / 0.46);
        const progress = reducedMotion ? 1 : easeOutBack(rawT, 1.05);
        const settle = smoothstep(rawT);
        if (settle > maxAppProgress) maxAppProgress = settle;

        const targetX = spec.explode.x * spreadXFactor;
        const targetY = spec.explode.y * spreadYFactor;
        const targetZ = spec.explode.z;

        const floatX = reducedMotion ? 0 : Math.sin(time * 1.55 + index * 0.9) * 0.038 * settle;
        const floatY = reducedMotion ? 0 : Math.cos(time * 1.3 + index * 1.1) * 0.042 * settle;

        group.position.set(
          startX + (targetX - startX) * progress + floatX,
          startY + (targetY - startY) * progress + floatY,
          startZ + (targetZ - startZ) * progress,
        );
        group.rotation.set(
          spec.explode.rx * progress,
          spec.explode.ry * progress,
          spec.explode.rz * progress,
        );
        group.scale.setScalar(1 + (spec.explode.scale - 1) * progress);

        rimMat.uniforms["uOpacity"]!.value = 0.46 + settle * 0.54;
      });

      dropletMat.opacity = maxAppProgress * 0.72;
      droplets.forEach((d) => {
        const dt = reducedMotion ? 1 : smoothstep(clamp01((u - 0.1 - d.idx * 0.024) / 0.52));
        const orbit = reducedMotion ? 0 : Math.sin(time * 1.45 + d.idx) * 0.055;
        d.mesh.position.set(
          d.startX + (d.targetX * spreadXFactor - d.startX) * dt + orbit,
          d.startY + (d.targetY * spreadYFactor - d.startY) * dt + orbit * 0.7,
          0.15 + d.targetZ * dt,
        );
        d.mesh.scale.setScalar(d.baseScale * (0.2 + 0.8 * dt));
      });

      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      animationFrame = 0;
      if (disposed || !activeRef.current || document.hidden) {
        running = false;
        return;
      }
      renderFrame(now);
      animationFrame = requestAnimationFrame(tick);
    };

    const syncActive = () => {
      if (disposed) return;
      const shouldRun = activeRef.current && !document.hidden;
      if (!shouldRun) {
        running = false;
        if (animationFrame !== 0) {
          cancelAnimationFrame(animationFrame);
          animationFrame = 0;
        }
        return;
      }
      if (!running) {
        running = true;
        renderFrame(performance.now(), true);
        if (animationFrame === 0) {
          animationFrame = requestAnimationFrame(tick);
        }
      }
    };
    syncActiveRef.current = syncActive;

    const onVisibilityChange = () => {
      syncActive();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Always render at least one initial frame on mount
    renderFrame(performance.now(), true);
    if (activeRef.current && !document.hidden) {
      running = true;
      animationFrame = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      running = false;
      syncActiveRef.current = null;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [motionRef]);

  return (
    <div
      ref={hostRef}
      className="sv-phone-host"
      aria-label="Interactive 3D iPhone with 12 Liquid Glass apps emerging as you scroll"
    />
  );
}
