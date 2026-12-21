import * as THREE from "three";
import type { SigKey } from "@/lib/sigs";

export type CameraSectionConfig = {
  camPath: [number, number, number][];
  tgtPath: [number, number, number][];
  camMarkers: [number, number][];
  tgtMarkers: [number, number][];
  focal: [number, number][];
  pathRangeEnd: number;
  zOffset: number;
  brownian: boolean;
  vignette: number;
};

export const SECTION_CONFIGS: [
  CameraSectionConfig,
  CameraSectionConfig,
  CameraSectionConfig,
  CameraSectionConfig,
] = [
  {
    camPath: [
      [0, -16.1408, 0],
      [0, -7.9607, 0],
    ],
    tgtPath: [
      [0, -9.3537, 0],
      [0, -0.5669, 0],
    ],
    camMarkers: [
      [0, 0],
      [1, 1],
    ],
    tgtMarkers: [
      [0, 0],
      [1, 1],
    ],
    focal: [
      [80, 0],
      [80, 0.0693],
    ],
    pathRangeEnd: 0.6,
    zOffset: 16,
    brownian: false,
    vignette: 0.25,
  },
  {
    camPath: [
      [0, -4.7923, -23.277],
      [0.285, -3.8584, -22.0058],
      [0.8017, -3.729, -20.9838],
      [0.9678, -4.6098, -20.7366],
      [0.9688, -7.3717, -20.7359],
    ],
    tgtPath: [
      [0, -4.7923, -17.8219],
      [0.5203, -4.4738, -17.8219],
      [1.2697, -4.4301, -17.8219],
      [1.6758, -4.8978, -17.8219],
      [1.7095, -5.8607, -17.8219],
      [1.7095, -8.4414, -17.8219],
    ],
    camMarkers: [
      [0, 0],
      [0, 0.596],
      [1, 1],
    ],
    tgtMarkers: [
      [0, 0],
      [0, 0.596],
      [1, 1],
    ],
    focal: [
      [65, -0.0017],
      [80, 1],
    ],
    pathRangeEnd: 0.82,
    zOffset: 9.5,
    brownian: false,
    vignette: 0.2,
  },
  {
    camPath: [
      [0, 41.3504, -25],
      [0, -12.7566, -25],
    ],
    tgtPath: [
      [0, 50.0032, 0],
      [0, -20.2228, 0],
    ],
    camMarkers: [
      [0, 0],
      [1, 1],
    ],
    tgtMarkers: [
      [0, 0],
      [1, 1],
    ],
    focal: [
      [80, 0],
      [80, 0.0763],
    ],
    pathRangeEnd: 1,
    zOffset: 50,
    brownian: true,
    vignette: 0.45,
  },
  {
    camPath: [
      [0, -6, 55.1432],
      [0, -6, -0.0855],
      [0, -6, -1.8722],
      [-1.2914, -5.9606, -2.3088],
      [-1.7217, -5.921, -1.4372],
      [-1.5363, -5.8354, -0.1971],
      [-0.7147, -5.675, 0.7562],
      [0.1514, -5.5373, 1.1893],
      [2.1304, -5.4238, 1.3347],
      [2.9056, -7.2787, 1.0157],
      [2.9056, -10.0813, 1.0157],
    ],
    tgtPath: [
      [0, -6, 61.9111],
      [0, -6, 56.8927],
      [0, -6, 16.9843],
      [0, -6, 5.7415],
      [0, -6, 0.0024],
    ],
    camMarkers: [
      [0, 0],
      [1, 1],
    ],
    tgtMarkers: [
      [0, -0.0013],
      [1, 0.8048],
      [1, 1],
    ],
    focal: [
      [80, 0],
      [80, 0.0238],
    ],
    pathRangeEnd: 0.99,
    zOffset: 5,
    brownian: true,
    vignette: 0.55,
  },
];

const S2_PATHS: [number, number, number][][] = [
  [
    [3.9386, -4.3706, -20.5378],
    [0.2552, -6.0128, -20.299],
    [-4.2074, -6.1072, -19.7174],
  ],
  [
    [-4.0513, -3.9438, -18.7252],
    [-2.2827, -3.2139, -17.2501],
    [0.4138, -4.7276, -13.6991],
  ],
  [
    [0.8226, -3.8194, -13.3795],
    [3.2274, -3.8977, -15.9616],
    [4.6625, -5.4632, -18.9568],
  ],
];

const S3_PATROLS: [number, number, number][][] = [
  [
    [-62.4246, 34.883, 36.2124],
    [-41.4013, 41.6774, 6.9572],
    [-6.7597, 39.4798, 35.2546],
    [-34.7444, 34.8221, 64.1752],
  ],
  [
    [-2.5218, 45.2605, 90.0159],
    [27.4012, 49.1621, 48.127],
    [76.134, 47.9214, 88.2157],
    [36.516, 47.6197, 129.3197],
  ],
];

type Placement = [number, number, number, number, number, number, number, number];

const S4_HERO_SPOTS: Placement[] = [
  [0.2293, -5.782, 0.121, 0, -0.866, 0, 0.5, 0.1302],
  [-2.4474, -4.9895, -1.0082, 0, -0.866, 0, 0.5, 0.1053],
  [-4.0729, -7.0073, -0.5384, 0, -0.866, 0, 0.5, 0.1165],
  [0.0943, -7.2004, -1.3249, 0, -0.866, 0, 0.5, 0.1216],
  [-2.7921, -6.1997, -2.9492, 0, -0.866, 0, 0.5, 0.1165],
  [-5.4375, -5.3861, -0.6226, 0, -0.866, 0, 0.5, 0.1053],
  [-0.2489, -5.3505, -2.7199, 0, -0.866, 0, 0.5, 0.07],
  [0.9414, -4.1919, -1.9893, 0, -0.866, 0, 0.5, 0.07],
  [-2.8148, -7.8463, -2.4112, 0, -0.866, 0, 0.5, 0.1165],
  [1.0631, -6.0137, -1.8668, 0, -0.866, 0, 0.5, 0.1216],
  [-2.2466, -5.405, 0.8027, 0, -0.866, 0, 0.5, 0.0577],
];

const S4_MID_SPOTS: Placement[] = [
  [0.1138, -5.7676, 12.7738, 0, 0.5, 0, 0.866, 1.9212],
  [1.4285, -4.6984, 12.6585, 0, 0.5, 0, 0.866, 1.9212],
  [-1.0139, -4.7221, 13.216, 0, 0.5, 0, 0.866, 1.9212],
  [-0.6342, -7.1794, 11.3642, 0, 0.5, 0, 0.866, 1.6552],
  [3.4916, -5.6152, 15.1383, 0, 0.5, 0, 0.866, 1.7686],
  [1.7018, -5.2768, 15.1899, 0, 0.5, 0, 0.866, 1.6598],
  [1.6132, -6.4381, 13.9864, 0, 0.5, 0, 0.866, 1.8559],
  [-0.7057, -6.598, 14.9674, 0, 0.5, 0, 0.866, 1.9212],
  [-2.8856, -5.6877, 14.9336, 0, 0.5, 0, 0.866, 1.3729],
  [-3.43, -6.4319, 13.5592, 0, 0.5, 0, 0.866, 1.9212],
  [0.0739, -3.7788, 16.3381, 0, 0.5, 0, 0.866, 1.7491],
  [1.6777, -4.7223, 9.3552, 0, 0.5, 0, 0.866, 1.6867],
  [-4.1761, -4.2918, 11.9982, 0, 0.5, 0, 0.866, 1.9212],
  [-2.3848, -5.2006, 10.2251, 0, 0.5, 0, 0.866, 1.9212],
  [2.9686, -5.0278, 11.6784, 0, 0.5, 0, 0.866, 2.2222],
  [3.0857, -6.671, 12.7267, 0, 0.5, 0, 0.866, 1.8673],
  [0.5983, -7.6241, 10.5265, 0, 0.5, 0, 0.866, 1.8043],
  [-3.5056, -7.1185, 12.4202, 0, 0.5, 0, 0.866, 1.9212],
  [-0.9026, -4.0141, 9.7944, 0, 0.5, 0, 0.866, 1.2101],
  [-1.5319, -7.6983, 8.4687, 0, 0.5, 0, 0.866, 1.9212],
  [1.4491, -7.0915, 11.5896, 0, 0.5, 0, 0.866, 1.0193],
  [4.4543, -4.4849, 13.3211, 0, 0.5, 0, 0.866, 1.236],
  [6.0889, -5.6562, 15.8013, 0, 0.5, 0, 0.866, 1.9212],
  [4.5452, -5.0559, 15.8529, 0, 0.5, 0, 0.866, 1.4639],
  [4.4719, -6.1775, 14.6494, 0, 0.5, 0, 0.866, 2.1843],
  [5.5659, -5.0687, 12.3415, 0, 0.5, 0, 0.866, 1.9212],
  [5.8308, -6.2035, 13.3897, 0, 0.5, 0, 0.866, 1.9212],
  [3.1702, -7.6922, 11.1896, 0, 0.5, 0, 0.866, 2.3304],
  [4.1145, -7.1099, 12.2527, 0, 0.5, 0, 0.866, 1.4928],
  [-0.1559, -2.8256, 12.0241, 0, 0.5, 0, 0.866, 1.9778],
  [-2.771, -3.6005, 12.4697, 0, 0.5, 0, 0.866, 1.9212],
  [-0.3495, -2.7697, 8.6877, 0, 0.5, 0, 0.866, 1.9212],
  [-4.1671, -2.9474, 11.3307, 0, 0.5, 0, 0.866, 1.9212],
  [-4.2725, -4.0501, 9.5577, 0, 0.5, 0, 0.866, 1.4424],
  [2.029, -3.4754, 11.061, 0, 0.5, 0, 0.866, 1.9212],
  [-1.9834, -3.3317, 9.1262, 0, 0.5, 0, 0.866, 1.9212],
  [1.0502, -3.0854, 14.2267, 0, 0.5, 0, 0.866, 1.9212],
  [6.4394, -3.3154, 15.6416, 0, 0.5, 0, 0.866, 1.9212],
  [4.1768, -2.9055, 16.1204, 0, 0.5, 0, 0.866, 1.9212],
  [5.8729, -3.4915, 12.3384, 0, 0.5, 0, 0.866, 1.9212],
  [1.9681, -1.4229, 14.9813, 0, 0.5, 0, 0.866, 1.9212],
  [-0.9095, -3.543, 13.6395, 0, 0.5, 0, 0.866, 2.1978],
  [7.6325, -3.7812, 14.6616, 0, 0.5, 0, 0.866, 1.9212],
  [4.3715, -3.019, 12.8502, 0, 0.5, 0, 0.866, 1.4155],
  [9.0366, -3.3564, 16.3047, 0, 0.5, 0, 0.866, 1.9212],
  [-5.8058, -5.7817, 14.9336, 0, 0.5, 0, 0.866, 1.9212],
  [-5.9095, -6.9551, 13.559, 0, 0.5, 0, 0.866, 1.5371],
  [-3.8026, -5.448, 8.2707, 0, 0.5, 0, 0.866, 1.9212],
  [-3.7761, -7.9437, 11.44, 0, 0.5, 0, 0.866, 1.6547],
  [-4.8839, -7.1854, 8.9016, 0, 0.5, 0, 0.866, 1.443],
  [0.4452, -8.0283, 8.9016, 0, 0.5, 0, 0.866, 1.9212],
  [3.1838, -7.8373, 8.9016, 0, 0.5, 0, 0.866, 1.9212],
  [3.8984, -2.813, 11.061, 0, 0.5, 0, 0.866, 1.9212],
  [6.0081, -7.4162, 12.2527, 0, 0.5, 0, 0.866, 1.9212],
  [-4.1876, -8.1582, 8.4687, 0, 0.5, 0, 0.866, 1.9212],
  [-6.6309, -6.2076, 10.9143, 0, 0.5, 0, 0.866, 1.9212],
];

