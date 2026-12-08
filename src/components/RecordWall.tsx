import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Github, Instagram, Linkedin } from "lucide-react";
import room from "@/assets/record-wall-room.webp.asset.json";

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

// Everything is laid out on the room photo's 1600 x 893 canvas, then scaled as one piece.
const CW = 1600,
  CH = 893;
const WALL = { x0: 288, x1: 1312, top: 62, bottom: 640 };
const LEDGE = { x0: 400, x1: 1200, foot: 669 };
const SLEEVE = 260,
  DISC = 236,
  STEP = 155;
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
const ms = (d: number) =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : d;
const photoStyle = (p: WallPerson) =>
  p.photoPosition || p.photoScale || p.photoOrigin
    ? {
        objectPosition: p.photoPosition,
        transform: p.photoScale ? `scale(${p.photoScale})` : undefined,
        transformOrigin: p.photoOrigin,
      }
    : undefined;

export function RecordWall({ people, socials }: { people: WallPerson[]; socials: WallSocials }) {
  const n = people.length;
  const root = useRef<HTMLDivElement>(null);
  const sleeveRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [box, setBox] = useState({ w: 1152, h: 648 });
  const [focus, setFocus] = useState(0);
  const [out, setOut] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setBox({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => {
      ro.disconnect();
      clearInterval(t);
      clearTimeout(timer.current);
    };
  }, []);

  // Scale: always cover the tab, and zoom in on the wall when there is room to.
  const s = Math.max(box.w / CW, box.h / CH, Math.min(box.h / 690, box.w / 1045));
  const ox = clamp(box.w / 2 - 800 * s, box.w - CW * s, 0);
  const oy = clamp(box.h / 2 - 388 * s, box.h - CH * s, 0);
  const vx0 = -ox / s,
    vx1 = (box.w - ox) / s;
  const wx0 = Math.max(WALL.x0, vx0 + 8),
    wx1 = Math.min(WALL.x1, vx1 - 8);
  const wallW = wx1 - wx0,
    cx = wallW / 2,
    narrow = wallW < 700;
  const lx0 = Math.max(LEDGE.x0, vx0 + 8),
    lx1 = Math.min(LEDGE.x1, vx1 - 8);
  const pitch = Math.min(31.5, (lx1 - lx0) / n),
    sw = pitch - 1.5;
  const rowX = clamp(wx0 + cx - (pitch * n) / 2, lx0, Math.max(lx0, lx1 - pitch * n));
  const sleeveLeft = wx0 + cx - SLEEVE / 2 - (narrow ? 60 : 30);
  const sleeveTop = WALL.top + (narrow ? 104 : 143);

  const frames = (i: number): Keyframe[] => {
    const h = spineHeight(i);
    const dx = rowX + i * pitch - sleeveLeft,
      dy = LEDGE.foot - h - sleeveTop;
    return [
      {
        transform: `translate(${dx}px, ${dy}px) scale(${sw / SLEEVE}, ${h / SLEEVE})`,
        filter: "brightness(0.7)",
      },
      {
        transform: `translate(${dx * 0.55 + SLEEVE * 0.17}px, ${dy * 0.22}px) scale(0.25, 0.86)`,
        filter: "brightness(0.9)",
        offset: 0.5,
      },
      { transform: "none", filter: "none" },
    ];
  };
  const framesRef = useRef(frames);
  framesRef.current = frames;

  useLayoutEffect(() => {
    if (out === null) return;
    const el = sleeveRef.current;
    if (!el) return;
    setOpen(false);
    setPlaying(false);
    const a = el.animate(framesRef.current(out), {
      duration: ms(820),
      easing: "cubic-bezier(.3,.7,.2,1)",
    });
    const t = setTimeout(() => setOpen(true), ms(820));
    return () => {
      clearTimeout(t);
      a.cancel();
    };
  }, [out]);

  const pull = (i: number) => {
    if (closing) return;
    const j = clamp(i, 0, n - 1);
    setFocus(j);
    setOut(j);
  };
  const putBack = () => {
    if (out === null || closing) return;
    const i = out;
    setOpen(false);
    setPlaying(false);
    setClosing(true);
    timer.current = setTimeout(() => {
      const done = () => {
        setOut(null);
        setClosing(false);
      };
      const el = sleeveRef.current;
      if (!el) return done();
      el.animate([...framesRef.current(i)].reverse(), {
        duration: ms(520),
        easing: "cubic-bezier(.4,0,.6,1)",
        fill: "forwards",
      }).onfinish = done;
    }, ms(220));
  };
  const step = (d: number) =>
    out !== null ? pull(out + d) : setFocus((f) => clamp(f + d, 0, n - 1));

  const person = out !== null ? people[out] : undefined;
  const shown = people[focus];
  const links = person
    ? [
        { label: "Instagram", href: person.instagram ?? socials.instagram, Icon: Instagram },
        { label: "LinkedIn", href: person.linkedin ?? socials.linkedin, Icon: Linkedin },
        { label: "GitHub", href: person.github ?? socials.github, Icon: Github },
      ]
    : [];

  return (
    <div
      ref={root}
      tabIndex={0}
      aria-label="Core team record wall"
      className="rw relative h-full min-h-[440px] overflow-hidden outline-none"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          step(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          step(1);
        } else if (e.key === "Escape") putBack();
      }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: CW, height: CH, transform: `translate(${ox}px, ${oy}px) scale(${s})` }}
      >
        <img src={room.url} alt="" draggable={false} className="absolute inset-0 h-full w-full" />

        {/* Interface projected on the wall */}
        <div
          className="absolute"
          style={{ left: wx0, top: WALL.top, width: wallW, height: WALL.bottom - WALL.top }}
        >
          <div className="absolute left-7 top-[22px]">
            <div className="text-[17px] font-medium leading-tight">Core Team</div>
            <div className="rw-soft text-[11px]">ACM Amritapuri · {n} members</div>
          </div>
          {!narrow && now && (
            <div className="absolute right-7 top-[22px] text-right">
              <div className="text-[17px] font-medium leading-tight">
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
          <div className="rw-toggle rw-mono absolute left-1/2 top-[26px] flex -translate-x-1/2">
            <button data-on={out === null} onClick={putBack}>
              Wall
            </button>
            <button data-on={out !== null} onClick={() => pull(focus)}>
              Shelf
            </button>
          </div>

          {/* Cover row */}
          <div
            className="rw-fade absolute inset-x-0 top-[158px] h-[250px] cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing"
            style={{
              opacity: out === null ? 1 : 0,
              transform: out === null ? "none" : "translateY(18px)",
              pointerEvents: out === null ? "auto" : "none",
            }}
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, from: focus, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const dx = e.clientX - d.x;
              if (Math.abs(dx) > 6) d.moved = true;
              setFocus(clamp(d.from - Math.round(dx / (STEP * s)), 0, n - 1));
            }}
            onPointerUp={() => {
              const d = drag.current;
              drag.current = null;
              if (d?.moved) drag.current = { ...d, x: NaN };
            }}
            onPointerLeave={() => {
              drag.current = null;
            }}
          >
            {people.map((p, j) => {
              const on = j === focus;
              const x = cx - 60 + (j - focus) * STEP + (j > focus ? 22 : j < focus ? -22 : 0);
              return (
                <button
                  key={p.name}
                  aria-label={on ? `Pull ${p.name}'s record` : p.name}
                  className="rw-cover absolute left-0 top-5 h-[150px] w-[150px] overflow-hidden rounded"
                  style={{
                    transform: `translateX(${x}px) scale(${on ? 1.3 : 1})`,
                    zIndex: on ? 2 : 1,
                  }}
                  onClick={() => {
                    const d = drag.current;
                    drag.current = null;
                    if (d?.moved) return;
                    if (on) pull(j);
                    else setFocus(j);
                  }}
                >
                  <img
                    src={p.photo}
                    alt=""
                    draggable={false}
                    style={photoStyle(p)}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
            {shown && (
              <div
                key={focus}
                className="rw-caption absolute left-0 top-[235px] w-full text-center text-[12px] leading-snug"
              >
                <div className="font-semibold">{shown.name}</div>
                <div>{shown.role}</div>
                {shown.area && <div className="rw-soft">{shown.area}</div>}
              </div>
            )}
          </div>

          <div
            className="rw-fade rw-mono rw-soft absolute inset-x-0 top-[430px] text-center"
            style={{ opacity: out === null ? 1 : 0 }}
          >
            Pull a record from the shelf
          </div>

          {/* Name block and social links, shown once a record is out */}
          <div
            className="rw-fade absolute bottom-[122px] left-7"
            style={{
              maxWidth: narrow ? "58%" : 308,
              opacity: open ? 1 : 0,
              transform: open ? "none" : "translateY(14px)",
            }}
          >
            <div className="rw-mono">{person?.role}</div>
            <div
              className="mt-1.5 font-extrabold uppercase"
              style={{
                fontSize: narrow ? 27 : 40,
                lineHeight: 0.92,
                letterSpacing: "-0.04em",
                overflowWrap: "anywhere",
              }}
            >
              {person?.name}
            </div>
            <div className="rw-mono rw-soft mt-2">
              {[person?.area, "ACM Amritapuri"].filter(Boolean).join(" · ")}
            </div>
          </div>
          <div
            className="rw-card rw-fade absolute bottom-[122px] right-7 flex items-center gap-2.5 p-3"
            style={{
              opacity: open ? 1 : 0,
              transform: open ? "none" : "translateY(14px)",
              pointerEvents: open ? "auto" : "none",
            }}
          >
            {links.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${person?.name} on ${label}`}
                title={label}
                className="rw-social"
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={1.7} />
              </a>
            ))}
          </div>
        </div>

        {/* Vinyl, tonearm and sleeve */}
        {out !== null && person && (
          <>
            <button
              aria-label={playing ? "Stop the record" : "Spin the record"}
              onClick={() => setPlaying((p) => !p)}
              className="rw-disc-wrap absolute rounded-full"
              style={{
                left: sleeveLeft + 12,
                top: sleeveTop + 12,
                width: DISC,
                height: DISC,
                opacity: open ? 1 : 0,
                transform: `translateX(${open ? 128 : 0}px)`,
                pointerEvents: open ? "auto" : "none",
              }}
            >
              <span
                className="rw-disc"
                style={{ animationPlayState: playing ? "running" : "paused" }}
              >
                <span className="rw-label" style={{ background: spineColor(out) }} />
              </span>
            </button>
            <div
              className="rw-arm absolute"
              style={{
                left: sleeveLeft + 402,
                top: sleeveTop + 18,
                opacity: open ? 1 : 0,
                transform: `rotate(${playing ? 27 : -8}deg)`,
              }}
            >
              <i />
              <b />
              <em />
            </div>
            <button
              key={out}
              ref={sleeveRef}
              aria-label="Put the record back"
              onClick={putBack}
              className="rw-sleeve absolute origin-top-left overflow-hidden rounded-[3px]"
              style={{ left: sleeveLeft, top: sleeveTop, width: SLEEVE, height: SLEEVE }}
            >
              <img
                src={person.photo}
                alt={person.name}
                draggable={false}
                style={photoStyle(person)}
                className="h-full w-full object-cover"
              />
            </button>
          </>
        )}

        {/* Shelf */}
        <div
          className="rw-shadow absolute"
          style={{ left: rowX - 6, top: LEDGE.foot - 3, width: pitch * n + 12 }}
        />
        {people.map((p, i) => {
          const c = spineColor(i),
            h = spineHeight(i),
            pulled = out === i;
          const lift = pulled ? 34 : hover === i ? 12 : 0;
          return (
            <button
              key={p.name}
              aria-label={`${p.name}, ${p.role}`}
              className="rw-spine absolute"
              onClick={() => pull(i)}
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
                filter: pulled ? "brightness(0.82)" : "none",
                zIndex: hover === i ? 3 : 1,
              }}
            >
              <span className="rw-spine-text">
                <b>{p.name}</b>
                <span>{p.role}</span>
              </span>
              <span className="rw-ring" />
              {hover === i && !pulled && (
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
