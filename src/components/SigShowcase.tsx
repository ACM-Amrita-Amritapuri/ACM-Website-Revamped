import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SIG_GROUPS, type SigKey } from "@/lib/sigs";
import { SECTION_CONFIGS, createSigSceneBundle, customInOut, type SceneBundle } from "./SigScenes";
import "./SigShowcase.css";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mapRange = (v: number, a: number, b: number, c: number, d: number) =>
  c + ((v - a) / Math.max(1e-5, b - a)) * (d - c);
const sineOut = (t: number) => Math.sin((clamp(t) * Math.PI) / 2);
const sineIn = (t: number) => 1 - Math.cos((clamp(t) * Math.PI) / 2);
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * clamp(t)));
const cubicOut = (t: number) => 1 - (1 - clamp(t)) ** 3;

function blockProgress(cam: number, s: number, inn: number, out: number, vis: number) {
  return (
    clamp(mapRange(cam, s - inn, s, 0, 0.5), 0, 0.5) +
    clamp(mapRange(cam, s + vis, s + vis + out, 0, 0.5), 0, 0.5)
  );
}

function applyFadeUpLines(el: HTMLElement | null, t: number, yPx = 30) {
  if (!el) return;
  const spans = el.querySelectorAll<HTMLElement>(".nl-l > span");
  const n = Math.max(1, spans.length);
  spans.forEach((sp, i) => {
    const start = i * 0.1;
    const u = clamp((t - start) / Math.max(0.25, 1 - (n - 1) * 0.1));
    const e = customInOut(u);
    sp.style.transform = `translate3d(0, ${(1 - e) * yPx}px, 0)`;
    sp.style.opacity = String(e);
  });
}

function applyStandardBlock(el: HTMLElement | null, f: number) {
  if (!el) return;
  const visible = f > 0.001 && f < 0.999;
  el.style.opacity = visible ? "1" : "0";
  el.style.visibility = visible ? "visible" : "hidden";
  if (!visible) return;
  const title = el.querySelector<HTMLElement>("[data-role='title']");
  const body = el.querySelector<HTMLElement>("[data-role='body']");
  if (f <= 0.5) {
    const u = f / 0.5;
    applyFadeUpLines(title, clamp(u / 0.72));
    if (body) {
      const bu = customInOut(clamp((u - 0.2) / 0.7));
      body.style.transform = `translate3d(0, ${(1 - bu) * 24}px, 0)`;
      body.style.opacity = String(bu);
    }
  } else {
    const out = 1 - clamp((f - 0.5) / 0.5);
    if (title) {
      title.querySelectorAll<HTMLElement>(".nl-l > span").forEach((sp) => {
        sp.style.transform = "none";
        sp.style.opacity = String(out);
      });
    }
    if (body) {
      body.style.transform = "none";
      body.style.opacity = String(out);
    }
  }
}

/** Synthesizes Northline's brown-noise wind through a 600 Hz LFO lowpass filter. */
class AmbientAudio {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private active = false;

  toggle(force?: boolean) {
    const next = force ?? !this.active;
    if (next === this.active) return this.active;
    if (next) {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        const len = this.ctx.sampleRate * 4;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i]!;
          data[i]! *= 3.2;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 600;

        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 0.07;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain).connect(filter.frequency);

        this.gain = this.ctx.createGain();
        this.gain.gain.value = 0;
        src.connect(filter).connect(this.gain).connect(this.ctx.destination);
        src.start();
        lfo.start();
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      if (this.gain) {
        const now = this.ctx.currentTime;
        this.gain.gain.cancelScheduledValues(now);
        this.gain.gain.setValueAtTime(this.gain.gain.value, now);
        this.gain.gain.linearRampToValueAtTime(0.5, now + 0.8);
      }
      this.active = true;
    } else {
      if (this.ctx && this.gain) {
        const now = this.ctx.currentTime;
        this.gain.gain.cancelScheduledValues(now);
        this.gain.gain.setValueAtTime(this.gain.gain.value, now);
        this.gain.gain.linearRampToValueAtTime(0, now + 0.4);
      }
      this.active = false;
    }
    return this.active;
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.gain = null;
    }
    this.active = false;
  }
}

