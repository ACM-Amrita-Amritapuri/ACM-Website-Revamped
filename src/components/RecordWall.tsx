import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Github, Instagram, Linkedin } from "lucide-react";

export type WallPerson = {
  name: string;
  role: string;
  area?: string;
  photo: string;
  photoPosition?: string;
  photoScale?: number;
  photoOrigin?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
};
export type WallSocials = { instagram: string; linkedin: string; github: string };

// Layout canvas proportions scaled dynamically to fill the Core Team tab viewport.
const CW = 1600,
  CH = 893;
const WALL = { x0: 288, x1: 1312, top: 62, bottom: 640 };
const LEDGE = { x0: 400, x1: 1200, foot: 669 };
const STEP = 155;
const SPINE_COLORS = [
  "#f2d312",
  "#d8ccb0",
  "#2c8c84",
  "#e7c2c3",
  "#ee4f4d",
  "#18181a",
  "#d65f2a",
  "#222a6c",
  "#d61f5b",
  "#b6995c",
  "#c5141d",
  "#3d6b8e",
  "#8a9a5b",
  "#6a3d9a",
  "#0d0d0f",
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const spineColor = (i: number) => SPINE_COLORS[i % SPINE_COLORS.length]!;
const spineHeight = (i: number) => 128 + ((i * 7) % 11);
const spineTilt = (i: number) => (((i * 37) % 17) / 16 - 0.5) * 1.7;
const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 150;
};