const S4_NEAR_SPOTS: Placement[] = [
  [0, -5.7859, 24.6423, 0, -0.866, 0, 0.5, 0.2312],
  [-2.2518, -4.9732, 24.6505, 0, -0.866, 0, 0.5, 0.2312],
  [0.8212, -6.878, 22.9805, 0, -0.866, 0, 0.5, 0.2312],
  [-2.2213, -6.8306, 23.4943, 0, -0.866, 0, 0.5, 0.2069],
  [3.6298, -5.9894, 28.446, 0, -0.866, 0, 0.5, 0.2106],
  [1.1569, -4.2863, 28.9657, 0, -0.866, 0, 0.5, 0.316],
  [3.8022, -6.7705, 27.2957, 0, -0.866, 0, 0.5, 0.1524],
  [6.5491, -4.5357, 30.8806, 0, -0.866, 0, 0.5, 0.2067],
  [1.5946, -6.4361, 27.7526, 0, -0.866, 0, 0.5, 0.2312],
  [2.4595, -4.2909, 25.8272, 0, -0.866, 0, 0.5, 0.2312],
  [-2.5749, -6.195, 27.4209, 0, -0.866, 0, 0.5, 0.2312],
  [-4.9109, -5.4137, 28.3336, 0, -0.866, 0, 0.5, 0.1828],
  [-1.3317, -3.9771, 27.0224, 0, -0.866, 0, 0.5, 0.1971],
  [-1.4299, -7.7107, 29.5103, 0, -0.866, 0, 0.5, 0.2016],
  [-4.9688, -6.5413, 27.1204, 0, -0.866, 0, 0.5, 0.2696],
  [-5.171, -4.834, 24.7626, 0, -0.866, 0, 0.5, 0.2312],
  [-1.774, -8.2432, 25.9394, 0, -0.866, 0, 0.5, 0.2312],
  [-4.663, -6.7618, 23.5495, 0, -0.866, 0, 0.5, 0.2312],
  [1.3503, -5.3962, 22.9211, 0, -0.866, 0, 0.5, 0.1732],
  [-2.7071, -7.0425, 20.9801, 0, -0.866, 0, 0.5, 0.1381],
  [-0.0917, -4.2971, 21.3226, 0, -0.866, 0, 0.5, 0.2312],
  [-2.261, -4.2971, 22.2908, 0, -0.866, 0, 0.5, 0.2312],
  [4.0247, -6.1294, 25.0441, 0, -0.866, 0, 0.5, 0.2312],
  [2.059, -7.1834, 21.8016, 0, -0.866, 0, 0.5, 0.1624],
  [1.1007, -3.5457, 25.981, 0, -0.866, 0, 0.5, 0.2312],
  [-4.3559, -5.926, 21.8712, 0, -0.866, 0, 0.5, 0.2312],
  [-2.4112, -5.2812, 30.1083, 0, -0.866, 0, 0.5, 0.1832],
  [2.0823, -5.2812, 31.4068, 0, -0.866, 0, 0.5, 0.2312],
  [4.218, -5.2812, 31.3556, 0, -0.866, 0, 0.5, 0.1867],
  [4.6426, -5.0472, 23.7933, 0, -0.866, 0, 0.5, 0.2312],
  [-0.44, -8.5672, 22.3821, 0, -0.866, 0, 0.5, 0.2312],
  [3.1051, -6.5197, 21.4927, 0, -0.866, 0, 0.5, 0.2312],
  [4.0544, -3.6935, 22.8033, 0, -0.866, 0, 0.5, 0.2312],
  [2.6659, -4.5139, 22.3837, 0, -0.866, 0, 0.5, 0.2312],
  [-3.4825, -8.5197, 22.8959, 0, -0.866, 0, 0.5, 0.2312],
  [2.541, -8.4596, 26.6973, 0, -0.866, 0, 0.5, 0.2312],
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fract = (v: number) => v - Math.floor(v);
const seeded = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/** Cubic-bezier evaluator matching GSAP CustomEase / CSS cubic-bezier. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  return (x: number) => {
    const t0 = clamp(x, 0, 1);
    let t = t0;
    for (let i = 0; i < 6; i++) {
      const mt = 1 - t;
      const cx = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t - t0;
      const dx = 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
      if (Math.abs(dx) < 1e-5) break;
      t = clamp(t - cx / dx, 0, 1);
    }
    const mt = 1 - t;
    return 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t;
  };
}

export const camInOut = cubicBezier(0.1, 0, 0.9, 1);
export const customInOut = cubicBezier(0.32, 0.02, 0, 1);

function sampleMarkerTrack(markers: [number, number][], progress: number) {
  if (markers.length <= 1) return markers[0]?.[0] ?? 0;
  const useEase = markers.length > 2;
  const p = clamp(progress, 0, 1);
  for (let i = 0; i < markers.length - 1; i++) {
    const [v0, t0] = markers[i]!;
    const [v1, t1] = markers[i + 1]!;
    if (p <= t1 || i === markers.length - 2) {
      const span = Math.max(1e-5, t1 - t0);
      const u = clamp((p - t0) / span, 0, 1);
      return v0 + (v1 - v0) * (useEase ? camInOut(u) : u);
    }
  }
  return markers[markers.length - 1]![0];
}

type Part = {
  geo: THREE.BufferGeometry;
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
};

/** Merges transformed primitive geometries into one centered, unit-span BufferGeometry. */
function mergeParts(parts: Part[]) {
  const expanded: THREE.BufferGeometry[] = [];
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const rot = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const eul = new THREE.Euler();

  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    p.geo.dispose();
    pos.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    eul.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    rot.setFromEuler(eul);
    scl.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    mat.compose(pos, rot, scl);
    g.applyMatrix4(mat);
    g.computeVertexNormals();
    expanded.push(g);
  }

  let total = 0;
  for (const g of expanded) total += g.getAttribute("position").count;

  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  let offset = 0;
  for (const g of expanded) {
    const gp = g.getAttribute("position") as THREE.BufferAttribute;
    const gn = g.getAttribute("normal") as THREE.BufferAttribute;
    const gu = g.getAttribute("uv") as THREE.BufferAttribute | undefined;
    positions.set(gp.array as Float32Array, offset * 3);
    normals.set(gn.array as Float32Array, offset * 3);
    if (gu) uvs.set(gu.array as Float32Array, offset * 2);
    offset += gp.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  out.computeBoundingBox();
  const box = out.boundingBox!;
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  out.translate(-center.x, -center.y, -center.z);
  const span = Math.max(size.x, size.y, size.z, 0.001);
  out.scale(1 / span, 1 / span, 1 / span);
  out.computeVertexNormals();
  return out;
}

/** Procedural 3D geometries for each SIG (zero birds anywhere). */
function buildSigGeometries(sigId: SigKey): {
  vortex: THREE.BufferGeometry;
  mid: THREE.BufferGeometry;
  near: THREE.BufferGeometry;
  hero: THREE.BufferGeometry;
} {
  if (sigId === "sig-ai") {
    // Sleek mini AI bot silhouette (head, torso, thruster wings & halo).
    const vortex = mergeParts([
      { geo: new THREE.CylinderGeometry(0.24, 0.16, 0.36, 12), y: -0.06 },
      { geo: new THREE.SphereGeometry(0.23, 12, 10), y: 0.24 },
      { geo: new THREE.BoxGeometry(0.12, 0.09, 0.32), x: 0.17, y: 0.25 }, // visor
      { geo: new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), y: 0.48 }, // antenna
      { geo: new THREE.BoxGeometry(0.14, 0.08, 0.88), x: -0.04, y: 0.06 }, // side hover wings
      { geo: new THREE.TorusGeometry(0.26, 0.035, 6, 14), y: -0.26, rx: Math.PI / 2 }, // thruster ring
    ]);
    // Cute rounded Hover AI Bot with curved visor, twin antennas, waving arms & thruster core.
    const mid = mergeParts([
      { geo: new THREE.CylinderGeometry(0.28, 0.18, 0.48, 12), y: -0.04 }, // torso
      { geo: new THREE.SphereGeometry(0.28, 14, 10), y: 0.36 }, // dome head
      { geo: new THREE.BoxGeometry(0.14, 0.12, 0.38), x: 0.2, y: 0.37 }, // visor band
      { geo: new THREE.CylinderGeometry(0.022, 0.022, 0.22, 6), y: 0.68, z: 0.09 }, // antenna L
      { geo: new THREE.CylinderGeometry(0.022, 0.022, 0.22, 6), y: 0.68, z: -0.09 }, // antenna R
      {
        geo: new THREE.CylinderGeometry(0.08, 0.06, 0.36, 8),
        x: 0.08,
        y: 0.06,
        z: 0.36,
        rz: -0.55,
      }, // raised waving arm
      {
        geo: new THREE.CylinderGeometry(0.08, 0.06, 0.34, 8),
        x: -0.04,
        y: -0.04,
        z: -0.36,
        rz: 0.25,
      }, // left arm
      { geo: new THREE.TorusGeometry(0.22, 0.035, 6, 14), y: -0.34, rx: Math.PI / 2 }, // thruster ring
    ]);
    // Sentinel AI Bot (capsule head, twin ear-sensors, arms & orbit ring).
    const near = mergeParts([
      { geo: new THREE.CylinderGeometry(0.26, 0.16, 0.44, 12), y: -0.05 },
      { geo: new THREE.SphereGeometry(0.26, 12, 10), y: 0.32 },
      { geo: new THREE.BoxGeometry(0.14, 0.1, 0.34), x: 0.19, y: 0.33 },
      { geo: new THREE.CylinderGeometry(0.06, 0.06, 0.68, 8), y: 0.32, rx: Math.PI / 2 }, // ear pods
      { geo: new THREE.TorusGeometry(0.42, 0.035, 8, 18), y: -0.28, rx: Math.PI / 2 },
    ]);
    // Hero Agentic AI Bot facing +X (rounded dome head, visor, antenna orb, waving arm & thruster ring).
    const hero = mergeParts([
      { geo: new THREE.CylinderGeometry(0.32, 0.2, 0.56, 14), y: 0.02 }, // tapered robot torso
      { geo: new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12), x: 0.24, y: 0.08, rz: Math.PI / 2 }, // chest AI core
      { geo: new THREE.SphereGeometry(0.32, 16, 12), y: 0.48 }, // dome head
      { geo: new THREE.BoxGeometry(0.14, 0.14, 0.44), x: 0.22, y: 0.49 }, // visor face
      { geo: new THREE.CylinderGeometry(0.024, 0.024, 0.24, 6), x: -0.02, y: 0.84 }, // antenna stem
      { geo: new THREE.SphereGeometry(0.055, 8, 8), x: -0.02, y: 0.96 }, // antenna beacon
      {
        geo: new THREE.CylinderGeometry(0.08, 0.065, 0.42, 8),
        x: 0.1,
        y: 0.16,
        z: 0.42,
        rz: -0.68,
      }, // waving right arm
      {
        geo: new THREE.CylinderGeometry(0.08, 0.065, 0.4, 8),
        x: -0.06,
        y: -0.04,
        z: -0.42,
        rz: 0.22,
      }, // left arm
      { geo: new THREE.TorusGeometry(0.28, 0.045, 8, 18), y: -0.36, rx: Math.PI / 2 }, // hover thruster halo
    ]);
    return { vortex, mid, near, hero };
  }

  if (sigId === "sig-glitch") {
    // Voxel polyhedral game crystal.
    const vortex = mergeParts([
      { geo: new THREE.IcosahedronGeometry(0.44, 0) },
      { geo: new THREE.BoxGeometry(0.32, 0.32, 0.92) },
    ]);
    // Sculpted 3D Gamepad Controller (grips, body, D-pad, face buttons, sticks).
    const controller = () =>
      mergeParts([
        { geo: new THREE.BoxGeometry(0.18, 0.46, 0.92) },
        { geo: new THREE.CylinderGeometry(0.13, 0.1, 0.52, 10), y: -0.24, z: 0.46, rx: -0.28 },
        { geo: new THREE.CylinderGeometry(0.13, 0.1, 0.52, 10), y: -0.24, z: -0.46, rx: 0.28 },
        { geo: new THREE.BoxGeometry(0.08, 0.18, 0.06), x: 0.1, y: 0.05, z: -0.26 },
        { geo: new THREE.BoxGeometry(0.08, 0.06, 0.18), x: 0.1, y: 0.05, z: -0.26 },
        {
          geo: new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8),
          x: 0.1,
          y: 0.12,
          z: 0.24,
          rz: Math.PI / 2,
        },
        {
          geo: new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8),
          x: 0.1,
          y: -0.02,
          z: 0.24,
          rz: Math.PI / 2,
        },
        {
          geo: new THREE.CylinderGeometry(0.06, 0.06, 0.09, 8),
          x: 0.1,
          y: -0.1,
          z: -0.1,
          rz: Math.PI / 2,
        },
        {
          geo: new THREE.CylinderGeometry(0.06, 0.06, 0.09, 8),
          x: 0.1,
          y: -0.1,
          z: 0.1,
          rz: Math.PI / 2,
        },
      ]);
    const mid = controller();
    // D20 die / retro arcade star token.
    const near = mergeParts([
      { geo: new THREE.IcosahedronGeometry(0.45, 0) },
      { geo: new THREE.TorusGeometry(0.52, 0.035, 6, 16), rx: Math.PI / 3 },
    ]);
    // Hero Arcade Cabinet & Controller Monolith.
    const hero = mergeParts([
      { geo: new THREE.BoxGeometry(0.48, 0.88, 0.62) },
      { geo: new THREE.BoxGeometry(0.28, 0.26, 0.56), x: 0.2, y: 0.04 }, // control deck
      { geo: new THREE.BoxGeometry(0.42, 0.32, 0.52), x: 0.06, y: 0.28, rz: -0.2 }, // CRT screen hood
      { geo: new THREE.BoxGeometry(0.52, 0.16, 0.62), x: 0.04, y: 0.5 }, // marquee
      { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), x: 0.24, y: 0.2, z: -0.14 }, // joystick
    ]);
    return { vortex, mid, near, hero };
  }

  if (sigId === "sig-cyber") {
    // Encrypted hex packet.
    const vortex = mergeParts([
      { geo: new THREE.CylinderGeometry(0.38, 0.38, 0.22, 6), rz: Math.PI / 2 },
      { geo: new THREE.BoxGeometry(0.22, 0.22, 0.92) },
    ]);
    // Security Padlock.
    const padlock = () =>
      mergeParts([
        { geo: new THREE.BoxGeometry(0.28, 0.52, 0.64), y: -0.16 },
        { geo: new THREE.TorusGeometry(0.21, 0.055, 8, 16, Math.PI), y: 0.1, ry: Math.PI / 2 },
        { geo: new THREE.CylinderGeometry(0.08, 0.08, 0.34, 8), y: -0.14, rz: Math.PI / 2 },
      ]);
    const mid = padlock();
    // Hexagonal Firewall Shield.
    const near = mergeParts([
      { geo: new THREE.CylinderGeometry(0.46, 0.38, 0.16, 6), rz: Math.PI / 2 },
      { geo: new THREE.CylinderGeometry(0.28, 0.24, 0.24, 6), x: 0.06, rz: Math.PI / 2 },
    ]);
    // Hero Cyber Lock & Server Rack Construct.
    const hero = mergeParts([
      { geo: new THREE.BoxGeometry(0.36, 0.64, 0.72), y: -0.16 }, // lock body
      { geo: new THREE.TorusGeometry(0.24, 0.065, 10, 20, Math.PI), y: 0.16, ry: Math.PI / 2 }, // shackle
      { geo: new THREE.CylinderGeometry(0.1, 0.1, 0.42, 10), y: -0.14, rz: Math.PI / 2 }, // keyhole cylinder
      { geo: new THREE.CylinderGeometry(0.56, 0.56, 0.06, 6), x: -0.22, rz: Math.PI / 2 }, // rear firewall ring
    ]);
    return { vortex, mid, near, hero };
  }

  // sig-web: Browser Windows, Mobile Frames, Code Brackets
  const vortex = mergeParts([
    { geo: new THREE.BoxGeometry(0.14, 0.64, 0.92) },
    { geo: new THREE.BoxGeometry(0.22, 0.12, 0.88), y: 0.26 },
  ]);
  const browser = () =>
    mergeParts([
      { geo: new THREE.BoxGeometry(0.12, 0.68, 0.96) }, // window frame
      { geo: new THREE.BoxGeometry(0.16, 0.12, 0.92), y: 0.26 }, // top toolbar
      { geo: new THREE.BoxGeometry(0.18, 0.26, 0.56), x: 0.03, y: 0.02, z: -0.12 }, // hero card
      { geo: new THREE.BoxGeometry(0.18, 0.26, 0.24), x: 0.03, y: 0.02, z: 0.3 }, // sidebar card
      { geo: new THREE.BoxGeometry(0.18, 0.14, 0.84), x: 0.03, y: -0.22 }, // bottom grid
    ]);
  const mid = browser();
  // Smartphone App Device Frame.
  const near = mergeParts([
    { geo: new THREE.BoxGeometry(0.1, 0.78, 0.44) },
    { geo: new THREE.BoxGeometry(0.14, 0.56, 0.36), x: 0.02 },
  ]);
  // Hero Browser Window + </> Code Brackets.
  const hero = mergeParts([
    { geo: new THREE.BoxGeometry(0.14, 0.66, 0.98) },
    { geo: new THREE.BoxGeometry(0.18, 0.12, 0.94), x: 0.02, y: 0.25 },
    { geo: new THREE.BoxGeometry(0.2, 0.22, 0.24), x: 0.04, y: 0.02, z: -0.28 },
    { geo: new THREE.BoxGeometry(0.2, 0.22, 0.24), x: 0.04, y: 0.02, z: 0 },
    { geo: new THREE.BoxGeometry(0.2, 0.22, 0.24), x: 0.04, y: 0.02, z: 0.28 },
    { geo: new THREE.BoxGeometry(0.12, 0.34, 0.08), x: 0.14, y: -0.2, rz: 0.28 }, // slash
  ]);
  return { vortex, mid, near, hero };
}

