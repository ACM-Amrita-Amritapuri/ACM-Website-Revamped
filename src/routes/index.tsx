import { createFileRoute } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { RecordWall } from "@/components/RecordWall";
import { EventGallery, type GalleryEvent } from "@/components/EventGallery";
import { SigArchive } from "@/components/SigArchive";
import fpvPoster from "@/assets/event-fpv-drone.webp.asset.json";
import olympiadPoster from "@/assets/event-programming-olympiad.webp.asset.json";
import unityPoster from "@/assets/event-unity-bootcamp.webp.asset.json";
import openHousePoster from "@/assets/event-open-house.webp.asset.json";
import algoQuestPoster from "@/assets/event-algo-quest.webp.asset.json";
import { Home, BookOpen, Calendar, Users, GraduationCap, History, Lock, ChevronLeft, ChevronRight, RotateCw, X, Plus, Sun, Moon, type LucideIcon } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ACM Amritapuri — Fueling curiosity" },
      { name: "description", content: "ACM Amritapuri is where curious students build, research, compete, and shape what comes next." },
      { property: "og:title", content: "ACM Amritapuri — Fueling curiosity" },
      { property: "og:description", content: "Explore ACM Amritapuri's SIGs, events, core team, faculty and alumni." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type PageId = "home" | "about" | "events" | "team" | "faculty" | "alumni";
const PAGES: Record<PageId, { title: string; icon: LucideIcon; url: string }> = {
  home: { title: "Home", icon: Home, url: "acm.amritapuri/home" },
  about: { title: "SIGs", icon: BookOpen, url: "acm.amritapuri/sigs" },
  events: { title: "Events", icon: Calendar, url: "acm.amritapuri/events" },
  team: { title: "Core Team", icon: Users, url: "acm.amritapuri/core" },
  faculty: { title: "Faculty", icon: GraduationCap, url: "acm.amritapuri/faculty" },
  alumni: { title: "Alumni", icon: History, url: "acm.amritapuri/alumni" },
};
type Tab = { id: number; page: PageId };
let nextId = 2;

const ScrollCtx = createContext(0);
/** Moves its children at a different speed than the scroll — the parallax layer. */
function Px({ speed, children, className = "" }: { speed: number; children: ReactNode; className?: string }) {
  const y = useContext(ScrollCtx);
  return <div className={`will-change-transform ${className}`} style={{ transform: `translate3d(0, ${y * speed}px, 0)` }}>{children}</div>;
}

function Index() {
  const [tabs, setTabs] = useState<Tab[]>([{ id: 1, page: "home" }]);
  const [active, setActive] = useState(1);
  const [scrollY, setScrollY] = useState(0);
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = window.localStorage.getItem("acm-theme");
    return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const raf = useRef(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    window.localStorage.setItem("acm-theme", dark ? "dark" : "light");
  }, [dark]);

  const open = (page: PageId) => {
    const id = nextId++;
    setTabs((t) => [...t, { id, page }]);
    setActive(id);
    setScrollY(0);
  };
  const close = (id: number) => {
    setTabs((t) => {
      const i = t.findIndex((x) => x.id === id);
      const rest = t.filter((x) => x.id !== id);
      if (rest.length === 0) {
        const nid = nextId++;
        setActive(nid);
        return [{ id: nid, page: "home" }];
      }
      if (id === active) setActive((rest[Math.max(0, i - 1)] ?? rest[0]!).id);
      return rest;
    });
  };
  const current = tabs.find((t) => t.id === active) ?? tabs[0]!;
  const L = ({ to, children }: { to: PageId; children: ReactNode }) => (
    <button onClick={() => open(to)} className="font-medium text-primary hover:underline">{children}</button>
  );

  return (
    <main className="min-h-screen w-full p-0">
      <div className="flex h-screen w-full flex-col overflow-hidden bg-card">
        <div className="flex items-center gap-2 border-b bg-chrome px-3 pt-2 backdrop-blur-xl">
          <div className="mr-2 flex gap-2 pb-2">
            <span className="h-3 w-3 rounded-full bg-dot-red" />
            <span className="h-3 w-3 rounded-full bg-dot-yellow" />
            <span className="h-3 w-3 rounded-full bg-dot-green" />
          </div>
          <div className="flex flex-1 items-end gap-1 overflow-x-auto">
            {tabs.map((t) => {
              const p = PAGES[t.page];
              const on = t.id === active;
              const I = p.icon;
              return (
                <div key={t.id} onClick={() => { setActive(t.id); setScrollY(0); }}
                  className={`tab-enter group flex min-w-[120px] max-w-[200px] shrink-0 cursor-pointer items-center gap-2 rounded-t-lg px-3 py-1.5 text-xs font-medium transition-colors ${on ? "bg-card text-foreground" : "text-chrome-foreground hover:bg-tab"}`}>
                  <I className="h-3.5 w-3.5" />
                  <span className="flex-1 truncate">{p.title}</span>
                  <button aria-label={`Close ${p.title}`} onClick={(e) => { e.stopPropagation(); close(t.id); }} className="rounded-full p-0.5 opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"><X className="h-3 w-3" /></button>
                </div>
              );
            })}
            <button aria-label="New tab" onClick={() => open("home")} className="mb-1 rounded-full p-1 text-chrome-foreground hover:bg-tab"><Plus className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="flex items-center gap-3 border-b bg-card px-4 py-2 text-sm">
          <div className="flex gap-1 text-muted-foreground"><ChevronLeft className="h-4 w-4" /><ChevronRight className="h-4 w-4" /><RotateCw className="ml-1 h-3.5 w-3.5" /></div>
          <div className="mx-auto flex w-full max-w-md items-center justify-center gap-1.5 truncate rounded-lg bg-secondary px-4 py-1 text-xs text-muted-foreground"><Lock className="h-3 w-3" /> {PAGES[current.page].url}</div>
          <nav className="hidden gap-1 md:flex">
            {(Object.keys(PAGES) as PageId[]).filter((k) => k !== "home").map((k) => (
              <button key={k} onClick={() => open(k)} className="rounded-md px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">{PAGES[k].title}</button>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setDark((value) => !value)}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-foreground transition-colors hover:bg-accent"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <div key={current.id} className="tab-enter relative flex-1 overflow-y-auto overflow-x-hidden"
          onScroll={(e) => { const y = e.currentTarget.scrollTop; cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => setScrollY(y)); }}>
          <ScrollCtx.Provider value={scrollY}>
            <Page page={current.page} L={L} open={open} />
          </ScrollCtx.Provider>
        </div>
      </div>
    </main>
  );
}

/** Fades and lifts content into place the first time it scrolls into view; all items land on the same level. */
function Reveal({ children, i = 0 }: { children: ReactNode; i?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="h-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ transitionDelay: `${(i % 8) * 70}ms`, opacity: seen ? 1 : 0, transform: seen ? "none" : "translateY(28px) scale(0.98)" }}>
      {children}
    </div>
  );
}

/** 3D tunnel of photo cards flying toward the viewer. */
function TunnelHero({ children }: { children: ReactNode }) {
  const y = useContext(ScrollCtx);
  const photos = [...CORE, ...FACULTY, ...(ALUMNI["2025-26"] ?? [])].map((p) => p.photo);
  const RINGS = 7, PER = 10;
  return (
    <section className="relative flex h-[88%] min-h-[520px] items-center justify-center overflow-hidden bg-foreground text-background">
      <div className="pointer-events-none absolute inset-0" style={{ perspective: "700px", perspectiveOrigin: `50% ${50 - y * 0.03}%` }}>
        <div className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transformStyle: "preserve-3d", transform: `rotateZ(${y * 0.05}deg)` }}>
          {Array.from({ length: RINGS }).map((_, r) => (
            <div key={r} className="tunnel-ring absolute left-0 top-0" style={{ transformStyle: "preserve-3d", animationDelay: `${(-r * 14) / RINGS}s` }}>
              {Array.from({ length: PER }).map((_, k) => {
                const ph = photos[(r * PER + k) % photos.length]!;
                return (
                  <div key={k} className="absolute -left-[70px] -top-[45px] h-[90px] w-[140px] overflow-hidden rounded-lg shadow-soft"
                    style={{ transform: `rotateZ(${(360 / PER) * k + r * 18}deg) translateY(330px) rotateX(90deg)` }}>
                    <img src={img(ph)} alt="" className="h-full w-full object-cover opacity-80" />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--foreground)_0%,transparent_35%,transparent_60%,var(--foreground)_100%)]" />
      <div className="relative max-w-3xl px-6 text-center" style={{ transform: `translateY(${y * 0.3}px)`, opacity: Math.max(0, 1 - y / 450) }}>{children}</div>
    </section>
  );
}

function Hero({ eyebrow, title, sub, children }: { eyebrow: string; title: ReactNode; sub?: string; children?: ReactNode }) {
  const y = useContext(ScrollCtx);
  return (
    <section className="relative flex min-h-[78%] items-center justify-center overflow-hidden px-6 py-24 text-center">
      <Px speed={0.5} className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-10 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
      </Px>
      <Px speed={0.25} className="pointer-events-none absolute inset-0">
        <div className="absolute -left-10 top-1/3 h-56 w-56 rounded-full bg-hero-to/10 blur-2xl" />
        <div className="absolute -right-10 top-1/4 h-72 w-72 rounded-full bg-primary/10 blur-2xl" />
      </Px>
      <div className="relative max-w-3xl" style={{ transform: `translateY(${y * 0.35}px)`, opacity: Math.max(0, 1 - y / 450) }}>
        <p className="hero-in mb-4 text-sm font-semibold text-primary">{eyebrow}</p>
        <h1 style={{ animationDelay: "120ms" }} className="hero-in text-gradient pb-2 text-5xl font-bold leading-[1.1] tracking-tight sm:text-7xl">{title}</h1>
        {sub && <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground sm:text-xl">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

const Section = ({ children }: { children: ReactNode }) => <section className="relative mx-auto max-w-5xl px-6 pb-24">{children}</section>;
const Card = ({ children }: { children: ReactNode }) => <div className="card-glow h-full rounded-2xl bg-secondary p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-soft">{children}</div>;
const Primary = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button onClick={onClick} className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">{children}</button>;

const img = (f: string) => `/team/${f}.webp`;
type Person = { name: string; role: string; area?: string; photo: string };
const P = (name: string, role: string, photo: string, area?: string): Person => (area ? { name, role, photo, area } : { name, role, photo });

const STATS = [["08", "Hackathon awards"], ["100+", "Projects shipped"], ["26", "Events hosted"], ["08", "Research papers"]];
const SIGS = [
  { id: "01", title: "SIG AI", subtitle: "Artificial Intelligence", desc: "Research, machine learning, intelligent products, and experiments that move beyond notebooks.", wins: ["Hack the Plan winners", "Commercially deployed software"] },
  { id: "02", title: "Web & App", subtitle: "Web and App Development", desc: "Product-minded developers shipping experiences that solve real problems on campus and beyond.", wins: ["ICPC Asia-West finalists", "Two Smart India Hackathon awards"] },
  { id: "03", title: "SIG Cyber", subtitle: "Cybersecurity", desc: "A home for security researchers, CTF players, and people curious about how systems break.", wins: ["Adversary CTF winner at c0c0n", "Dome CTF runner-up"] },
  { id: "04", title: "Glitch", subtitle: "Game Development", desc: "Games, interactive worlds, creative tooling, and the strange ideas that make play memorable.", wins: ["GameJam winners", "Multiple research internships"] },
];
const HIGHLIGHTS = [
  ["National stage", "Adversary CTF winners at c0c0n", "SIG Cyber · 2023"],
  ["Competitive coding", "ICPC Asia-West regional finalists", "Team ACM Amritapuri"],
  ["Innovation", "Two teams awarded at Smart India Hackathon", "Student Projects · 2022"],
];
const GOALS = [
  ["Vision", "We envision a peaceful world where computing solves societal issues through skilled, self-motivated students."],
  ["Mission", "Inspire computing students to excel creatively, making a profound positive impact on society."],
  ["Values", "We back inclusive computer science education, emphasizing teamwork and problem-solving skills."],
];
const EVENTS: GalleryEvent[] = [
  { year: "2025–2026", title: "ACM Ideathon", type: "Ideation & Innovation Event", date: "2025–2026", format: "Collaborative ideation", audience: "Students", text: "An event bringing together creative minds to share ideas, collaborate, and showcase innovative solutions.", tags: ["Ideation", "Innovation", "Collaboration"], image: "/events/ideathon-auditorium.webp", aspect: 400 / 382, tone: "#3A3550" },
  { year: "2025–2026", title: "ACM Ideathon", type: "Ideation & Innovation Event", date: "2025–2026", format: "Collaborative ideation", audience: "Students", text: "An event bringing together creative minds to share ideas, collaborate, and showcase innovative solutions.", tags: ["Ideation", "Innovation", "Collaboration"], image: "/events/ideathon-team.webp", aspect: 480 / 365, tone: "#3A3550" },
  { year: "2024", title: "EvoLUMIN", type: "National Tech Hackathon", date: "26–27 October 2024", format: "36-hour grand finale", audience: "Students across India", text: "A national innovation challenge built around meaningful real-world problems. More than 250 teams registered, 65 ideas were submitted, and 25 finalist teams came together at Amritapuri for an intense offline build.", tags: ["Healthcare", "Agriculture", "Sustainable Development"], href: "https://evo-lumin.vercel.app/", tone: "#3A3550" },
  { year: "2023", title: "Algo Quest", type: "Team Coding Quest", date: "10 August 2023", format: "Teams of 4–5", audience: "Student teams", text: "A treasure-map themed coding quest where teams of four to five competed for a ₹450 prize pool.", tags: ["Algorithms", "Team challenge", "Prize pool ₹450"], image: algoQuestPoster.url, aspect: 877 / 1240 },
  { year: "2025", title: "ACM Summer School", type: "Technology Outreach Program", date: "Summer 2025", format: "Immersive hands-on program", audience: "Young technology learners", text: "A beginner-friendly technology adventure designed around learning by doing, connecting with experts, and building alongside other curious students.", tags: ["AI & ML", "Cybersecurity", "Web & App", "Game Development", "Robotics & Aerospace"], href: "https://aseam.acm.org/summerschool/", tone: "#C8643A" },
  { year: "2023", title: "ACM Open House", type: "Club Showcase", date: "23 May 2023 · 4:30 PM", format: "Interactive session at Acharya Hall", audience: "Anyone curious about ACM", text: "An interactive session showcasing our members' projects and what the club has to offer to expand your capabilities.", tags: ["Member projects", "Showcase", "Acharya Hall"], image: openHousePoster.url, aspect: 819 / 1024 },
  { year: "2025", title: "OLabs Hackathon", type: "National Education Hackathon", date: "28 Feb – 1 Mar 2025", format: "36-hour offline finale", audience: "Students & industry professionals", text: "A national hackathon focused on reimagining virtual education through creative, practical, and scalable technology for the OLabs learning platform.", tags: ["AI", "Cybersecurity", "VR / AR", "Data Science", "IoT", "LLMs"], href: "https://www.amrita.edu/events/olabs-hackathon/", tone: "#2F6F6A" },
  { year: "2023", title: "Unity Bootcamp", type: "Vidyut 2023 Workshop", date: "24–28 April & 5 May 2023", format: "Virtual sessions + 5-hour final session", audience: "Vidyut 2023 participants", text: "Creating immersive AR experiences: live Unity 3D training by TiltLabs, with internships for top performers, workshop certificates and goodies from the Glitch club.", tags: ["Unity 3D", "AR", "TiltLabs", "Glitch"], image: unityPoster.url, aspect: 877 / 1240 },
  { year: "2024", title: "Bridge Course", type: "First-Year Foundation Program", date: "Two-month program", format: "Theory + practical sessions", audience: "First-year engineering students", text: "A guided transition from school to college that helps new students explore technical fields, build foundational skills, and discover the direction they want to pursue.", tags: ["Artificial Intelligence", "Cybersecurity", "Competitive Programming", "Web Development"], tone: "#A8842C" },
  { year: "2023", title: "Demystifying FPV Drone Technology", type: "Vidyut 2023 Workshop", date: "5–6 May 2023", format: "Two-day hands-on workshop", audience: "Vidyut 2023 participants", text: "Everything from building to flying an FPV drone, with a certificate from Qoptars and iTIC IIT Hyderabad, free FPV simulation software and internship opportunities.", tags: ["FPV drones", "Simulation", "Qoptars"], image: fpvPoster.url, aspect: 900 / 1125 },
  { year: "2023", title: "Amrita Programming Olympiad '23", type: "Coding Competition", date: "5–6 May 2023", format: "Two-day contest at Vidyut 2023", audience: "School & college students", text: "A coding contest to unleash your coding prowess, with prizes worth ₹25K for the top ten performers and participation certificates for all.", tags: ["Competitive programming", "Prizes worth ₹25K", "Vidyut 2023"], image: olympiadPoster.url, aspect: 900 / 1274 },
];
const CORE = [
  P("Anaswara A", "Chair", "anashwara", "Core Committee"), P("Sanjay", "Vice Chair", "sanjay", "SIG AI"), P("Nishanth", "Vice Chair", "nishanth", "SIG AI"),
  P("Sreelaya", "Secretary", "sreelaya", "Core Committee"), P("Punit", "Treasurer & SIG AI Lead", "punit", "SIG AI"), P("Sai Anand", "Web Master", "sai-anand", "SIG Web & App"),
  P("Semin", "Cyber SIG Lead", "semin", "SIG Cyber"), P("Mounish", "SIG Glitch Lead", "mounish", "SIG Glitch"), P("Sreejith", "Web & App Development Lead", "sreejith", "SIG Web & App"),
  P("Mohith", "AI Co-Lead", "mohith", "SIG AI"), P("Poonguzhaly", "Cyber Co-Lead", "poonguzhaly", "SIG Cyber"), 
  P("Anirudh", "Web & App Core Member", "anirudh", "SIG Web & App"), P("Rajmohith", "Cyber Core Member", "rajmohith", "SIG Cyber"), P("Tenisha", "Cyber Core Member", "tenisha", "SIG Cyber"),
];
const CLUB_SOCIALS = { instagram: "https://www.instagram.com/acm.amrita/", linkedin: "https://www.linkedin.com/company/acm-student-chapter-amrita-amritapuri/", github: "https://github.com/ACM-Amrita-Amritapuri" };
const FACULTY = [
  P("Dr. Jyothisha Nair", "Chairperson", "jyothishanair"), P("Mr. P.K Binu", "Faculty Sponsor", "binupk"), P("Dr. Swaminathan J", "Executive Committee Member", "swaminathanj"),
  P("Dr. Geetha M", "Executive Committee Member", "geethamam"), P("Dr. Gopakumar G", "Executive Committee Member", "gopakumarg"), P("Dr. Lekshmi S. Nair", "Executive Committee Member", "lakshmi_mam"),
  P("Shalu Murali", "Executive Committee Member", "shalu_sir"), P("Priya M", "Executive Committee Member", "priyamam"),
];
const ALUMNI: Record<string, Person[]> = {
  "2025-26": [P("Vasu", "Chair / Cyber Lead", "vasu"), P("Johan Rajesh", "Vice Chair / App & Web Head", "johan"), P("Abinav Manoj", "Vice Chair", "abhinav2"), P("Ananthakrishnan S", "Webmaster / Treasurer", "ananthan"), P("Keerthana", "Secretary", "keerthana"), P("Advyth", "AI Lead", "advyth1"), P("Vaishnav", "App Development Lead", "vasihnav2"), P("Ghanasyam", "Web Development Lead", "shyam"), P("Abhinav G Nair", "Glitch Lead", "abhinavglitch"), P("Aditi S", "Media Lead", "aditi")],
  "2024-25": [P("Akhil Menon M", "Alumni Advisor", "akhil"), P("Hari G Narayan", "Alumni Advisor", "hari-blow"), P("Gowri P Shenoy", "Alumni Advisor", "gps-2"), P("Ajan S", "Alumni Advisor", "ajan"), P("Lokesh Yarramallu", "Alumni Advisor", "lokesh"), P("Surya Kiran", "Alumni Advisor", "surya"), P("Navneeth N", "Alumni Advisor", "navneeth")],
  "2023-24": [P("Adithya S Nair", "Chair", "adithya"), P("Akarsh S Nair", "Vice Chair", "akarsh2"), P("Aadithyan Raju", "Secretary", "aadithyanraju"), P("Dhruv R Krishnan", "SIG AI Lead", "dhruvrk"), P("A P Krishna", "SIG AI Co-Lead", "krishna"), P("Maanav Thalapilly", "SIG CP Lead", "maanav"), P("Kisor G", "SIG Glitch Lead", "kisore"), P("Athul Gireesh", "Social Media Manager", "athul"), P("Gautham Krishna", "Design Lead", "gautham"), P("Ashwin Sabu", "Design Co-Lead", "ashwinsabu")],
  "2022-23": [P("R Neeraja Anand", "AI Lead", "neeraja"), P("Aby Stalin", "Creative Head", "aby"), P("Sudhin S", "Competitive Programming Lead", "sudhin"), P("Akhil S Kumar", "Web Lead", "akhil-s-kumar"), P("Vipin Venu", "Cybersecurity Lead", "vipin")],
};

function PeopleGrid({ people }: { people: Person[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {people.map((p, i) => (
        <Reveal key={p.name} i={i}>
          <div className="group h-full overflow-hidden rounded-2xl bg-secondary transition-all duration-500 hover:-translate-y-1 hover:shadow-soft">
            <div className="aspect-[4/5] overflow-hidden bg-muted"><img src={img(p.photo)} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
            <div className="p-4"><div className="font-semibold">{p.name}</div><div className="text-sm text-muted-foreground">{p.role}</div>{p.area && <div className="mt-1 text-xs font-medium text-primary">{p.area}</div>}</div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
const H2 = ({ children }: { children: ReactNode }) => <h2 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">{children}</h2>;

function Page({ page, L, open }: { page: PageId; L: (p: { to: PageId; children: ReactNode }) => ReactNode; open: (p: PageId) => void }) {
  const [selectedSig, setSelectedSig] = useState<string | null>(null);
  const activeSig = SIGS.find((sig) => sig.id === selectedSig);

  switch (page) {
    case "home":
      return (
        <>
          <TunnelHero>
            <p className="hero-in mb-4 text-sm font-semibold text-primary">ACM Student Chapter · Amrita Amritapuri</p>
            <h1 className="hero-in text-5xl font-bold leading-[1.1] tracking-tight sm:text-7xl" style={{ animationDelay: "120ms" }}>Fueling curiosity.<br />Igniting ideas.</h1>
            <p className="hero-in mx-auto mt-6 max-w-xl text-lg opacity-70 sm:text-xl" style={{ animationDelay: "240ms" }}>We're the campus community for people who want to build the future, break things intelligently, and learn alongside a seriously talented crew.</p>
            <div className="hero-in pointer-events-auto mt-8 flex flex-wrap justify-center gap-4" style={{ animationDelay: "360ms" }}>
              <Primary onClick={() => open("team")}>Meet the team</Primary>
              <button onClick={() => open("events")} className="rounded-full px-6 py-2.5 text-sm font-medium text-primary hover:underline">See events ›</button>
            </div>
          </TunnelHero>
          <div className="h-16" />
          <Section>
            <Reveal>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {STATS.map(([n, l]) => <Card key={l}><div className="text-gradient text-4xl font-bold">{n}</div><div className="mt-1 text-sm text-muted-foreground">{l}</div></Card>)}
              </div>
            </Reveal>
          </Section>
          <Section>
            <H2>Not another club. A launchpad for the relentlessly curious.</H2>
            <div className="grid gap-4 sm:grid-cols-3">
              {GOALS.map(([t, d], i) => <Reveal key={t} i={i}><Card><div className="text-xl font-semibold">{t}</div><p className="mt-2 text-muted-foreground">{d}</p></Card></Reveal>)}
            </div>
          </Section>
          <Section>
            <H2>Highlights</H2>
            <div className="space-y-4">
              {HIGHLIGHTS.map(([tag, t, m]) => <Card key={t}><div className="text-xs font-semibold uppercase tracking-wider text-primary">{tag}</div><div className="mt-1 text-xl font-semibold">{t}</div><div className="text-sm text-muted-foreground">{m}</div></Card>)}
            </div>
            <p className="mt-16 text-center text-muted-foreground">Explore our <L to="about">special interest groups</L>, meet the <L to="team">core team</L>, or browse our <L to="alumni">alumni</L>.</p>
          </Section>
        </>
      );
    case "about":
      return <SigArchive />;
    case "events":
      return <EventGallery events={EVENTS} />;
    case "team":
      return (
        <>
          <RecordWall people={CORE.map((p) => ({ ...p, photo: img(p.photo) }))} socials={CLUB_SOCIALS} />
          <p className="px-6 py-10 text-center text-muted-foreground">Guided by our <L to="faculty">faculty</L>, inspired by our <L to="alumni">alumni</L>.</p>
        </>
      );
    case "faculty":
      return (<><Hero eyebrow="Faculty" title="Mentors who make it possible." sub="The executive committee guiding ACM Amritapuri." /><Section><PeopleGrid people={FACULTY} /></Section></>);
    case "alumni":
      return <AlumniPage />;
  }
}

function AlumniPage() {
  const years = Object.keys(ALUMNI);
  const [year, setYear] = useState(years[0]!);
  return (
    <>
      <Hero eyebrow={`Archive · ${years.length} cohorts`} title="Once ACM. Always ACM." sub="The builders and leaders who shaped each chapter era and carried that energy into what came next." />
      <Section>
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {years.map((y) => <button key={y} onClick={() => setYear(y)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${y === year ? "bg-foreground text-background" : "bg-secondary hover:bg-muted"}`}>{y}</button>)}
        </div>
        <PeopleGrid people={ALUMNI[year] ?? []} />
      </Section>
    </>
  );
}
