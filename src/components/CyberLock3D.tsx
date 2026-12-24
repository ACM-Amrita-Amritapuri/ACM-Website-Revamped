import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import type { ConsoleMotionState } from "./GlitchConsole3D";

function createRoundedRectShape(width: number, height: number, radius: number) {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Creates a procedural anisotropic brushed-metal texture for bump & roughness. */
function createBrushedMetalMap(horizontal = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);

  let seed = 7331;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 2400; i++) {
    const v = Math.round(96 + rand() * 72);
    const alpha = 0.08 + rand() * 0.14;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    if (horizontal) {
      ctx.fillRect(0, rand() * 512, 512, 0.8 + rand() * 1.4);
    } else {
      ctx.fillRect(rand() * 512, 0, 0.8 + rand() * 1.4, 512);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Creates the rear engraved brushed-steel spec plate texture. */
function createBackPlateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, "#1c2029");
  g.addColorStop(1, "#12151c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "rgba(220, 38, 38, 0.5)";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 440, 440);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "700 32px monospace";
  ctx.textAlign = "center";
  ctx.fillText("ACM CYBER", 256, 218);

  ctx.fillStyle = "#dc2626";
  ctx.font = "600 20px monospace";
  ctx.fillText("SEC // UNIT 02", 256, 262);

  ctx.fillStyle = "rgba(203, 213, 225, 0.45)";
  ctx.font = "500 15px monospace";
  ctx.fillText("HARDENED SHACKLE · GRADE 6", 256, 314);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Builds a procedural studio softbox environment scene for Cycles-like PBR metallic reflections. */
function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#1f2735");

  const tempGeo: THREE.BufferGeometry[] = [];
  const tempMat: THREE.Material[] = [];

  const addPanel = (
    w: number,
    h: number,
    color: string,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
    tempGeo.push(geo);
    tempMat.push(mat);
  };

  addPanel(14, 8, "#ffffff", 3.2, [0, 8, 3], [0, 0, 0]);
  addPanel(4, 12, "#e2e8f0", 3.6, [-8, 1.5, 4], [0, 0, 0]);
  addPanel(3.5, 12, "#f8fafc", 2.9, [8, 2, 3], [0, 0, 0]);
  addPanel(10, 5, "#ef4444", 1.8, [0, -7, -2], [0, 0, 0]);
  addPanel(6, 10, "#cbd5e1", 2.2, [0, 2, -9], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  tempGeo.forEach((g) => g.dispose());
  tempMat.forEach((m) => m.dispose());
  pmrem.dispose();
  return rt;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

/**
 * Renders a compact, studio-lit PBR 3D padlock + machined security key for SIG Cyber.
 * Cursor-activated (tilts/orbits with pointer + drag 360°), and scroll-animated:
 * 1) Key inserts into keyhole -> 2) Key & cylinder turn 90° -> 3) Shackle pops & unlocks.
 */
export function CyberLock3D({
  motionRef,
  active = true,
}: {
  motionRef: React.MutableRefObject<ConsoleMotionState>;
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
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 100);
    camera.position.set(0, 0.16, 9.2);

    const disposables: Array<{ dispose: () => void }> = [];
    const keep = <T extends { dispose: () => void }>(item: T) => {
      disposables.push(item);
      return item;
    };

    const envRT = keep(createStudioEnvironment(renderer));
    scene.environment = envRT.texture;

    scene.add(new THREE.AmbientLight("#f1f5f9", 0.72));

    const keyLight = new THREE.DirectionalLight("#ffffff", 1.75);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimRed = new THREE.PointLight("#ef4444", 5.5, 14);
    rimRed.position.set(-3.4, -1.4, 2.5);
    scene.add(rimRed);

    const brushH = keep(createBrushedMetalMap(true));
    const brushV = keep(createBrushedMetalMap(false));

    const gunmetalMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#363f52",
        metalness: 0.88,
        roughness: 0.26,
        bumpMap: brushH,
        bumpScale: 0.006,
        roughnessMap: brushH,
        clearcoat: 0.24,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.55,
      }),
    );

    const darkInsetMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#0e1017",
        metalness: 0.72,
        roughness: 0.38,
        bumpMap: brushV,
        bumpScale: 0.004,
        envMapIntensity: 1.1,
      }),
    );

    const chromeSteelMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#dce2eb",
        metalness: 0.96,
        roughness: 0.13,
        bumpMap: brushV,
        bumpScale: 0.0025,
        clearcoat: 0.35,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.65,
      }),
    );

    const crimsonAnodizedMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: "#b91c1c",
        metalness: 0.82,
        roughness: 0.24,
        clearcoat: 0.32,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.4,
      }),
    );

    const voidBlackMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#030407",
        roughness: 0.9,
        metalness: 0.1,
      }),
    );

    const ledMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#ef4444",
        emissive: "#ef4444",
        emissiveIntensity: 1.7,
        roughness: 0.15,
      }),
    );

    const lockGroup = new THREE.Group();
    scene.add(lockGroup);

    const bodyCenterY = -0.58;
    const cylinderY = bodyCenterY - 0.04;

    // 1. Main Machined Chamfered Padlock Body
    const bodyGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(2.1, 2.25, 0.26), {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.11,
        bevelSize: 0.09,
        bevelSegments: 5,
      }),
    );
    bodyGeo.center();
    const bodyMesh = new THREE.Mesh(bodyGeo, gunmetalMat);
    bodyMesh.position.y = bodyCenterY;
    lockGroup.add(bodyMesh);

    // 2. Crimson Anodized Framing Trim
    const trimGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(1.74, 1.88, 0.19), {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 3,
      }),
    );
    trimGeo.center();
    const frontTrim = new THREE.Mesh(trimGeo, crimsonAnodizedMat);
    frontTrim.position.set(0, bodyCenterY, 0.45);
    lockGroup.add(frontTrim);

    // 3. Recessed Brushed Front Faceplate
    const plateGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(1.62, 1.76, 0.16), {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      }),
    );
    plateGeo.center();
    const frontPlate = new THREE.Mesh(plateGeo, darkInsetMat);
    frontPlate.position.set(0, bodyCenterY, 0.47);
    lockGroup.add(frontPlate);

    // 4. Side Grip Ribbing
    const ribGeo = keep(new THREE.BoxGeometry(2.34, 0.065, 0.46));
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(ribGeo, darkInsetMat);
      rib.position.set(0, bodyCenterY + i * 0.18, 0);
      lockGroup.add(rib);
    }

    // 5. Four Corner Hex Bolts
    const boltHeadGeo = keep(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 18));
    const boltSocketGeo = keep(new THREE.CylinderGeometry(0.032, 0.032, 0.034, 6));
    const boltCoords: Array<[number, number]> = [
      [-0.64, 0.7],
      [0.64, 0.7],
      [-0.64, -0.7],
      [0.64, -0.7],
    ];
    boltCoords.forEach(([bx, by]) => {
      const head = new THREE.Mesh(boltHeadGeo, chromeSteelMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(bx, bodyCenterY + by, 0.505);
      const socket = new THREE.Mesh(boltSocketGeo, voidBlackMat);
      socket.rotation.x = Math.PI / 2;
      socket.position.set(bx, bodyCenterY + by, 0.508);
      lockGroup.add(head, socket);
    });

    // 6. Machined Keyhole Escutcheon + Rotating Cylinder Core Group
    const escutcheonPts = [
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.46, 0),
      new THREE.Vector2(0.46, 0.035),
      new THREE.Vector2(0.41, 0.075),
      new THREE.Vector2(0.28, 0.075),
    ];
    const escutcheon = new THREE.Mesh(
      keep(new THREE.LatheGeometry(escutcheonPts, 40)),
      chromeSteelMat,
    );
    escutcheon.rotation.x = Math.PI / 2;
    escutcheon.position.set(0, cylinderY, 0.495);
    lockGroup.add(escutcheon);

    const cylinderCoreGroup = new THREE.Group();
    cylinderCoreGroup.position.set(0, cylinderY, 0.525);
    lockGroup.add(cylinderCoreGroup);

    const corePlug = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 36)),
      gunmetalMat,
    );
    corePlug.rotation.x = Math.PI / 2;
    cylinderCoreGroup.add(corePlug);

    const keyholeShape = new THREE.Shape();
    keyholeShape.absarc(0, 0.075, 0.075, 0.35, Math.PI - 0.35, false);
    keyholeShape.lineTo(-0.042, -0.14);
    keyholeShape.lineTo(0.042, -0.14);
    keyholeShape.closePath();

    const keyholeGeo = keep(
      new THREE.ExtrudeGeometry(keyholeShape, { depth: 0.05, bevelEnabled: false }),
    );
    keyholeGeo.center();
    const keyhole = new THREE.Mesh(keyholeGeo, voidBlackMat);
    keyhole.position.z = 0.02;
    cylinderCoreGroup.add(keyhole);

    // Status Diode above cylinder (transitions red -> emerald when unlocked)
    const ledRing = new THREE.Mesh(
      keep(new THREE.TorusGeometry(0.045, 0.012, 8, 20)),
      chromeSteelMat,
    );
    ledRing.position.set(0, bodyCenterY + 0.56, 0.51);
    const ledDot = new THREE.Mesh(keep(new THREE.SphereGeometry(0.028, 12, 12)), ledMat);
    ledDot.position.set(0, bodyCenterY + 0.56, 0.51);
    lockGroup.add(ledRing, ledDot);

    // 7. Hardened Steel U-Shackle inside a pivot group positioned on the left leg so it pops & swings open
    const shackleX = 0.64;
    const shacklePivot = new THREE.Group();
    shacklePivot.position.set(-shackleX, bodyCenterY + 1.08, 0);
    lockGroup.add(shacklePivot);

    const shackleArchLocalY = 0.88;
    const shacklePts: THREE.Vector3[] = [
      new THREE.Vector3(0, -0.22, 0),
      new THREE.Vector3(0, shackleArchLocalY, 0),
    ];
    const arcSteps = 22;
    for (let i = 1; i < arcSteps; i++) {
      const a = Math.PI - (i / arcSteps) * Math.PI;
      shacklePts.push(
        new THREE.Vector3(
          shackleX + Math.cos(a) * shackleX,
          shackleArchLocalY + Math.sin(a) * shackleX,
          0,
        ),
      );
    }
    shacklePts.push(
      new THREE.Vector3(shackleX * 2, shackleArchLocalY, 0),
      new THREE.Vector3(shackleX * 2, -0.14, 0),
    );
    const shackleCurve = new THREE.CatmullRomCurve3(shacklePts, false, "catmullrom", 0.15);
    const shackleMesh = new THREE.Mesh(
      keep(new THREE.TubeGeometry(shackleCurve, 84, 0.165, 28, false)),
      chromeSteelMat,
    );
    shacklePivot.add(shackleMesh);

    // Machined Shackle Collar Bushings + Crimson O-Ring Seals
    const collarPts = [
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.26, 0),
      new THREE.Vector2(0.26, 0.09),
      new THREE.Vector2(0.22, 0.14),
      new THREE.Vector2(0.16, 0.14),
    ];
    const collarGeo = keep(new THREE.LatheGeometry(collarPts, 32));
    const sealGeo = keep(new THREE.TorusGeometry(0.18, 0.022, 10, 24));
    [-shackleX, shackleX].forEach((sx) => {
      const collar = new THREE.Mesh(collarGeo, chromeSteelMat);
      collar.position.set(sx, bodyCenterY + 1.18, 0);
      const seal = new THREE.Mesh(sealGeo, crimsonAnodizedMat);
      seal.rotation.x = Math.PI / 2;
      seal.position.set(sx, bodyCenterY + 1.32, 0);
      lockGroup.add(collar, seal);
    });

    // 8. Rear Engraved Spec Plate
    const backTex = keep(createBackPlateTexture());
    const backPlateMat = keep(
      new THREE.MeshPhysicalMaterial({
        map: backTex,
        metalness: 0.78,
        roughness: 0.3,
        envMapIntensity: 1.2,
      }),
    );
    const backPlate = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.52, 1.64)), backPlateMat);
    backPlate.rotation.y = Math.PI;
    backPlate.position.set(0, bodyCenterY, -0.475);
    lockGroup.add(backPlate);

    // 9. Machined PBR Security Key (aligned with keyhole along +Z, slides in & turns 90°)
    const keyGroup = new THREE.Group();
    keyGroup.position.set(0, cylinderY, 1.55);
    lockGroup.add(keyGroup);

    // Key Blade with milled teeth profile (in Y-Z plane, pointing along -Z into the keyhole)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.055);
    bladeShape.lineTo(0, 0.068);
    bladeShape.lineTo(0.22, 0.068);
    bladeShape.lineTo(0.28, 0.032);
    bladeShape.lineTo(0.36, 0.068);
    bladeShape.lineTo(0.45, 0.028);
    bladeShape.lineTo(0.55, 0.068);
    bladeShape.lineTo(0.68, 0.035);
    bladeShape.lineTo(0.76, -0.02);
    bladeShape.lineTo(0.76, -0.055);
    bladeShape.closePath();

    const bladeGeo = keep(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.042,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0, -0.021);
    const bladeMesh = new THREE.Mesh(bladeGeo, chromeSteelMat);
    // Orient blade so +X of shape points toward -Z (into the keyhole)
    bladeMesh.rotation.y = Math.PI / 2;
    bladeMesh.position.z = 0.06;
    keyGroup.add(bladeMesh);

    // Machined Key Shoulder Collar
    const keyCollar = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 24)),
      chromeSteelMat,
    );
    keyCollar.rotation.x = Math.PI / 2;
    keyCollar.position.z = 0.12;
    keyGroup.add(keyCollar);

    // Chamfered Key Bow (grip head) with cutout hole & crimson inlay
    const bowShape = createRoundedRectShape(0.46, 0.56, 0.12);
    const bowHole = new THREE.Path();
    bowHole.absarc(0, 0.13, 0.065, 0, Math.PI * 2, true);
    bowShape.holes.push(bowHole);

    const bowGeo = keep(
      new THREE.ExtrudeGeometry(bowShape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.018,
        bevelSegments: 3,
      }),
    );
    bowGeo.center();
    const bowMesh = new THREE.Mesh(bowGeo, gunmetalMat);
    // Rotate bow sideways slightly into Y-Z plane so it feels natural to grip & turn
    bowMesh.rotation.y = Math.PI / 2;
    bowMesh.position.z = 0.44;
    keyGroup.add(bowMesh);

    const bowInlay = new THREE.Mesh(
      keep(new THREE.BoxGeometry(0.085, 0.16, 0.2)),
      crimsonAnodizedMat,
    );
    bowInlay.position.set(0, -0.05, 0.44);
    keyGroup.add(bowInlay);

    // Click-and-drag 360° inspection
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const dragOffset = { yaw: 0, pitch: 0 };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      host.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      dragOffset.yaw += (e.clientX - lastX) * 0.012;
      dragOffset.pitch += (e.clientY - lastY) * 0.01;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smooth = { rotX: 0, rotY: -0.34, posX: 0, posY: 0 };
    const lockedColor = new THREE.Color("#ef4444");
    const unlockedColor = new THREE.Color("#22c55e");
    let raf = 0;
    let dead = false;
    let running = false;

    const renderFrame = (now: number, snap = false) => {
      const t = now * 0.001;
      const m = motionRef.current;

      if (!dragging) {
        dragOffset.yaw *= 0.94;
        dragOffset.pitch *= 0.94;
      }

      // Scroll-driven key insert -> 90° turn -> shackle unlock choreography
      const u = clamp01(m.scrollU);
      const insertT = smoothstep(u / 0.42); // 0.00 -> 0.42: key glides into keyhole
      const turnT = smoothstep((u - 0.42) / 0.28); // 0.42 -> 0.70: key + cylinder turn 90°
      const unlockT = smoothstep((u - 0.7) / 0.28); // 0.70 -> 0.98: shackle pops & swings open

      // Key slides along Z from poised front (z=1.52) into keyhole seat (z=0.56)
      const hoverZ = (1 - insertT) * (reduced ? 0 : Math.sin(t * 2.2) * 0.06);
      keyGroup.position.z = 1.52 - insertT * 0.96 + hoverZ;
      keyGroup.rotation.z = -turnT * (Math.PI / 2);
      cylinderCoreGroup.rotation.z = -turnT * (Math.PI / 2);

      // Shackle pops upward and swings open once turned
      shacklePivot.position.y = bodyCenterY + 1.08 + unlockT * 0.48;
      shacklePivot.rotation.y = unlockT * 0.62;

      // LED shifts from crimson locked -> emerald unlocked
      ledMat.color.lerpColors(lockedColor, unlockedColor, unlockT);
      ledMat.emissive.lerpColors(lockedColor, unlockedColor, unlockT);

      // Keep three-quarter studio presentation so key insertion reads clearly, responsive to cursor
      const targetYaw = -0.36 + m.px * 0.62 + dragOffset.yaw;
      const targetPitch = -m.py * 0.36 + 0.08 + dragOffset.pitch;
      const targetPosX = m.px * 0.28;
      const targetPosY = -m.py * 0.18 + (reduced ? 0 : Math.sin(t * 1.5) * 0.035);

      if (snap) {
        smooth.rotY = targetYaw;
        smooth.rotX = targetPitch;
        smooth.posX = targetPosX;
        smooth.posY = targetPosY;
      } else {
        smooth.rotY += (targetYaw - smooth.rotY) * 0.12;
        smooth.rotX += (targetPitch - smooth.rotX) * 0.12;
        smooth.posX += (targetPosX - smooth.posX) * 0.12;
        smooth.posY += (targetPosY - smooth.posY) * 0.12;
      }

      lockGroup.rotation.y = smooth.rotY;
      lockGroup.rotation.x = smooth.rotX;
      lockGroup.rotation.z = -smooth.posX * 0.1;
      lockGroup.position.set(smooth.posX, smooth.posY, 0);
      lockGroup.scale.setScalar(0.84 * m.scale);

      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      raf = 0;
      if (dead || !activeRef.current || document.hidden) {
        running = false;
        return;
      }
      renderFrame(now);
      raf = requestAnimationFrame(tick);
    };

    const syncActive = () => {
      if (dead) return;
      const shouldRun = activeRef.current && !document.hidden;
      if (!shouldRun) {
        running = false;
        if (raf !== 0) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        return;
      }
      if (!running) {
        running = true;
        renderFrame(performance.now(), true);
        if (raf === 0) {
          raf = requestAnimationFrame(tick);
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
      raf = requestAnimationFrame(tick);
    }

    return () => {
      dead = true;
      running = false;
      syncActiveRef.current = null;
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, [motionRef]);

  return (
    <div
      ref={hostRef}
      className="sv-lock-host"
      aria-label="Interactive 3D SIG Cyber lock and key"
    />
  );
}
