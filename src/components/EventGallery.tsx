import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BufferGeometry, NormalBufferAttributes } from "three";

export type GalleryEvent = {
  title: string;
  type: string;
  year: string;
  date: string;
  format: string;
  audience: string;
  text: string;
  tags: string[];
  href?: string;
  image?: string;
  images?: string[];
  aspect?: number;
  tone?: string;
};
type Rect = { x: number; y: number; w: number; h: number };
type Pose = { th: number; r: number; yaw: number; y: number; pitch: number };
type SceneApi = {
  step: (d: number) => void;
  back: () => void;
  show: (i: number) => void;
  pause: (p: boolean) => void;
};

// Room measurements, in metres (the ring's centre is the origin).
const R = 18,
  RIN = 12.2,
  H = 6.2,
  PW = 1.4,
  PY = 2.35,
  OUT = 36,
  INN = 24,
  STEP = (2 * Math.PI) / OUT;
const TYPE_ASPECT = 567 / 763;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ms = (d: number) => (still() ? 0 : d);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (px: number) => string,
  px: number,
  max: number,
) {
  let s = px;
  ctx.font = font(s);
  while (s > 18 && ctx.measureText(text).width > max) {
    s -= 2;
    ctx.font = font(s);
  }
}

/** A typographic poster for an event that has no picture yet. */
function typePoster(e: GalleryEvent) {
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = Math.round(600 / TYPE_ASPECT);
  const g = c.getContext("2d");
  if (!g) return c;
  g.fillStyle = e.tone ?? "#3A3550";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "rgba(255,249,236,.1)";
  g.beginPath();
  g.arc(470, 250, 230, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(120, 620, 130, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#FFF9EC";
  g.font = '500 20px "DM Mono", monospace';
  g.fillText("ACM AMRITAPURI", 44, 72);
  g.textAlign = "right";
  g.fillText(e.year, 556, 72);
  g.textAlign = "left";
  const words = e.title.toUpperCase().split(" ");
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");
  fitFont(g, longest, (px) => `600 ${px}px "Oswald", "Arial Narrow", sans-serif`, 132, 512);
  const size = parseInt(g.font.match(/(\d+)px/)?.[1] ?? "100", 10);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && g.measureText(`${last} ${w}`).width <= 512)
      lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  lines.forEach((l, i) => g.fillText(l, 44, 600 - (lines.length - 1 - i) * size * 0.98));
  g.font = 'italic 400 30px "Newsreader", Georgia, serif';
  g.fillText(e.type, 44, 672);
  g.globalAlpha = 0.75;
  g.font = '400 19px "DM Mono", monospace';
  g.fillText(e.date.toUpperCase(), 44, 724);
  g.globalAlpha = 1;
  return c;
}

/** Picks the phone or desktop layout and the text scale for the gallery's size. */
function sizeGallery(el: HTMLElement, width: number, height: number) {
  const W = Math.max(1, width),
    Hh = Math.max(1, height),
    portrait = Hh > W,
    small = W < 820 || (portrait && W < 1100) || (!portrait && Hh <= 500);
  el.toggleAttribute("data-small", small);
  el.toggleAttribute("data-low", !portrait && Hh <= 500);
  el.style.setProperty("--u", small ? "1px" : `${Math.min(W / 1440, Hh / 900)}px`);
  el.style.setProperty("--w", small ? "1px" : `${W / 1440}px`);
  el.setAttribute("data-sized", "");
  return { W, Hh, portrait, small };
}

export function EventGallery({ events }: { events: GalleryEvent[] }) {
  const n = events.length;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const imgBox = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLImageElement>(null);
  const flyFrom = useRef<Rect | null>(null);
  const api = useRef<SceneApi | null>(null);
  const openRef = useRef<(i: number, from: Rect | null) => void>(() => {});
  const viewRef = useRef("gallery");
  const [imgs, setImgs] = useState<string[]>(() => events.map((e) => e.image ?? ""));
  const [view, setView] = useState<"gallery" | "page" | "list">("gallery");
  const [webglFailed, setWebglFailed] = useState(false);
  const [cur, setCur] = useState(0);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [seq, setSeq] = useState(0);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const [landed, setLanded] = useState(true);
  const [details, setDetails] = useState(true);

  const openEvent = (i: number, from: Rect | null) => {
    flyFrom.current = from;
    setCur(i);
    setPhotoIdx(0);
    setLanded(false);
    setDetails(false);
    setView("page");
    setSeq((s) => s + 1);
  };
  openRef.current = openEvent;
  const toGallery = (i?: number) => {
    if (webglFailed) {
      setView("list");
      return;
    }
    setView("gallery");
    if (i !== undefined) api.current?.show(i);
  };
  const fromEl = (el: Element | null): Rect | null => {
    const rb = root.current?.getBoundingClientRect();
    if (!el || !rb) return null;
    const b = el.getBoundingClientRect();
    return { x: b.left - rb.left, y: b.top - rb.top, w: b.width, h: b.height };
  };

  useEffect(() => {
    viewRef.current = view;
    api.current?.pause(view !== "gallery");
  }, [view]);

  // Fly the picture from where it was clicked into its place on the event page.
  useLayoutEffect(() => {
    if (view !== "page") return;
    if (pageRef.current) pageRef.current.scrollTop = 0;
    const from = flyFrom.current;
    flyFrom.current = null;
    const t = setTimeout(() => setDetails(true), from ? ms(1000) : 0);
    const fl = flyer.current,
      to = fromEl(imgBox.current);
    if (!from || !fl || !to || still() || typeof fl.animate !== "function") {
      setLanded(true);
      return () => clearTimeout(t);
    }
    Object.assign(fl.style, {
      display: "block",
      left: `${to.x}px`,
      top: `${to.y}px`,
      width: `${to.w}px`,
      height: `${to.h}px`,
    });
    const a = fl.animate(
      [
        {
          transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.w / to.w}, ${from.h / to.h})`,
        },
        { transform: "none" },
      ],
      { duration: 300, easing: "cubic-bezier(.25,.75,.25,1)" },
    );
    a.onfinish = () => {
      fl.style.display = "none";
      setLanded(true);
    };
    return () => {
      clearTimeout(t);
      a.cancel();
      fl.style.display = "none";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);

  // Lay out right away: waiting for the 3D scene made phones jump from the desktop layout.
  useLayoutEffect(() => {
    const el = root.current;
    if (el) sizeGallery(el, el.clientWidth, el.clientHeight);
  }, []);

  // The 3D passage.
  useEffect(() => {
    const el = root.current,
      host = stage.current;
    if (!el || !host) return;
    let dead = false;
    let cleanup = () => {};
    (async () => {
      let createdRenderer: import("three").WebGLRenderer | null = null;
      const disposables: { dispose: () => void }[] = [];
      try {
        const THREE = await import("three");
        const faces = [
          '500 58px "Newsreader"',
          'italic 400 54px "Newsreader"',
          '400 30px "DM Mono"',
          '500 20px "DM Mono"',
          '600 100px "Oswald"',
        ];
        if (document.fonts && typeof document.fonts.load === "function") {
          await Promise.race([
            Promise.all(faces.map((f) => document.fonts.load(f))),
            new Promise((r) => setTimeout(r, 2500)),
          ]).catch(() => {});
        }
        if (dead) return;

        const posters = events.map((e) => (e.image ? null : typePoster(e)));
        setImgs(
          events.map((e, i) => {
            if (e.image) return e.image;
            try {
              return posters[i]?.toDataURL("image/jpeg", 0.9) ?? "";
            } catch {
              return "";
            }
          }),
        );

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        createdRenderer = renderer;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping;
        host.prepend(renderer.domElement);
        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#00233d");
        scene.fog = new THREE.Fog("#00233d", 14, 50);
        const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
        const keep = <T extends { dispose: () => void }>(x: T) => {
          disposables.push(x);
          return x;
        };
        const maxAniso = renderer.capabilities.getMaxAnisotropy();

        const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const g = c.getContext("2d");
          if (g) draw(g);
          const t = keep(new THREE.CanvasTexture(c));
          t.colorSpace = THREE.SRGBColorSpace;
          return t;
        };
        const basic = (o: ConstructorParameters<typeof THREE.MeshBasicMaterial>[0]) =>
          keep(new THREE.MeshBasicMaterial(o));
        const add = (
          geo: BufferGeometry<NormalBufferAttributes>,
          mat: InstanceType<typeof THREE.Material>,
          parent: InstanceType<typeof THREE.Object3D> = scene,
        ) => {
          const m = new THREE.Mesh(keep(geo), mat);
          parent.add(m);
          return m;
        };

        // Clean, even ambient & hemisphere fill plus studio directional highlights for gold frames.
        scene.add(new THREE.AmbientLight("#d8e8f8", 1.25));
        scene.add(new THREE.HemisphereLight("#e4f0fc", "#001424", 0.7));
        const keyLight = new THREE.DirectionalLight("#fff3d1", 1.1);
        keyLight.position.set(8, 12, 6);
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight("#ffe7a3", 0.65);
        fillLight.position.set(-10, 6, -8);
        scene.add(fillLight);

        // Deep Prussian (#00233d) walls with a darker (#001424) glossy floor.
        const outerWallMat = keep(
          new THREE.MeshStandardMaterial({
            color: "#00233d",
            roughness: 0.86,
            metalness: 0.04,
            side: THREE.BackSide,
          }),
        );
        const innerWallMat = keep(
          new THREE.MeshStandardMaterial({
            color: "#00233d",
            roughness: 0.86,
            metalness: 0.04,
          }),
        );
        const floorMat = keep(
          new THREE.MeshStandardMaterial({
            color: "#001424",
            roughness: 0.25,
            metalness: 0.1,
          }),
        );

        add(new THREE.CylinderGeometry(R, R, H, 160, 1, true), outerWallMat).position.y = H / 2;
        add(new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true), innerWallMat).position.y = H / 2;
        add(new THREE.CircleGeometry(R, 160), floorMat).rotation.x = -Math.PI / 2;
        const ceil = add(
          new THREE.CircleGeometry(R, 160),
          basic({ color: "#001b30", side: THREE.BackSide }),
        );
        ceil.rotation.x = -Math.PI / 2;
        ceil.position.y = H;

        // Pictures.
        let pending = 0,
          started = false,
          compiled = false;
        let last = performance.now(),
          raf = 0,
          paused = viewRef.current !== "gallery",
          pausedAt: number | null = paused || document.hidden ? last : null,
          needsRender = true;
        let scheduleFrame: (() => void) | null = null;
        const wake = () => {
          needsRender = true;
          scheduleFrame?.();
        };
        const start = () => {
          if (started || dead || !compiled) return;
          started = true;
          const w = walk(D());
          const now = performance.now();
          glide = {
            from: { ...w, th: w.th + 0.16, r: w.r - 0.35 },
            to: w,
            t0: now,
            dur: ms(1400),
            intro: true,
            then: "walk",
          };
          if (paused || document.hidden) {
            pausedAt = now;
          }
          setReady(true);
          wake();
        };
        const loader = new THREE.TextureLoader();
        const heights = events.map((e) => PW / (e.image ? (e.aspect ?? TYPE_ASPECT) : TYPE_ASPECT));
        const printMats = events.map((e, i) => {
          let t: InstanceType<typeof THREE.Texture>;
          const p = posters[i];
          if (e.image) {
            pending++;
            t = keep(
              loader.load(
                e.image,
                () => {
                  if (--pending === 0) start();
                  wake();
                },
                undefined,
                () => {
                  if (--pending === 0) start();
                  wake();
                },
              ),
            );
          } else t = keep(new THREE.CanvasTexture(p ?? document.createElement("canvas")));
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = maxAniso;
          return basic({ map: t });
        });
        const labelMats = events.map((e) =>
          basic({
            transparent: true,
            depthWrite: false,
            map: canvasTex(800, 320, (g) => {
              g.clearRect(0, 0, 800, 320);
              g.textAlign = "center";
              g.fillStyle = "#f8f5e9";
              g.shadowColor = "rgba(0,0,0,0.75)";
              g.shadowBlur = 10;
              fitFont(g, e.title, (px) => `600 ${px}px "Newsreader", Georgia, serif`, 72, 740);
              g.fillText(e.title, 400, 88);
              g.fillStyle = "#efb64f";
              fitFont(
                g,
                e.type,
                (px) => `italic 400 ${px}px "Newsreader", Georgia, serif`,
                38,
                740,
              );
              g.fillText(e.type, 400, 148);
              g.fillStyle = "rgba(218, 228, 240, 0.72)";
              g.font = '400 22px "DM Mono", monospace';
              g.fillText(`${e.year} · EVENT`, 400, 198);
            }),
          }),
        );
        const frameEnv = canvasTex(512, 256, (g) => {
          const grad = g.createLinearGradient(0, 0, 0, 256);
          grad.addColorStop(0, "#fff8dc");
          grad.addColorStop(0.28, "#ffd452");
          grad.addColorStop(0.5, "#3b2804");
          grad.addColorStop(0.72, "#ffdf73");
          grad.addColorStop(1, "#1e1608");
          g.fillStyle = grad;
          g.fillRect(0, 0, 512, 256);
          g.fillStyle = "rgba(255, 252, 235, 0.9)";
          g.fillRect(40, 28, 120, 42);
          g.fillRect(280, 36, 140, 32);
          g.fillRect(160, 150, 180, 24);
        });
        frameEnv.mapping = THREE.EquirectangularReflectionMapping;
        const frameMat = keep(
          new THREE.MeshPhysicalMaterial({
            color: "#ffcf40",
            roughness: 0.14,
            metalness: 0.88,
            clearcoat: 0.85,
            clearcoatRoughness: 0.1,
            envMap: frameEnv,
            envMapIntensity: 1.75,
            emissive: "#b87a00",
            emissiveIntensity: 0.28,
          }),
        );
        const prints: InstanceType<typeof THREE.Mesh>[] = [];
        const hang = (
          angle: number,
          outer: boolean,
          ei: number,
          photoMat = printMats[ei],
          photoAspect = events[ei]?.aspect ?? TYPE_ASPECT,
        ) => {
          const ph = PW / photoAspect,
            pm = photoMat,
            lm = labelMats[ei];
          if (!pm || !lm) return;
          const grp = new THREE.Group();
          const rad = outer ? R - 0.02 : RIN + 0.02;
          grp.position.set(rad * Math.cos(angle), 0, rad * Math.sin(angle));
          if (outer) grp.lookAt(0, 0, 0);
          else grp.lookAt(grp.position.x * 2, 0, grp.position.z * 2);
          add(new THREE.BoxGeometry(PW + 0.1, ph + 0.1, 0.055), frameMat, grp).position.set(
            0,
            PY,
            0.045,
          );
          const p = add(new THREE.PlaneGeometry(PW, ph), pm, grp);
          p.position.set(0, PY, 0.075);
          p.userData = { ei, angle, outer, ph };
          prints.push(p);
          add(new THREE.PlaneGeometry(1.3, (1.3 * 320) / 800), lm, grp).position.set(
            0,
            PY - ph / 2 - 0.36,
            0.02,
          );

          scene.add(grp);
        };
        for (let s = 0; s < OUT; s++) hang(s * STEP, true, s % n);
        for (let k = 0; k < INN; k++) {
          hang(((k + 0.5) * 2 * Math.PI) / INN, false, (k + 4) % n);
        }
        scene.updateMatrixWorld(true);

        // Camera.
        let W = 1,
          Hh = 1,
          small = false,
          portrait = false;
        const D = () => (small && portrait ? 0.14 + 0.9 * STEP : 0.14);
        const walk = (th: number): Pose =>
          small && portrait
            ? { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
            : { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
        const focusPose = (p: InstanceType<typeof THREE.Mesh>, th: number): Pose => {
          const d = small && portrait ? 4.0 : 3.2,
            y = PY - (small && portrait ? 0.78 : 0.36);
          const a =
            (p.userData["angle"] as number) +
            2 * Math.PI * Math.round((th - (p.userData["angle"] as number)) / (2 * Math.PI));
          return p.userData["outer"]
            ? { th: a, r: R - d, yaw: Math.PI / 2, y, pitch: 0 }
            : { th: a, r: RIN + d, yaw: -Math.PI / 2, y, pitch: 0 };
        };
        let pose = walk(D()),
          target = pose.th;
        let mode: "walk" | "focus" = "walk";
        let focusOn: InstanceType<typeof THREE.Mesh> | null = null;
        let glide: {
          from: Pose;
          to: Pose;
          t0: number;
          dur: number;
          intro?: boolean;
          then: "walk" | "focus";
        } | null = null;
        const apply = () => {
          const { th, r, yaw, y, pitch } = pose;
          camera.position.set(r * Math.cos(th), y, r * Math.sin(th));
          const cy = Math.cos(yaw),
            sy = Math.sin(yaw);
          camera.lookAt(
            camera.position.x + cy * Math.sin(th) + sy * Math.cos(th),
            y + pitch,
            camera.position.z - cy * Math.cos(th) + sy * Math.sin(th),
          );
        };
        const hidePill = () => {
          if (pill.current) pill.current.style.opacity = "0";
        };
        const goFocus = (p: InstanceType<typeof THREE.Mesh>) => {
          focusOn = p;
          mode = "focus";
          const now = performance.now();
          glide = {
            from: { ...pose },
            to: focusPose(p, pose.th),
            t0: now,
            dur: ms(950),
            then: "focus",
          };
          if (paused || document.hidden) {
            pausedAt = now;
          }
          setFocused(true);
          wake();
        };
        const back = () => {
          if (mode !== "focus") return;
          mode = "walk";
          focusOn = null;
          target = pose.th + D();
          const now = performance.now();
          glide = {
            from: { ...pose },
            to: walk(target),
            t0: now,
            dur: ms(950),
            then: "walk",
          };
          if (paused || document.hidden) {
            pausedAt = now;
          }
          setFocused(false);
          hidePill();
          wake();
        };
        const step = (d: number) => {
          if (mode === "focus") return back();
          if (glide) return;
          target = (Math.round((target - D()) / STEP) - d) * STEP + D();
          wake();
        };

        const POSE_EPS = 1e-4;
        const frame = (now: number) => {
          raf = 0;
          if (dead || !compiled || paused || document.hidden) {
            if (pausedAt === null) pausedAt = now;
            return;
          }
          const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
          last = now;
          let moving = false;
          if (glide) {
            const k = glide.dur ? clamp01((now - glide.t0) / glide.dur) : 1;
            const e = (p: number) =>
              glide?.intro ? (k >= 1 ? 1 : 1 - 2 ** (-10 * k)) : 1 - (1 - k) ** p;
            const mix = (a: number, b: number, p: number) => a + (b - a) * e(p);
            const { from: f, to: t } = glide;
            pose = {
              th: mix(f.th, t.th, 4),
              yaw: mix(f.yaw, t.yaw, 2),
              r: mix(f.r, t.r, 3),
              y: mix(f.y, t.y, 3),
              pitch: mix(f.pitch, t.pitch, 3),
            };
            if (k >= 1) {
              if (glide.then === "walk") target = pose.th;
              glide = null;
              if (small && focusOn && pill.current)
                Object.assign(pill.current.style, { opacity: "1", left: "50%", top: "55%" });
            } else {
              moving = true;
            }
          } else if (mode === "walk") {
            const diff = target - pose.th;
            if (still() || Math.abs(diff) <= POSE_EPS) {
              pose = walk(target);
            } else {
              const th = pose.th + diff * (1 - Math.exp(-dt / 0.8));
              pose = walk(th);
              moving = Math.abs(target - th) > POSE_EPS;
            }
          }
          apply();
          renderer.render(scene, camera);
          needsRender = false;
          if (moving || glide !== null || needsRender) {
            raf = requestAnimationFrame(frame);
          }
        };
        scheduleFrame = () => {
          if (dead || paused || document.hidden || raf !== 0) return;
          last = performance.now();
          raf = requestAnimationFrame(frame);
        };
        const syncPauseState = () => {
          if (dead) return;
          if (paused || document.hidden) {
            if (pausedAt === null) pausedAt = performance.now();
            if (raf !== 0) {
              cancelAnimationFrame(raf);
              raf = 0;
            }
            return;
          }
          const now = performance.now();
          if (pausedAt !== null) {
            if (glide) glide.t0 += now - pausedAt;
            pausedAt = null;
          }
          wake();
        };

        // Input.
        const ray = new THREE.Raycaster(),
          ndc = new THREE.Vector2();
        const pick = (ev: PointerEvent) => {
          const b = host.getBoundingClientRect();
          ndc.set(
            ((ev.clientX - b.left) / b.width) * 2 - 1,
            -((ev.clientY - b.top) / b.height) * 2 + 1,
          );
          ray.setFromCamera(ndc, camera);
          return (ray.intersectObjects(prints, false)[0]?.object ?? null) as InstanceType<
            typeof THREE.Mesh
          > | null;
        };
        const screenRect = (p: InstanceType<typeof THREE.Mesh>): Rect => {
          const ph = p.userData["ph"] as number,
            v = new THREE.Vector3();
          let x0 = Infinity,
            y0 = Infinity,
            x1 = -Infinity,
            y1 = -Infinity;
          for (const [sx, sy] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ] as const) {
            v.set((sx * PW) / 2, (sy * ph) / 2, 0)
              .applyMatrix4(p.matrixWorld)
              .project(camera);
            const x = ((v.x + 1) / 2) * W,
              y = ((1 - v.y) / 2) * Hh;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
          return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
        };
        let down: { x: number; y: number; t0: number; moved: boolean } | null = null;
        const onDown = (ev: PointerEvent) => {
          down = { x: ev.clientX, y: ev.clientY, t0: target, moved: false };
        };
        const onMove = (ev: PointerEvent) => {
          if (down) {
            const dx = ev.clientX - down.x,
              dy = ev.clientY - down.y;
            if (!down.moved && Math.hypot(dx, dy) > 6) {
              down.moved = true;
              host.style.cursor = "grabbing";
              if (mode === "focus") {
                back();
                down = null;
                return;
              }
            }
            if (down.moved && !glide) {
              target =
                down.t0 + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * (small ? 0.0042 : 0.0022);
              wake();
            }
            return;
          }
          if (ev.pointerType === "touch") return;
          const hit = pick(ev);
          host.style.cursor = hit ? "pointer" : "grab";
          const el = pill.current;
          if (!el || small) return;
          if (hit && hit === focusOn && !glide) {
            const b = el.parentElement?.getBoundingClientRect();
            Object.assign(el.style, {
              opacity: "1",
              left: `${ev.clientX - (b?.left ?? 0)}px`,
              top: `${ev.clientY - (b?.top ?? 0)}px`,
            });
          } else el.style.opacity = "0";
        };
        const onUp = (ev: PointerEvent) => {
          const d = down;
          down = null;
          host.style.cursor = "grab";
          if (!d || d.moved || (ev.target as Element | null)?.closest?.("button, a")) return;
          const hit = pick(ev);
          if (hit && hit === focusOn && mode === "focus") {
            if (!glide) {
              hidePill();
              openRef.current(hit.userData["ei"] as number, screenRect(hit));
            }
          } else if (hit) goFocus(hit);
          else back();
        };
        const onWheel = (ev: WheelEvent) => {
          ev.preventDefault();
          if (mode === "focus") return back();
          if (!glide) {
            target -= ev.deltaY * (ev.deltaMode === 1 ? 33 : 1) * 0.00035;
            wake();
          }
        };
        const onKey = (ev: KeyboardEvent) => {
          if (viewRef.current !== "gallery") {
            if (ev.key === "Escape") setView("gallery");
            return;
          }
          if (ev.key === "Escape") back();
          else if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
            ev.preventDefault();
            step(1);
          } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
            ev.preventDefault();
            step(-1);
          }
        };
        host.addEventListener("pointerdown", onDown);
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        host.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("keydown", onKey);
        document.addEventListener("visibilitychange", syncPauseState);

        const ro = new ResizeObserver(([e]) => {
          if (!e) return;
          ({ W, Hh, portrait, small } = sizeGallery(el, e.contentRect.width, e.contentRect.height));
          renderer.setSize(W, Hh, false);
          camera.aspect = W / Hh;
          camera.fov = W >= Hh ? 56 : 70;
          camera.updateProjectionMatrix();
          if (!glide && mode === "walk") pose = walk(pose.th);
          else if (!glide && focusOn) pose = focusPose(focusOn, pose.th);
          wake();
        });
        ro.observe(el);

        api.current = {
          step,
          back,
          pause: (p) => {
            paused = p;
            syncPauseState();
          },
          show: (i) => {
            const copies = prints.filter((p) => p.userData["ei"] === i && p.userData["outer"]);
            const near = (p: InstanceType<typeof THREE.Mesh>) =>
              Math.abs(focusPose(p, pose.th).th - pose.th);
            const p = copies.sort((a, b) => near(a) - near(b))[0];
            if (!p) return;
            if (focusOn !== p) pose = walk(focusPose(p, pose.th).th + D());
            goFocus(p);
          },
        };
        const failsafe = setTimeout(start, 4000);
        // Build the shaders off the main thread; drawing before that would freeze the page.
        void Promise.race([
          renderer.compileAsync(scene, camera),
          new Promise((r) => setTimeout(r, 2500)),
        ])
          .catch(() => {})
          .then(() => {
            if (dead) return;
            compiled = true;
            if (pending === 0) start();
            wake();
          });

        cleanup = () => {
          cancelAnimationFrame(raf);
          raf = 0;
          clearTimeout(failsafe);
          ro.disconnect();
          host.removeEventListener("pointerdown", onDown);
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          host.removeEventListener("wheel", onWheel);
          window.removeEventListener("keydown", onKey);
          document.removeEventListener("visibilitychange", syncPauseState);
          disposables.forEach((d) => d.dispose());
          renderer.dispose();
          renderer.domElement.remove();
          api.current = null;
        };
      } catch (err) {
        console.error("EventGallery WebGL initialization failed, switching to list view", err);
        disposables.forEach((d) => d.dispose());
        if (createdRenderer) {
          createdRenderer.dispose();
          createdRenderer.domElement.remove();
        }
        api.current = null;
        if (dead) return;
        setWebglFailed(true);
        setView("list");
        setReady(true);
      }
    })();
    return () => {
      dead = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const e = events[cur] ?? events[0]!;
  const eventPhotos = e.images && e.images.length > 0 ? e.images : imgs[cur] ? [imgs[cur]] : [];
  const activePhoto = eventPhotos[photoIdx] ?? imgs[cur] ?? "";
  const more = Array.from({ length: Math.min(4, n - 1) }, (_, k) => (cur + 1 + k) % n);
  const Toggle = () =>
    webglFailed ? null : (
      <div className="eg-toggle eg-mono" role="group" aria-label="View">
        <button
          aria-pressed={view !== "list"}
          onClick={() => toGallery(view === "page" ? cur : undefined)}
        >
          Gallery
        </button>
        <button aria-pressed={view === "list"} onClick={() => setView("list")}>
          List
        </button>
      </div>
    );
  const CardBtn = ({ i }: { i: number }) => {
    const c = events[i]!;
    return (
      <button
        className="eg-card"
        onClick={(ev) => openEvent(i, fromEl(ev.currentTarget.querySelector("img")))}
      >
        <span className="eg-card-img">
          {imgs[i] && <img src={imgs[i]} alt="" loading="lazy" />}
        </span>
        <b>{c.title}</b>
        <i>{c.type}</i>
        <span className="eg-mono">{c.date}</span>
      </button>
    );
  };
  const line = (i: number, text: string) => (
    <span className="eg-mask">
      <span style={{ ["--i" as string]: i }}>{text}</span>
    </span>
  );

  return (
    <div
      ref={root}
      className="eg eg-dark"
      data-view={view}
      data-ready={ready ? "" : undefined}
      data-scene-ready={ready ? "" : undefined}
    >
      <div
        ref={stage}
        className="eg-stage"
        aria-label="Events gallery — scroll or drag to walk round"
      >
        <div className="eg-veil" />
        <div ref={pill} className="eg-pill eg-mono">
          Open the event
        </div>
      </div>

      <div className="eg-gui">
        <div className="eg-arrows">
          <button type="button" aria-label="Previous event" onClick={() => api.current?.step(-1)}>
            <svg viewBox="0 0 24 24">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <button type="button" aria-label="Next event" onClick={() => api.current?.step(1)}>
            <svg viewBox="0 0 24 24">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
        <Toggle />
        <div className="eg-caption">
          <div className="eg-headrow">
            <h1 className="eg-cond">{line(3, "ACM Events")}</h1>
            <button type="button" className="eg-see-all eg-mono" onClick={() => setView("list")}>
              See every event →
            </button>
          </div>
        </div>
      </div>

      <section ref={pageRef} className="eg-page" aria-hidden={view !== "page"}>
        <header className="eg-bar">
          <button
            className="eg-back eg-mono"
            onClick={() => (webglFailed ? setView("list") : toGallery(cur))}
          >
            {webglFailed ? "← Back to all events" : "← Back to the gallery"}
          </button>
          <Toggle />
        </header>
        <div className="eg-wrap">
          <div className="eg-left">
            <div ref={imgBox} className="eg-print" style={{ opacity: landed ? 1 : 0 }}>
              {activePhoto && <img src={activePhoto} alt={`${e.title} event photo`} />}
            </div>
            {eventPhotos.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Event photos">
                {eventPhotos.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={`View photo ${idx + 1} of ${eventPhotos.length} for ${e.title}`}
                    aria-pressed={photoIdx === idx}
                    onClick={() => setPhotoIdx(idx)}
                    className={`h-12 w-16 overflow-hidden rounded border transition ${
                      photoIdx === idx
                        ? "border-amber-300 ring-2 ring-amber-300/50"
                        : "border-white/20 opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            <div className="eg-meta eg-mono" style={{ opacity: details ? 1 : 0 }}>
              <span>
                {cur + 1}/{n}
              </span>
              {!webglFailed && (
                <button onClick={() => toGallery(cur)}>
                  <svg viewBox="0 0 24 24">
                    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5" />
                  </svg>
                  View on the wall
                </button>
              )}
            </div>
          </div>
          <div className="eg-right" style={{ opacity: details ? 1 : 0 }}>
            <p className="eg-mono eg-year">{e.year} · ACM Amritapuri</p>
            <h2 className="eg-cond">{e.title}</h2>
            <p className="eg-artist">{e.type}</p>
            <p className="eg-desc">{e.text}</p>
            <dl className="eg-facts">
              {[
                ["Date", e.date],
                ["Format", e.format],
                ["For", e.audience],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="eg-mono">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {e.href && (
              <a className="eg-cta eg-cond" href={e.href} target="_blank" rel="noreferrer">
                Explore event ↗
              </a>
            )}
          </div>
        </div>
        <div className="eg-band" style={{ opacity: details ? 1 : 0 }}>
          <h3 className="eg-cond">More events</h3>
          <div className="eg-row">
            {more.map((i) => (
              <CardBtn key={i} i={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="eg-list" aria-hidden={view !== "list"}>
        {!webglFailed && (
          <header className="eg-bar">
            <button className="eg-back eg-mono" onClick={() => toGallery()}>
              ← Back to the gallery
            </button>
            <Toggle />
          </header>
        )}
        <h2 className="eg-cond">ACM Events — all {n}</h2>
        <div className="eg-grid">
          {events.map((_, i) => (
            <CardBtn key={i} i={i} />
          ))}
        </div>
      </section>

      <img ref={flyer} className="eg-flyer" src={imgs[cur] || undefined} alt="" />
    </div>
  );
}
