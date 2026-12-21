import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import "./SigArchive.css";

type Sig = {
  id: string;
  title: string;
  subtitle: string;
  desc: string;
  wins: string[];
  mark: string;
  accent: string;
  year: string;
};

const SIGS: Sig[] = [
  {
    id: "01",
    title: "SIG AI",
    subtitle: "Artificial Intelligence",
    desc: "Research, machine learning, intelligent products, and experiments that move beyond notebooks.",
    wins: ["Hack the Plan winners", "Commercially deployed software"],
    mark: "AI",
    accent: "#3157bd",
    year: "01 / INTELLIGENCE",
  },
  {
    id: "02",
    title: "Web & App",
    subtitle: "Web and App Development",
    desc: "Product-minded developers shipping experiences that solve real problems on campus and beyond.",
    wins: ["ICPC Asia-West finalists", "Two Smart India Hackathon awards"],
    mark: "</>",
    accent: "#b34e36",
    year: "02 / THE WEB",
  },
  {
    id: "03",
    title: "SIG Cyber",
    subtitle: "Cybersecurity",
    desc: "A home for security researchers, CTF players, and people curious about how systems break.",
    wins: ["Adversary CTF winner at c0c0n", "Dome CTF runner-up"],
    mark: "⌘",
    accent: "#356c59",
    year: "03 / SECURITY",
  },
  {
    id: "04",
    title: "Glitch",
    subtitle: "Game Development",
    desc: "Games, interactive worlds, creative tooling, and the strange ideas that make play memorable.",
    wins: ["GameJam winners", "Multiple research internships"],
    mark: "✳",
    accent: "#76519a",
    year: "04 / PLAY",
  },
];

function SigArtwork({ sig, large = false }: { sig: Sig; large?: boolean }) {
  return (
    <div
      className={`sa-art sa-art-${sig.id} ${large ? "sa-art-large" : ""}`}
      style={{ "--sig-accent": sig.accent } as CSSProperties}
    >
      <div className="sa-art-grid" />
      <div className="sa-art-orbit sa-orbit-one" />
      <div className="sa-art-orbit sa-orbit-two" />
      <div className="sa-art-shape">
        <span>{sig.mark}</span>
      </div>
      <div className="sa-art-stamp">
        ACM
        <br />
        AMRITAPURI
      </div>
      <div className="sa-art-no">{sig.id}</div>
    </div>
  );
}