/** Creates neutral graphite & silver procedural textures (zero external URLs). */
function createProceduralTextures(sigId: SigKey) {
  const mkCanvas = (w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return { c, g: c.getContext("2d")! };
  };

  // 1. Overcast silver-graphite cloud sky (bright center)
  const sky = mkCanvas(512, 512);
  const sg = sky.g.createRadialGradient(256, 256, 10, 256, 256, 260);
  sg.addColorStop(0, "#ededf0");
  sg.addColorStop(0.38, "#b7b8be");
  sg.addColorStop(0.75, "#5a585c");
  sg.addColorStop(1, "#201e21");
  sky.g.fillStyle = sg;
  sky.g.fillRect(0, 0, 512, 512);
  const rand = seeded(4021);
  for (let i = 0; i < 240; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      r = 20 + rand() * 70;
    const cg = sky.g.createRadialGradient(x, y, 0, x, y, r);
    const v = Math.round(140 + rand() * 90);
    cg.addColorStop(0, `rgba(${v},${v},${v + 3},0.09)`);
    cg.addColorStop(1, "rgba(0,0,0,0)");
    sky.g.fillStyle = cg;
    sky.g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const skyTex = new THREE.CanvasTexture(sky.c);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.MirroredRepeatWrapping;
  skyTex.wrapT = THREE.MirroredRepeatWrapping;
  skyTex.anisotropy = 4;

  // 2. Central sphere equirectangular surface (craters + SIG circuit/grid traces)
  const sph = mkCanvas(1024, 512);
  sph.g.fillStyle = "#48474b";
  sph.g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 1024,
      y = rand() * 512,
      r = 4 + rand() * 38;
    const v = Math.round(52 + rand() * 115);
    sph.g.fillStyle = `rgba(${v},${v},${v + 2},0.16)`;
    sph.g.beginPath();
    sph.g.arc(x, y, r, 0, Math.PI * 2);
    sph.g.fill();
  }
  sph.g.strokeStyle = "rgba(238,239,242,0.16)";
  sph.g.lineWidth = 1.2;
  for (let y = 32; y < 512; y += 32) {
    sph.g.beginPath();
    sph.g.moveTo(0, y);
    sph.g.lineTo(1024, y);
    sph.g.stroke();
  }
  for (let x = 32; x < 1024; x += 64) {
    sph.g.beginPath();
    sph.g.moveTo(x, 0);
    sph.g.lineTo(x, 512);
    sph.g.stroke();
  }
  const sphereTex = new THREE.CanvasTexture(sph.c);
  sphereTex.colorSpace = THREE.SRGBColorSpace;
  sphereTex.wrapS = THREE.RepeatWrapping;
  sphereTex.anisotropy = 4;

  // 3. Tall dawn/silver horizon matte
  const hr = mkCanvas(512, 1024);
  const hg = hr.g.createLinearGradient(0, 0, 0, 1024);
  hg.addColorStop(0, "#312f33");
  hg.addColorStop(0.45, "#68666b");
  hg.addColorStop(0.68, "#c9c9ce");
  hg.addColorStop(0.78, "#ececef");
  hg.addColorStop(0.84, "#8a898f");
  hg.addColorStop(1, "#2a282c");
  hr.g.fillStyle = hg;
  hr.g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 120; i++) {
    const x = rand() * 512,
      y = 450 + rand() * 350,
      w = 80 + rand() * 180,
      h = 6 + rand() * 24;
    hr.g.fillStyle = `rgba(238,239,242,${0.03 + rand() * 0.07})`;
    hr.g.fillRect(x - w / 2, y, w, h);
  }
  const horizonTex = new THREE.CanvasTexture(hr.c);
  horizonTex.colorSpace = THREE.SRGBColorSpace;
  horizonTex.wrapS = THREE.MirroredRepeatWrapping;
  horizonTex.anisotropy = 4;

  // 4. 2x2 sheet of crisp geometric artifacts on black for crystal sprites + magnifier lens
  const cr = mkCanvas(512, 512);
  cr.g.fillStyle = "#000000";
  cr.g.fillRect(0, 0, 512, 512);
  const drawArtifact = (cx: number, cy: number, q: number) => {
    cr.g.save();
    cr.g.translate(cx, cy);
    if (sigId === "sig-ai") {
      // Glowing holographic AI Bot face/icon instead of snow crystals
      const rad = cr.g.createRadialGradient(0, 0, 8, 0, 0, 108);
      rad.addColorStop(0, "rgba(56,189,248,0.45)");
      rad.addColorStop(0.55, "rgba(59,130,246,0.16)");
      rad.addColorStop(1, "rgba(0,0,0,0)");
      cr.g.fillStyle = rad;
      cr.g.beginPath();
      cr.g.arc(0, 0, 108, 0, Math.PI * 2);
      cr.g.fill();

      // Antenna
      cr.g.strokeStyle = "#e0f2fe";
      cr.g.lineWidth = 4;
      cr.g.beginPath();
      cr.g.moveTo(0, -48);
      cr.g.lineTo(0, -76);
      cr.g.stroke();
      cr.g.fillStyle = "#38bdf8";
      cr.g.beginPath();
      cr.g.arc(0, -82, 8, 0, Math.PI * 2);
      cr.g.fill();

      // Bot head shell
      cr.g.fillStyle = "#f1f5f9";
      cr.g.strokeStyle = "#38bdf8";
      cr.g.lineWidth = 3;
      cr.g.beginPath();
      cr.g.roundRect(-58, -48, 116, 84, 34);
      cr.g.fill();
      cr.g.stroke();

      // Dark visor
      cr.g.fillStyle = "#0f172a";
      cr.g.beginPath();
      cr.g.roundRect(-42, -30, 84, 48, 18);
      cr.g.fill();

      // Expressive glowing cyan eyes per quadrant
      cr.g.fillStyle = "#38bdf8";
      cr.g.strokeStyle = "#38bdf8";
      cr.g.lineWidth = 5;
      if (q === 1) {
        // Happy arc eyes
        cr.g.beginPath();
        cr.g.arc(-18, -2, 10, Math.PI, 0);
        cr.g.stroke();
        cr.g.beginPath();
        cr.g.arc(18, -2, 10, Math.PI, 0);
        cr.g.stroke();
      } else if (q === 2) {
        // Winking eye + glowing iris
        cr.g.beginPath();
        cr.g.arc(-18, -6, 10, 0, Math.PI * 2);
        cr.g.fill();
        cr.g.beginPath();
        cr.g.moveTo(8, -6);
        cr.g.lineTo(28, -6);
        cr.g.stroke();
      } else {
        // Twin glowing bot eyes
        cr.g.beginPath();
        cr.g.arc(-18, -6, 10, 0, Math.PI * 2);
        cr.g.arc(18, -6, 10, 0, Math.PI * 2);
        cr.g.fill();
      }

      // Hover thruster halo
      cr.g.strokeStyle = "rgba(56,189,248,0.85)";
      cr.g.lineWidth = 3;
      cr.g.beginPath();
      cr.g.ellipse(0, 56, 34, 9, 0, 0, Math.PI * 2);
      cr.g.stroke();
      cr.g.restore();
      return;
    }
    cr.g.strokeStyle = "#eeeff2";
    cr.g.fillStyle = "#eeeff2";
    cr.g.lineWidth = 3;
    const rad = cr.g.createRadialGradient(0, 0, 4, 0, 0, 96);
    rad.addColorStop(0, "rgba(238,239,242,0.5)");
    rad.addColorStop(0.4, "rgba(211,213,219,0.14)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    cr.g.fillStyle = rad;
    cr.g.beginPath();
    cr.g.arc(0, 0, 96, 0, Math.PI * 2);
    cr.g.fill();

    const arms = q === 0 ? 6 : q === 1 ? 4 : q === 2 ? 8 : 6;
    for (let i = 0; i < arms; i++) {
      cr.g.save();
      cr.g.rotate((i * Math.PI * 2) / arms);
      cr.g.beginPath();
      cr.g.moveTo(0, 12);
      cr.g.lineTo(0, 82);
      cr.g.stroke();
      cr.g.beginPath();
      cr.g.moveTo(-14, 48);
      cr.g.lineTo(0, 62);
      cr.g.lineTo(14, 48);
      cr.g.stroke();
      cr.g.restore();
    }
    cr.g.beginPath();
    cr.g.arc(0, 0, sigId === "sig-cyber" ? 20 : 14, 0, Math.PI * 2);
    cr.g.stroke();
    cr.g.restore();
  };
  drawArtifact(128, 128, 0);
  drawArtifact(384, 128, 1);
  drawArtifact(128, 384, 2);
  drawArtifact(384, 384, 3);
  const crystalTex = new THREE.CanvasTexture(cr.c);
  crystalTex.colorSpace = THREE.SRGBColorSpace;
  crystalTex.anisotropy = 4;

  // 5. Light graphite metallic surface texture for constructs
  const mt = mkCanvas(256, 256);
  mt.g.fillStyle = "#d5d6dc";
  mt.g.fillRect(0, 0, 256, 256);
  mt.g.strokeStyle = "rgba(40,39,43,0.22)";
  mt.g.lineWidth = 2;
  for (let i = 0; i < 256; i += 32) {
    mt.g.beginPath();
    mt.g.moveTo(i, 0);
    mt.g.lineTo(i, 256);
    mt.g.stroke();
    mt.g.beginPath();
    mt.g.moveTo(0, i);
    mt.g.lineTo(256, i);
    mt.g.stroke();
  }
  const constructTex = new THREE.CanvasTexture(mt.c);
  constructTex.colorSpace = THREE.SRGBColorSpace;
  constructTex.wrapS = THREE.RepeatWrapping;
  constructTex.wrapT = THREE.RepeatWrapping;

  return { skyTex, sphereTex, horizonTex, crystalTex, constructTex };
}

