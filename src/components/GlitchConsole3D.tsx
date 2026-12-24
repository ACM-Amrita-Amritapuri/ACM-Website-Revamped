import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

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

function createScreenTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, "#12092b");
  grad.addColorStop(0.55, "#2b1268");
  grad.addColorStop(1, "#090617");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = "rgba(167, 139, 250, 0.08)";
  for (let y = 0; y < 320; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = "rgba(167, 139, 250, 0.5)";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 284);

  ctx.fillStyle = "#c4b5fd";
  ctx.font = "600 18px monospace";
  ctx.fillText("ACM GLITCH // CONSOLE 04", 40, 62);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 84px system-ui, sans-serif";
  ctx.fillText("TOP 10", 38, 178);

  ctx.fillStyle = "#ddd6fe";
  ctx.font = "500 22px system-ui, sans-serif";
  ctx.fillText("National Hackathon Finalists", 40, 224);

  ctx.fillStyle = "#7c3aed";
  ctx.fillRect(40, 252, 130, 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 14px monospace";
  ctx.fillText("05 BUILDS", 64, 271);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(184, 252, 160, 28);
  ctx.fillStyle = "#e9d5ff";
  ctx.fillText("UNITY · UNREAL", 200, 271);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export type ConsoleMotionState = {
  px: number;
  py: number;
  scrollU: number;
  scale: number;
};

/**
 * Renders a glossy, beveled 3D handheld gaming console in Three.js for the Glitch SIG hero.
 * Front-facing by default and cursor-activated: tilts, orbits, and shifts with pointer motion
 * (plus click-and-drag 360° inspection).
 */
export function GlitchConsole3D({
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
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.1, 6.4);

    scene.add(new THREE.AmbientLight("#ede9fe", 1.05));

    const keyLight = new THREE.DirectionalLight("#ffffff", 2.3);
    keyLight.position.set(3.5, 4.5, 5);
    scene.add(keyLight);

    const rimViolet = new THREE.PointLight("#a855f7", 7.5, 16);
    rimViolet.position.set(-3.2, 1.8, -2.5);
    scene.add(rimViolet);

    const rimCyan = new THREE.PointLight("#38bdf8", 3.5, 14);
    rimCyan.position.set(3.4, -1.6, 2.2);
    scene.add(rimCyan);

    const disposables: Array<{ dispose: () => void }> = [];
    const keep = <T extends { dispose: () => void }>(item: T) => {
      disposables.push(item);
      return item;
    };

    const consoleGroup = new THREE.Group();
    scene.add(consoleGroup);

    const shellMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#1b1433",
        roughness: 0.34,
        metalness: 0.42,
      }),
    );
    const gripMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#120d24",
        roughness: 0.55,
        metalness: 0.22,
      }),
    );
    const trimMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#7c3aed",
        emissive: "#4c1d95",
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
    const darkGlossMat = keep(
      new THREE.MeshStandardMaterial({
        color: "#090714",
        roughness: 0.16,
        metalness: 0.6,
      }),
    );
    const glowRingMat = keep(
      new THREE.MeshBasicMaterial({
        color: "#a855f7",
      }),
    );

    // 1. Main beveled handheld body
    const bodyGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(3.55, 1.56, 0.34), {
        depth: 0.28,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 4,
      }),
    );
    bodyGeo.center();
    consoleGroup.add(new THREE.Mesh(bodyGeo, shellMat));

    const bandGeo = keep(
      new THREE.ExtrudeGeometry(createRoundedRectShape(3.62, 1.62, 0.36), {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      }),
    );
    bandGeo.center();
    consoleGroup.add(new THREE.Mesh(bandGeo, trimMat));

    // 2. Ergonomic rear grips
    const gripGeo = keep(new THREE.CapsuleGeometry(0.24, 0.92, 6, 14));
    const leftGrip = new THREE.Mesh(gripGeo, gripMat);
    leftGrip.position.set(-1.54, -0.04, -0.14);
    leftGrip.rotation.z = 0.14;
    const rightGrip = new THREE.Mesh(gripGeo, gripMat);
    rightGrip.position.set(1.54, -0.04, -0.14);
    rightGrip.rotation.z = -0.14;
    consoleGroup.add(leftGrip, rightGrip);

    // 3. Glass bezel & glowing OLED screen
    const bezelMesh = new THREE.Mesh(keep(new THREE.BoxGeometry(2.08, 1.28, 0.04)), darkGlossMat);
    bezelMesh.position.set(0, 0, 0.19);
    consoleGroup.add(bezelMesh);

    const screenTex = keep(createScreenTexture());
    const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex }));
    const screenMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.9, 1.14)), screenMat);
    screenMesh.position.set(0, 0, 0.215);
    consoleGroup.add(screenMesh);

    // 4. Dual thumbsticks with glowing violet rings
    const stickBaseGeo = keep(new THREE.TorusGeometry(0.145, 0.018, 8, 24));
    const stickStemGeo = keep(new THREE.CylinderGeometry(0.045, 0.055, 0.11, 14));
    const stickCapGeo = keep(new THREE.CylinderGeometry(0.125, 0.1, 0.045, 18));

    const addStick = (x: number, y: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, 0.2);
      g.add(new THREE.Mesh(stickBaseGeo, glowRingMat));

      const stem = new THREE.Mesh(stickStemGeo, darkGlossMat);
      stem.rotation.x = Math.PI / 2;
      stem.position.z = 0.05;
      g.add(stem);

      const cap = new THREE.Mesh(stickCapGeo, gripMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.z = 0.11;
      g.add(cap);
      consoleGroup.add(g);
    };
    addStick(-1.38, 0.34);
    addStick(1.38, -0.32);

    // 5. Left Cross D-Pad
    const dpadArmGeo = keep(new THREE.BoxGeometry(0.28, 0.095, 0.06));
    const dpadV = new THREE.Mesh(dpadArmGeo, darkGlossMat);
    dpadV.rotation.z = Math.PI / 2;
    dpadV.position.set(-1.38, -0.28, 0.21);
    const dpadH = new THREE.Mesh(dpadArmGeo, darkGlossMat);
    dpadH.position.set(-1.38, -0.28, 0.21);
    consoleGroup.add(dpadV, dpadH);

    // 6. Right ABXY glowing face buttons
    const btnGeo = keep(new THREE.CylinderGeometry(0.062, 0.065, 0.055, 16));
    const btnColors = ["#a855f7", "#38bdf8", "#f472b6", "#c084fc"];
    const btnOffsets: Array<[number, number]> = [
      [0, 0.15],
      [0.15, 0],
      [0, -0.15],
      [-0.15, 0],
    ];
    btnOffsets.forEach(([ox, oy], idx) => {
      const btnColor = btnColors[idx] ?? "#a855f7";
      const bMat = keep(
        new THREE.MeshStandardMaterial({
          color: btnColor,
          emissive: btnColor,
          emissiveIntensity: 0.42,
          roughness: 0.2,
          metalness: 0.3,
        }),
      );
      const btn = new THREE.Mesh(btnGeo, bMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(1.38 + ox, 0.28 + oy, 0.21);
      consoleGroup.add(btn);
    });

    // 7. Top shoulder triggers (L1 / R1) & rear accent badge
    const triggerGeo = keep(new THREE.BoxGeometry(0.68, 0.08, 0.2));
    const lTrigger = new THREE.Mesh(triggerGeo, trimMat);
    lTrigger.position.set(-1.26, 0.84, 0.02);
    lTrigger.rotation.z = 0.08;
    const rTrigger = new THREE.Mesh(triggerGeo, trimMat);
    rTrigger.position.set(1.26, 0.84, 0.02);
    rTrigger.rotation.z = -0.08;
    consoleGroup.add(lTrigger, rTrigger);

    const backBadge = new THREE.Mesh(keep(new THREE.BoxGeometry(1.15, 0.42, 0.03)), trimMat);
    backBadge.position.set(0, 0, -0.21);
    consoleGroup.add(backBadge);

    // Optional drag-to-spin interaction directly on the console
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
    const smooth = { rotX: 0, rotY: 0, posX: 0, posY: 0 };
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

      // Front-facing by default, driven strongly by cursor position & scroll progress
      const targetYaw = m.px * 0.72 + m.scrollU * 0.85 + dragOffset.yaw;
      const targetPitch = -m.py * 0.42 + 0.08 + dragOffset.pitch;
      const targetPosX = m.px * 0.42;
      const targetPosY = -m.py * 0.26 + (reduced ? 0 : Math.sin(t * 1.8) * 0.045);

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

      consoleGroup.rotation.y = smooth.rotY;
      consoleGroup.rotation.x = smooth.rotX;
      consoleGroup.rotation.z = -smooth.posX * 0.14;
      consoleGroup.position.set(smooth.posX, smooth.posY, 0);
      consoleGroup.scale.setScalar(m.scale);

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
      className="sv-console-host"
      aria-label="Interactive 3D Glitch gaming console"
    />
  );
}
