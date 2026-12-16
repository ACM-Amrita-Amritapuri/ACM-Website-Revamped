import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIG_GROUPS, type SigKey } from "@/lib/sigs";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

export function SigRibbon({ onOpen }: { onOpen: (id: SigKey) => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  const goTo = (end: boolean) => {
    const root = rootRef.current;
    if (root)
      root.scrollTo({
        top: end ? root.scrollHeight - root.clientHeight : 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  };

  useEffect(() => {
    const root = rootRef.current,
      stage = stageRef.current,
      canvas = canvasRef.current;
    if (!root || !stage || !canvas) return;
    let disposed = false,
      frame = 0;
    let cleanup = () => {};
    void import("three")
      .then(async (THREE) => {
        if (disposed) return;
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        } catch {
          setFailed(true);
          return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        const points = [];
        for (let i = 0; i <= 160; i++) {
          const t = i / 160,
            ph = -1.5 + (Math.PI * 2 + 2.85) * t,
            cs = Math.cos(ph),
            u = 2 * t - 1;
          const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
          const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
          points.push(
            new THREE.Vector3(
              edge * Math.sin(ph) * depth * 0.561,
              0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
              -depth,
            ),
          );
        }
        const rail = new THREE.CatmullRomCurve3(points, false, "centripetal");
        rail.arcLengthDivisions = 1500;
        const length = rail.getLength();
        const positions: InstanceType<typeof THREE.Vector3>[] = [],
          tangents: InstanceType<typeof THREE.Vector3>[] = [];
        for (let i = 0; i <= 1200; i++) {
          positions.push(rail.getPointAt(i / 1200));
          tangents.push(rail.getTangentAt(i / 1200));
        }
        const op = new THREE.Vector3(),
          ot = new THREE.Vector3(),
          up = new THREE.Vector3(),
          vp = new THREE.Vector3(),
          Y = new THREE.Vector3(0, 1, 0);
        const sample = (s: number) => {
          const f = clamp(s / length) * 1200,
            i = Math.min(1199, Math.floor(f));
          const a = positions[i],
            b = positions[i + 1],
            c = tangents[i],
            d = tangents[i + 1];
          if (!a || !b || !c || !d) return;
          op.lerpVectors(a, b, f - i);
          ot.lerpVectors(c, d, f - i).normalize();
        };
        const loader = new THREE.TextureLoader();
        const cards = SIG_GROUPS.map((sig, i) => {
          const texture = loader.load(
            sig.image,
            () => {
              loaded++;
              if (loaded === 4 && !disposed) setReady(true);
            },
            undefined,
            () => {
              if (!disposed) setFailed(true);
            },
          );
          texture.colorSpace = THREE.NoColorSpace;
          const geometry = new THREE.PlaneGeometry(1, 1, 28, 3);
          const material = new THREE.ShaderMaterial({
            side: THREE.DoubleSide,
            transparent: true,
            uniforms: { map: { value: texture } },
            vertexShader:
              "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
            fragmentShader:
              "uniform sampler2D map;varying vec2 vUv;void main(){vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;gl_FragColor=texture2D(map,uv);}",
          });
          const mesh = new THREE.Mesh(geometry, material);
          mesh.frustumCulled = false;
          scene.add(mesh);
          return { i, geometry, material, texture, mesh };
        });
        let loaded = 0;
        let width = 1,
          height = 1;
        const resize = () => {
          width = root.clientWidth;
          height = root.clientHeight;
          root.style.setProperty("--sr-height", `${height}px`);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.fov =
            camera.aspect < 16 / 9 ? (Math.atan(0.561 / camera.aspect) * 360) / Math.PI : 35;
          camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(root);
        resize();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        let p = 0;
        const render = () => {
          if (disposed) return;
          const target = reduced.matches
            ? 1
            : clamp(root.scrollTop / Math.max(1, root.scrollHeight - height));
          p += (target - p) * 0.09;
          if (Math.abs(p - target) < 0.00005) p = target;
          stage.dataset["progress"] = p.toFixed(3);
          const move = span(p, 0, 0.55),
            textAlpha = 1 - span(p, 0.36, 0.56);
          const headline = headlineRef.current;
          if (headline) {
            headline.style.opacity = String(textAlpha);
            headline.style.setProperty("--sr-run", `${move * 115}%`);
          }
          const grid = gridRef.current;
          if (grid) {
            grid.style.opacity = String(span(p, 0.77, 0.87));
            grid.style.visibility = p > 0.8 ? "visible" : "hidden";
          }
          if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`;
          const head = length * 0.28 + (length * 0.72 + 4 * 4.1) * span(p, 0, 0.72);
          for (const card of cards) {
            const centre = head - card.i * 4.1;
            const buffer = card.geometry.getAttribute("position");
            const exit = length - 4;
            if (centre < exit) {
              card.mesh.visible = centre > 2 && !failed;
              for (let iy = 0; iy <= 3; iy++)
                for (let ix = 0; ix <= 28; ix++) {
                  sample(centre + (ix / 28 - 0.5) * 4);
                  up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
                  vp.copy(op).addScaledVector(up, (0.5 - iy / 3) * 2.5);
                  buffer.setXYZ(iy * 29 + ix, vp.x, vp.y, vp.z);
                }
            } else {
              const start =
                ((exit + card.i * 4.1 - length * 0.28) / (length * 0.72 + 4 * 4.1)) * 0.72;
              const q = 1 - (1 - span(p, start, Math.min(0.83, start + 0.16))) ** 3;
              card.mesh.visible = p < 0.88;
              const mobile = width < 620;
              const contentW = Math.min(width - (mobile ? 40 : 96), 1120);
              const cw = (contentW - 20) / 2;
              const ch = Math.min(cw / 1.6, (height - 180) / 2 - 28);
              const actualW = ch * 1.6;
              const worldPerPx = (2 * 8 * Math.tan((camera.fov * Math.PI) / 360)) / height;
              const cx = ((card.i % 2 === 0 ? -1 : 1) * (actualW + 20)) / 2;
              const cy = ((card.i < 2 ? 1 : -1) * (ch + 50)) / 2;
              for (let iy = 0; iy <= 3; iy++)
                for (let ix = 0; ix <= 28; ix++) {
                  const x =
                    cx + (ix / 28 - 0.5) * actualW + (card.i % 2 === 0 ? -1 : 1) * width * (1 - q);
                  const y =
                    cy + (0.5 - iy / 3) * ch + (card.i < 2 ? 1 : -1) * height * 0.5 * (1 - q);
                  buffer.setXYZ(iy * 29 + ix, x * worldPerPx, y * worldPerPx, -8);
                }
            }
            buffer.needsUpdate = true;
          }
          renderer.render(scene, camera);
          frame = requestAnimationFrame(render);
        };
        render();
        cleanup = () => {
          cancelAnimationFrame(frame);
          observer.disconnect();
          cards.forEach((c) => {
            c.geometry.dispose();
            c.material.dispose();
            c.texture.dispose();
          });
          renderer.dispose();
        };
        if (disposed) cleanup();
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={rootRef} className="sr" data-scene-ready={ready || failed ? "true" : undefined}>
      <div className="sr-track">
        <section className="sr-stage" ref={stageRef}>
          <header className="sr-top">
            <div className="sr-brand">
              ACM <span>AMRITAPURI</span>
            </div>
            <span className="sr-eyebrow">SPECIAL INTEREST GROUPS / 04</span>
            <Button
              variant="ghost"
              size="icon"
              className="sr-control"
              title="View all SIGs"
              aria-label="View all SIGs"
              onClick={() => goTo(true)}
            >
              <ArrowDown />
            </Button>
          </header>
          <div className="sr-headline" ref={headlineRef}>
            <h1>
              <span>FOUR FIELDS.</span>
              <span>ONE COMMUNITY.</span>
            </h1>
            <p>
              Curiosity connects us.
              <br />
              What will you build?
            </p>
          </div>
          <canvas
            className="sr-canvas"
            ref={canvasRef}
            aria-label="Four images representing cybersecurity, web development, gaming and artificial intelligence"
          />
          <div ref={gridRef} className={`sr-grid ${failed ? "sr-fallback" : ""}`}>
            {SIG_GROUPS.map((sig, i) => (
              <Button
                key={sig.id}
                variant="ghost"
                className="sr-card"
                onClick={() => onOpen(sig.id)}
                aria-label={`Open ${sig.title}`}
              >
                <img src={sig.image} alt={sig.subtitle} />
                <span className="sr-card-meta">
                  <span>
                    <small>
                      0{i + 1} / {sig.subtitle}
                    </small>
                    <b>{sig.title}</b>
                  </span>
                  <ArrowUpRight />
                </span>
              </Button>
            ))}
          </div>
          <footer className="sr-bottom">
            <div className="sr-index">
              {SIG_GROUPS.map((sig) => (
                <Button
                  variant="ghost"
                  key={sig.id}
                  className="sr-index-link"
                  onClick={() => onOpen(sig.id)}
                >
                  {sig.title}
                  <ArrowUpRight />
                </Button>
              ))}
            </div>
            <div className="sr-pager">
              <Button
                variant="ghost"
                size="icon"
                className="sr-control"
                onClick={() => goTo(false)}
                title="Back to ribbon"
                aria-label="Back to ribbon"
              >
                <ArrowLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="sr-control"
                onClick={() => goTo(true)}
                title="View all SIGs"
                aria-label="Show SIG grid"
              >
                <ArrowRight />
              </Button>
            </div>
          </footer>
          <div className="sr-progress">
            <span ref={progressRef} />
          </div>
        </section>
      </div>
    </div>
  );
}

export function SigDetail({
  id,
  onOpen,
  onBack,
}: {
  id: SigKey;
  onOpen: (id: SigKey) => void;
  onBack?: () => void;
}) {
  const sig = SIG_GROUPS.find((group) => group.id === id);
  if (!sig) return null;
  return (
    <article className="sr-detail">
      {onBack && (
        <div className="sr-detail-back">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft />
            All SIGs
          </Button>
        </div>
      )}
      <header className="sr-detail-heading">
        <p>ACM AMRITAPURI / SPECIAL INTEREST GROUP · {sig.code}</p>
        <h1>{sig.title}</h1>
        <span>{sig.subtitle}</span>
      </header>
      {/\.(jpg|jpeg|png|webp)$/i.test(sig.video) ? (
        <img className="sr-detail-image" src={sig.video} alt={sig.subtitle} />
      ) : (
        <video
          className="sr-detail-image"
          src={sig.video}
          autoPlay
          loop
          muted
          playsInline
          aria-label={sig.subtitle}
        />
      )}
      <div className="sr-detail-copy">
        <p>{sig.desc}</p>
        <p className="sr-detail-sub">{sig.details}</p>
        <h2>Focus areas</h2>
        <div className="sr-detail-tags">
          {sig.focus.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <h2>Selected highlights</h2>
        <ul>
          {sig.wins.map((win) => (
            <li key={win}>{win}</li>
          ))}
        </ul>
      </div>
      <nav className="sr-detail-nav">
        {SIG_GROUPS.filter((group) => group.id !== id).map((group) => (
          <Button key={group.id} variant="ghost" onClick={() => onOpen(group.id)}>
            {group.title}
            <ArrowUpRight />
          </Button>
        ))}
      </nav>
    </article>
  );
}
