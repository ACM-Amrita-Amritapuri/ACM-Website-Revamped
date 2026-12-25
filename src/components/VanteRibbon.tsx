import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./VanteRibbon.css";
import { SIG_GROUPS } from "@/lib/sigs";
import { prefetchNextbotAssets } from "@/lib/splineNextbot";
import { useWarmNextbot } from "@/components/NextbotWarmHost";
import {
  createSigLiquidBackground,
  type SigLiquidBackgroundController,
} from "./sigLiquidBackground";

const WORK = SIG_GROUPS.map((sig) => ({ id: sig.id, title: sig.title, src: sig.video }));
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const out = (t: number) => 1 - (1 - t) ** 3;
const ease = (t: number) => t * t * (3 - 2 * t);
type GridRect = {
  x: number;
  y: number;
  w: number;
  h: number;
  vw: number;
  vh: number;
  c: number;
  r: number;
};

export function VanteRibbon({
  onNavigate,
}: {
  onNavigate: (page: (typeof SIG_GROUPS)[number]["id"]) => void;
}) {
  useWarmNextbot();
  const track = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLElement>(null),
    bgStatic = useRef<HTMLDivElement>(null),
    bgCanvas = useRef<HTMLCanvasElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    ready = useRef(false);
  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;
  const line1 = useRef<HTMLDivElement>(null),
    line2 = useRef<HTMLDivElement>(null),
    labels = useRef<Array<HTMLButtonElement | null>>([]);
  const [webglFailed, setWebglFailed] = useState(false);
  useEffect(() => {
    const root = track.current,
      view = stage.current,
      bgFallback = bgStatic.current,
      bgGl = bgCanvas.current,
      gl = canvas.current;
    if (!root || !view || !gl) return;
    let dead = false,
      raf = 0,
      target = 0.1,
      p = 0.1,
      scrollProgress = 0,
      renderer: THREE.WebGLRenderer | undefined,
      liquidBg: SigLiquidBackgroundController | null = null,
      scrollerResizeObserver: ResizeObserver | undefined;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const cards: Array<{
      i: number;
      title: string;
      video?: HTMLVideoElement;
      texture: THREE.Texture;
      geo: THREE.PlaneGeometry;
      mat: THREE.ShaderMaterial;
      mesh: THREE.Mesh;
      rect: GridRect | null;
    }> = [];
    const points: THREE.Vector3[] = [],
      tangents: THREE.Vector3[] = [];
    const op = new THREE.Vector3(),
      ot = new THREE.Vector3(),
      up = new THREE.Vector3(),
      vp = new THREE.Vector3(),
      Y = new THREE.Vector3(0, 1, 0);
    const S = 1200,
      PH0 = -1.5,
      PH1 = Math.PI * 2 + 1.35,
      CW = 2.1,
      CH = 1.32,
      GAP = 0.03,
      STEP = CW + GAP,
      NX = 28,
      NY = 3,
      GZ = 8;
    let pathLength = 1,
      W = 1,
      H = 1,
      asp = 1,
      cols = 2,
      rows = 2,
      tanH = 0.3153;
    const cursor = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 767px), (pointer: coarse)");
    let isMobile = mobileQuery.matches;
    let scheduleLoop: (() => void) | null = null;
    const wake = () => {
      scheduleLoop?.();
    };
    const syncMobileState = () => {
      isMobile = mobileQuery.matches;
      if (bgGl) bgGl.style.display = isMobile ? "none" : "block";
      if (bgFallback) bgFallback.style.display = isMobile ? "block" : "none";
      if (isMobile) {
        if (liquidBg) {
          liquidBg.dispose();
          liquidBg = null;
        }
      } else if (renderer && bgGl && !liquidBg) {
        liquidBg = createSigLiquidBackground(bgGl, undefined, () => {
          wake();
        });
        liquidBg?.resize(W, H);
      }
    };
    syncMobileState();
    const updatePointer = (event: PointerEvent) => {
      const rect = view.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
      liquidBg?.handlePointerMove(nx, 1 - ny);
      if (event.pointerType === "touch") {
        wake();
        return;
      }
      cursor.targetX = Math.max(-1, Math.min(1, (nx - 0.5) * 2));
      cursor.targetY = Math.max(-1, Math.min(1, (ny - 0.5) * 2));
      wake();
    };
    const onPointerMove = (event: PointerEvent) => {
      updatePointer(event);
    };
    const onPointerLeave = () => {
      cursor.targetX = 0;
      cursor.targetY = 0;
      liquidBg?.handlePointerLeave();
      wake();
    };
    const scroller = root.parentElement;
    prefetchNextbotAssets();
    let lastPlayAttempt = 0;
    const playAll = () => {
      const now = performance.now();
      if (now - lastPlayAttempt < 800) return;
      lastPlayAttempt = now;
      for (const c of cards)
        if (c.video && c.video.paused && c.video.readyState >= 2)
          void c.video.play().catch(() => {});
    };
    const read = () => {
      if (scroller) {
        scrollProgress = clamp(
          scroller.scrollTop / Math.max(1, root.offsetHeight - scroller.clientHeight),
        );
        target = mix(0.1, 1, scrollProgress);
      }
      playAll();
      wake();
    };
    const build = () => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 160; i++) {
        const t = i / 160,
          ph = mix(PH0, PH1, t),
          cs = Math.cos(ph),
          u = 2 * t - 1,
          depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs,
          edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
        pts.push(
          new THREE.Vector3(
            edge * Math.sin(ph) * depth * 0.561,
            0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
            -depth,
          ),
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
      curve.arcLengthDivisions = 1500;
      pathLength = curve.getLength();
      points.length = tangents.length = 0;
      for (let i = 0; i <= S; i++) {
        points.push(curve.getPointAt(i / S));
        tangents.push(curve.getTangentAt(i / S));
      }
    };
    const at = (s: number) => {
      const f = clamp(s / pathLength) * S,
        i = Math.min(S - 1, Math.floor(f)),
        k = f - i,
        a = points[i],
        b = points[i + 1],
        c = tangents[i],
        d = tangents[i + 1];
      if (a && b && c && d) {
        op.lerpVectors(a, b, k);
        ot.lerpVectors(c, d, k).normalize();
      }
    };
    const grid = (i: number): GridRect => {
      const vh = 2 * GZ * tanH,
        vw = vh * asp,
        // Half the width suits a laptop; on an upright screen it left the cards unreadably small.
        gw = vw * (asp < 1 ? 0.92 : 0.5),
        gap = gw * 0.017,
        cw = (gw - gap * (cols - 1)) / cols,
        ch = cw / (CW / CH),
        gh = ch * rows + gap * 1.6 * (rows - 1),
        c = i % cols,
        r = Math.floor(i / cols);
      return {
        x: -gw / 2 + cw / 2 + c * (cw + gap),
        y: gh / 2 - ch / 2 - r * (ch + gap * 1.6),
        w: cw,
        h: ch,
        vw,
        vh,
        c,
        r,
      };
    };
    const resize = () => {
      if (!renderer) return;
      const viewportHeight = scroller?.clientHeight || window.innerHeight;
      root.style.setProperty("--vante-vp-h", `${viewportHeight}px`);
      root.style.setProperty("--vante-track-h", `${viewportHeight * 9.6}px`);
      W = view.clientWidth;
      H = view.clientHeight;
      asp = W / H;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(W, H, false);
      const prevLiquid = liquidBg;
      syncMobileState();
      if (!isMobile && liquidBg && liquidBg === prevLiquid) liquidBg.resize(W, H);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : 35;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = 2;
      rows = 2;
      read();
    };
    const ribbon = (c: (typeof cards)[number], head: number) => {
      const pos = c.geo.attributes["position"];
      if (!pos) return;
      const centre = head - c.i * STEP;
      for (let y = 0; y <= NY; y++)
        for (let x = 0; x <= NX; x++) {
          const k = y * (NX + 1) + x;
          at(centre + (x / NX - 0.5) * CW);
          up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, (0.5 - y / NY) * CH);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      pos.needsUpdate = true;
    };
    const land = (c: (typeof cards)[number], q: number) => {
      const g = grid(c.i),
        pos = c.geo.attributes["position"];
      if (!pos) return;
      const dx = (g.c - (cols - 1) / 2) * 1.2,
        dy = g.r < rows / 2 ? 1 : -1,
        ox = dx * g.vw * 0.62 * (1 - q),
        oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q),
        tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy,
        cs = Math.cos(tilt),
        sn = Math.sin(tilt);
      for (let y = 0; y <= NY; y++)
        for (let x = 0; x <= NX; x++) {
          const k = y * (NX + 1) + x,
            xx = (x / NX - 0.5) * g.w,
            yy = (0.5 - y / NY) * g.h;
          pos.setXYZ(
            k,
            g.x + ox + xx * cs - yy * sn,
            g.y + oy + xx * sn + yy * cs,
            -GZ - (1 - q) * 0.6 * Math.sin((x / NX) * Math.PI),
          );
        }
      pos.needsUpdate = true;
      c.rect = g;
    };
    const render = () => {
      ready.current = p >= 0.72;
      const rise = 1 - out(span(p, 0, 0.12)),
        run = mix(-50, 76, span(p, 0, 0.58));
      if (line1.current) line1.current.style.transform = `translate3d(${run}vw,${rise * 34}vh,0)`;
      if (line2.current) line2.current.style.transform = `translate3d(${-run}vw,${rise * 34}vh,0)`;
      const pr = span(p, 0.14, 0.63),
        head = mix(0, pathLength + cards.length * STEP, pr);
      for (const c of cards) {
        const s = head - c.i * STEP,
          end = pathLength - CW;
        if (s < end) {
          c.mesh.visible = s > CW;
          c.rect = null;
          if (c.mesh.visible) ribbon(c, head);
        } else if (c.i < cols * rows) {
          const st = mix(0.14, 0.63, (end + c.i * STEP) / (pathLength + cards.length * STEP)),
            q = out(span(p, st, st + 0.13));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) land(c, q);
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }
      const cursorX = reducedMotion.matches ? 0 : cursor.targetX;
      const cursorY = reducedMotion.matches ? 0 : cursor.targetY;
      cursor.x += (cursorX - cursor.x) * 0.08;
      cursor.y += (cursorY - cursor.y) * 0.08;
      if (Math.abs(cursorX - cursor.x) < 0.0005) cursor.x = cursorX;
      if (Math.abs(cursorY - cursor.y) < 0.0005) cursor.y = cursorY;
      const cursorMoving = cursor.x !== cursorX || cursor.y !== cursorY;
      const normScroll = clamp((p - 0.1) / 0.9);
      let liquidActive = false;
      if (isMobile) {
        if (bgFallback) bgFallback.style.opacity = "1";
      } else {
        liquidActive = Boolean(
          liquidBg?.update({
            timeSec: performance.now() * 0.001,
            scrollProgress: normScroll,
            reducedMotion: reducedMotion.matches,
          }),
        );
      }
      camera.position.set(cursor.x * 0.3, -cursor.y * 0.2, 0);
      camera.rotation.set(-cursor.y * 0.025, cursor.x * 0.04, 0);
      camera.updateMatrixWorld();
      cards.forEach((c) => {
        const el = labels.current[c.i],
          g = c.rect;
        if (!el) return;
        el.setAttribute("aria-disabled", String(!ready.current));
        el.tabIndex = ready.current ? 0 : -1;
        el.style.pointerEvents = ready.current && g ? "auto" : "none";
        if (g && p > 0.6) {
          const a = new THREE.Vector3(g.x - g.w / 2, g.y + g.h / 2, -GZ).project(camera),
            b = new THREE.Vector3(g.x + g.w / 2, g.y - g.h / 2, -GZ).project(camera);
          const left = (a.x * 0.5 + 0.5) * W,
            top = (-a.y * 0.5 + 0.5) * H,
            right = (b.x * 0.5 + 0.5) * W,
            bottom = (-b.y * 0.5 + 0.5) * H;
          el.style.left = `${left}px`;
          el.style.top = `${top}px`;
          el.style.width = `${right - left}px`;
          el.style.height = `${bottom - top}px`;
          el.style.opacity = String(ease(span(p, 0.6, 0.68)));
        } else {
          el.style.opacity = "0";
        }
      });
      renderer?.render(scene, camera);
      return cursorMoving || liquidActive;
    };
    const ray = new THREE.Raycaster(),
      ndc = new THREE.Vector2();
    const clickCard = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest(".vante-card-label")) return;
      const bounds = view.getBoundingClientRect();
      if (ready.current) {
        const nx = (e.clientX - bounds.left) / bounds.width - 0.5,
          ny = 0.5 - (e.clientY - bounds.top) / bounds.height;
        for (const c of cards) {
          const g = c.rect,
            sig = SIG_GROUPS[c.i];
          if (
            g &&
            sig &&
            Math.abs(nx * g.vw - g.x) < g.w / 2 &&
            Math.abs(ny * g.vh - g.y) < g.h / 2
          ) {
            onNavigateRef.current(sig.id);
            return;
          }
        }
      }
      ndc.set(
        ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((e.clientY - bounds.top) / bounds.height) * 2 + 1,
      );
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(
        cards.filter((c) => c.mesh.visible).map((c) => c.mesh),
        false,
      )[0]?.object;
      const card = cards.find((c) => c.mesh === hit);
      const sig = card ? SIG_GROUPS[card.i] : undefined;
      if (sig) onNavigateRef.current(sig.id);
    };
    const loop = () => {
      raf = 0;
      if (dead || document.hidden) return;
      for (const c of cards) {
        if (
          c.video?.readyState &&
          c.video.readyState >= 2 &&
          c.mat.uniforms["ready"]?.value === 0
        ) {
          const va = c.video.videoWidth / c.video.videoHeight,
            ca = CW / CH;
          if (va > 0) {
            c.mat.uniforms["cover"]?.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
            c.mat.uniforms["ready"]!.value = 1;
          }
        }
      }
      p += (target - p) * 0.1;
      if (Math.abs(target - p) < 0.00005) p = target;
      const keepAnimating = render();
      const scrollMoving = Math.abs(target - p) >= 0.00005;
      const hasPlayingVideo = cards.some((c) =>
        Boolean(c.video && !c.video.paused && !c.video.ended && c.video.readyState >= 2),
      );
      if (keepAnimating || scrollMoving || hasPlayingVideo) {
        raf = requestAnimationFrame(loop);
      }
    };
    scheduleLoop = () => {
      if (dead || document.hidden || raf !== 0) return;
      raf = requestAnimationFrame(loop);
    };
    const onVisibilityChange = () => {
      if (dead) return;
      if (document.hidden) {
        if (raf !== 0) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else {
        wake();
      }
    };
    const onMediaChange = () => {
      if (dead) return;
      syncMobileState();
      wake();
    };
    const onPointerDown = (event: PointerEvent) => {
      playAll();
      updatePointer(event);
    };
    const init = async () => {
      try {
        renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true });
        renderer.setClearColor(0, 0);
        renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
        const vs =
          "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
        const fs = `uniform sampler2D map;uniform vec2 cover;uniform float ready;varying vec2 vUv;void main(){vec2 q=(abs(vUv-.5)-.5)*vec2(1.59,1.)+.022;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.022;float px=fwidth(d),a=1.-smoothstep(-px,px,d);if(a<.01)discard;vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;vec3 col=mix(vec3(.075),texture2D(map,(uv-vec2(.5,.508))*(cover*.972)+.5).rgb,ready);float border=smoothstep(-.0055-px,-.0055+px,d);gl_FragColor=vec4(mix(col,vec3(.96),border*.92),a);}`;
        for (let i = 0; i < WORK.length; i++) {
          const item = WORK[i];
          if (!item) continue;
          const { title, src } = item;
          const isImage = /\.(jpg|jpeg|png|webp)$/i.test(src);
          if (isImage) {
            const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
            const mat = new THREE.ShaderMaterial({
              vertexShader: vs,
              fragmentShader: fs,
              transparent: true,
              side: THREE.DoubleSide,
              uniforms: {
                map: { value: null },
                cover: { value: new THREE.Vector2(1, 1) },
                ready: { value: 0 },
              },
            });
            const texture = new THREE.TextureLoader().load(src, (loadedTex) => {
              if (dead) {
                loadedTex?.dispose();
                return;
              }
              const image = (loadedTex ?? texture).image as
                { width?: number; height?: number } | undefined;
              if (image?.width && image.height) {
                const va = image.width / image.height;
                const ca = CW / CH;
                mat.uniforms["cover"]?.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
                mat.uniforms["ready"]!.value = 1;
              }
              wake();
            });
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.minFilter = THREE.LinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.generateMipmaps = false;
            mat.uniforms["map"]!.value = texture;
            const mesh = new THREE.Mesh(geo, mat);
            mesh.frustumCulled = false;
            scene.add(mesh);
            cards.push({ i, title, texture, geo, mat, mesh, rect: null });
            continue;
          }
          const video = document.createElement("video");
          video.muted = true;
          video.defaultMuted = true;
          video.loop = true;
          video.playsInline = true;
          video.autoplay = true;
          video.preload = "auto";
          video.setAttribute("muted", "");
          video.setAttribute("playsinline", "");
          video.src = src;
          const texture = new THREE.VideoTexture(video);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.minFilter = THREE.LinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.generateMipmaps = false;
          const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
          const mat = new THREE.ShaderMaterial({
            vertexShader: vs,
            fragmentShader: fs,
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
              map: { value: texture },
              cover: { value: new THREE.Vector2(1, 1) },
              ready: { value: 0 },
            },
          });
          const onVideoReady = () => {
            if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
            const va = video.videoWidth / video.videoHeight,
              ca = CW / CH;
            mat.uniforms["cover"]?.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
            if (mat.uniforms["ready"]) mat.uniforms["ready"].value = 1;
            void video.play().catch(() => {});
            wake();
          };
          video.addEventListener("loadeddata", onVideoReady);
          video.addEventListener("canplay", onVideoReady);
          video.addEventListener("playing", onVideoReady);
          video.load();
          void video.play().catch(() => {});
          const mesh = new THREE.Mesh(geo, mat);
          mesh.frustumCulled = false;
          scene.add(mesh);
          cards.push({ i, title, video, texture, geo, mat, mesh, rect: null });
        }
        resize();
        build();
        view.addEventListener("click", clickCard);
        view.addEventListener("pointerdown", onPointerDown, { passive: true });
        view.addEventListener("pointermove", onPointerMove, { passive: true });
        view.addEventListener("pointerleave", onPointerLeave, { passive: true });
        scroller?.addEventListener("scroll", read, { passive: true });
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", onVisibilityChange);
        mobileQuery.addEventListener("change", onMediaChange);
        reducedMotion.addEventListener("change", onMediaChange);
        if (scroller) {
          scrollerResizeObserver = new ResizeObserver(resize);
          scrollerResizeObserver.observe(scroller);
        }
        read();
        wake();
      } catch (err) {
        console.error("Vante video ribbon initialization failed", err);
        if (!dead) {
          if (bgFallback) bgFallback.style.display = "block";
          if (bgGl) bgGl.style.display = "none";
          setWebglFailed(true);
        }
      }
    };
    void init();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      raf = 0;
      view.removeEventListener("click", clickCard);
      view.removeEventListener("pointerdown", onPointerDown);
      view.removeEventListener("pointermove", onPointerMove);
      view.removeEventListener("pointerleave", onPointerLeave);
      scroller?.removeEventListener("scroll", read);
      scrollerResizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      mobileQuery.removeEventListener("change", onMediaChange);
      reducedMotion.removeEventListener("change", onMediaChange);
      liquidBg?.dispose();
      cards.forEach((c) => {
        if (c.video) {
          c.video.pause();
          c.video.removeAttribute("src");
          c.video.load();
        }
        c.geo.dispose();
        c.mat.dispose();
        c.texture.dispose();
      });
      renderer?.dispose();
    };
  }, []);
  return (
    <div
      className="vante-track"
      data-fallback={webglFailed ? "true" : undefined}
      ref={(element) => {
        track.current = element;
      }}
    >
      <section className="vante-stage" aria-label="Special Interest Groups" ref={stage}>
        <div className="vante-bg-static" ref={bgStatic} aria-hidden="true" />
        <canvas className="vante-bg-canvas" ref={bgCanvas} aria-hidden="true" />
        {webglFailed ? (
          <div className="vante-fallback">
            <h1 className="vante-fallback-heading">Our SIGs</h1>
            <div className="vante-fallback-grid">
              {SIG_GROUPS.map((sig) => (
                <article className="vante-fallback-card" key={sig.id}>
                  <img
                    className="vante-fallback-img"
                    src={sig.image}
                    alt={sig.title}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="vante-fallback-body">
                    <h2 className="vante-fallback-title">{sig.title}</h2>
                    <button
                      type="button"
                      className="vante-fallback-btn"
                      onClick={() => onNavigateRef.current(sig.id)}
                    >
                      Explore {sig.title}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <>
            <h1 className="vante-heading" aria-label="Our SIGs">
              <div
                className="vante-hl"
                ref={line1}
                style={{ transform: "translate3d(-28.2759vw,0.1574vh,0)" }}
              >
                <span>OUR</span>
              </div>
              <div
                className="vante-hl"
                ref={line2}
                style={{ transform: "translate3d(28.2759vw,0.1574vh,0)" }}
              >
                <span>SIGS</span>
              </div>
            </h1>
            <canvas className="vante-canvas" ref={canvas} />
            <div className="vante-card-labels" aria-label="SIG navigation">
              {WORK.map((sig, i) => (
                <button
                  type="button"
                  className="vante-card-label"
                  key={sig.title}
                  ref={(el) => {
                    labels.current[i] = el;
                  }}
                  aria-label={`Open ${sig.title} page`}
                  aria-disabled={!ready.current}
                  tabIndex={ready.current ? 0 : -1}
                  onClick={() => {
                    if (ready.current) onNavigateRef.current(sig.id);
                  }}
                  onKeyDown={(e) => {
                    if (ready.current && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onNavigateRef.current(sig.id);
                    }
                  }}
                >
                  {/* Keep the card clickable without a visible title overlay. */}
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