/** Creates additive soft particle Points matching Northline Migration. */
function makeParticles(opts: {
  count: number;
  xRange: [number, number];
  yRange: [number, number];
  zRange: [number, number];
  sizeRange: [number, number];
  opacity: number;
  soft: number;
  fall?: number;
  wrap?: number;
  seed?: number;
}) {
  const rand = seeded(opts.seed ?? 1337);
  const pos = new Float32Array(opts.count * 3);
  const aSize = new Float32Array(opts.count);
  const aRand = new Float32Array(opts.count);
  for (let i = 0; i < opts.count; i++) {
    pos[i * 3] = opts.xRange[0] + rand() * (opts.xRange[1] - opts.xRange[0]);
    pos[i * 3 + 1] = opts.yRange[0] + rand() * (opts.yRange[1] - opts.yRange[0]);
    pos[i * 3 + 2] = opts.zRange[0] + rand() * (opts.zRange[1] - opts.zRange[0]);
    aSize[i] = opts.sizeRange[0] + rand() * (opts.sizeRange[1] - opts.sizeRange[0]);
    aRand[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute("aRand", new THREE.BufferAttribute(aRand, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 1 },
      uOpacity: { value: opts.opacity },
      uSoft: { value: opts.soft },
      uFall: { value: opts.fall ?? 0 },
      uWrap: { value: opts.wrap ?? Math.max(1, opts.yRange[1] - opts.yRange[0]) },
      uMinY: { value: opts.yRange[0] },
      uVPHeight: { value: 900 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aRand;
      uniform float uTime, uSize, uFall, uWrap, uMinY, uVPHeight;
      varying float vRand;
      void main() {
        vRand = aRand;
        vec3 p = position;
        if (uFall > 0.0) {
          float fallDist = uFall * uTime * (0.4 + 0.6 * aRand);
          p.y = uMinY + mod(p.y - uMinY - fallDist, uWrap);
          p.x += sin(uTime * 0.3 + aRand * 6.283185) * 0.25 * uFall;
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, uSize * aSize * (uVPHeight * 0.5) / max(0.2, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity, uSoft;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = 1.0 - smoothstep(1.0 - uSoft, 1.0, d);
        if (a <= 0.005) discard;
        gl_FragColor = vec4(vec3(0.933, 0.937, 0.949), a * uOpacity);
      }
    `,
  });
  return { points: new THREE.Points(geo, mat), geo, mat };
}

/** Instanced mesh basis placement helper. */
const _basisM = new THREE.Matrix4();
const _basisX = new THREE.Vector3();
const _basisY = new THREE.Vector3();
const _basisZ = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

function setBasisInstance(
  mesh: THREE.InstancedMesh,
  i: number,
  pos: THREE.Vector3,
  dir: THREE.Vector3,
  scale: number,
) {
  _basisX.copy(dir).normalize();
  if (Math.abs(_basisX.y) > 0.99) _basisZ.set(0, 0, 1);
  else _basisZ.crossVectors(_basisX, _worldUp).normalize();
  _basisY.crossVectors(_basisZ, _basisX).normalize();
  _basisM.makeBasis(
    _basisX.multiplyScalar(scale),
    _basisY.multiplyScalar(scale),
    _basisZ.multiplyScalar(scale),
  );
  _basisM.setPosition(pos);
  mesh.setMatrixAt(i, _basisM);
}

/** Smooth camera positioning + parallax + Brownian drift. */
export function updateSectionCamera(
  cam: THREE.PerspectiveCamera,
  cfg: CameraSectionConfig,
  camCurve: THREE.CatmullRomCurve3,
  tgtCurve: THREE.CatmullRomCurve3,
  scrollPos: number,
  aspect: number,
  time: number,
  smooth0: { x: number; y: number },
  smooth1: { x: number; y: number },
  isTouch: boolean,
  zTranslate = 0,
) {
  const camPath = scrollPos * cfg.pathRangeEnd;
  const f = sampleMarkerTrack(cfg.focal, camPath);
  cam.fov = (2 * Math.atan(50 / Math.max(aspect, 1) / f) * 180) / Math.PI;
  cam.aspect = aspect;
  cam.updateProjectionMatrix();

  const cp = clamp(sampleMarkerTrack(cfg.camMarkers, camPath), 0, 1);
  const tp = clamp(sampleMarkerTrack(cfg.tgtMarkers, camPath), 0, 1);
  const pos = camCurve.getPointAt(cp);
  const tgt = tgtCurve.getPointAt(tp);
  cam.position.copy(pos);
  cam.lookAt(tgt);
  if (zTranslate !== 0) cam.translateZ(zTranslate);

  if (!isTouch) {
    if (cfg.brownian) {
      const t = time * 0.8;
      cam.translateX(Math.sin(t * 0.29) * 0.082 + Math.sin(t * 0.1) * 0.03);
      cam.translateY(Math.cos(t * 0.23) * 0.082 + Math.sin(t * 0.13) * 0.02);
      cam.rotateX(Math.sin(t * 0.19) * 0.046 * 0.35);
      cam.rotateY(Math.cos(t * 0.15) * 0.046 * 0.35);
    }
    cam.translateZ(-cfg.zOffset);
    cam.rotateX(smooth0.y * 0.024);
    cam.rotateY(-smooth0.x * 0.024);
    cam.rotateZ((smooth0.x - smooth1.x) * -0.05);
    cam.translateZ(cfg.zOffset);
  }
  cam.updateMatrixWorld();
}

export type SceneBundle = {
  render: (
    renderer: THREE.WebGLRenderer,
    width: number,
    height: number,
    dpr: number,
    time: number,
    dt: number,
    scrollPositions: [number, number, number, number],
    transitions: [number, number, number],
    magOrigin: [number, number],
    smooth0: { x: number; y: number },
    smooth1: { x: number; y: number },
    isTouch: boolean,
    introZTranslate: number,
    spinVelocity: { drag: number },
  ) => void;
  splatPointer: (x: number, y: number, dx: number, dy: number) => void;
  resize: (width: number, height: number, dpr: number) => void;
  dispose: () => void;
};

export function createSigSceneBundle(sigId: SigKey, isPhone: boolean): SceneBundle {
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const textures = createProceduralTextures(sigId);
  Object.values(textures).forEach((t) => keep(t));
  const geos = buildSigGeometries(sigId);
  Object.values(geos).forEach((g) => keep(g));

  const camCurves = SECTION_CONFIGS.map(
    (c) =>
      new THREE.CatmullRomCurve3(
        c.camPath.map((p) => new THREE.Vector3(...p)),
        false,
        "centripetal",
      ),
  );
  const tgtCurves = SECTION_CONFIGS.map(
    (c) =>
      new THREE.CatmullRomCurve3(
        c.tgtPath.map((p) => new THREE.Vector3(...p)),
        false,
        "centripetal",
      ),
  );
  const cameras = SECTION_CONFIGS.map(() => new THREE.PerspectiveCamera(40, 1, 0.05, 2200));

  const ACCENT_PALETTE: Record<
    SigKey,
    { primary: string; bright: string; vec: [number, number, number] }
  > = {
    "sig-ai": { primary: "#3b82f6", bright: "#38bdf8", vec: [0.22, 0.74, 0.97] },
    "sig-web": { primary: "#2563eb", bright: "#60a5fa", vec: [0.38, 0.65, 0.98] },
    "sig-cyber": { primary: "#4f86f7", bright: "#fb7185", vec: [0.98, 0.44, 0.52] },
    "sig-glitch": { primary: "#6366f1", bright: "#a78bfa", vec: [0.65, 0.55, 0.98] },
  };
  const pal = ACCENT_PALETTE[sigId];
  const palVecStr = `vec3(${pal.vec[0].toFixed(2)}, ${pal.vec[1].toFixed(2)}, ${pal.vec[2].toFixed(2)})`;

  const makeMat = (opts?: { opacity?: number; emissive?: number }) =>
    keep(
      new THREE.MeshLambertMaterial({
        map: textures.constructTex,
        color: 0xe8ecf8,
        emissive: opts?.emissive ?? 0x162238,
        side: THREE.DoubleSide,
        transparent: (opts?.opacity ?? 1) < 1,
        opacity: opts?.opacity ?? 1,
        fog: true,
      }),
    );

  // ==================== SCENE 1: VORTEX ====================
  const s1 = new THREE.Scene();
  s1.background = new THREE.Color("#131722");
  s1.fog = new THREE.Fog("#334466", 12, 42);
  s1.add(new THREE.HemisphereLight("#eef4ff", pal.primary, 2.4));
  const s1Dir = new THREE.DirectionalLight("#ffffff", 1.35);
  s1Dir.position.set(0.3, 1, 0.2);
  s1.add(s1Dir);
  const s1Rim = new THREE.PointLight(pal.bright, 4, 28);
  s1Rim.position.set(0, -6, 0);
  s1.add(s1Rim);

  const skyDiscMat = keep(
    new THREE.ShaderMaterial({
      fog: false,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uSky: { value: textures.skyTex } },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        uniform float uTime; uniform sampler2D uSky; varying vec2 vUv;
        void main() {
          vec2 c = (vUv - 0.5) / 0.13;
          float r = length(c);
          float a = uTime * 0.01;
          mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
          vec3 sky = texture2D(uSky, (rot * c * 0.42) + 0.5).rgb;
          vec3 col = pow(sky, vec3(1.25)) * 0.78 + ${palVecStr} * smoothstep(0.95, 0.0, r) * 0.22;
          col = mix(col, vec3(0.08, 0.1, 0.16), smoothstep(0.35, 1.25, r) * 0.85);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDisc = new THREE.Mesh(keep(new THREE.PlaneGeometry(90, 90)), skyDiscMat);
  skyDisc.rotation.x = Math.PI / 2;
  skyDisc.position.y = 0;
  skyDisc.renderOrder = -1;
  s1.add(skyDisc);

  const loopPts: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    loopPts.push(new THREE.Vector3(-0.1145 + Math.cos(a) * 4.5, -6.0547, Math.sin(a) * 4.5));
  }
  const vortexCurve = new THREE.CatmullRomCurve3(loopPts, true, "catmullrom", 0.85);
  const VORTEX_SAMPLES = 512;
  const vPosList: THREE.Vector3[] = [];
  const vTanList: THREE.Vector3[] = [];
  for (let i = 0; i < VORTEX_SAMPLES; i++) {
    vPosList.push(vortexCurve.getPointAt(i / VORTEX_SAMPLES));
    vTanList.push(vortexCurve.getTangentAt(i / VORTEX_SAMPLES));
  }
  const s1Count = isPhone ? 320 : 620;
  const s1Mesh = new THREE.InstancedMesh(geos.vortex, makeMat({ emissive: 0x1b2b48 }), s1Count);
  s1Mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  s1Mesh.frustumCulled = false;
  s1.add(s1Mesh);
  const s1Rand = seeded(101);
  const s1Data = Array.from({ length: s1Count }, () => ({
    u0: s1Rand(),
    speed: clamp(s1Rand(), 0.5, 1),
    offN: (s1Rand() - 0.5) * 2,
    offY: (s1Rand() - 0.5) * 6,
    offT: (s1Rand() - 0.5) * 2,
    scale: (0.3 + s1Rand() * 0.7) * 0.78,
  }));
  const s1Snow = makeParticles({
    count: isPhone ? 900 : 1600,
    xRange: [-10, 10],
    yRange: [-16, 0],
    zRange: [-10, 10],
    sizeRange: [0.022, 0.066],
    opacity: 0.352,
    soft: 0.6,
    seed: 102,
  });
  keep(s1Snow.geo);
  keep(s1Snow.mat);
  s1.add(s1Snow.points);

  // ==================== SCENE 2: CORE SPHERE ====================
  const s2 = new THREE.Scene();
  s2.fog = new THREE.FogExp2("#161b29", 0.022);
  s2.add(new THREE.AmbientLight("#dbeafe", 0.35));
  const s2Dir = new THREE.DirectionalLight("#ffffff", 2.4);
  s2Dir.position.set(-2, 3, -6);
  s2.add(s2Dir);
  const s2Rim = new THREE.PointLight(pal.bright, 5, 40);
  s2Rim.position.set(2, -4, -14);
  s2.add(s2Rim);

  const s2DomeMat = keep(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        "varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        varying vec3 vDir;
        void main(){
          vec3 mid = vec3(0.09, 0.11, 0.17);
          vec3 top = mix(vec3(0.16, 0.21, 0.34), ${palVecStr} * 0.36, 0.35);
          vec3 bot = vec3(0.05, 0.06, 0.09);
          vec3 col = vDir.y >= 0.0 ? mix(mid, top, smoothstep(0.0, 0.8, vDir.y)) : mix(mid, bot, smoothstep(0.0, 0.6, -vDir.y));
          col += ${palVecStr} * 0.26 * pow(max(dot(vDir, normalize(vec3(0.0, 0.55, 1.0))), 0.0), 3.0);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const s2Dome = new THREE.Mesh(keep(new THREE.SphereGeometry(900, 32, 24)), s2DomeMat);
  s2.add(s2Dome);

  const s2ShaftMat = keep(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        uniform float uTime; varying vec2 vUv;
        void main(){
          vec2 p = vUv - vec2(0.5, 1.05);
          float a = atan(p.x, -p.y);
          float rays = pow(0.5 + 0.5 * sin(a * 23.0 + uTime * 0.15) * sin(a * 37.0 - uTime * 0.11 + 1.3), 3.0);
          float mask = smoothstep(1.05, 0.1, length(p)) * smoothstep(0.7, 0.0, abs(a));
          gl_FragColor = vec4(mix(vec3(0.75, 0.86, 1.0), ${palVecStr}, 0.55) * rays * mask * 0.14, 1.0);
        }
      `,
    }),
  );
  const s2Shaft = new THREE.Mesh(keep(new THREE.PlaneGeometry(70, 50)), s2ShaftMat);
  s2Shaft.position.set(0, 4, 4);
  s2.add(s2Shaft);

  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, -4.7923, -17.8219);
  coreGroup.quaternion.set(-0.159, 0, 0, 0.9873);
  coreGroup.scale.setScalar(2.834);
  s2.add(coreGroup);

  const coreSphereMat = keep(
    new THREE.MeshStandardMaterial({
      map: textures.sphereTex,
      roughness: 1,
      metalness: 0,
      emissive: new THREE.Color(pal.primary),
      emissiveMap: textures.sphereTex,
      emissiveIntensity: 0.45,
    }),
  );
  const coreSphere = new THREE.Mesh(keep(new THREE.SphereGeometry(0.355, 64, 48)), coreSphereMat);
  coreGroup.add(coreSphere);

  const coreGlowMat = keep(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        varying vec2 vUv;
        void main(){
          float r = length(vUv - 0.5) * 2.0;
          float g = smoothstep(1.0, 0.33, r) * 0.55 + smoothstep(0.5, 0.33, r) * 0.3;
          gl_FragColor = vec4(mix(vec3(0.65, 0.82, 1.0), ${palVecStr}, 0.65) * g * 0.48, 1.0);
        }
      `,
    }),
  );
  const coreGlow = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(2.3 * 2.834, 2.3 * 2.834)),
    coreGlowMat,
  );
  coreGlow.position.copy(coreGroup.position);
  s2.add(coreGlow);

  const s2Curves = S2_PATHS.map(
    (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
  );
  const s2PerShoal = 36;
  const s2Mesh = new THREE.InstancedMesh(geos.mid, makeMat(), s2PerShoal * s2Curves.length);
  s2Mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  s2Mesh.frustumCulled = false;
  s2.add(s2Mesh);
  const s2Rand = seeded(201);
  const s2Durations = s2Curves.map(() => 16 + s2Rand() * 6);
  const s2Units = Array.from({ length: s2PerShoal * s2Curves.length }, (_, idx) => ({
    shoal: Math.floor(idx / s2PerShoal),
    jitter: (s2Rand() - 0.5) * 0.12,
    offN: s2Rand() - 0.5,
    offB: (s2Rand() - 0.5) * 0.7,
    offT: (s2Rand() - 0.5) * 1.2,
    scale: 0.24 + s2Rand() * 0.14,
  }));

  const s2Bokeh = makeParticles({
    count: 100,
    xRange: [-7, 7],
    yRange: [-11, 1],
    zRange: [-26, -12],
    sizeRange: [0.2, 0.6],
    opacity: 0.42,
    soft: 0.85,
    fall: 0.35,
    wrap: 7,
    seed: 202,
  });
  const s2Dust = makeParticles({
    count: 600,
    xRange: [-10, 10],
    yRange: [-12, 3],
    zRange: [-30, -8],
    sizeRange: [0.015, 0.04],
    opacity: 0.35,
    soft: 0.5,
    fall: 0.5,
    seed: 203,
  });
  keep(s2Bokeh.geo);
  keep(s2Bokeh.mat);
  keep(s2Dust.geo);
  keep(s2Dust.mat);
  s2.add(s2Bokeh.points, s2Dust.points);

  // ==================== SCENE 3: REFLECTIVE HORIZON ====================
  const s3 = new THREE.Scene();
  s3.add(new THREE.HemisphereLight("#f2efe9", "#6a6770", 2.2));
  const s3Dir = new THREE.DirectionalLight("#fff5e6", 1.5);
  s3Dir.position.set(0, 0.4, 1);
  s3.add(s3Dir);

  const domeShaderGLSL = `
    uniform sampler2D uDawn;
    uniform float uSun;
    vec3 domeCol(vec3 dir, float sunK) {
      float el = asin(clamp(dir.y, -1.0, 1.0));
      float az = atan(dir.x, dir.z);
      float v = clamp((el - (-0.1047)) / (0.4887 - (-0.1047)), 0.0, 1.0);
      float u = 0.5 + az / 2.3;
      u = abs(fract(u * 0.5) * 2.0 - 1.0);
      u = 0.15 + u * 0.7;
      vec3 img = texture2D(uDawn, vec2(u, mix(0.6, 0.95, v))).rgb;
      vec3 col = mix(img, vec3(0.3, 0.29, 0.31), smoothstep(0.4189, 0.9599, el));
      vec3 sunDir = normalize(vec3(0.0, mix(-0.02, 0.06, uSun), 1.0));
      float s = max(dot(dir, sunDir), 0.0);
      col += vec3(1.0, 0.97, 0.92) * (pow(s, 900.0) * 1.6 * sunK + pow(s, 60.0) * 0.25 + pow(s, 8.0) * 0.1) * mix(0.55, 1.0, uSun);
      return col * mix(0.78, 1.0, uSun);
    }
  `;

  const s3DomeMat = keep(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uDawn: { value: textures.horizonTex }, uSun: { value: 0 } },
      vertexShader:
        "varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `${domeShaderGLSL} varying vec3 vDir; void main(){ gl_FragColor=vec4(domeCol(normalize(vDir),1.0),1.0); }`,
    }),
  );
  const s3Dome = new THREE.Mesh(keep(new THREE.SphereGeometry(1500, 32, 24)), s3DomeMat);
  s3.add(s3Dome);

  const s3IceMat = keep(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uNoise: { value: textures.skyTex },
        uDawn: { value: textures.horizonTex },
        uSun: { value: 0 },
      },
      vertexShader:
        "varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `
        uniform sampler2D uNoise;
        ${domeShaderGLSL}
        varying vec3 vWorld;
        void main(){
          float n1 = texture2D(uNoise, vWorld.xz * 0.004).r;
          float n2 = texture2D(uNoise, vWorld.xz * 0.021 + 0.3).r;
          float n3 = texture2D(uNoise, vWorld.xz * 0.09).r;
          vec3 base = mix(vec3(0.43, 0.43, 0.46), vec3(0.78, 0.78, 0.8), n1 * 0.6 + n2 * 0.4);
          float cracks = smoothstep(0.02, 0.0, abs(n2 - 0.52)) * 0.5 + smoothstep(0.015, 0.0, abs(n3 - 0.5)) * 0.25;
          base = mix(base, vec3(0.93, 0.94, 0.96), cracks);
          vec3 V = normalize(vWorld - cameraPosition);
          float dist = length(vWorld - cameraPosition);
          if (gl_FrontFacing) {
            vec3 rDir = normalize(reflect(V, normalize(vec3((n2 - 0.5) * 0.04, 1.0, (n3 - 0.5) * 0.04))));
            vec3 refl = domeCol(rDir, 0.0);
            float fresnel = 0.25 + 0.75 * pow(1.0 - max(-V.y, 0.0), 5.0);
            vec3 col = mix(base, refl, fresnel * 0.8);
            vec3 fogCol = domeCol(normalize(vec3(V.x, min(V.y, -0.02), V.z)), 0.0);
            col = mix(col, fogCol, smoothstep(250.0, 1400.0, dist));
            gl_FragColor = vec4(col, 1.0);
          } else {
            float up = max(-V.y, 0.0);
            vec3 col = mix(vec3(0.16, 0.155, 0.165), vec3(0.72, 0.72, 0.75) * (0.7 + 0.5 * n2), pow(up, 1.2));
            col = mix(col, vec3(0.93, 0.94, 0.96), cracks * 0.7);
            col = mix(col, vec3(0.12, 0.115, 0.125), smoothstep(10.0, 120.0, dist));
            gl_FragColor = vec4(col, 1.0);
          }
        }
      `,
    }),
  );
  const s3Ice = new THREE.Mesh(keep(new THREE.PlaneGeometry(4000, 4000)), s3IceMat);
  s3Ice.rotation.x = -Math.PI / 2;
  s3.add(s3Ice);

  const s3Box = new THREE.Mesh(
    keep(new THREE.BoxGeometry(600, 300, 600)),
    keep(new THREE.MeshBasicMaterial({ color: "#121113", side: THREE.BackSide })),
  );
  s3Box.position.set(0, -150.5, 0);
  s3.add(s3Box);

  const s3SunMat = keep(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSun: { value: 0 } },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        uniform float uTime, uSun; varying vec2 vUv;
        void main(){
          vec2 p = vUv - 0.5;
          float r = length(p) * 2.0;
          float a = atan(p.y, p.x);
          float rays = pow(0.5 + 0.5 * sin(a * 18.0 + uTime * 0.05) * sin(a * 29.0 - uTime * 0.04 + 2.0), 4.0);
          float g = (smoothstep(1.0, 0.0, r) * rays * 0.35 + smoothstep(0.5, 0.0, r) * 0.15) * mix(0.4, 1.0, uSun);
          gl_FragColor = vec4(vec3(1.0, 0.97, 0.92) * g * 0.8, 1.0);
        }
      `,
    }),
  );
  const s3Sun = new THREE.Mesh(keep(new THREE.PlaneGeometry(430, 430)), s3SunMat);
  s3.add(s3Sun);

  const s3Curves = S3_PATROLS.map(
    (pts) =>
      new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        true,
      ),
  );
  const s3PerFlock = 11;
  const s3Mesh = new THREE.InstancedMesh(geos.mid, makeMat(), s3PerFlock * s3Curves.length);
  s3Mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  s3Mesh.frustumCulled = false;
  s3.add(s3Mesh);

  const s3IcePts = makeParticles({
    count: isPhone ? 1200 : 2200,
    xRange: [-40, 40],
    yRange: [-30, -0.5],
    zRange: [-40, 60],
    sizeRange: [0.02, 0.07],
    opacity: 0.5,
    soft: 0.7,
    seed: 301,
  });
  const s3Snow = makeParticles({
    count: 1400,
    xRange: [-60, 60],
    yRange: [-2, 70],
    zRange: [-40, 80],
    sizeRange: [0.05, 0.14],
    opacity: 0.45,
    soft: 0.6,
    fall: 1.2,
    wrap: 40,
    seed: 302,
  });
  keep(s3IcePts.geo);
  keep(s3IcePts.mat);
  keep(s3Snow.geo);
  keep(s3Snow.mat);
  s3.add(s3IcePts.points, s3Snow.points);

  // ==================== SCENE 4: HERO CONSTRUCT PASS ====================
  const s4 = new THREE.Scene();
  s4.fog = new THREE.Fog("#192033", 6, 60);
  s4.add(new THREE.HemisphereLight("#eef4ff", pal.primary, 2.5));
  const s4Dir = new THREE.DirectionalLight("#ffffff", 1.55);
  s4Dir.position.set(-0.4, 1, -0.6);
  s4.add(s4Dir);
  const s4Rim = new THREE.PointLight(pal.bright, 6, 55);
  s4Rim.position.set(2, -4, 42);
  s4.add(s4Rim);

  const s4DomeMat = keep(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        "varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        varying vec3 vDir;
        void main(){
          vec3 mid = vec3(0.11, 0.14, 0.22);
          vec3 top = mix(vec3(0.22, 0.28, 0.44), ${palVecStr} * 0.45, 0.35);
          vec3 bot = vec3(0.06, 0.08, 0.12);
          vec3 col = vDir.y >= 0.0 ? mix(mid, top, smoothstep(0.0, 0.85, vDir.y)) : mix(mid, bot, smoothstep(0.0, 0.7, -vDir.y));
          col += ${palVecStr} * 0.3 * pow(max(dot(vDir, normalize(vec3(0.2, 0.35, 1.0))), 0.0), 4.0);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const s4Dome = new THREE.Mesh(keep(new THREE.SphereGeometry(850, 32, 24)), s4DomeMat);
  s4.add(s4Dome);

  const s4CloudMat = keep(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uTime: { value: 0 }, uSky: { value: textures.skyTex } },
      vertexShader:
        "varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        uniform float uTime; uniform sampler2D uSky; varying vec3 vDir;
        void main(){
          vec2 uv = vDir.xz / (abs(vDir.y) + 0.35) * 0.35 + 0.5 + vec2(uTime * 0.002, 0.0);
          vec3 col = texture2D(uSky, uv).rgb * 0.62;
          float alpha = smoothstep(-0.05, 0.25, vDir.y) * 0.55 + smoothstep(0.05, -0.35, vDir.y) * 0.25;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }),
  );
  const s4Clouds = new THREE.Mesh(keep(new THREE.SphereGeometry(800, 32, 24)), s4CloudMat);
  s4.add(s4Clouds);

  // Crystal sprites (quadrants of crystalTex)
  const s4Sprites: Array<{ sprite: THREE.Sprite; baseY: number; spin: number; phase: number }> = [];
  const makeCrystalSprite = (q: number, scale: number) => {
    const t = keep(textures.crystalTex.clone());
    t.needsUpdate = true;
    t.repeat.set(0.5, 0.5);
    t.offset.set((q % 2) * 0.5, q < 2 ? 0.5 : 0);
    const sm = keep(
      new THREE.SpriteMaterial({
        map: t,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(sm);
    sp.scale.setScalar(scale);
    s4.add(sp);
    return sp;
  };
  const heroCrystal = makeCrystalSprite(0, 2.6);
  heroCrystal.position.set(0, -6, 39.6839);
  const lensCrystal = makeCrystalSprite(1, 1.9);

  const s4SprRand = seeded(401);
  for (let i = 0; i < 46; i++) {
    const z = 30 + s4SprRand() * 50;
    const ang = s4SprRand() * Math.PI * 2;
    const rad = (0.9 + s4SprRand() * 3.6) * ((z - 22) / 25);
    const y = -6 + Math.sin(ang) * rad * 0.7;
    const sp = makeCrystalSprite(i % 4, 0.2 + s4SprRand() * 0.55);
    sp.position.set(Math.cos(ang) * rad, y, z);
    s4Sprites.push({
      sprite: sp,
      baseY: y,
      spin: (s4SprRand() - 0.5) * 0.3,
      phase: s4SprRand() * Math.PI * 2,
    });
  }

  const s4Motes = makeParticles({
    count: 1400,
    xRange: [-8, 8],
    yRange: [-12, 0],
    zRange: [-6, 62],
    sizeRange: [0.01, 0.035],
    opacity: 0.36,
    soft: 0.65,
    seed: 402,
  });
  keep(s4Motes.geo);
  keep(s4Motes.mat);
  s4.add(s4Motes.points);

  const windRand = seeded(403);
  const windCount = 110;
  const windPos = new Float32Array(windCount * 6);
  for (let i = 0; i < windCount; i++) {
    const x = (windRand() - 0.5) * 18;
    const y = -11 + windRand() * 10;
    const z = -6 + windRand() * 70;
    const len = 1.5 + windRand() * 3.5;
    windPos[i * 6] = x;
    windPos[i * 6 + 1] = y;
    windPos[i * 6 + 2] = z;
    windPos[i * 6 + 3] = x;
    windPos[i * 6 + 4] = y;
    windPos[i * 6 + 5] = z + len;
  }
  const windGeo = keep(new THREE.BufferGeometry());
  windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
  const windMat = keep(
    new THREE.LineBasicMaterial({ color: pal.bright, transparent: true, opacity: 0.16 }),
  );
  const windLines = new THREE.LineSegments(windGeo, windMat);
  s4.add(windLines);

  const s4NearMat = makeMat({ opacity: 0 });
  const s4MidMat = makeMat({ opacity: 0 });
  const s4HeroMat = makeMat({ opacity: 0, emissive: 0x26252c });

  const makeStaticGroup = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    spots: Placement[],
    mult: number,
    extraFlip: boolean,
  ) => {
    const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    s4.add(mesh);
    const items = spots.map((s, idx) => {
      const q = new THREE.Quaternion(s[3], s[4], s[5], s[6]);
      if (extraFlip)
        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize();
      return {
        pos: new THREE.Vector3(s[0], s[1], s[2]),
        q,
        fwd,
        scale: s[7] * mult,
        phase: (idx * 1.37) % 6.283,
      };
    });
    return { mesh, items };
  };

  const s4Near = makeStaticGroup(geos.near, s4NearMat, S4_NEAR_SPOTS, 1.7, true);
  const s4Mid = makeStaticGroup(geos.mid, s4MidMat, S4_MID_SPOTS, 0.33, false);
  const s4Hero = makeStaticGroup(geos.hero, s4HeroMat, S4_HERO_SPOTS, 14, true);

  // Articulated animated AI Bots for SIG AI (replacing generic floating particles)
  const isAi = sigId === "sig-ai";
  type AnimatedAiBot = {
    sceneIdx: number;
    root: THREE.Group;
    head: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    ring: THREE.Mesh;
    core: THREE.Mesh;
    base: THREE.Vector3;
    phase: number;
    orbitRadius: number;
    orbitSpeed: number;
    baseScale: number;
  };
  const aiBots: AnimatedAiBot[] = [];

  if (isAi) {
    s1Snow.points.visible = false;
    s2Bokeh.points.visible = false;
    s2Dust.points.visible = false;
    s3IcePts.points.visible = false;
    s3Snow.points.visible = false;
    s4Motes.points.visible = false;
    windLines.visible = false;

    const botShellMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#eef4ff",
        roughness: 0.32,
        metalness: 0.15,
        emissive: "#16243d",
        emissiveIntensity: 0.35,
      }),
    );
    const botVisorMat = keep(
      new THREE.MeshStandardMaterial({ color: "#0b1120", roughness: 0.2, metalness: 0.4 }),
    );
    const botGlowMat = keep(new THREE.MeshBasicMaterial({ color: "#38bdf8" }));
    const botHaloMat = keep(
      new THREE.MeshBasicMaterial({ color: "#60a5fa", transparent: true, opacity: 0.85 }),
    );

    const botTorsoGeo = keep(new THREE.CylinderGeometry(0.26, 0.16, 0.44, 16));
    const botHeadGeo = keep(new THREE.SphereGeometry(0.28, 18, 14));
    const botVisorGeo = keep(new THREE.BoxGeometry(0.32, 0.16, 0.14));
    const botEyeGeo = keep(new THREE.SphereGeometry(0.038, 10, 10));
    const botAntStemGeo = keep(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8));
    const botAntOrbGeo = keep(new THREE.SphereGeometry(0.048, 10, 10));
    const botArmGeo = keep(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10));
    const botCoreGeo = keep(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16));
    const botRingGeo = keep(new THREE.TorusGeometry(0.24, 0.03, 8, 22));

    const spawnBot = (
      sceneIdx: number,
      targetScene: THREE.Scene,
      x: number,
      y: number,
      z: number,
      scale: number,
      orbitRadius: number,
      orbitSpeed: number,
      phase: number,
    ) => {
      const root = new THREE.Group();
      root.position.set(x, y, z);
      root.scale.setScalar(scale);

      const torso = new THREE.Mesh(botTorsoGeo, botShellMat);
      root.add(torso);

      const core = new THREE.Mesh(botCoreGeo, botGlowMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.05, 0.2);
      root.add(core);

      const head = new THREE.Group();
      head.position.set(0, 0.38, 0);
      const headMesh = new THREE.Mesh(botHeadGeo, botShellMat);
      const visor = new THREE.Mesh(botVisorGeo, botVisorMat);
      visor.position.set(0, 0.01, 0.2);
      const eyeL = new THREE.Mesh(botEyeGeo, botGlowMat);
      eyeL.position.set(-0.08, 0.02, 0.27);
      const eyeR = new THREE.Mesh(botEyeGeo, botGlowMat);
      eyeR.position.set(0.08, 0.02, 0.27);
      const antStem = new THREE.Mesh(botAntStemGeo, botShellMat);
      antStem.position.set(0, 0.32, 0);
      const antOrb = new THREE.Mesh(botAntOrbGeo, botGlowMat);
      antOrb.position.set(0, 0.42, 0);
      head.add(headMesh, visor, eyeL, eyeR, antStem, antOrb);
      root.add(head);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.33, 0.08, 0);
      const lMesh = new THREE.Mesh(botArmGeo, botShellMat);
      lMesh.position.set(0, -0.1, 0);
      leftArm.add(lMesh);
      root.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.33, 0.08, 0);
      const rMesh = new THREE.Mesh(botArmGeo, botShellMat);
      rMesh.position.set(0, 0.1, 0);
      rightArm.add(rMesh);
      root.add(rightArm);

      const ring = new THREE.Mesh(botRingGeo, botHaloMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.32, 0);
      root.add(ring);

      targetScene.add(root);
      aiBots.push({
        sceneIdx,
        root,
        head,
        leftArm,
        rightArm,
        ring,
        core,
        base: new THREE.Vector3(x, y, z),
        phase,
        orbitRadius,
        orbitSpeed,
        baseScale: scale,
      });
    };

    // Scene 1 bots (hovering/waving around vortex funnel)
    const s1Bots: Array<[number, number, number, number, number, number]> = [
      [0.1, -6.2, 2.2, 1.35, 1.8, 0.45],
      [-2.8, -5.0, -1.6, 1.05, 1.4, -0.52],
      [2.6, -4.4, -2.0, 1.15, 1.6, 0.48],
      [-1.8, -8.2, 1.4, 0.95, 1.2, 0.62],
      [2.1, -9.5, -0.8, 1.1, 1.5, -0.4],
      [0.0, -12.4, 0.6, 1.25, 1.3, 0.55],
    ];
    s1Bots.forEach((b, i) => spawnBot(0, s1, b[0], b[1], b[2], b[3], b[4], b[5], i * 1.15));

    // Scene 2 bots (orbiting near the neural core sphere)
    const s2Bots: Array<[number, number, number, number, number, number]> = [
      [-1.9, -4.5, -14.2, 1.15, 1.3, 0.5],
      [2.2, -3.6, -15.5, 1.05, 1.4, -0.45],
      [0.2, -2.1, -13.0, 0.95, 1.1, 0.6],
      [-2.8, -6.2, -16.8, 1.25, 1.6, 0.38],
      [2.7, -5.8, -17.2, 1.15, 1.5, -0.55],
    ];
    s2Bots.forEach((b, i) => spawnBot(1, s2, b[0], b[1], b[2], b[3], b[4], b[5], i * 1.3));

    // Scene 3 bots (gliding & waving above the reflective horizon)
    const s3Bots: Array<[number, number, number, number, number, number]> = [
      [-4.2, 3.6, -24, 1.8, 2.4, 0.35],
      [3.8, 4.4, -18, 1.65, 2.2, -0.42],
      [0.0, 5.2, -10, 1.55, 1.8, 0.48],
      [-5.5, 3.2, 4, 1.7, 2.0, -0.35],
      [5.2, 4.1, 12, 1.75, 2.2, 0.4],
    ];
    s3Bots.forEach((b, i) => spawnBot(2, s3, b[0], b[1], b[2], b[3], b[4], b[5], i * 1.1));

    // Scene 4 bots (hero squad greeting and waving along final flight path)
    const s4Bots: Array<[number, number, number, number, number, number]> = [
      [0.0, -5.8, 40.5, 1.9, 1.1, 0.48],
      [-2.6, -4.6, 36.2, 1.35, 1.3, -0.55],
      [2.8, -4.9, 34.8, 1.45, 1.2, 0.62],
      [-1.8, -7.2, 45.2, 1.25, 1.0, 0.52],
      [2.1, -6.6, 47.4, 1.3, 1.1, -0.45],
      [-3.4, -5.2, 50.8, 1.15, 1.4, 0.38],
      [3.1, -5.4, 52.0, 1.2, 1.3, -0.5],
      [0.2, -4.2, 51.5, 1.1, 0.9, 0.68],
    ];
    s4Bots.forEach((b, i) => spawnBot(3, s4, b[0], b[1], b[2], b[3], b[4], b[5], i * 0.95));
  }

  // ==================== POST-PROCESSING & FLUIDS ====================
  const rtOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  };
  const rtA = keep(new THREE.WebGLRenderTarget(1, 1, rtOpts));
  const rtB = keep(new THREE.WebGLRenderTarget(1, 1, rtOpts));
  const rtComp = keep(new THREE.WebGLRenderTarget(1, 1, rtOpts));

  // Stable-fluids velocity ping-pong + divergence + pressure
  const fluidOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  };
  let velA = keep(new THREE.WebGLRenderTarget(128, 128, fluidOpts));
  let velB = keep(new THREE.WebGLRenderTarget(128, 128, fluidOpts));
  const divRT = keep(new THREE.WebGLRenderTarget(128, 128, fluidOpts));
  let prsA = keep(new THREE.WebGLRenderTarget(128, 128, fluidOpts));
  let prsB = keep(new THREE.WebGLRenderTarget(128, 128, fluidOpts));

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = keep(new THREE.PlaneGeometry(2, 2));
  const quadMesh = new THREE.Mesh(quadGeo);
  postScene.add(quadMesh);

  const splatMat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: null },
        uPoint: { value: new THREE.Vector2() },
        uForce: { value: new THREE.Vector2() },
        uRadius: { value: 0.049 },
        uAspect: { value: 1 },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uTex; uniform vec2 uPoint, uForce; uniform float uRadius, uAspect; varying vec2 vUv;
        void main(){
          vec2 p = vUv - uPoint; p.x *= uAspect;
          float g = exp(-dot(p, p) / max(1e-5, uRadius * uRadius));
          vec2 vel = texture2D(uTex, vUv).xy + uForce * g;
          gl_FragColor = vec4(vel, 0.0, 1.0);
        }
      `,
    }),
  );

  const advectMat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uVel: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uDt: { value: 0.016 },
        uDiss: { value: 0.969 },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uVel; uniform vec2 uTexel; uniform float uDt, uDiss; varying vec2 vUv;
        void main(){
          vec2 coord = clamp(vUv - uDt * texture2D(uVel, vUv).xy * uTexel * 20.0, 0.001, 0.999);
          gl_FragColor = vec4(texture2D(uVel, coord).xy * uDiss, 0.0, 1.0);
        }
      `,
    }),
  );

  const divMat = keep(
    new THREE.ShaderMaterial({
      uniforms: { uVel: { value: null }, uTexel: { value: new THREE.Vector2() } },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uVel; uniform vec2 uTexel; varying vec2 vUv;
        void main(){
          float L = texture2D(uVel, vUv - vec2(uTexel.x, 0.0)).x;
          float R = texture2D(uVel, vUv + vec2(uTexel.x, 0.0)).x;
          float B = texture2D(uVel, vUv - vec2(0.0, uTexel.y)).y;
          float T = texture2D(uVel, vUv + vec2(0.0, uTexel.y)).y;
          gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
        }
      `,
    }),
  );

  const prsMat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uPrs: { value: null },
        uDiv: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uDecay: { value: 0.991 },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uPrs, uDiv; uniform vec2 uTexel; uniform float uDecay; varying vec2 vUv;
        void main(){
          float L = texture2D(uPrs, vUv - vec2(uTexel.x, 0.0)).x;
          float R = texture2D(uPrs, vUv + vec2(uTexel.x, 0.0)).x;
          float B = texture2D(uPrs, vUv - vec2(0.0, uTexel.y)).x;
          float T = texture2D(uPrs, vUv + vec2(0.0, uTexel.y)).x;
          float d = texture2D(uDiv, vUv).x;
          gl_FragColor = vec4((L + R + B + T - d) * 0.25 * uDecay, 0.0, 0.0, 1.0);
        }
      `,
    }),
  );

  const gradMat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uPrs: { value: null },
        uVel: { value: null },
        uTexel: { value: new THREE.Vector2() },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uPrs, uVel; uniform vec2 uTexel; varying vec2 vUv;
        void main(){
          float L = texture2D(uPrs, vUv - vec2(uTexel.x, 0.0)).x;
          float R = texture2D(uPrs, vUv + vec2(uTexel.x, 0.0)).x;
          float B = texture2D(uPrs, vUv - vec2(0.0, uTexel.y)).x;
          float T = texture2D(uPrs, vUv + vec2(0.0, uTexel.y)).x;
          vec2 v = texture2D(uVel, vUv).xy - 0.5 * vec2(R - L, T - B);
          gl_FragColor = vec4(v, 0.0, 1.0);
        }
      `,
    }),
  );

  // Transition 1->2: circle reveal
  const trans12Mat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uFrom: { value: null },
        uTo: { value: null },
        uProgress: { value: 0 },
        uAspect: { value: 1 },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uFrom, uTo; uniform float uProgress, uAspect; varying vec2 vUv;
        void main(){
          vec4 fromCol = texture2D(uFrom, vUv);
          vec4 toCol = texture2D(uTo, vUv);
          vec2 d = vUv - 0.5; d.x *= uAspect;
          float dist = length(d);
          float maxR = length(vec2(0.5, 0.5)) * max(uAspect, 1.0) + 0.4;
          float radius = mix(-0.4, maxR, uProgress);
          float lum = dot(fromCol.rgb, vec3(0.299, 0.587, 0.114));
          float soft = 0.4 - (1.0 - lum) * 0.3;
          float m = 1.0 - smoothstep(radius - soft, radius + soft, dist);
          gl_FragColor = mix(fromCol, toCol, m);
        }
      `,
    }),
  );

  // Transition 2->3: tilted wipe
  const trans23Mat = keep(
    new THREE.ShaderMaterial({
      uniforms: { uFrom: { value: null }, uTo: { value: null }, uProgress: { value: 0 } },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uFrom, uTo; uniform float uProgress; varying vec2 vUv;
        void main(){
          vec4 fromCol = texture2D(uFrom, vUv);
          vec4 toCol = texture2D(uTo, vUv);
          vec2 mirrorUV = vec2(-(1.0 - vUv.x), vUv.y);
          float angle = mix(0.23, 0.0, clamp(uProgress, 0.0, 0.98) / 0.98);
          mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
          vec2 coords = rot * mirrorUV;
          float m = 1.0 - smoothstep(-0.001, 0.001, coords.y - uProgress);
          gl_FragColor = mix(fromCol, toCol, m);
        }
      `,
    }),
  );

  // Transition 3->4: magnifier zoom + pinch + ripple
  const trans34Mat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uFrom: { value: null },
        uTo: { value: null },
        uProgress: { value: 0 },
        uOrigin: { value: new THREE.Vector2(0.25, 0.25) },
        uAspect: { value: 1 },
        uTime: { value: 0 },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uFrom, uTo; uniform float uProgress, uAspect, uTime; uniform vec2 uOrigin; varying vec2 vUv;
        void main(){
          float p = clamp(uProgress, 0.0, 1.0);
          vec2 d = vUv - uOrigin; d.x *= uAspect;
          float dist = length(d);
          float c0 = length((vec2(0.0, 0.0) - uOrigin) * vec2(uAspect, 1.0));
          float c1 = length((vec2(1.0, 0.0) - uOrigin) * vec2(uAspect, 1.0));
          float c2 = length((vec2(0.0, 1.0) - uOrigin) * vec2(uAspect, 1.0));
          float c3 = length((vec2(1.0, 1.0) - uOrigin) * vec2(uAspect, 1.0));
          float farDist = max(max(c0, c1), max(c2, c3)) * max(uAspect, 1.0);
          float r = mix(0.0, farDist, p);
          float mask = smoothstep(r - 0.06, r - 0.03, dist);

          float fromScale = mix(1.0, 0.5, p);
          vec2 fromUv = uOrigin + (vUv - uOrigin) * fromScale;
          vec4 fromCol = texture2D(uFrom, clamp(fromUv, 0.0, 1.0));

          float uDistort = mix(0.6, 0.0, clamp((p - 0.35) / 0.65, 0.0, 1.0));
          float noise = sin(vUv.x * 10.0 + uTime * 1.793) * sin(vUv.y * 10.0 - uTime * 1.793) * 0.217 * uDistort;
          float pinch = pow(clamp(1.0 - dist / max(0.05, r), 0.0, 1.0), 2.0) * (uDistort + noise);
          float zoom = mix(mix(0.62, 1.0, p), 1.0, clamp(dist / max(0.001, r * 0.457), 0.0, 1.0));
          float ripAmp = 0.01 * smoothstep(0.0, 0.2, p) * (1.0 - smoothstep(0.7, 1.0, p));
          float shake = mix(10.0, 0.0, clamp(p / 0.5, 0.0, 1.0));
          vec2 dirN = dist > 1e-4 ? (vUv - uOrigin) / dist : vec2(0.0);
          vec2 ripple = dirN * cos(dist * 20.0 - uTime * 6.0 + shake) * ripAmp;
          vec2 toUv = uOrigin + (vUv - uOrigin) * zoom * (1.0 - pinch * 0.25) + ripple;
          vec4 toCol = texture2D(uTo, clamp(toUv, 0.0, 1.0));

          gl_FragColor = mix(fromCol, toCol, 1.0 - mask);
        }
      `,
    }),
  );

  // Final pass: fluid distortion, chromatic aberration, gamma 1/2.2, vignette, film grain
  const finalMat = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        uScene: { value: null },
        uVel: { value: null },
        uVignette: { value: 0.25 },
        uTime: { value: 0 },
      },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
      fragmentShader: `
        uniform sampler2D uScene, uVel; uniform float uVignette, uTime; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        void main(){
          vec2 vel = texture2D(uVel, vUv).xy;
          float vLen = length(vel);
          vec2 uvOff = vLen > 1e-4 ? -normalize(vel) * min(vLen, 1.0) * 0.02 : vec2(0.0);
          vec2 baseUv = clamp(vUv + uvOff, 0.001, 0.999);
          vec2 d = baseUv - 0.5;
          float d2 = dot(d, d);
          vec3 acc = vec3(0.0), wSum = vec3(0.0);
          for (int k = 0; k < 5; k++) {
            float t = float(k) / 4.0;
            vec2 tapUv = clamp(0.5 + d * (1.0 + (-0.032 * 1.46) * d2 * t), 0.001, 0.999);
            vec3 s = texture2D(uScene, tapUv).rgb;
            vec3 w = vec3(1.0 - t, 1.0 - abs(t - 0.5) * 2.0, t);
            acc += s * w;
            wSum += w;
          }
          vec3 col = acc / max(wSum, vec3(0.001));
          col += min(vLen, 1.0) * 0.035;
          col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
          float vigMask = mix(1.0, smoothstep(0.85, 0.2, length(vUv - 0.5) * 1.15), uVignette);
          col = mix(vec3(0.055, 0.051, 0.059), col, vigMask);
          float g = hash(vUv * 1200.0 + uTime * 37.0);
          vec3 softLight = mix(2.0 * col * g + col * col * (1.0 - 2.0 * g), sqrt(col) * (2.0 * g - 1.0) + 2.0 * col * (1.0 - g), step(0.5, g));
          col = mix(col, softLight, 0.152);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );

  let fluidW = 128,
    fluidH = 128;
  const resize = (width: number, height: number, dpr: number) => {
    const rw = Math.max(2, Math.floor(width * dpr));
    const rh = Math.max(2, Math.floor(height * dpr));
    rtA.setSize(rw, rh);
    rtB.setSize(rw, rh);
    rtComp.setSize(rw, rh);
    if (width >= height) {
      fluidH = 128;
      fluidW = Math.max(64, Math.round((128 * width) / Math.max(1, height)));
    } else {
      fluidW = 128;
      fluidH = Math.max(64, Math.round((128 * height) / Math.max(1, width)));
    }
    velA.setSize(fluidW, fluidH);
    velB.setSize(fluidW, fluidH);
    divRT.setSize(fluidW, fluidH);
    prsA.setSize(fluidW, fluidH);
    prsB.setSize(fluidW, fluidH);
  };

  let pendingSplats: Array<{ x: number; y: number; dx: number; dy: number }> = [];
  const splatPointer = (x: number, y: number, dx: number, dy: number) => {
    pendingSplats.push({ x, y, dx, dy });
  };

  const runPass = (
    renderer: THREE.WebGLRenderer,
    mat: THREE.Material,
    target: THREE.WebGLRenderTarget | null,
  ) => {
    quadMesh.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(postScene, postCam);
  };

  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpBin = new THREE.Vector3();
  const tmpNrm = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const tmpScl = new THREE.Vector3();
  let coreSpin = 0;
  let prevS2CamPath = 0;

  const updateScene = (
    idx: number,
    height: number,
    dpr: number,
    aspect: number,
    time: number,
    dt: number,
    scrollPos: number,
    magOrigin: [number, number],
    smooth0: { x: number; y: number },
    smooth1: { x: number; y: number },
    isTouch: boolean,
    introZTranslate: number,
    spinVelocity: { drag: number },
  ) => {
    const cam = cameras[idx]!;
    const cfg = SECTION_CONFIGS[idx]!;
    const camPath = scrollPos * cfg.pathRangeEnd;

    if (isAi) {
      for (let b = 0; b < aiBots.length; b++) {
        const bot = aiBots[b]!;
        if (bot.sceneIdx !== idx) continue;
        const p = bot.phase;
        const t = time * Math.abs(bot.orbitSpeed);
        const dir = Math.sign(bot.orbitSpeed) || 1;
        bot.root.position.set(
          bot.base.x + Math.sin(t * dir + p) * bot.orbitRadius,
          bot.base.y + Math.sin(time * 2.1 + p) * 0.34,
          bot.base.z + Math.cos(t * dir + p) * (bot.orbitRadius * 0.65),
        );
        bot.root.rotation.y = Math.sin(time * 0.9 + p) * 0.45;
        bot.root.rotation.z = Math.cos(time * 1.5 + p) * 0.1;
        bot.head.rotation.y = Math.sin(time * 1.8 + p) * 0.35;
        bot.head.rotation.z = Math.sin(time * 1.1 + p * 2) * 0.16;
        bot.head.rotation.x = Math.sin(time * 2.4 + p) * 0.12;
        // Friendly waving right arm + balancing left arm
        bot.rightArm.rotation.z = -0.35 + Math.sin(time * 5.2 + p) * 0.42;
        bot.leftArm.rotation.z = 0.25 + Math.sin(time * 2.2 + p) * 0.18;
        bot.ring.rotation.z = time * 3.8 + p;
        const pulse = 1 + Math.sin(time * 3.5 + p) * 0.12;
        bot.core.scale.set(pulse, 1, pulse);
        if (idx === 3) {
          const revScale = clamp((camPath - 0.32) / 0.12, 0, 1);
          bot.root.scale.setScalar(bot.baseScale * revScale);
        }
      }
    }

    if (idx === 0) {
      updateSectionCamera(
        cam,
        cfg,
        camCurves[0]!,
        tgtCurves[0]!,
        scrollPos,
        aspect,
        time,
        smooth0,
        smooth1,
        isTouch,
        introZTranslate,
      );
      skyDiscMat.uniforms["uTime"]!.value = time;
      if (!isAi) {
        s1Snow.mat.uniforms["uTime"]!.value = time;
        s1Snow.mat.uniforms["uVPHeight"]!.value = height * dpr;
      }

      for (let i = 0; i < s1Count; i++) {
        const d = s1Data[i]!;
        const u = fract(d.u0 + time * 0.1 * d.speed);
        const f = u * VORTEX_SAMPLES;
        const i0 = Math.floor(f) % VORTEX_SAMPLES;
        const i1 = (i0 + 1) % VORTEX_SAMPLES;
        const k = f - Math.floor(f);
        tmpPos.lerpVectors(vPosList[i0]!, vPosList[i1]!, k);
        tmpTan.lerpVectors(vTanList[i0]!, vTanList[i1]!, k).normalize();
        tmpNrm.crossVectors(tmpTan, _worldUp).normalize();
        tmpPos.addScaledVector(tmpNrm, d.offN);
        tmpPos.y += d.offY + (isAi ? Math.sin(time * 2.2 + d.u0 * 18) * 0.24 : 0);
        tmpPos.addScaledVector(tmpTan, d.offT);
        setBasisInstance(s1Mesh, i, tmpPos, tmpTan, d.scale);
      }
      s1Mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    if (idx === 1) {
      const zTrans = 2.5 * (1 - clamp(scrollPos / 0.3, 0, 1));
      updateSectionCamera(
        cam,
        cfg,
        camCurves[1]!,
        tgtCurves[1]!,
        scrollPos,
        aspect,
        time,
        smooth0,
        smooth1,
        isTouch,
        zTrans,
      );
      s2Dome.position.copy(cam.position);
      s2ShaftMat.uniforms["uTime"]!.value = time;
      coreGlow.quaternion.copy(cam.quaternion);

      const deltaCamPath = camPath - prevS2CamPath;
      prevS2CamPath = camPath;
      coreSpin +=
        1e-4 * Math.PI * 2 * Math.min(1 + Math.abs(deltaCamPath) * 3000, 13.043) * (dt / 0.016) +
        spinVelocity.drag;
      spinVelocity.drag *= 0.92;
      coreSphere.rotation.y = coreSpin;

      s2Bokeh.mat.uniforms["uTime"]!.value = time;
      s2Bokeh.mat.uniforms["uVPHeight"]!.value = height * dpr;
      s2Dust.mat.uniforms["uTime"]!.value = time;
      s2Dust.mat.uniforms["uVPHeight"]!.value = height * dpr;

      for (let i = 0; i < s2Units.length; i++) {
        const u = s2Units[i]!;
        const curve = s2Curves[u.shoal]!;
        const base = fract(time / s2Durations[u.shoal]! + u.shoal * 0.33);
        const p = clamp(base + u.jitter, 0, 1);
        const fade = smoothstepScale(p);
        curve.getPointAt(p, tmpPos);
        curve.getTangentAt(p, tmpTan);
        tmpNrm.crossVectors(tmpTan, _worldUp).normalize();
        tmpBin.crossVectors(tmpNrm, tmpTan).normalize();
        tmpPos
          .addScaledVector(tmpNrm, u.offN)
          .addScaledVector(tmpBin, u.offB)
          .addScaledVector(tmpTan, u.offT);
        setBasisInstance(s2Mesh, i, tmpPos, tmpTan, u.scale * fade);
      }
      s2Mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    if (idx === 2) {
      updateSectionCamera(
        cam,
        cfg,
        camCurves[2]!,
        tgtCurves[2]!,
        scrollPos,
        aspect,
        time,
        smooth0,
        smooth1,
        isTouch,
      );
      s3Dome.position.copy(cam.position);
      const uSun = clamp(camPath / 0.7, 0, 1);
      const sunK = uSun * uSun * (3 - 2 * uSun);
      s3DomeMat.uniforms["uSun"]!.value = sunK;
      s3IceMat.uniforms["uSun"]!.value = sunK;
      s3SunMat.uniforms["uTime"]!.value = time;
      s3SunMat.uniforms["uSun"]!.value = sunK;

      const sunDir = new THREE.Vector3(0, -0.02 + 0.08 * sunK, 1).normalize();
      s3Sun.position.copy(cam.position).addScaledVector(sunDir, 1400);
      s3Sun.quaternion.copy(cam.quaternion);
      s3Sun.visible = cam.position.y > -0.5;
      s3Snow.points.visible = cam.position.y > -2;

      s3IcePts.mat.uniforms["uVPHeight"]!.value = height * dpr;
      s3Snow.mat.uniforms["uTime"]!.value = time;
      s3Snow.mat.uniforms["uVPHeight"]!.value = height * dpr;

      for (let f = 0; f < s3Curves.length; f++) {
        const curve = s3Curves[f]!;
        const lapTime = f === 0 ? 55 : 70;
        const base = fract(time / lapTime + f * 0.5);
        for (let i = 0; i < s3PerFlock; i++) {
          const rank = Math.ceil(i / 2);
          const side = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
          const u = fract(base - (rank * 1.5) / 160);
          curve.getPointAt(u, tmpPos);
          curve.getTangentAt(u, tmpTan);
          tmpNrm.crossVectors(tmpTan, _worldUp).normalize();
          tmpPos.addScaledVector(tmpNrm, side * rank * 1.6);
          setBasisInstance(s3Mesh, f * s3PerFlock + i, tmpPos, tmpTan, 1.55);
        }
      }
      s3Mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    // Scene 4: Hero Construct Pass
    updateSectionCamera(
      cam,
      cfg,
      camCurves[3]!,
      tgtCurves[3]!,
      scrollPos,
      aspect,
      time,
      smooth0,
      smooth1,
      isTouch,
    );
    s4Dome.position.copy(cam.position);
    s4Clouds.position.copy(cam.position);
    s4CloudMat.uniforms["uTime"]!.value = time;

    const rev = (start: number) => {
      const t = clamp((camPath - start) / 0.08, 0, 1);
      return 0.5 * (1 - Math.cos(Math.PI * t));
    };
    const rPts = rev(0.37);
    const rNear = rev(0.42);
    const rMid = rev(0.62);
    const rHero = rev(0.78);

    if (!isAi) {
      s4Motes.mat.uniforms["uOpacity"]!.value = 0.32 * rPts;
      s4Motes.mat.uniforms["uVPHeight"]!.value = height * dpr;
      windMat.opacity = 0.12 * rPts;
      windLines.position.z = -((time * 0.8) % 8);
    }

    const hh = (9 * 50) / Math.max(aspect, 1) / 80;
    const hw = hh * aspect;
    lensCrystal.position.set(
      -(magOrigin[0] * 2 - 1) * hw,
      -6 + (magOrigin[1] * 2 - 1) * hh,
      55.14 - 9,
    );
    lensCrystal.material.rotation = isAi ? Math.sin(time * 1.4) * 0.18 : time * 0.15;
    heroCrystal.material.rotation = isAi ? Math.sin(time * 1.1) * 0.15 : -time * 0.12;
    for (const sp of s4Sprites) {
      sp.sprite.position.y =
        sp.baseY + Math.sin(time * (isAi ? 1.8 : 0.5) + sp.phase) * (isAi ? 0.32 : 0.12);
      sp.sprite.material.rotation = isAi ? Math.sin(time * 1.6 + sp.phase) * 0.25 : time * sp.spin;
    }

    s4NearMat.opacity = rNear;
    s4NearMat.depthWrite = rNear > 0.98;
    s4MidMat.opacity = rMid;
    s4MidMat.depthWrite = rMid > 0.98;
    s4HeroMat.opacity = rHero;
    s4HeroMat.depthWrite = rHero > 0.98;

    const placeGroup = (
      grp: {
        mesh: THREE.InstancedMesh;
        items: Array<{
          pos: THREE.Vector3;
          q: THREE.Quaternion;
          fwd: THREE.Vector3;
          scale: number;
          phase: number;
        }>;
      },
      glide: number,
    ) => {
      for (let i = 0; i < grp.items.length; i++) {
        const it = grp.items[i]!;
        tmpPos
          .copy(it.pos)
          .addScaledVector(it.fwd, Math.sin(time * (isAi ? 1.1 : 0.35) + it.phase) * glide);
        tmpPos.y += Math.sin(time * (isAi ? 1.9 : 0.6) + it.phase * 2) * glide * (isAi ? 0.9 : 0.4);
        tmpScl.setScalar(it.scale);
        tmpMat.compose(tmpPos, it.q, tmpScl);
        grp.mesh.setMatrixAt(i, tmpMat);
      }
      grp.mesh.instanceMatrix.needsUpdate = true;
    };
    placeGroup(s4Near, isAi ? 0.28 : 0.12);
    placeGroup(s4Mid, isAi ? 0.36 : 0.2);
    placeGroup(s4Hero, isAi ? 0.42 : 0.25);
  };

  const render = (
    renderer: THREE.WebGLRenderer,
    width: number,
    height: number,
    dpr: number,
    time: number,
    dt: number,
    scrollPositions: [number, number, number, number],
    transitions: [number, number, number],
    magOrigin: [number, number],
    smooth0: { x: number; y: number },
    smooth1: { x: number; y: number },
    isTouch: boolean,
    introZTranslate: number,
    spinVelocity: { drag: number },
  ) => {
    const aspect = width / Math.max(1, height);

    // 1. Update fluid velocity field
    const texel = new THREE.Vector2(1 / fluidW, 1 / fluidH);
    for (const s of pendingSplats) {
      splatMat.uniforms["uTex"]!.value = velA.texture;
      splatMat.uniforms["uPoint"]!.value.set(s.x, s.y);
      splatMat.uniforms["uForce"]!.value.set(s.dx, s.dy);
      splatMat.uniforms["uAspect"]!.value = aspect;
      runPass(renderer, splatMat, velB);
      [velA, velB] = [velB, velA];
    }
    pendingSplats = [];

    advectMat.uniforms["uVel"]!.value = velA.texture;
    advectMat.uniforms["uTexel"]!.value.copy(texel);
    advectMat.uniforms["uDt"]!.value = Math.min(0.033, dt);
    runPass(renderer, advectMat, velB);
    [velA, velB] = [velB, velA];

    divMat.uniforms["uVel"]!.value = velA.texture;
    divMat.uniforms["uTexel"]!.value.copy(texel);
    runPass(renderer, divMat, divRT);

    prsMat.uniforms["uDiv"]!.value = divRT.texture;
    prsMat.uniforms["uTexel"]!.value.copy(texel);
    for (let i = 0; i < 6; i++) {
      prsMat.uniforms["uPrs"]!.value = prsA.texture;
      runPass(renderer, prsMat, prsB);
      [prsA, prsB] = [prsB, prsA];
    }

    gradMat.uniforms["uPrs"]!.value = prsA.texture;
    gradMat.uniforms["uVel"]!.value = velA.texture;
    gradMat.uniforms["uTexel"]!.value.copy(texel);
    runPass(renderer, gradMat, velB);
    [velA, velB] = [velB, velA];

    // 2. Render active scene or transition pair
    const scenes = [s1, s2, s3, s4];
    let activeVig = SECTION_CONFIGS[0].vignette;
    let outputTex: THREE.Texture = rtA.texture;

    const activeTransIdx = transitions.findIndex((t) => t > 0 && t < 1);
    if (activeTransIdx >= 0) {
      const fromIdx = activeTransIdx;
      const toIdx = activeTransIdx + 1;
      const tp = transitions[activeTransIdx]!;
      updateScene(
        fromIdx,
        height,
        dpr,
        aspect,
        time,
        dt,
        scrollPositions[fromIdx]!,
        magOrigin,
        smooth0,
        smooth1,
        isTouch,
        introZTranslate,
        spinVelocity,
      );
      updateScene(
        toIdx,
        height,
        dpr,
        aspect,
        time,
        dt,
        scrollPositions[toIdx]!,
        magOrigin,
        smooth0,
        smooth1,
        isTouch,
        introZTranslate,
        spinVelocity,
      );

      renderer.setRenderTarget(rtA);
      renderer.render(scenes[fromIdx]!, cameras[fromIdx]!);
      renderer.setRenderTarget(rtB);
      renderer.render(scenes[toIdx]!, cameras[toIdx]!);

      if (activeTransIdx === 0) {
        trans12Mat.uniforms["uFrom"]!.value = rtA.texture;
        trans12Mat.uniforms["uTo"]!.value = rtB.texture;
        trans12Mat.uniforms["uProgress"]!.value = tp;
        trans12Mat.uniforms["uAspect"]!.value = aspect;
        runPass(renderer, trans12Mat, rtComp);
      } else if (activeTransIdx === 1) {
        trans23Mat.uniforms["uFrom"]!.value = rtA.texture;
        trans23Mat.uniforms["uTo"]!.value = rtB.texture;
        trans23Mat.uniforms["uProgress"]!.value = tp;
        runPass(renderer, trans23Mat, rtComp);
      } else {
        trans34Mat.uniforms["uFrom"]!.value = rtA.texture;
        trans34Mat.uniforms["uTo"]!.value = rtB.texture;
        trans34Mat.uniforms["uProgress"]!.value = tp;
        trans34Mat.uniforms["uOrigin"]!.value.set(magOrigin[0], magOrigin[1]);
        trans34Mat.uniforms["uAspect"]!.value = aspect;
        trans34Mat.uniforms["uTime"]!.value = time;
        runPass(renderer, trans34Mat, rtComp);
      }
      outputTex = rtComp.texture;
      activeVig =
        SECTION_CONFIGS[fromIdx]!.vignette * (1 - tp) + SECTION_CONFIGS[toIdx]!.vignette * tp;
    } else {
      let cur = 0;
      if (transitions[2] >= 1) cur = 3;
      else if (transitions[1] >= 1) cur = 2;
      else if (transitions[0] >= 1) cur = 1;
      updateScene(
        cur,
        height,
        dpr,
        aspect,
        time,
        dt,
        scrollPositions[cur]!,
        magOrigin,
        smooth0,
        smooth1,
        isTouch,
        introZTranslate,
        spinVelocity,
      );
      renderer.setRenderTarget(rtA);
      renderer.render(scenes[cur]!, cameras[cur]!);
      outputTex = rtA.texture;
      activeVig = SECTION_CONFIGS[cur]!.vignette;
    }

    // 3. Final screen pass
    finalMat.uniforms["uScene"]!.value = outputTex;
    finalMat.uniforms["uVel"]!.value = velA.texture;
    finalMat.uniforms["uVignette"]!.value = activeVig;
    finalMat.uniforms["uTime"]!.value = time;
    runPass(renderer, finalMat, null);
  };

  return {
    render,
    splatPointer,
    resize,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function smoothstepScale(p: number) {
  if (p < 0.08) return p / 0.08;
  if (p > 0.92) return (1 - p) / 0.08;
  return 1;
}