export function SigArchive() {
  const [active, setActive] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const coverRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const dragRef = useRef({ down: false, moved: false, x: 0, start: 0 });
  const wheelTimer = useRef<number | undefined>(undefined);
  const activeSig = SIGS[active]!;

  const select = useCallback((next: number) => {
    const wrapped = (next + SIGS.length) % SIGS.length;
    targetRef.current = wrapped;
    setActive(wrapped);
  }, []);

  const closeDetail = useCallback(() => {
    const sheet = sheetRef.current;
    const cover = coverRefs.current[active];
    if (!sheet || !cover) {
      setDetailOpen(false);
      return;
    }
    const rect = cover.getBoundingClientRect();
    const rootRect = rootRef.current?.getBoundingClientRect();
    const top = rect.top - (rootRect?.top ?? 0);
    const left = rect.left - (rootRect?.left ?? 0);
    sheet.animate(
      [
        { clipPath: sheet.style.clipPath || "inset(0 round 0px)" },
        {
          clipPath: `inset(${top}px ${Math.max(0, (rootRect?.width ?? window.innerWidth) - rect.right + (rootRect?.left ?? 0))}px ${Math.max(0, (rootRect?.height ?? window.innerHeight) - rect.bottom + (rootRect?.top ?? 0))}px ${left}px round 4px)`,
        },
      ],
      { duration: 820, easing: "cubic-bezier(.76,0,.18,1)", fill: "forwards" },
    ).onfinish = () => {
      setDetailOpen(false);
      sheet.style.clipPath = "";
    };
  }, [active]);

  const openDetail = useCallback(
    (index: number) => {
      if (index !== active) {
        select(index);
        return;
      }
      const sheet = sheetRef.current;
      const cover = coverRefs.current[index];
      const rootRect = rootRef.current?.getBoundingClientRect();
      if (!sheet || !cover || !rootRect) return;
      const rect = cover.getBoundingClientRect();
      const top = rect.top - rootRect.top;
      const left = rect.left - rootRect.left;
      const right = rootRect.right - rect.right;
      const bottom = rootRect.bottom - rect.bottom;
      setDetailOpen(true);
      requestAnimationFrame(() => {
        sheet.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round 4px)`;
        sheet.animate(
          [
            { clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round 4px)` },
            { clipPath: "inset(0px 0px 0px 0px round 0px)" },
          ],
          { duration: 1050, easing: "cubic-bezier(.76,0,.18,1)", fill: "forwards" },
        ).onfinish = () => {
          sheet.style.clipPath = "inset(0px)";
        };
      });
    },
    [active, select],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.04);
      previous = now;
      currentRef.current += (targetRef.current - currentRef.current) * (1 - Math.exp(-9 * dt));
      pointerRef.current.x +=
        (pointerRef.current.tx - pointerRef.current.x) * (1 - Math.exp(-7 * dt));
      pointerRef.current.y +=
        (pointerRef.current.ty - pointerRef.current.y) * (1 - Math.exp(-7 * dt));
      root.style.setProperty("--track", String(currentRef.current));
      root.style.setProperty("--tilt-x", `${pointerRef.current.y}deg`);
      root.style.setProperty("--tilt-y", `${pointerRef.current.x}deg`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("button, a, input, textarea, select") &&
        !rootRef.current?.contains(target)
      ) {
        return;
      }
      if (event.key === "Escape" && detailOpen) closeDetail();
      else if (detailOpen) return;
      else if (event.key === "ArrowRight") select(active + 1);
      else if (event.key === "ArrowLeft") select(active - 1);
      else if (event.key === "Enter") openDetail(active);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, closeDetail, detailOpen, openDetail, select]);

  const onWheel = (event: React.WheelEvent) => {
    if (detailOpen) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    targetRef.current = Math.max(0, Math.min(SIGS.length - 1, targetRef.current + delta / 260));
    window.clearTimeout(wheelTimer.current);
    wheelTimer.current = window.setTimeout(() => select(Math.round(targetRef.current)), 160);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (dragRef.current.down) {
      const dx = event.clientX - dragRef.current.x;
      if (Math.abs(dx) > 5) dragRef.current.moved = true;
      if (dragRef.current.moved)
        targetRef.current = Math.max(
          0,
          Math.min(SIGS.length - 1, dragRef.current.start - dx / 250),
        );
    }
    pointerRef.current.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
    pointerRef.current.ty = -((event.clientY - rect.top) / rect.height - 0.5) * 5;
  };

  const finishDrag = () => {
    if (!dragRef.current.down) return;
    dragRef.current.down = false;
    if (dragRef.current.moved) select(Math.round(targetRef.current));
  };

  return (
    <div
      ref={rootRef}
      className="sa"
      onWheel={onWheel}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onPointerLeave={() => {
        pointerRef.current.tx = 0;
        pointerRef.current.ty = 0;
        finishDrag();
      }}
    >
      <header className="sa-topbar">
        <div className="sa-brand">
          <span className="sa-brand-mark">A</span>
          <span>
            ACM AMRITAPURI <i>—</i> SPECIAL INTEREST GROUPS
          </span>
        </div>
        <div className="sa-topmeta">
          <span>STUDENT CHAPTER</span>
          <span className="sa-live-dot" /> <span>THE SIG ARCHIVE</span>
        </div>
      </header>

      <div className="sa-kanji sa-kanji-left" aria-hidden="true">
        探究
        <br />
        創造
      </div>
      <div className="sa-kanji sa-kanji-right" aria-hidden="true">
        計算
        <br />
        未来
      </div>
      <div className="sa-side-note sa-side-left">
        AMRITAPURI / KERALA
        <br />
        COMPUTING COMMUNITY
      </div>
      <div className="sa-side-note sa-side-right">
        EST. ACM STUDENT CHAPTER
        <br />
        LEARN · BUILD · SHARE
      </div>

      <main className="sa-main">
        <div className="sa-overline">
          <span>THE ACM COLLECTION</span>
          <span>
            VOL. 01—04 <b>•</b> 4 GROUPS
          </span>
        </div>
        <div
          className="sa-shelf-stage"
          ref={shelfRef}
          onPointerDown={(event) => {
            if (detailOpen || event.button !== 0) return;
            dragRef.current = {
              down: true,
              moved: false,
              x: event.clientX,
              start: targetRef.current,
            };
            (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
          }}
        >
          <div className="sa-shelf-glow" />
          <div className="sa-shelf" />
          <div className="sa-tapes">
            {SIGS.map((sig, i) => {
              const distance = i - active;
              const abs = Math.abs(distance);
              const isActive = i === active;
              return (
                <button
                  key={sig.id}
                  ref={(node) => {
                    coverRefs.current[i] = node;
                  }}
                  type="button"
                  className={`sa-tape ${isActive ? "is-active" : "is-side"}`}
                  style={{
                    transform: `translate3d(${distance * 18}vw, ${abs * 20}px, ${-abs * 95}px) rotateY(${isActive ? "0deg" : distance < 0 ? "66deg" : "-66deg"}) scale(${1 - abs * 0.12})`,
                    zIndex: 20 - abs,
                  }}
                  aria-label={`Open ${sig.title}`}
                  onClick={() => {
                    if (dragRef.current.moved) {
                      dragRef.current.moved = false;
                      return;
                    }
                    openDetail(i);
                  }}
                >
                  <span className="sa-tape-case">
                    <span className="sa-tape-cover">
                      <SigArtwork sig={sig} />
                      <span className="sa-cover-top">
                        ACM AMRITAPURI <b>VHS / ${sig.id}</b>
                      </span>
                      <span className="sa-cover-title">{sig.title}</span>
                      <span className="sa-cover-sub">{sig.subtitle}</span>
                      <span className="sa-cover-bottom">SPECIAL INTEREST GROUP</span>
                    </span>
                    <span className="sa-tape-spine">
                      <span className="sa-spine-brand">ACM AMRITAPURI</span>
                      <b>{sig.title}</b>
                      <span className="sa-spine-vhs">VHS · {sig.id}</span>
                    </span>
                    <span className="sa-tape-edge" />
                  </span>
                  <span className="sa-tape-shadow" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="sa-caption">
          <button
            className="sa-arrow"
            type="button"
            aria-label="Previous SIG"
            onClick={() => select(active - 1)}
          >
            ←
          </button>
          <div className="sa-caption-copy" key={active}>
            <span className="sa-caption-kicker">SPECIAL INTEREST GROUP / {activeSig.id}</span>
            <h1>{activeSig.title}</h1>
            <p>{activeSig.subtitle}</p>
            <div className="sa-caption-rule" />
            <span className="sa-caption-meta">
              {activeSig.year} <i>—</i> ACM AMRITAPURI
            </span>
          </div>
          <button
            className="sa-arrow"
            type="button"
            aria-label="Next SIG"
            onClick={() => select(active + 1)}
          >
            →
          </button>
        </div>

        <div className="sa-timeline">
          <div className="sa-timeline-label">
            <span>ARCHIVE INDEX</span>
            <span>SELECT A GROUP</span>
          </div>
          <div className="sa-timeline-track">
            <div className="sa-timeline-line" />
            <div
              className="sa-timeline-progress"
              style={{ width: `${(active / (SIGS.length - 1)) * 100}%` }}
            />
            <div
              className="sa-timeline-dot"
              style={{ left: `${(active / (SIGS.length - 1)) * 100}%` }}
            />
            {SIGS.map((sig, i) => (
              <button
                type="button"
                key={sig.id}
                className={i === active ? "is-current" : ""}
                style={{ left: `${(i / (SIGS.length - 1)) * 100}%` }}
                onClick={() => select(i)}
              >
                <span>{sig.id}</span>
                <b>{sig.title}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="sa-bottom-note">
          <span>DRAG TO BROWSE</span>
          <span>← → TO NAVIGATE · ENTER TO OPEN</span>
          <span>ACM STUDENT CHAPTER · AMRITAPURI</span>
        </div>
      </main>

      <section
        ref={sheetRef}
        className={`sa-detail ${detailOpen ? "is-open" : ""}`}
        aria-hidden={!detailOpen}
      >
        <div className="sa-detail-bar">
          <button type="button" className="sa-close" onClick={closeDetail}>
            CLOSE <span>×</span>
          </button>
          <div className="sa-brand sa-detail-brand">
            <span className="sa-brand-mark">A</span>
            <span>
              ACM AMRITAPURI <i>—</i> SIG ARCHIVE
            </span>
          </div>
        </div>
        <div className="sa-detail-grid">
          <div className="sa-detail-copy">
            <span className="sa-detail-label">SPECIAL INTEREST GROUP / {activeSig.id}</span>
            <h2>{activeSig.title}</h2>
            <p className="sa-detail-subtitle">{activeSig.subtitle}</p>
            <div className="sa-detail-rule" />
            <p className="sa-detail-description">{activeSig.desc}</p>
            <p className="sa-detail-credit">A community of curious builders at ACM Amritapuri.</p>
            <div className="sa-detail-highlights">
              <span>SELECTED HIGHLIGHTS</span>
              <ul>
                {activeSig.wins.map((win) => (
                  <li key={win}>{win}</li>
                ))}
              </ul>
            </div>
            <button
              className="sa-detail-next"
              type="button"
              onClick={() => {
                closeDetail();
                select(active + 1);
              }}
            >
              EXPLORE NEXT GROUP <span>↗</span>
            </button>
          </div>
          <div className="sa-detail-poster">
            <div className="sa-poster-paper">
              <SigArtwork sig={activeSig} large />
              <div className="sa-poster-copy">
                <span>ACM AMRITAPURI</span>
                <strong>{activeSig.title}</strong>
                <i>{activeSig.subtitle}</i>
                <small>SPECIAL INTEREST GROUP · {activeSig.id}</small>
              </div>
              <div className="sa-poster-ink" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