export function RecordWall({ people, socials }: { people: WallPerson[]; socials: WallSocials }) {
  const n = people.length;
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const prevIdxRef = useRef(0);

  const [box, setBox] = useState({ w: 1152, h: 648 });
  const [cramped, setCramped] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [exitingIdx, setExitingIdx] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState<number | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (!e) return;
      setBox({ w: e.contentRect.width, h: e.contentRect.height });
      // Sideways phones and upright tablets shrink the wall until it is unreadable or cut off.
      // Keep in step with the .team-page media query.
      const { innerWidth: vw, innerHeight: vh } = window;
      setCramped(vh < 520 || (vh > vw && vw < 1100));
    });
    ro.observe(el);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => {
      ro.disconnect();
      clearInterval(t);
      clearTimeout(exitTimer.current);
    };
  }, []);

  // Fetch the other portraits once the visible one is in, so they never compete with it.
  const photoList = people.map((p) => p.photo).join("\n");
  useEffect(() => {
    const [first = "", ...rest] = new Set(photoList.split("\n"));
    const visible = new Image();
    visible.onload = visible.onerror = () => {
      for (const src of rest) new Image().src = src;
    };
    visible.src = first;
    return () => {
      visible.onload = visible.onerror = null;
    };
  }, [photoList]);

  // Trigger clean exit layer animation when switching members
  useEffect(() => {
    if (prevIdxRef.current !== activeIdx) {
      const prev = prevIdxRef.current;
      prevIdxRef.current = activeIdx;
      setExitingIdx(prev);
      clearTimeout(exitTimer.current);
      exitTimer.current = setTimeout(() => setExitingIdx(null), 1250);
    }
  }, [activeIdx]);

  // Center the visible wall bounds and enlarge the focal composition inside the tab.
  const wallScaleFit = Math.min(
    (box.w - 96) / (WALL.x1 - WALL.x0),
    (box.h - 96) / (WALL.bottom - WALL.top),
  );
  const s = Math.max(0.54, wallScaleFit * 1.12);
  const ox = box.w / 2 - ((WALL.x0 + WALL.x1) / 2) * s;
  const oy = box.h / 2 - ((WALL.top + WALL.bottom) / 2) * s;
  const vx0 = -ox / s,
    vx1 = (box.w - ox) / s;
  const wx0 = Math.max(WALL.x0, vx0 + 8),
    wx1 = Math.min(WALL.x1, vx1 - 8);
  const wallW = wx1 - wx0,
    cx = wallW / 2,
    narrow = wallW < 700,
    isMobile = box.w < 768 || cramped;
  const lx0 = Math.max(LEDGE.x0, vx0 + 8),
    lx1 = Math.min(LEDGE.x1, vx1 - 8);
  const pitch = Math.min(31.5, (lx1 - lx0) / Math.max(1, n)),
    sw = pitch - 1.5;
  const rowX = clamp(wx0 + cx - (pitch * n) / 2, lx0, Math.max(lx0, lx1 - pitch * n));

  const selectMember = (i: number) => {
    const j = clamp(i, 0, Math.max(0, n - 1));
    setActiveIdx(j);
    setPlaying(true);
  };

  const step = (d: number) => {
    const next = (activeIdx + d + n) % Math.max(1, n);
    selectMember(next);
  };

  const activePerson = people[activeIdx];
  const exitingPerson = exitingIdx !== null ? people[exitingIdx] : undefined;
  const fullName = activePerson?.name ?? "";
  const [typedCount, setTypedCount] = useState(0);

  // The first member appears at once; typing and slow entrances start with the first switch.
  const [switched, setSwitched] = useState(false);
  if (!switched && activeIdx !== 0) setSwitched(true);
  const shownCount = switched ? typedCount : fullName.length;

  // Typing reveal for the member's name synced with the left banner slide
  useEffect(() => {
    if (!switched) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !fullName) {
      setTypedCount(fullName.length);
      return;
    }
    setTypedCount(0);
    let count = 0;
    const id = window.setInterval(() => {
      count += 1;
      setTypedCount(count);
      if (count >= fullName.length) window.clearInterval(id);
    }, 180);
    return () => window.clearInterval(id);
  }, [activeIdx, fullName, switched]);

  const activeColor = spineColor(activeIdx);
  const darkBanner = isDark(activeColor);
  const bannerFg = darkBanner ? "#f8fafc" : "#0b0d14";
  const bannerSubFg = darkBanner ? "rgba(248, 250, 252, 0.78)" : "rgba(11, 13, 20, 0.74)";

  const exitColor = exitingIdx !== null ? spineColor(exitingIdx) : activeColor;
  const exitFg = isDark(exitColor) ? "#f8fafc" : "#0b0d14";
  const exitSubFg = isDark(exitColor) ? "rgba(248, 250, 252, 0.78)" : "rgba(11, 13, 20, 0.74)";

  const links = activePerson
    ? [
        {
          label: "Instagram",
          href: activePerson.instagram ?? socials.instagram,
          isPersonal: Boolean(activePerson.instagram),
          Icon: Instagram,
        },
        {
          label: "LinkedIn",
          href: activePerson.linkedin ?? socials.linkedin,
          isPersonal: Boolean(activePerson.linkedin),
          Icon: Linkedin,
        },
        {
          label: "GitHub",
          href: activePerson.github ?? socials.github,
          isPersonal: Boolean(activePerson.github),
          Icon: Github,
        },
      ].map((item) => ({
        ...item,
        ariaLabel: item.isPersonal
          ? `${activePerson.name} on ${item.label}`
          : `ACM Amritapuri on ${item.label}`,
        title: item.isPersonal
          ? `${activePerson.name} on ${item.label}`
          : `ACM Amritapuri on ${item.label} (chapter account)`,
      }))
    : [];

  // Album cover & vinyl geometry centered cleanly on wall stage
  const coverSize = narrow ? 210 : 320;
  const vinylSize = Math.round(coverSize * 0.92);
  const coverLeft = narrow ? Math.round(wallW * 0.45) : Math.round(wallW * 0.435);
  const coverTop = narrow ? 74 : 62;
  const vinylShift = Math.round(coverSize * 0.54);
  const bannerLeft = 0;
  const bannerWidth = coverLeft + (narrow ? 44 : 88);
  const bannerTextMaxW = Math.max(160, coverLeft - (narrow ? 28 : 48));

  const photoStyle = (p: WallPerson, fallbackPos: string) => ({
    objectPosition: p.photoPosition ?? fallbackPos,
    transform: p.photoScale ? `scale(${p.photoScale})` : undefined,
    transformOrigin: p.photoOrigin ?? "center center",
  });

  if (isMobile) {
    const mCover = clamp(Math.round(box.w * 0.36), 124, 176);
    const mVinyl = Math.round(mCover * 0.9);
    const mVinylShift = Math.round(mCover * 0.44);
    const mCoverLeft = Math.round(box.w * 0.41);
    return (
      <div
        ref={root}
        tabIndex={0}
        aria-label="Core team record shelf"
        data-first-view={!switched || undefined}
        className="rw relative flex flex-1 min-h-[440px] flex-col justify-between overflow-hidden bg-[#07090f] outline-none"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            step(-1);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            step(1);
          }
        }}
      >
        <div className="relative z-20 flex items-start justify-between px-5 pt-4">
          <div>
            <h1 className="text-[16px] font-medium leading-tight text-white/95">Core Team</h1>
            <div className="rw-soft text-[11px]">ACM Amritapuri · {n} members</div>
          </div>
          <div className="rw-mono text-white/55">
            {String(activeIdx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </div>
        </div>

        <div
          className="relative z-10 my-auto flex w-full flex-col justify-center py-6 touch-pan-y"
          style={{ minHeight: mCover + 92 }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button, a")) return;
            drag.current = { x: e.clientX, from: activeIdx, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            if (Math.abs(dx) > 6) d.moved = true;
            const next = clamp(d.from - Math.round(dx / 90), 0, Math.max(0, n - 1));
            if (next !== activeIdx) setActiveIdx(next);
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerLeave={() => {
            drag.current = null;
          }}
        >
          {exitingPerson && (
            <div
              key={`m-portrait-out-${exitingIdx}`}
              aria-hidden="true"
              className="rw-portrait-wrap rw-portrait-out pointer-events-none absolute -top-6 right-[-10px] h-[280px] w-[66%]"
            >
              <img
                src={exitingPerson.photo}
                alt=""
                draggable={false}
                className="rw-portrait-img h-full w-full object-cover"
                style={photoStyle(exitingPerson, "50% 15%")}
              />
            </div>
          )}
          {activePerson && (
            <div
              key={`m-portrait-in-${activeIdx}`}
              aria-hidden="true"
              className="rw-portrait-wrap rw-portrait-in pointer-events-none absolute -top-6 right-[-10px] h-[280px] w-[66%]"
            >
              <img
                src={activePerson.photo}
                alt=""
                draggable={false}
                className="rw-portrait-img h-full w-full object-cover"
                style={photoStyle(activePerson, "50% 15%")}
              />
            </div>
          )}

          <div className="relative w-full" style={{ height: mCover }}>
            {exitingPerson && (
              <div
                key={`m-banner-out-${exitingIdx}`}
                aria-hidden="true"
                className="rw-banner rw-banner-out pointer-events-none absolute left-0 z-[2]"
                style={{
                  top: Math.round(mCover * 0.24),
                  width: mCoverLeft + 24,
                  padding: "10px 26px 10px 16px",
                  background: exitColor,
                  color: exitFg,
                  border: isDark(exitColor) ? "1px solid rgba(255,255,255,0.16)" : undefined,
                }}
              >
                <div style={{ maxWidth: Math.max(116, mCoverLeft - 20) }}>
                  <div className="text-lg font-extrabold uppercase leading-[0.98] tracking-tight">
                    {exitingPerson.name}
                  </div>
                  <div className="rw-mono mt-1 truncate" style={{ color: exitSubFg }}>
                    {exitingPerson.role}
                  </div>
                </div>
              </div>
            )}

            {activePerson && (
              <div
                key={`m-banner-in-${activeIdx}`}
                className="rw-banner rw-banner-in absolute left-0 z-[2]"
                style={{
                  top: Math.round(mCover * 0.24),
                  width: mCoverLeft + 24,
                  padding: "10px 26px 10px 16px",
                  background: activeColor,
                  color: bannerFg,
                  border: isDark(activeColor) ? "1px solid rgba(255,255,255,0.16)" : undefined,
                }}
              >
                <div style={{ maxWidth: Math.max(116, mCoverLeft - 20) }}>
                  <h2
                    className="text-lg font-extrabold uppercase leading-[0.98] tracking-tight"
                    style={{ overflowWrap: "anywhere" }}
                  >
                    <span>{fullName.slice(0, shownCount)}</span>
                    {shownCount < fullName.length && (
                      <span
                        className="rw-caret ml-0.5 inline-block h-[0.82em] w-[2px] align-baseline"
                        style={{ background: bannerFg }}
                        aria-hidden="true"
                      />
                    )}
                  </h2>
                  <div className="rw-mono mt-1 truncate" style={{ color: bannerSubFg }}>
                    {activePerson.role}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              aria-label={playing ? "Pause vinyl spin" : "Spin vinyl record"}
              onClick={() => setPlaying((p) => !p)}
              className="rw-disc-wrap absolute z-[3] rounded-full"
              style={{
                left: mCoverLeft + Math.round((mCover - mVinyl) / 2),
                top: Math.round((mCover - mVinyl) / 2),
                width: mVinyl,
                height: mVinyl,
                transform: `translateX(${mVinylShift}px)`,
              }}
            >
              <span
                className="rw-disc"
                style={{ animationPlayState: playing ? "running" : "paused" }}
              >
                <span className="rw-label" style={{ background: activeColor }} />
              </span>
            </button>

            {exitingPerson && (
              <div
                key={`m-album-out-${exitingIdx}`}
                aria-hidden="true"
                className="rw-album-cover rw-album-out pointer-events-none absolute top-0 z-[4] overflow-hidden"
                style={{
                  left: mCoverLeft,
                  width: mCover,
                  height: mCover,
                  border: "1px solid rgba(255,255,255,0.18)",
                  boxShadow: "0 18px 34px -16px rgba(0,0,0,0.72)",
                }}
              >
                <img
                  src={exitingPerson.photo}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover"
                  style={photoStyle(exitingPerson, "50% 18%")}
                />
              </div>
            )}

            {activePerson && (
              <button
                key={`m-album-in-${activeIdx}`}
                type="button"
                aria-label={
                  playing
                    ? `Pause ${activePerson.name}'s record`
                    : `Play ${activePerson.name}'s record`
                }
                onClick={() => setPlaying((p) => !p)}
                className="rw-album-cover rw-album-in absolute top-0 z-[4] overflow-hidden"
                style={{
                  left: mCoverLeft,
                  width: mCover,
                  height: mCover,
                  border: "1px solid rgba(255,255,255,0.22)",
                  boxShadow: "0 18px 34px -16px rgba(0,0,0,0.74)",
                }}
              >
                <img
                  src={activePerson.photo}
                  alt={activePerson.name}
                  draggable={false}
                  className="h-full w-full object-cover"
                  style={photoStyle(activePerson, "50% 18%")}
                />
              </button>
            )}
          </div>

          {activePerson && (
            <div className="relative z-20 mt-6 flex flex-wrap items-center gap-2 px-4">
              <button
                type="button"
                aria-label="Previous member"
                onClick={() => step(-1)}
                className="rw-social !h-9 !w-9"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next member"
                onClick={() => step(1)}
                className="rw-social !h-9 !w-9"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="mx-1 h-4 w-px bg-white/15" aria-hidden="true" />
              {links.map(({ label, href, ariaLabel, title, isPersonal, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={ariaLabel}
                  title={title}
                  data-social-scope={isPersonal ? "member" : "chapter"}
                  className="rw-social !h-9 !w-9"
                  style={{
                    borderColor: `color-mix(in srgb, ${activeColor} 40%, rgba(255,255,255,0.22))`,
                  }}
                >
                  <Icon className="h-[16px] w-[16px]" strokeWidth={1.75} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="relative z-20 w-full overflow-x-auto px-3 pt-5 pb-3">
          <div className="mx-auto flex w-max items-end gap-[2px]">
            {people.map((p, i) => {
              const c = spineColor(i);
              const h = Math.round(spineHeight(i) * 0.84);
              const isSelected = activeIdx === i;
              return (
                <button
                  key={p.name}
                  type="button"
                  aria-label={`${p.name}, ${p.role}`}
                  aria-pressed={isSelected}
                  className="rw-spine shrink-0"
                  onClick={() => selectMember(i)}
                  style={{
                    width: 26,
                    height: h,
                    background: c,
                    color: isDark(c) ? "var(--rw-cream)" : "var(--rw-ink)",
                    transform: `translateY(${isSelected ? -16 : 0}px) rotate(${spineTilt(i)}deg)`,
                    outline: isSelected ? "1.5px solid rgba(255,255,255,0.75)" : undefined,
                    zIndex: isSelected ? 4 : 1,
                  }}
                >
                  <span className="rw-spine-text">
                    <b>{p.name}</b>
                    <span>{p.role}</span>
                  </span>
                  <span className="rw-ring" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={root}
      tabIndex={0}
      aria-label="Core team record shelf"
      data-first-view={!switched || undefined}
      className="rw relative flex-1 min-h-0 overflow-hidden outline-none"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          step(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          step(1);
        }
      }}
    >
      <div
        className="rw-stage-canvas absolute left-0 top-0 origin-top-left"
        style={{ width: CW, height: CH, transform: `translate(${ox}px, ${oy}px) scale(${s})` }}
      >
        {/* Deep dark backdrop without outer glow */}
        <div
          className="rw-backdrop pointer-events-none absolute inset-0"
          style={{ background: "#07090f" }}
        />

        {/* Main stage projected above the shelf */}
        <div
          className="absolute"
          style={{ left: wx0, top: WALL.top - 24, width: wallW, height: WALL.bottom - WALL.top }}
        >
          {/* Top Header Chrome */}
          <div className="relative z-20 flex items-start justify-between px-7 pt-[20px]">
            <div>
              <h1 className="text-[17px] font-medium leading-tight text-white/95">Core Team</h1>
              <div className="rw-soft text-[11px]">ACM Amritapuri · {n} members</div>
            </div>

            {!narrow && now && (
              <div className="text-right">
                <div className="text-[17px] font-medium leading-tight text-white/95">
                  {now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="rw-soft text-[11px]">
                  {now.toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </div>
              </div>
            )}
          </div>

          <div
            className="relative z-10 mt-2 h-[406px] w-full cursor-grab touch-pan-y active:cursor-grabbing"
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest("button, a")) return;
              drag.current = { x: e.clientX, from: activeIdx, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const dx = e.clientX - d.x;
              if (Math.abs(dx) > 6) d.moved = true;
              const next = clamp(d.from - Math.round(dx / (STEP * s)), 0, Math.max(0, n - 1));
              if (next !== activeIdx) setActiveIdx(next);
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerLeave={() => {
              drag.current = null;
            }}
          >
            {/* ELEMENT C (RIGHT): Large Translucent Grayscale Masked Portrait Watermark shifted right */}
            {exitingPerson && (
              <div
                key={`portrait-out-${exitingIdx}`}
                aria-hidden="true"
                className="rw-portrait-wrap rw-portrait-out pointer-events-none absolute top-[-36px] h-[440px]"
                style={{ right: narrow ? -24 : -74, width: narrow ? "54%" : "47%" }}
              >
                <img
                  src={exitingPerson.photo}
                  alt=""
                  draggable={false}
                  className="rw-portrait-img h-full w-full object-cover"
                  style={photoStyle(exitingPerson, "50% 15%")}
                />
              </div>
            )}
            {activePerson && (
              <div
                key={`portrait-in-${activeIdx}`}
                aria-hidden="true"
                className="rw-portrait-wrap rw-portrait-in pointer-events-none absolute top-[-36px] h-[440px]"
                style={{ right: narrow ? -24 : -74, width: narrow ? "54%" : "47%" }}
              >
                <img
                  src={activePerson.photo}
                  alt=""
                  draggable={false}
                  className="rw-portrait-img h-full w-full object-cover"
                  style={photoStyle(activePerson, "50% 15%")}
                />
              </div>
            )}

            {/* ELEMENT A (LEFT): Extended Thin Sharp 90-Degree Rectangular Coloured Name Banner */}
            {exitingPerson && (
              <div
                key={`banner-out-${exitingIdx}`}
                aria-hidden="true"
                className="rw-banner rw-banner-out pointer-events-none absolute z-[2]"
                style={{
                  left: bannerLeft,
                  top: coverTop + Math.round(coverSize * 0.3),
                  width: bannerWidth,
                  padding: narrow ? "12px 24px 12px 20px" : "15px 36px 15px 32px",
                  background: exitColor,
                  color: exitFg,
                  border: isDark(exitColor) ? "1px solid rgba(255,255,255,0.16)" : undefined,
                }}
              >
                <div style={{ maxWidth: bannerTextMaxW }}>
                  <div
                    className="font-extrabold uppercase tracking-tight"
                    style={{
                      fontSize: narrow ? 20 : 32,
                      lineHeight: 0.96,
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {exitingPerson.name}
                  </div>
                  <div className="rw-mono mt-1.5" style={{ color: exitSubFg }}>
                    {exitingPerson.role}
                  </div>
                </div>
              </div>
            )}

            {activePerson && (
              <div
                key={`banner-in-${activeIdx}`}
                className="rw-banner rw-banner-in absolute z-[2]"
                style={{
                  left: bannerLeft,
                  top: coverTop + Math.round(coverSize * 0.3),
                  width: bannerWidth,
                  padding: narrow ? "12px 24px 12px 20px" : "15px 36px 15px 32px",
                  background: activeColor,
                  color: bannerFg,
                  border: isDark(activeColor) ? "1px solid rgba(255,255,255,0.16)" : undefined,
                }}
              >
                <div style={{ maxWidth: bannerTextMaxW }}>
                  <h2
                    className="font-extrabold uppercase tracking-tight"
                    style={{
                      fontSize: narrow ? 20 : 32,
                      lineHeight: 0.96,
                      letterSpacing: "-0.03em",
                      overflowWrap: "anywhere",
                    }}
                  >
                    <span>{fullName.slice(0, shownCount)}</span>
                    {shownCount < fullName.length && (
                      <span
                        className="rw-caret ml-0.5 inline-block h-[0.82em] w-[2px] align-baseline"
                        style={{ background: bannerFg }}
                        aria-hidden="true"
                      />
                    )}
                  </h2>
                  <div className="rw-mono mt-1.5" style={{ color: bannerSubFg }}>
                    {activePerson.role}
                  </div>
                </div>
              </div>
            )}

            {/* Controls + Member Social Links positioned cleanly beneath the banner */}
            {activePerson && (
              <div
                className="absolute z-20 flex flex-wrap items-center gap-2"
                style={{
                  left: narrow ? 20 : 32,
                  top: coverTop + coverSize + (narrow ? 22 : 34) - 24,
                }}
              >
                <button
                  type="button"
                  aria-label="Previous member"
                  onClick={() => step(-1)}
                  className="rw-social !h-9 !w-9"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next member"
                  onClick={() => step(1)}
                  className="rw-social !h-9 !w-9"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="mx-1 h-4 w-px bg-white/15" aria-hidden="true" />
                {links.map(({ label, href, ariaLabel, title, isPersonal, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={ariaLabel}
                    title={title}
                    data-social-scope={isPersonal ? "member" : "chapter"}
                    className="rw-social !h-9 !w-9"
                    style={{
                      borderColor: `color-mix(in srgb, ${activeColor} 40%, rgba(255,255,255,0.22))`,
                    }}
                  >
                    <Icon className="h-[16px] w-[16px]" strokeWidth={1.75} />
                  </a>
                ))}
              </div>
            )}

            {/* ELEMENT B (CENTRE): Square Full-Colour Album Cover overlapping banner + Vinyl + Tonearm */}
            {/* Peeking Vinyl Record Disc with Yellow Centre Label */}
            <button
              type="button"
              aria-label={playing ? "Pause vinyl spin" : "Spin vinyl record"}
              onClick={() => setPlaying((p) => !p)}
              className="rw-disc-wrap absolute z-[3] rounded-full"
              style={{
                left: coverLeft + Math.round((coverSize - vinylSize) / 2),
                top: coverTop + Math.round((coverSize - vinylSize) / 2),
                width: vinylSize,
                height: vinylSize,
                transform: `translateX(${vinylShift}px)`,
              }}
            >
              <span
                className="rw-disc"
                style={{ animationPlayState: playing ? "running" : "paused" }}
              >
                <span className="rw-label" style={{ background: activeColor }} />
              </span>
            </button>

            {/* Exiting album cover */}
            {exitingPerson && (
              <div
                key={`album-out-${exitingIdx}`}
                aria-hidden="true"
                className="rw-album-cover rw-album-out pointer-events-none absolute z-[4] overflow-hidden"
                style={{
                  left: coverLeft,
                  top: coverTop,
                  width: coverSize,
                  height: coverSize,
                  border: "1px solid rgba(255,255,255,0.18)",
                  boxShadow: "0 18px 34px -16px rgba(0,0,0,0.72)",
                }}
              >
                <img
                  src={exitingPerson.photo}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover"
                  style={photoStyle(exitingPerson, "50% 18%")}
                />
              </div>
            )}

            {/* Active Square Full-Colour Album Cover sliding from the right */}
            {activePerson && (
              <button
                key={`album-in-${activeIdx}`}
                type="button"
                aria-label={
                  playing
                    ? `Pause ${activePerson.name}'s record`
                    : `Play ${activePerson.name}'s record`
                }
                onClick={() => setPlaying((p) => !p)}
                className="rw-album-cover rw-album-in absolute z-[4] overflow-hidden"
                style={{
                  left: coverLeft,
                  top: coverTop,
                  width: coverSize,
                  height: coverSize,
                  border: "1px solid rgba(255,255,255,0.22)",
                  boxShadow: "0 18px 34px -16px rgba(0,0,0,0.74)",
                }}
              >
                <img
                  src={activePerson.photo}
                  alt={activePerson.name}
                  draggable={false}
                  className="h-full w-full object-cover"
                  style={photoStyle(activePerson, "50% 18%")}
                />
              </button>
            )}
          </div>
        </div>

        {/* Bookshelf at bottom — existing design, colours & member ordering preserved */}
        <div
          className="rw-shadow absolute"
          style={{ left: rowX - 6, top: LEDGE.foot - 3, width: pitch * n + 12 }}
        />
        {people.map((p, i) => {
          const c = spineColor(i),
            h = spineHeight(i),
            isSelected = activeIdx === i;
          const lift = isSelected ? 34 : hover === i ? 12 : 0;
          return (
            <button
              key={p.name}
              type="button"
              aria-label={`${p.name}, ${p.role}`}
              aria-pressed={isSelected}
              className="rw-spine absolute"
              onClick={() => selectMember(i)}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              style={{
                left: rowX + i * pitch,
                top: LEDGE.foot - h,
                width: sw,
                height: h,
                background: c,
                color: isDark(c) ? "var(--rw-cream)" : "var(--rw-ink)",
                transform: `translateY(${-lift}px) rotate(${spineTilt(i)}deg)`,
                outline: isSelected ? "1.5px solid rgba(255,255,255,0.75)" : undefined,
                zIndex: isSelected ? 4 : hover === i ? 3 : 1,
              }}
            >
              <span className="rw-spine-text">
                <b>{p.name}</b>
                <span>{p.role}</span>
              </span>
              <span className="rw-ring" />
              {hover === i && !isSelected && (
                <span className="rw-tip">
                  <b>{p.name}</b> <span>{p.role}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