function SigEmblem({ sigId }: { sigId: SigKey }) {
  if (sigId === "sig-ai") {
    return (
      <svg viewBox="0 0 24 38" aria-hidden="true">
        <rect x="5" y="10" width="14" height="14" rx="3" />
        <line x1="12" y1="3" x2="12" y2="10" />
        <circle cx="12" cy="2.5" r="1.3" />
        <line x1="8" y1="17" x2="16" y2="17" />
        <path d="M7 24v7M17 24v7M9 31h6" />
      </svg>
    );
  }
  if (sigId === "sig-glitch") {
    return (
      <svg viewBox="0 0 24 38" aria-hidden="true">
        <polygon points="12,3 21,11 21,27 12,35 3,27 3,11" />
        <line x1="8" y1="19" x2="12" y2="19" />
        <line x1="10" y1="17" x2="10" y2="21" />
        <circle cx="15.5" cy="18" r="1" />
        <circle cx="15.5" cy="21.5" r="1" />
      </svg>
    );
  }
  if (sigId === "sig-cyber") {
    return (
      <svg viewBox="0 0 24 38" aria-hidden="true">
        <path d="M7 16v-4a5 5 0 0 1 10 0v4" />
        <rect x="4" y="16" width="16" height="14" rx="2" />
        <circle cx="12" cy="22" r="1.8" />
        <line x1="12" y1="24" x2="12" y2="27" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 38" aria-hidden="true">
      <rect x="3" y="8" width="18" height="22" rx="2" />
      <line x1="3" y1="14" x2="21" y2="14" />
      <polyline points="9,19 6.5,22 9,25" />
      <polyline points="15,19 17.5,22 15,25" />
      <line x1="13" y1="18" x2="11" y2="26" />
    </svg>
  );
}

const Lines = ({ text }: { text: string[] }) => (
  <>
    {text.map((line) => (
      <span className="nl-l" key={line}>
        <span>{line}</span>
      </span>
    ))}
  </>
);

export function SigShowcase({
  id,
  onOpen,
  onBack,
}: {
  id: SigKey;
  onOpen: (id: SigKey) => void;
  onBack?: () => void;
}) {
  const sig = SIG_GROUPS.find((g) => g.id === id) ?? SIG_GROUPS[0]!;
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);

  const secRefs = useRef<Array<HTMLElement | null>>([null, null, null, null]);
  const layerRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const s1LandingRef = useRef<HTMLDivElement>(null);
  const s1IntroRef = useRef<HTMLDivElement>(null);
  const s2ProjectRef = useRef<HTMLDivElement>(null);
  const s2StandardRef = useRef<HTMLDivElement>(null);
  const s3CaptureRef = useRef<HTMLDivElement>(null);
  const s3StandardRef = useRef<HTMLDivElement>(null);
  const s3MagRef = useRef<HTMLDivElement>(null);
  const s3CrossRef = useRef<SVGGElement>(null);
  const s3Ring1Ref = useRef<SVGCircleElement>(null);
  const s3Ring2Ref = useRef<SVGCircleElement>(null);
  const s3MagLabelRef = useRef<HTMLDivElement>(null);
  const s4StandardRef = useRef<HTMLDivElement>(null);
  const s4CloseRef = useRef<HTMLDivElement>(null);

  const [pct, setPct] = useState(0);
  const [locked, setLocked] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const audioRef = useRef<AmbientAudio | null>(null);
  const scrollAnimRef = useRef<{
    active: boolean;
    from: number;
    to: number;
    t0: number;
    dur: number;
  } | null>(null);
  const targetScrollRef = useRef(0);
  const overlayOpenRef = useRef(false);
  overlayOpenRef.current = menuOpen || dossierOpen;

  const scrollToSection = useCallback((sectionIndex: number, extraViewport = 0) => {
    const root = rootRef.current;
    const sec = secRefs.current[sectionIndex];
    if (!root || !sec) return;
    setMenuOpen(false);
    setDossierOpen(false);
    const maxScroll = Math.max(0, root.scrollHeight - root.clientHeight);
    const dest =
      sectionIndex === 0
        ? 0
        : clamp(sec.offsetTop + extraViewport * root.clientHeight, 0, maxScroll);
    targetScrollRef.current = dest;
    scrollAnimRef.current = {
      active: true,
      from: root.scrollTop,
      to: dest,
      t0: performance.now(),
      dur: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 10 : 950,
    };
  }, []);

  const toggleSound = useCallback((force?: boolean) => {
    if (!audioRef.current) audioRef.current = new AmbientAudio();
    const state = audioRef.current.toggle(force);
    setSoundOn(state);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    root.scrollTop = 0;
    targetScrollRef.current = 0;
    setMenuOpen(false);
    setDossierOpen(false);

    let dead = false;
    let raf = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    const isPhone = window.innerWidth < 744;

    let renderer: THREE.WebGLRenderer;
    let bundle: SceneBundle;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: "high-performance",
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      bundle = createSigSceneBundle(sig.id, isPhone);
    } catch (err) {
      console.error("SIG 3D scene initialization failed", err);
      setPct(100);
      setLocked(false);
      if (loaderRef.current) loaderRef.current.style.display = "none";
      return;
    }

    let W = Math.max(1, root.clientWidth);
    let H = Math.max(1, root.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 1.25);
    const onResize = () => {
      W = Math.max(1, root.clientWidth);
      H = Math.max(1, root.clientHeight);
      root.style.setProperty("--nl-vp-h", `${H}px`);
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 744 ? 1.5 : 1.25);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      bundle.resize(W, H, dpr);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(root);
    onResize();

    const pointer = { x: 0, y: 0 };
    const smooth0 = { x: 0, y: 0 };
    const smooth1 = { x: 0, y: 0 };
    let prevPx = -1,
      prevPy = -1;
    const spinVelocity = { drag: 0 };
    let dragging = false;
    let dragLastX = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      pointer.x = clamp(nx, -1, 1);
      pointer.y = clamp(ny, -1, 1);
      const u = clamp((e.clientX - rect.left) / Math.max(1, rect.width));
      const v = 1 - clamp((e.clientY - rect.top) / Math.max(1, rect.height));
      if (prevPx >= 0) {
        const dx = ((e.clientX - prevPx) / Math.max(1, rect.width)) * 500;
        const dy = -((e.clientY - prevPy) / Math.max(1, rect.height)) * 500;
        bundle.splatPointer(u, v, dx, dy);
      }
      prevPx = e.clientX;
      prevPy = e.clientY;
      if (dragging) {
        spinVelocity.drag += (e.clientX - dragLastX) * 0.0004;
        dragLastX = e.clientX;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      dragLastX = e.clientX;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (overlayOpenRef.current) return;
      if (scrollAnimRef.current?.active) scrollAnimRef.current = null;
      const maxScroll = Math.max(0, root.scrollHeight - root.clientHeight);
      if (maxScroll <= 0) return;
      e.preventDefault();
      targetScrollRef.current = clamp(
        targetScrollRef.current + e.deltaY * (e.deltaMode === 1 ? 56 : 2.6),
        0,
        maxScroll,
      );
    };
    const onNativeScroll = () => {
      if (!scrollAnimRef.current?.active) {
        // Keep wheel target synced with scrollbar drag or keyboard PgDn
        if (Math.abs(root.scrollTop - targetScrollRef.current) > 40)
          targetScrollRef.current = root.scrollTop;
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("scroll", onNativeScroll, { passive: true });

    // Scrubbed state
    const scrollPositions: [number, number, number, number] = [0, 0, 0, 0];
    const transitions: [number, number, number] = [0, 0, 0];
    const startMs = performance.now();
    let prevMs = startMs;
    let introDoneAt = 0;
    let unlocked = false;

    const tick = (now: number) => {
      if (dead) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) / 1000));
      prevMs = now;
      const elapsed = (now - startMs) / 1000;

      // Fast loader completion & immediate scroll unlock (~0.55s)
      const loadU = reduced ? 1 : clamp(elapsed / 0.35);
      const loadEase = 1 - (1 - loadU) ** 2;
      const pVal = Math.round(loadEase * 100);
      setPct(pVal);
      if (arcRef.current) arcRef.current.style.strokeDashoffset = String(301.6 * (1 - loadEase));

      const loader = loaderRef.current;
      if (loader && loader.style.display !== "none") {
        const ring = loader.querySelector<HTMLElement>(".nl-loader-ring");
        if (elapsed > 0.5) {
          const fadeOut = clamp((elapsed - 0.5) / 0.45);
          loader.style.opacity = String(1 - fadeOut);
          if (fadeOut >= 1) loader.style.display = "none";
        }
        if (ring && elapsed > 0.42) {
          const rf = clamp((elapsed - 0.42) / 0.42);
          ring.style.opacity = String(1 - rf);
          ring.style.transform = `scale(${1 - rf * 0.02})`;
        }
        if (elapsed >= 0.55 && !unlocked) {
          unlocked = true;
          loader.style.pointerEvents = "none";
          setLocked(false);
        }
      }

      // Intro camera push & prompt entrance
      const introElapsed = Math.max(0, elapsed - 0.4);
      if (introElapsed > 0 && introDoneAt === 0) introDoneAt = elapsed;
      const introZTranslate = reduced ? 0 : 3 * (1 - expoOut(clamp(introElapsed / 1.4)));
      const introLandingP = reduced ? 0.5 : 0.5 * expoOut(clamp((introElapsed - 0.15) / 1.1));

      // Responsive smooth scroll
      if (scrollAnimRef.current?.active) {
        const a = scrollAnimRef.current;
        const u = clamp((now - a.t0) / a.dur);
        const y = a.from + (a.to - a.from) * cubicOut(u);
        root.scrollTop = y;
        targetScrollRef.current = y;
        if (u >= 1) scrollAnimRef.current.active = false;
      } else if (!reduced) {
        const nextY =
          root.scrollTop + (targetScrollRef.current - root.scrollTop) * (1 - Math.exp(-dt * 12));
        if (Math.abs(nextY - root.scrollTop) > 0.25) root.scrollTop = nextY;
      } else {
        root.scrollTop = targetScrollRef.current;
      }

      // Reveal the ancient manuscript progressively as the SIG page scrolls.
      const st = root.scrollTop;
      const scrollRange = Math.max(1, root.scrollHeight - root.clientHeight);
      const revealProgress = clamp(st / scrollRange);
      root.style.setProperty("--scroll-manuscript-reveal", String(0.035 + revealProgress * 0.48));
      const s0 = secRefs.current[0],
        s1 = secRefs.current[1],
        s2 = secRefs.current[2],
        s3 = secRefs.current[3];
      const top0 = s0?.offsetTop ?? 0,
        h0 = s0?.offsetHeight ?? H * 1.2;
      const top1 = s1?.offsetTop ?? top0 + h0,
        h1 = s1?.offsetHeight ?? H * 2.4;
      const top2 = s2?.offsetTop ?? top1 + h1,
        h2 = s2?.offsetHeight ?? H * 2.2;
      const top3 = s3?.offsetTop ?? top2 + h2,
        h3 = s3?.offsetHeight ?? H * 3.4;

      const rawSec: [number, number, number, number] = [
        clamp((st - top0) / Math.max(1, h0 + 0.35 * H)),
        clamp((st - (top1 - 0.35 * H)) / Math.max(1, h1 + 0.7 * H)),
        clamp((st - (top2 - 0.35 * H)) / Math.max(1, h2 + 1.55 * H)),
        clamp((st - (top3 - H)) / Math.max(1, h3)),
      ];

      // Transition ScrollTrigger ranges matching Northline
      const t12Start = top0 + h0 - 0.75 * H;
      const t12End = top1 + 0.75 * H;
      const t23Start = top1 + h1 - 0.75 * H;
      const t23End = top2 + 0.75 * H;
      const t34Start = top2 + h2 - 1.2 * H;
      const t34End = top3 + 1.0 * H;

      const rawTrans: [number, number, number] = [
        clamp((st - t12Start) / Math.max(1, t12End - t12Start)),
        clamp((st - t23Start) / Math.max(1, t23End - t23Start)),
        clamp((st - t34Start) / Math.max(1, t34End - t34Start)),
      ];

      const scrubAlpha = reduced ? 1 : 1 - Math.exp(-dt * 10);
      for (let i = 0; i < 4; i++)
        scrollPositions[i]! += (rawSec[i]! - scrollPositions[i]!) * scrubAlpha;
      for (let i = 0; i < 3; i++) transitions[i]! += (rawTrans[i]! - transitions[i]!) * scrubAlpha;

      // Magnifier timeline for transition 2 (3 -> 4)
      const tp34 = transitions[2];
      const revealStop =
        W >= H ? (W / Math.max(1, W)) * 0.5 * 0.78 : (W / Math.max(1, H)) * 0.5 * 0.87;
      const shaderTrans: [number, number, number] = [
        transitions[0],
        transitions[1],
        tp34 <= 0.5
          ? revealStop * sineOut(tp34 / 0.5)
          : revealStop + (1 - revealStop) * sineIn((tp34 - 0.5) / 0.5),
      ];

      // Pointer parallax smoothing
      const k0 = clamp(0.032 * (dt / 0.016), 0, 1);
      const k1 = clamp(0.025 * (dt / 0.016), 0, 1);
      smooth0.x += (pointer.x - smooth0.x) * k0;
      smooth0.y += (pointer.y - smooth0.y) * k0;
      smooth1.x += (pointer.x - smooth1.x) * k1;
      smooth1.y += (pointer.y - smooth1.y) * k1;

      // Magnifier origin in GL UV
      let magOrigin: [number, number] = [0.25, 0.25];
      if (s3MagRef.current) {
        const mb = s3MagRef.current.getBoundingClientRect();
        const cb = canvas.getBoundingClientRect();
        magOrigin = [
          clamp((mb.left - cb.left) / Math.max(1, cb.width)),
          clamp((cb.height - (mb.top - cb.top)) / Math.max(1, cb.height)),
        ];
      }

      // Layer visibility & text choreography
      layerRefs.current.forEach((layer, idx) => {
        if (!layer) return;
        const p = scrollPositions[idx]!;
        const on = idx === 3 ? p > 0.001 : p > 0.001 && p < 0.999;
        const forceFirst = idx === 0 && transitions[0] < 0.05;
        layer.style.opacity = on || forceFirst ? "1" : "0";
        layer.style.visibility = on || forceFirst ? "visible" : "hidden";
      });

      const cam0 = scrollPositions[0] * SECTION_CONFIGS[0].pathRangeEnd;
      const cam1 = scrollPositions[1] * SECTION_CONFIGS[1].pathRangeEnd;
      const cam2 = scrollPositions[2] * SECTION_CONFIGS[2].pathRangeEnd;
      const cam3 = scrollPositions[3] * SECTION_CONFIGS[3].pathRangeEnd;

      // Section 1: landing & intro
      if (s1LandingRef.current) {
        const scrollL = clamp(mapRange(cam0, 0.14, 0.34, 0.5, 1), 0.5, 1);
        const f = unlocked ? Math.max(introLandingP, scrollL) : introLandingP;
        const sc = 0.8 + 0.3 * f;
        const a = f <= 0.333 ? f / 0.333 : f >= 0.666 ? 1 - clamp((f - 0.666) / 0.333) : 1;
        s1LandingRef.current.style.opacity = String(a);
        s1LandingRef.current.style.visibility = a > 0.01 ? "visible" : "hidden";
        s1LandingRef.current.style.transform = `scale(${sc})`;
        if (promptRef.current) {
          const promptIn = introElapsed >= 0.7 ? clamp((introElapsed - 0.7) / 0.7) : 0;
          const promptOut = f >= 0.666 ? 1 - clamp((f - 0.666) / 0.3) : 1;
          const pa = promptIn * promptOut;
          promptRef.current.style.opacity = String(pa);
          promptRef.current.style.transform = `translate3d(-50%, ${(1 - promptIn) * 32}px, 0)`;
        }
      }
      if (s1IntroRef.current) {
        const f =
          clamp(mapRange(cam0, 0.25, 0.3686, 0, 0.5), 0, 0.5) +
          clamp(mapRange(cam0, 0.42, 0.58, 0, 0.5), 0, 0.5);
        const sc = 0.8 + 0.3 * f;
        const a = f <= 0.333 ? f / 0.333 : f >= 0.666 ? 1 - clamp((f - 0.666) / 0.333) : 1;
        s1IntroRef.current.style.opacity = String(a);
        s1IntroRef.current.style.visibility = a > 0.01 ? "visible" : "hidden";
        s1IntroRef.current.style.transform = `scale(${sc})`;
      }

      // Section 2: project (0.0818, 0.05/0.03/0.03) + standard (0.7162, 0.1/0.02/0.03)
      if (s2ProjectRef.current) {
        const f = blockProgress(cam1, 0.0818, 0.05, 0.03, 0.03);
        const vis = f > 0.001 && f < 0.999;
        s2ProjectRef.current.style.opacity = vis ? "1" : "0";
        s2ProjectRef.current.style.visibility = vis ? "visible" : "hidden";
        if (vis) {
          const title = s2ProjectRef.current.querySelector<HTMLElement>("[data-role='title']");
          const sub = s2ProjectRef.current.querySelector<HTMLElement>("[data-role='sub']");
          const body = s2ProjectRef.current.querySelector<HTMLElement>("[data-role='body']");
          const btn = s2ProjectRef.current.querySelector<HTMLElement>("[data-role='btn']");
          if (f <= 0.5) {
            const u = f / 0.5;
            applyFadeUpLines(title, clamp(u / 0.5));
            if (sub) sub.style.opacity = String(customInOut(clamp((u - 0.4) / 0.3)));
            if (body) body.style.opacity = String(customInOut(clamp((u - 0.55) / 0.3)));
            if (btn) btn.style.opacity = String(customInOut(clamp((u - 0.72) / 0.28)));
          } else {
            const out = 1 - clamp((f - 0.5) / 0.5);
            title?.querySelectorAll<HTMLElement>(".nl-l > span").forEach((sp) => {
              sp.style.opacity = String(out);
            });
            if (sub) sub.style.opacity = String(out);
            if (body) body.style.opacity = String(out);
            if (btn) btn.style.opacity = String(out);
          }
        }
      }
      applyStandardBlock(s2StandardRef.current, blockProgress(cam1, 0.7162, 0.1, 0.02, 0.03));

      // Section 3: capture (0.2892, 0.2/0.6) + standard (0.8273, 0.1/0.03/0.05) + magnifier
      if (s3CaptureRef.current) {
        const f = blockProgress(cam2, 0.2892, 0.2, 0.6, 0.04);
        const vis = f > 0.001 && f < 0.999;
        s3CaptureRef.current.style.opacity = vis ? "1" : "0";
        s3CaptureRef.current.style.visibility = vis ? "visible" : "hidden";
        if (vis) {
          if (f <= 0.5) {
            applyFadeUpLines(s3CaptureRef.current, f / 0.5);
            s3CaptureRef.current.style.transform = "none";
          } else {
            const out = sineIn((f - 0.5) / 0.5);
            s3CaptureRef.current.style.transform = `translate3d(0, ${-out * 40}vh, 0)`;
            s3CaptureRef.current.style.opacity = String(1 - out);
          }
        }
      }
      applyStandardBlock(s3StandardRef.current, blockProgress(cam2, 0.8273, 0.1, 0.03, 0.05));

      if (s3MagRef.current) {
        const magOn = tp34 > 0.001 && tp34 < 0.72;
        s3MagRef.current.style.visibility = magOn ? "visible" : "hidden";
        if (magOn) {
          const fadeIn = clamp(tp34 / 0.1);
          const fadeOut = tp34 >= 0.5 ? 1 - clamp((tp34 - 0.5) / 0.12) : 1;
          s3MagRef.current.style.opacity = String(fadeIn * fadeOut);
          const magScale = tp34 >= 0.5 ? 1 + sineIn(clamp((tp34 - 0.5) / 0.18)) : 1;
          s3MagRef.current.style.transform = `scale(${magScale})`;
          const cs = clamp(tp34 / 0.3);
          if (s3CrossRef.current) s3CrossRef.current.style.transform = `scale(${cs})`;
          const r1 = clamp(tp34 / 0.35);
          if (s3Ring1Ref.current)
            s3Ring1Ref.current.style.transform = `rotate(${33 * (1 - r1)}deg) scale(${r1})`;
          const r2 = clamp((tp34 - 0.05) / 0.35);
          if (s3Ring2Ref.current)
            s3Ring2Ref.current.style.transform = `rotate(${-33 * (1 - r2)}deg) scale(${r2})`;
          if (s3MagLabelRef.current) {
            const li = clamp((tp34 - 0.2) / 0.1);
            const lo = tp34 >= 0.45 ? 1 - clamp((tp34 - 0.45) / 0.08) : 1;
            s3MagLabelRef.current.style.opacity = String(li * lo);
          }
        } else {
          s3MagRef.current.style.opacity = "0";
        }
      }

      // Section 4: standard (0.6809, 0.05/0.05/0.03) + close (0.9287, 0.05/0.01/1)
      applyStandardBlock(s4StandardRef.current, blockProgress(cam3, 0.6809, 0.05, 0.05, 0.03));
      if (s4CloseRef.current) {
        const f = clamp(mapRange(cam3, 0.9287 - 0.05, 0.9287, 0, 0.5), 0, 0.5);
        const vis = f > 0.001;
        s4CloseRef.current.style.opacity = vis ? "1" : "0";
        s4CloseRef.current.style.visibility = vis ? "visible" : "hidden";
        if (vis) {
          const u = f / 0.5;
          applyFadeUpLines(s4CloseRef.current.querySelector("[data-role='title']"), clamp(u / 0.7));
          const acts = s4CloseRef.current.querySelector<HTMLElement>("[data-role='actions']");
          if (acts) acts.style.opacity = String(customInOut(clamp((u - 0.4) / 0.5)));
        }
      }

      bundle.render(
        renderer,
        W,
        H,
        dpr,
        elapsed,
        dt,
        scrollPositions,
        shaderTrans,
        magOrigin,
        smooth0,
        smooth1,
        isTouch,
        introZTranslate,
        spinVelocity,
      );
    };

    raf = requestAnimationFrame(tick);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("scroll", onNativeScroll);
      audioRef.current?.dispose();
      bundle.dispose();
      renderer.dispose();
    };
  }, [sig.id]);

  return (
    <div ref={rootRef} data-sig={sig.id} className={`nl ${locked ? "nl-locked" : ""}`}>
      <div className="nl-viewport">
        {/* Loader */}
        <div ref={loaderRef} className="nl-loader" onClick={() => toggleSound(true)}>
          <div className="nl-loader-ring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle className="nl-loader-track" cx="50" cy="50" r="48" />
              <circle ref={arcRef} className="nl-loader-arc" cx="50" cy="50" r="48" />
            </svg>
            <span className="nl-loader-pct">{pct}%</span>
          </div>
          <p className="nl-loader-audio">Click anywhere to enable audio</p>
        </div>

        {/* Fixed WebGL Canvas */}
        <canvas ref={canvasRef} className="nl-canvas" />

        {/* Ancient manuscript texture, progressively revealed by scroll */}
        <div className="nl-manuscript-bg" aria-hidden="true" />

        {/* Fixed Header Frame */}
        <header className="nl-header">
          <button
            type="button"
            className="nl-logo"
            onClick={() => scrollToSection(0)}
            aria-label={`${sig.title} top`}
          >
            <SigEmblem sigId={sig.id} />
            <span className="nl-wordmark">
              <span>{sig.showcase.wordmark[0]}</span>
              <span>{sig.showcase.wordmark[1]}</span>
            </span>
          </button>
          <div className="nl-hairline" />
          <nav className="nl-nav" aria-label="SIG sections">
            <button type="button" onClick={() => scrollToSection(0)}>
              {sig.showcase.navLabels[0]}
            </button>
            <button type="button" onClick={() => scrollToSection(1)}>
              {sig.showcase.navLabels[1]}
            </button>
            <button type="button" onClick={() => scrollToSection(3, 1)}>
              {sig.showcase.navLabels[2]}
            </button>
            <button type="button" className="nl-nav-back" onClick={() => setDossierOpen(true)}>
              Full Dossier
            </button>
            {onBack && (
              <button type="button" className="nl-nav-back" onClick={onBack}>
                ← All SIGs
              </button>
            )}
          </nav>
          <button
            type="button"
            className="nl-menu-btn"
            aria-label="Open SIG menu"
            onClick={() => setMenuOpen(true)}
          >
            <span />
            <span />
            <span />
          </button>
          <button
            type="button"
            className={`nl-sound-btn ${soundOn ? "is-on" : ""}`}
            aria-label={soundOn ? "Mute ambient sound" : "Enable ambient sound"}
            onClick={() => toggleSound()}
          >
            <span />
            <span />
            <span />
            <span />
          </button>
        </header>

        {/* Scroll Prompt */}
        <div ref={promptRef} className="nl-scroll-prompt" style={{ opacity: 0 }}>
          <span>Scroll to explore</span>
          <div className="nl-scroll-line" />
        </div>

        {/* Layer 1 */}
        <div
          ref={(el) => {
            layerRefs.current[0] = el;
          }}
          className="nl-layer"
        >
          <div ref={s1LandingRef} className="nl-block nl-block-center nl-block-landing">
            <p className="nl-kicker">{sig.showcase.landingKicker}</p>
            <h2 className="nl-h2">
              <Lines text={sig.showcase.landingTitle} />
            </h2>
          </div>
          <div
            ref={s1IntroRef}
            className="nl-block nl-block-center nl-block-landing"
            style={{ opacity: 0 }}
          >
            <p className="nl-intro-copy">{sig.showcase.intro}</p>
            <p className="nl-subtitle">{sig.tagline}</p>
          </div>
        </div>

        {/* Layer 2 */}
        <div
          ref={(el) => {
            layerRefs.current[1] = el;
          }}
          className="nl-layer"
        >
          <div ref={s2ProjectRef} className="nl-block nl-block-center">
            <p className="nl-kicker">{sig.briefing?.eyebrow ?? sig.heroStory.eyebrow}</p>
            <h2 data-role="title" className="nl-h2">
              <Lines text={sig.showcase.projectTitle} />
            </h2>
            <p data-role="sub" className="nl-subtitle">
              {sig.briefing?.title ?? sig.fullName}
            </p>
            <p data-role="body" className="nl-p">
              {sig.briefing?.paragraphs[0] ?? sig.details}
            </p>
            {sig.briefing?.stats && sig.briefing.stats.length > 0 && (
              <div className="nl-stats-row">
                {sig.briefing.stats.map((st) => (
                  <div className="nl-stat-box" key={st.value}>
                    <span className="nl-stat-val">{st.value}</span>
                    <span className="nl-stat-lbl">{st.label}</span>
                  </div>
                ))}
              </div>
            )}
            <div data-role="btn" className="nl-actions">
              <button type="button" className="nl-pill" onClick={() => setDossierOpen(true)}>
                Open Full Dossier
              </button>
              <button type="button" className="nl-pill" onClick={() => scrollToSection(3, 1)}>
                {sig.showcase.navLabels[2]}
              </button>
            </div>
          </div>
          <div ref={s2StandardRef} className="nl-block nl-block-left">
            <h2 data-role="title" className="nl-h2">
              <Lines text={sig.domainsHeading} />
            </h2>
            <div data-role="body">
              <p className="nl-p">{sig.domainsDescription}</p>
              <div className="nl-cards">
                {sig.domains.slice(0, 4).map((d) => (
                  <article className="nl-card" key={d.title}>
                    <h3 className="nl-card-title">{d.title}</h3>
                    <p className="nl-card-desc">{d.desc}</p>
                    <div className="nl-tags">
                      {d.tags.map((tag) => (
                        <span className="nl-tag" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Layer 3 */}
        <div
          ref={(el) => {
            layerRefs.current[2] = el;
          }}
          className="nl-layer"
        >
          <div ref={s3CaptureRef} className="nl-block nl-block-top">
            <h2 className="nl-h2">
              <Lines text={sig.showcase.captureTitle} />
            </h2>
          </div>
          <div ref={s3StandardRef} className="nl-block nl-block-right-col">
            <h2 data-role="title" className="nl-h2">
              <Lines text={sig.showcase.horizonTitle} />
            </h2>
            <div data-role="body">
              <div className="nl-cards">
                {sig.projects.slice(0, 4).map((proj) => (
                  <article className="nl-card" key={proj.title}>
                    <h3 className="nl-card-title">{proj.title}</h3>
                    <p className="nl-card-desc">{proj.desc}</p>
                    <div className="nl-tags">
                      {proj.tags.map((t) => (
                        <span className="nl-tag" key={t}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
              <ul className="nl-list">
                {sig.wins.map((win) => (
                  <li key={win}>· {win}</li>
                ))}
              </ul>
            </div>
          </div>
          <div ref={s3MagRef} className="nl-magnifier">
            <div className="nl-mag-box">
              <svg viewBox="0 0 300 300" aria-hidden="true">
                <g ref={s3CrossRef} className="nl-mag-cross">
                  <line x1="150" y1="118" x2="150" y2="132" />
                  <line x1="150" y1="168" x2="150" y2="182" />
                  <line x1="118" y1="150" x2="132" y2="150" />
                  <line x1="168" y1="150" x2="182" y2="150" />
                </g>
                <circle ref={s3Ring1Ref} className="nl-mag-ring-1" cx="150" cy="150" r="149" />
                <circle ref={s3Ring2Ref} className="nl-mag-ring-2" cx="150" cy="150" r="138" />
              </svg>
              <div ref={s3MagLabelRef} className="nl-mag-label">
                <span className="nl-mag-dot" />
                <div>
                  <span>{sig.showcase.magnifierLabel[0]}</span>
                  <span>{sig.showcase.magnifierLabel[1]}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Layer 4 */}
        <div
          ref={(el) => {
            layerRefs.current[3] = el;
          }}
          className="nl-layer"
        >
          <div ref={s4StandardRef} className="nl-block nl-block-right">
            <h2 data-role="title" className="nl-h2">
              <Lines text={sig.showcase.passTitle} />
            </h2>
            <div data-role="body">
              <p className="nl-p">{sig.whyJoin.description}</p>
              <div className="nl-crew-grid">
                {sig.members.slice(0, 10).map((m) => (
                  <div
                    className={`nl-crew-chip ${m.tier === "Core" ? "is-core" : ""}`}
                    key={m.name}
                  >
                    <span className="nl-crew-name">{m.name}</span>
                    <span className="nl-crew-role">{m.role ?? m.tier}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div ref={s4CloseRef} className="nl-block nl-block-bottom">
            <h2 data-role="title" className="nl-h2">
              <Lines text={sig.showcase.closeTitle} />
            </h2>
            <div data-role="actions" className="nl-actions">
              <button type="button" className="nl-pill" onClick={() => setDossierOpen(true)}>
                Full {sig.title} Dossier ({sig.members.length} crew · {sig.projects.length} builds)
              </button>
              {onBack && (
                <button type="button" className="nl-pill" onClick={onBack}>
                  All SIGs
                </button>
              )}
              {SIG_GROUPS.filter((g) => g.id !== sig.id).map((g) => (
                <button type="button" key={g.id} className="nl-pill" onClick={() => onOpen(g.id)}>
                  {g.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Full Repository SIG Dossier Drawer */}
        <div
          className={`nl-dossier-panel ${dossierOpen ? "is-open" : ""}`}
          aria-hidden={!dossierOpen}
        >
          <button
            type="button"
            className="nl-menu-close"
            aria-label="Close dossier"
            onClick={() => setDossierOpen(false)}
          >
            ✕
          </button>
          <div className="nl-dossier-inner">
            <div className="nl-dossier-top">
              <div>
                <p className="nl-kicker">
                  {sig.signal} · {sig.code}
                </p>
                <h2 className="nl-h2">{sig.fullName}</h2>
                <p className="nl-p">
                  {sig.tagline} — {sig.desc}
                </p>
              </div>
              <div className="nl-actions" style={{ marginTop: 0 }}>
                {onBack && (
                  <button type="button" className="nl-pill" onClick={onBack}>
                    ← All SIGs
                  </button>
                )}
              </div>
            </div>

            {sig.briefing && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">
                  {sig.briefing.eyebrow} · {sig.briefing.title}
                </h3>
                {sig.briefing.paragraphs.map((p) => (
                  <p className="nl-p" style={{ maxWidth: "none" }} key={p}>
                    {p}
                  </p>
                ))}
                {sig.briefing.stats && (
                  <div className="nl-stats-row" style={{ justifyContent: "flex-start" }}>
                    {sig.briefing.stats.map((st) => (
                      <div className="nl-stat-box" key={st.value}>
                        <span className="nl-stat-val">{st.value}</span>
                        <span className="nl-stat-lbl">{st.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="nl-dossier-sec">
              <h3 className="nl-dossier-sec-title">
                {sig.domainsHeading.join(" ")} ({sig.domains.length})
              </h3>
              <div className="nl-dossier-grid">
                {sig.domains.map((d) => (
                  <article className="nl-card" key={d.title}>
                    <h4 className="nl-card-title">{d.title}</h4>
                    <p className="nl-card-desc">{d.desc}</p>
                    <div className="nl-tags">
                      {d.tags.map((tag) => (
                        <span className="nl-tag" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {sig.explorations && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">
                  {sig.explorations.eyebrow} · {sig.explorations.heading.join(" ")}
                </h3>
                <p className="nl-p" style={{ maxWidth: "none", marginBottom: "1rem" }}>
                  {sig.explorations.description}
                </p>
                <div className="nl-dossier-grid">
                  {sig.explorations.items.map((item) => (
                    <article className="nl-card" key={item.title}>
                      <h4 className="nl-card-title">{item.title}</h4>
                      <p className="nl-card-desc">{item.desc}</p>
                      <div className="nl-tags">
                        {item.tags.map((t) => (
                          <span className="nl-tag" key={t}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {sig.projects.length > 0 && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">Projects & Builds ({sig.projects.length})</h3>
                <div className="nl-dossier-grid">
                  {sig.projects.map((proj) => (
                    <article className="nl-card" key={proj.title}>
                      <h4 className="nl-card-title">{proj.title}</h4>
                      {proj.desc && <p className="nl-card-desc">{proj.desc}</p>}
                      <div className="nl-tags">
                        {proj.tags.map((t) => (
                          <span className="nl-tag" key={t}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {sig.events.length > 0 && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">Workshops & Events ({sig.events.length})</h3>
                <div className="nl-dossier-grid">
                  {sig.events.map((ev) => (
                    <article className="nl-card" key={ev.title}>
                      <div className="nl-card-head">
                        <h4 className="nl-card-title">{ev.title}</h4>
                        <span className="nl-card-meta">
                          {ev.kind} · {ev.date}
                        </span>
                      </div>
                      {ev.summary && <p className="nl-card-desc">{ev.summary}</p>}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {sig.papers.length > 0 && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">
                  Research Publications ({sig.papers.length})
                </h3>
                <div className="nl-dossier-grid">
                  {sig.papers.map((p) => (
                    <article className="nl-card" key={p.title}>
                      <h4 className="nl-card-title">{p.title}</h4>
                      <p className="nl-card-desc">
                        {p.venue} · {p.year}
                        {p.author ? ` · ${p.author}` : ""}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {(sig.internships.length > 0 ||
              (sig.achievementsPeople && sig.achievementsPeople.length > 0)) && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">Internships & Industry Alumni</h3>
                <ul className="nl-dossier-list">
                  {sig.internships.map((i, idx) => (
                    <li key={`${i.company}-${i.person}-${idx}`}>
                      <strong>{i.person}</strong> — {i.role} @ {i.company}
                    </li>
                  ))}
                  {sig.achievementsPeople?.map((ap) => (
                    <li key={`${ap.company}-${ap.name}`}>
                      <strong>{ap.name}</strong> — {ap.role} @ {ap.company}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {sig.competitionWins.length > 0 && (
              <section className="nl-dossier-sec">
                <h3 className="nl-dossier-sec-title">Competition Wins & Highlights</h3>
                <ul className="nl-dossier-list">
                  {sig.competitionWins.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                  {sig.hackathonNote && <li>{sig.hackathonNote}</li>}
                </ul>
              </section>
            )}

            <section className="nl-dossier-sec">
              <h3 className="nl-dossier-sec-title">Members & Core Crew ({sig.members.length})</h3>
              <ul className="nl-dossier-list">
                {sig.members.map((m) => (
                  <li key={m.name}>
                    <strong>{m.name}</strong> · {m.role ?? m.tier}
                    {m.specialty ? ` (${m.specialty})` : ""}
                  </li>
                ))}
              </ul>
            </section>

            <section className="nl-dossier-sec">
              <h3 className="nl-dossier-sec-title">
                {sig.whyJoin.eyebrow} · {sig.whyJoin.title}
              </h3>
              <div className="nl-dossier-grid">
                {sig.whyJoin.benefits.map((b) => (
                  <article className="nl-card" key={b.title}>
                    <h4 className="nl-card-title">{b.title}</h4>
                    <p className="nl-card-desc">{b.desc}</p>
                  </article>
                ))}
              </div>
              {sig.arsenal && sig.arsenal.length > 0 && (
                <div className="nl-tags" style={{ marginTop: "1.2rem" }}>
                  {sig.arsenal.map((tool) => (
                    <span className="nl-tag" key={tool}>
                      {tool}
                    </span>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Menu Overlay */}
        <div className={`nl-menu-panel ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
          <button
            type="button"
            className="nl-menu-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
          <div className="nl-menu-links">
            <button type="button" onClick={() => scrollToSection(0)}>
              {sig.showcase.navLabels[0]}
            </button>
            <button type="button" onClick={() => scrollToSection(1)}>
              {sig.showcase.navLabels[1]}
            </button>
            <button type="button" onClick={() => scrollToSection(3, 1)}>
              {sig.showcase.navLabels[2]}
            </button>
          </div>
          <div className="nl-menu-sigs">
            <button
              type="button"
              className="nl-pill"
              onClick={() => {
                setMenuOpen(false);
                setDossierOpen(true);
              }}
            >
              Full Dossier
            </button>
            {onBack && (
              <button
                type="button"
                className="nl-pill"
                onClick={() => {
                  setMenuOpen(false);
                  onBack();
                }}
              >
                All SIGs
              </button>
            )}
            {SIG_GROUPS.filter((g) => g.id !== sig.id).map((g) => (
              <button
                type="button"
                key={g.id}
                className="nl-pill"
                onClick={() => {
                  setMenuOpen(false);
                  onOpen(g.id);
                }}
              >
                {g.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty scroll sections supplying 2600vh total scroll distance */}
      <div className="nl-sections" aria-hidden="true">
        <section
          ref={(el) => {
            secRefs.current[0] = el;
          }}
          id="sig-sec-1"
          className="nl-sec-1"
        />
        <section
          ref={(el) => {
            secRefs.current[1] = el;
          }}
          id="sig-sec-2"
          className="nl-sec-2"
        />
        <section
          ref={(el) => {
            secRefs.current[2] = el;
          }}
          id="sig-sec-3"
          className="nl-sec-3"
        />
        <section
          ref={(el) => {
            secRefs.current[3] = el;
          }}
          id="sig-sec-4"
          className="nl-sec-4"
        />
      </div>
    </div>
  );
}
