import { useLocation, useMatches, useNavigate, useRouter } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RecordWall } from "@/components/RecordWall";
import { EventGallery, type GalleryEvent } from "@/components/EventGallery";
import { SigArchive } from "@/components/SigArchive";
import { AlumniCinematicGallery } from "@/components/AlumniCinematicGallery";
import { AlumniYearReel, type AlumniYearCardData } from "@/components/AlumniYearReel";
import { FacultyExperience } from "@/components/FacultyExperience";
import { HomeExperience } from "@/components/HomeExperience";
import { AcmIntroLoader } from "@/components/AcmIntroLoader";
import { SearchAnimation } from "@/components/SearchAnimation";
import { FACULTY_DATA } from "@/data/faculty";
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  Home,
  Lock,
  Moon,
  Plus,
  RotateCw,
  Sun,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

const fpvPoster = "/events/event-fpv-drone.webp";
const olympiadPoster = "/events/event-programming-olympiad.webp";
const unityPoster = "/events/event-unity-bootcamp.webp";
const openHousePoster = "/events/event-open-house.webp";
const algoQuestPoster = "/events/event-algo-quest.webp";

export type PageId = "home" | "about" | "events" | "team" | "faculty" | "alumni";

export const PAGES: Record<
  PageId,
  {
    title: string;
    icon: LucideIcon;
    url: string;
    path: "/" | "/sigs" | "/events" | "/core" | "/faculty" | "/alumni";
  }
> = {
  home: { title: "Home", icon: Home, url: "acm.amritapuri/home", path: "/" },
  about: { title: "SIGs", icon: BookOpen, url: "acm.amritapuri/sigs", path: "/sigs" },
  events: { title: "Events", icon: Calendar, url: "acm.amritapuri/events", path: "/events" },
  team: { title: "Core Team", icon: Users, url: "acm.amritapuri/core", path: "/core" },
  faculty: {
    title: "Faculty",
    icon: GraduationCap,
    url: "acm.amritapuri/faculty",
    path: "/faculty",
  },
  alumni: { title: "Alumni", icon: History, url: "acm.amritapuri/alumni", path: "/alumni" },
};

export function pathToPageId(pathname: string): PageId {
  const clean = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  switch (clean) {
    case "/sigs":
    case "/about":
      return "about";
    case "/events":
      return "events";
    case "/core":
    case "/team":
      return "team";
    case "/faculty":
      return "faculty";
    case "/alumni":
      return "alumni";
    case "/home":
    case "/":
    default:
      return "home";
  }
}

type Tab = { id: number; page: PageId };
type TabState = { tabs: Tab[]; activeId: number; nextId: number };
type TabAction =
  | { type: "NAVIGATE_PAGE"; page: PageId }
  | { type: "OPEN_NEW_TAB"; page: PageId }
  | { type: "SWITCH_TAB"; id: number }
  | { type: "CLOSE_TAB"; id: number }
  | { type: "SYNC_FROM_ROUTE"; page: PageId };

function createInitialTabState(initialPage: PageId): TabState {
  return { tabs: [{ id: 1, page: initialPage }], activeId: 1, nextId: 2 };
}

function tabReducer(state: TabState, action: TabAction): TabState {
  switch (action.type) {
    case "NAVIGATE_PAGE": {
      const activeTab = state.tabs.find((t) => t.id === state.activeId);
      if (activeTab?.page === action.page) return state;
      const existing = state.tabs.find((t) => t.page === action.page);
      if (existing) {
        return { ...state, activeId: existing.id };
      }
      const id = state.nextId;
      return {
        tabs: [...state.tabs, { id, page: action.page }],
        activeId: id,
        nextId: id + 1,
      };
    }
    case "OPEN_NEW_TAB": {
      const id = state.nextId;
      return {
        tabs: [...state.tabs, { id, page: action.page }],
        activeId: id,
        nextId: id + 1,
      };
    }
    case "SWITCH_TAB": {
      if (state.activeId === action.id) return state;
      if (!state.tabs.some((t) => t.id === action.id)) return state;
      return { ...state, activeId: action.id };
    }
    case "CLOSE_TAB": {
      const idx = state.tabs.findIndex((t) => t.id === action.id);
      if (idx === -1) return state;
      const rest = state.tabs.filter((t) => t.id !== action.id);
      if (rest.length === 0) {
        const nid = state.nextId;
        return { tabs: [{ id: nid, page: "home" }], activeId: nid, nextId: nid + 1 };
      }
      if (action.id !== state.activeId) {
        return { ...state, tabs: rest };
      }
      const nextActive = rest[Math.max(0, idx - 1)] ?? rest[0]!;
      return { ...state, tabs: rest, activeId: nextActive.id };
    }
    case "SYNC_FROM_ROUTE": {
      const activeTab = state.tabs.find((t) => t.id === state.activeId);
      if (activeTab?.page === action.page) return state;
      const existing = state.tabs.find((t) => t.page === action.page);
      if (existing) {
        return { ...state, activeId: existing.id };
      }
      const id = state.nextId;
      return {
        tabs: [...state.tabs, { id, page: action.page }],
        activeId: id,
        nextId: id + 1,
      };
    }
  }
}

type BrowserTabsController = {
  tabs: Tab[];
  activeId: number;
  reloadKey: number;
  openPage: (page: PageId) => void;
  openNewTab: () => void;
  switchTab: (id: number) => void;
  closeTab: (id: number) => void;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
};

const BrowserTabsContext = createContext<BrowserTabsController | null>(null);

export function BrowserTabsProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const router = useRouter();
  const currentRoutePage = pathToPageId(location.pathname);

  const [state, dispatch] = useReducer(tabReducer, currentRoutePage, createInitialTabState);
  const [reloadKey, setReloadKey] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const pendingNavIdRef = useRef(0);
  const pendingPathRef = useRef<string | null>(null);

  const navigateToPath = useCallback(
    (targetPath: string) => {
      if (location.pathname === targetPath) {
        pendingPathRef.current = null;
        return;
      }
      pendingNavIdRef.current += 1;
      const navId = pendingNavIdRef.current;
      pendingPathRef.current = targetPath;
      void navigate({ to: targetPath }).finally(() => {
        if (pendingNavIdRef.current === navId) {
          pendingPathRef.current = null;
        }
      });
    },
    [location.pathname, navigate],
  );

  // Sync tab bar when route changes externally (direct load, popstate Back/Forward, Link)
  useEffect(() => {
    if (pendingPathRef.current !== null) {
      if (pathToPageId(location.pathname) === pathToPageId(pendingPathRef.current)) {
        pendingPathRef.current = null;
      } else {
        return;
      }
    }
    dispatch({ type: "SYNC_FROM_ROUTE", page: currentRoutePage });
  }, [currentRoutePage, location.pathname]);

  const openPage = useCallback(
    (page: PageId) => {
      dispatch({ type: "NAVIGATE_PAGE", page });
      navigateToPath(PAGES[page].path);
    },
    [navigateToPath],
  );

  const openNewTab = useCallback(() => {
    dispatch({ type: "OPEN_NEW_TAB", page: "home" });
    navigateToPath(PAGES.home.path);
  }, [navigateToPath]);

  const switchTab = useCallback(
    (id: number) => {
      const target = stateRef.current.tabs.find((t) => t.id === id);
      if (!target) return;
      dispatch({ type: "SWITCH_TAB", id });
      navigateToPath(PAGES[target.page].path);
    },
    [navigateToPath],
  );

  const closeTab = useCallback(
    (id: number) => {
      const nextState = tabReducer(stateRef.current, { type: "CLOSE_TAB", id });
      const nextActive =
        nextState.tabs.find((t) => t.id === nextState.activeId) ?? nextState.tabs[0]!;
      dispatch({ type: "CLOSE_TAB", id });
      navigateToPath(PAGES[nextActive.page].path);
    },
    [navigateToPath],
  );

  const goBack = useCallback(() => {
    pendingPathRef.current = null;
    router.history.back();
  }, [router]);

  const goForward = useCallback(() => {
    pendingPathRef.current = null;
    router.history.forward();
  }, [router]);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  return (
    <BrowserTabsContext.Provider
      value={{
        tabs: state.tabs,
        activeId: state.activeId,
        reloadKey,
        openPage,
        openNewTab,
        switchTab,
        closeTab,
        goBack,
        goForward,
        reload,
      }}
    >
      {children}
    </BrowserTabsContext.Provider>
  );
}

const InsideRootShellContext = createContext(false);

export function RootAppShell({ children }: { children: ReactNode }) {
  const routerController = useContext(BrowserTabsContext);
  const location = useLocation();
  const matches = useMatches();
  const hasMatchedAppRoute = matches.some(
    (m) =>
      m.routeId !== "__root__" &&
      !("globalNotFound" in m && Boolean((m as { globalNotFound?: boolean }).globalNotFound)),
  );
  if (!routerController || !hasMatchedAppRoute) return <>{children}</>;
  return (
    <InsideRootShellContext.Provider value={true}>
      <AppShellView controller={routerController} routePage={pathToPageId(location.pathname)} />
      {children}
    </InsideRootShellContext.Provider>
  );
}

export function AppShell({ routePage }: { routePage?: PageId | undefined }) {
  const insideRoot = useContext(InsideRootShellContext);
  const routerController = useContext(BrowserTabsContext);
  if (insideRoot) return null;
  if (routerController) {
    return <AppShellView controller={routerController} routePage={routePage} />;
  }
  return <StandaloneAppShell initialPage={routePage ?? "home"} />;
}

function StandaloneAppShell({ initialPage }: { initialPage: PageId }) {
  const [state, dispatch] = useReducer(tabReducer, initialPage, createInitialTabState);
  const [reloadKey, setReloadKey] = useState(0);
  const [history, setHistory] = useState<{ stack: PageId[]; index: number }>({
    stack: [initialPage],
    index: 0,
  });

  const pushHistory = (page: PageId) => {
    setHistory((h) => {
      if (h.stack[h.index] === page) return h;
      const truncated = h.stack.slice(0, h.index + 1);
      return { stack: [...truncated, page], index: truncated.length };
    });
  };

  const controller: BrowserTabsController = {
    tabs: state.tabs,
    activeId: state.activeId,
    reloadKey,
    openPage: (page) => {
      dispatch({ type: "NAVIGATE_PAGE", page });
      pushHistory(page);
    },
    openNewTab: () => {
      dispatch({ type: "OPEN_NEW_TAB", page: "home" });
      pushHistory("home");
    },
    switchTab: (id) => {
      const target = state.tabs.find((t) => t.id === id);
      if (!target) return;
      dispatch({ type: "SWITCH_TAB", id });
      pushHistory(target.page);
    },
    closeTab: (id) => {
      const next = tabReducer(state, { type: "CLOSE_TAB", id });
      const nextActive = next.tabs.find((t) => t.id === next.activeId) ?? next.tabs[0]!;
      dispatch({ type: "CLOSE_TAB", id });
      pushHistory(nextActive.page);
    },
    goBack: () => {
      setHistory((h) => {
        if (h.index <= 0) return h;
        const nextIndex = h.index - 1;
        dispatch({ type: "SYNC_FROM_ROUTE", page: h.stack[nextIndex]! });
        return { ...h, index: nextIndex };
      });
    },
    goForward: () => {
      setHistory((h) => {
        if (h.index >= h.stack.length - 1) return h;
        const nextIndex = h.index + 1;
        dispatch({ type: "SYNC_FROM_ROUTE", page: h.stack[nextIndex]! });
        return { ...h, index: nextIndex };
      });
    },
    reload: () => setReloadKey((k) => k + 1),
  };

  return <AppShellView controller={controller} />;
}

type IntroStage = "search" | "logo" | "done";

let hasCompletedIntroInPageLifecycle = false;

/** Resets intro playback state for unit/integration tests. */
export function resetIntroLoaderStateForTests() {
  hasCompletedIntroInPageLifecycle = false;
}

function AppShellView({
  controller,
  routePage,
}: {
  controller: BrowserTabsController;
  routePage?: PageId | undefined;
}) {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = window.localStorage.getItem("acm-theme");
    return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    window.localStorage.setItem("acm-theme", dark ? "dark" : "light");
  }, [dark]);

  const current = controller.tabs.find((t) => t.id === controller.activeId) ?? controller.tabs[0]!;
  // When mounted inside TanStack Router, routePage is the authoritative matched route page.
  const activePage = routePage ?? current.page;

  const [introStage, setIntroStage] = useState<IntroStage>(() =>
    activePage === "home" && !hasCompletedIntroInPageLifecycle ? "search" : "done",
  );

  // If the user enters directly on a non-home route, mark intro handled so tab navigation to Home won't hijack them.
  useEffect(() => {
    if (activePage !== "home") {
      hasCompletedIntroInPageLifecycle = true;
      setIntroStage("done");
    }
  }, [activePage]);

  const handleSearchComplete = useCallback(() => {
    setIntroStage("logo");
  }, []);

  const handleLogoComplete = useCallback(() => {
    hasCompletedIntroInPageLifecycle = true;
    setIntroStage("done");
  }, []);

  useEffect(() => {
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  }, [current.id, activePage, controller.reloadKey]);

  const L = ({ to, children }: { to: PageId; children: ReactNode }) => (
    <button
      type="button"
      onClick={() => controller.openPage(to)}
      className="font-medium text-primary hover:underline"
    >
      {children}
    </button>
  );

  return (
    <main className="min-h-screen w-full p-0">
      {introStage === "search" && <SearchAnimation onComplete={handleSearchComplete} />}
      {introStage === "logo" && <AcmIntroLoader onComplete={handleLogoComplete} />}
      <div className="flex h-screen w-full flex-col overflow-hidden bg-card">
        <div className="flex items-center gap-2 border-b bg-chrome px-3 pt-2 backdrop-blur-xl">
          <div className="mr-2 flex gap-2 pb-2">
            <span className="h-3 w-3 rounded-full bg-dot-red" />
            <span className="h-3 w-3 rounded-full bg-dot-yellow" />
            <span className="h-3 w-3 rounded-full bg-dot-green" />
          </div>
          <div
            role="tablist"
            aria-label="Open tabs"
            className="flex flex-1 items-end gap-1 overflow-x-auto"
          >
            {controller.tabs.map((t) => {
              const p = PAGES[t.page];
              const on = t.id === controller.activeId && t.page === activePage;
              const I = p.icon;
              return (
                <div
                  key={t.id}
                  className={`tab-enter group flex min-w-[120px] max-w-[200px] shrink-0 items-center gap-1 rounded-t-lg pr-1.5 text-xs font-medium transition-colors ${
                    on ? "bg-card text-foreground" : "text-chrome-foreground hover:bg-tab"
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      controller.switchTab(t.id);
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1.5 pl-3 text-left outline-none"
                  >
                    <I className="h-3.5 w-3.5 shrink-0" />
                    <span className="flex-1 truncate">{p.title}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Close ${p.title}`}
                    onClick={() => controller.closeTab(t.id)}
                    className="rounded-full p-0.5 opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              aria-label="New tab"
              onClick={controller.openNewTab}
              className="mb-1 rounded-full p-1 text-chrome-foreground hover:bg-tab"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 border-b bg-card px-4 py-2 text-sm">
          <div className="flex gap-1 text-muted-foreground">
            <button
              type="button"
              aria-label="Back"
              onClick={controller.goBack}
              className="rounded p-0.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Forward"
              onClick={controller.goForward}
              className="rounded p-0.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Reload"
              onClick={controller.reload}
              className="ml-0.5 rounded p-0.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mx-auto flex w-full max-w-md items-center justify-center gap-1.5 truncate rounded-lg bg-secondary px-4 py-1 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" /> {PAGES[activePage].url}
          </div>
          <nav aria-label="Primary navigation" className="hidden gap-1 md:flex">
            {(Object.keys(PAGES) as PageId[]).map((k) => {
              const isActive = activePage === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => controller.openPage(k)}
                  className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                    isActive
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {PAGES[k].title}
                </button>
              );
            })}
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
        <div
          ref={scrollerRef}
          key={`${current.id}-${activePage}-${controller.reloadKey}`}
          className="tab-enter relative flex-1 overflow-y-auto overflow-x-hidden"
        >
          <Page page={activePage} L={L} open={controller.openPage} />
        </div>
      </div>
    </main>
  );
}

const img = (f: string) => (f.startsWith("/") ? f : `/team/${f}.webp`);
type Person = {
  name: string;
  role: string;
  area?: string;
  photo: string;
  photoPosition?: string;
  photoScale?: number;
  photoOrigin?: string;
};
const P = (name: string, role: string, photo: string, area?: string): Person =>
  area ? { name, role, photo, area } : { name, role, photo };

const STATS = [
  ["08", "Hackathon awards"],
  ["100+", "Projects shipped"],
  ["26", "Events hosted"],
  ["08", "Research papers"],
] as const;
const HIGHLIGHTS = [
  ["National stage", "Adversary CTF winners at c0c0n", "SIG Cyber · 2023"],
  ["Competitive coding", "ICPC Asia-West regional finalists", "Team ACM Amritapuri"],
  ["Innovation", "Two teams awarded at Smart India Hackathon", "Student Projects · 2022"],
] as const;
const GOALS = [
  [
    "Vision",
    "We envision a peaceful world where computing solves societal issues through skilled, self-motivated students.",
  ],
  [
    "Mission",
    "Inspire computing students to excel creatively, making a profound positive impact on society.",
  ],
  [
    "Values",
    "We back inclusive computer science education, emphasizing teamwork and problem-solving skills.",
  ],
] as const;
const EVENTS: GalleryEvent[] = [
  {
    year: "2025–2026",
    title: "ACM Ideathon",
    type: "Ideation & Innovation Event",
    date: "2025–2026",
    format: "Collaborative ideation",
    audience: "Students",
    text: "An event bringing together creative minds to share ideas, collaborate, and showcase innovative solutions.",
    tags: ["Ideation", "Innovation", "Collaboration"],
    image: "/events/ideathon-auditorium.webp",
    aspect: 400 / 382,
    tone: "#3A3550",
  },
  {
    year: "2025–2026",
    title: "ACM Ideathon",
    type: "Ideation & Innovation Event",
    date: "2025–2026",
    format: "Collaborative ideation",
    audience: "Students",
    text: "An event bringing together creative minds to share ideas, collaborate, and showcase innovative solutions.",
    tags: ["Ideation", "Innovation", "Collaboration"],
    image: "/events/ideathon-team.webp",
    aspect: 480 / 365,
    tone: "#3A3550",
  },
  {
    year: "2024",
    title: "EvoLUMIN",
    type: "National Tech Hackathon",
    date: "26–27 October 2024",
    format: "36-hour grand finale",
    audience: "Students across India",
    text: "A national innovation challenge built around meaningful real-world problems. More than 250 teams registered, 65 ideas were submitted, and 25 finalist teams came together at Amritapuri for an intense offline build.",
    tags: ["Healthcare", "Agriculture", "Sustainable Development"],
    href: "https://evo-lumin.vercel.app/",
    tone: "#3A3550",
  },
  {
    year: "2023",
    title: "Algo Quest",
    type: "Team Coding Quest",
    date: "10 August 2023",
    format: "Teams of 4–5",
    audience: "Student teams",
    text: "A treasure-map themed coding quest where teams of four to five competed for a ₹450 prize pool.",
    tags: ["Algorithms", "Team challenge", "Prize pool ₹450"],
    image: algoQuestPoster,
    aspect: 877 / 1240,
  },
  {
    year: "2025",
    title: "ACM Summer School",
    type: "Technology Outreach Program",
    date: "Summer 2025",
    format: "Immersive hands-on program",
    audience: "Young technology learners",
    text: "A beginner-friendly technology adventure designed around learning by doing, connecting with experts, and building alongside other curious students.",
    tags: ["AI & ML", "Cybersecurity", "Web & App", "Game Development", "Robotics & Aerospace"],
    href: "https://aseam.acm.org/summerschool/",
    tone: "#C8643A",
  },
  {
    year: "2023",
    title: "ACM Open House",
    type: "Club Showcase",
    date: "23 May 2023 · 4:30 PM",
    format: "Interactive session at Acharya Hall",
    audience: "Anyone curious about ACM",
    text: "An interactive session showcasing our members' projects and what the club has to offer to expand your capabilities.",
    tags: ["Member projects", "Showcase", "Acharya Hall"],
    image: openHousePoster,
    aspect: 819 / 1024,
  },
  {
    year: "2025",
    title: "OLabs Hackathon",
    type: "National Education Hackathon",
    date: "28 Feb – 1 Mar 2025",
    format: "36-hour offline finale",
    audience: "Students & industry professionals",
    text: "A national hackathon focused on reimagining virtual education through creative, practical, and scalable technology for the OLabs learning platform.",
    tags: ["AI", "Cybersecurity", "VR / AR", "Data Science", "IoT", "LLMs"],
    href: "https://www.amrita.edu/events/olabs-hackathon/",
    tone: "#2F6F6A",
  },
  {
    year: "2023",
    title: "Unity Bootcamp",
    type: "Vidyut 2023 Workshop",
    date: "24–28 April & 5 May 2023",
    format: "Virtual sessions + 5-hour final session",
    audience: "Vidyut 2023 participants",
    text: "Creating immersive AR experiences: live Unity 3D training by TiltLabs, with internships for top performers, workshop certificates and goodies from the Glitch club.",
    tags: ["Unity 3D", "AR", "TiltLabs", "Glitch"],
    image: unityPoster,
    aspect: 877 / 1240,
  },
  {
    year: "2024",
    title: "Bridge Course",
    type: "First-Year Foundation Program",
    date: "Two-month program",
    format: "Theory + practical sessions",
    audience: "First-year engineering students",
    text: "A guided transition from school to college that helps new students explore technical fields, build foundational skills, and discover the direction they want to pursue.",
    tags: [
      "Artificial Intelligence",
      "Cybersecurity",
      "Competitive Programming",
      "Web Development",
    ],
    tone: "#A8842C",
  },
  {
    year: "2023",
    title: "Demystifying FPV Drone Technology",
    type: "Vidyut 2023 Workshop",
    date: "5–6 May 2023",
    format: "Two-day hands-on workshop",
    audience: "Vidyut 2023 participants",
    text: "Everything from building to flying an FPV drone, with a certificate from Qoptars and iTIC IIT Hyderabad, free FPV simulation software and internship opportunities.",
    tags: ["FPV drones", "Simulation", "Qoptars"],
    image: fpvPoster,
    aspect: 900 / 1125,
  },
  {
    year: "2023",
    title: "Amrita Programming Olympiad '23",
    type: "Coding Competition",
    date: "5–6 May 2023",
    format: "Two-day contest at Vidyut 2023",
    audience: "School & college students",
    text: "A coding contest to unleash your coding prowess, with prizes worth ₹25K for the top ten performers and participation certificates for all.",
    tags: ["Competitive programming", "Prizes worth ₹25K", "Vidyut 2023"],
    image: olympiadPoster,
    aspect: 900 / 1274,
  },
];
const CORE: Person[] = [
  { ...P("Anaswara A", "Chair", "anashwara", "Core Committee"), photoPosition: "50% 15%" },
  P("Sanjay", "Vice Chair", "sanjay", "SIG AI"),
  P("Nishanth", "Vice Chair", "nishanth", "SIG AI"),
  P("Sreelaya", "Secretary", "sreelaya", "Core Committee"),
  P("Punit", "Treasurer & SIG AI Lead", "punit", "SIG AI"),
  {
    ...P("Sai Anand", "Web Master", "/team/sai-anand.jpg", "SIG Web & App"),
    photoPosition: "100% 80%",
    photoScale: 1.38,
    photoOrigin: "98% 56%",
  },
  P("Semin", "Cyber SIG Lead", "semin", "SIG Cyber"),
  P("Mounish", "SIG Glitch Lead", "mounish", "SIG Glitch"),
  P("Sreejith", "Web & App Development Lead", "sreejith", "SIG Web & App"),
  P("Mohith", "AI Co-Lead", "mohith", "SIG AI"),
  P("Poonguzhaly", "Cyber Co-Lead", "poonguzhaly", "SIG Cyber"),
  P("Anirudh", "Web & App Core Member", "anirudh", "SIG Web & App"),
  P("Rajmohith", "Cyber Core Member", "rajmohith", "SIG Cyber"),
  P("Tenisha", "Cyber Core Member", "tenisha", "SIG Cyber"),
];
const CLUB_SOCIALS = {
  instagram: "https://www.instagram.com/acm.amrita/",
  linkedin: "https://www.linkedin.com/company/acm-student-chapter-amrita-amritapuri/",
  github: "https://github.com/ACM-Amrita-Amritapuri",
};
const ALUMNI: Record<string, Person[]> = {
  "2025-26": [
    P("Vasu", "Chair / Cyber Lead", "vasu"),
    P("Johan Rajesh", "Vice Chair / App & Web Head", "johan"),
    P("Abinav Manoj", "Vice Chair", "abhinav2"),
    P("Ananthakrishnan S", "Webmaster / Treasurer", "ananthan"),
    P("Keerthana", "Secretary", "keerthana"),
    P("Advyth", "AI Lead", "advyth1"),
    P("Vaishnav", "App Development Lead", "vasihnav2"),
    P("Ghanasyam", "Web Development Lead", "shyam"),
    P("Abhinav G Nair", "Glitch Lead", "abhinavglitch"),
    P("Aditi S", "Media Lead", "aditi"),
  ],
  "2024-25": [
    P("Akhil Menon M", "Alumni Advisor", "akhil"),
    P("Hari G Narayan", "Alumni Advisor", "hari-blow"),
    P("Gowri P Shenoy", "Alumni Advisor", "gps-2"),
    P("Ajan S", "Alumni Advisor", "ajan"),
    P("Lokesh Yarramallu", "Alumni Advisor", "lokesh"),
    P("Surya Kiran", "Alumni Advisor", "surya"),
    P("Navneeth N", "Alumni Advisor", "navneeth"),
  ],
  "2023-24": [
    P("Adithya S Nair", "Chair", "adithya"),
    P("Akarsh S Nair", "Vice Chair", "akarsh2"),
    P("Aadithyan Raju", "Secretary", "aadithyanraju"),
    P("Dhruv R Krishnan", "SIG AI Lead", "dhruvrk"),
    P("A P Krishna", "SIG AI Co-Lead", "krishna"),
    P("Maanav Thalapilly", "SIG CP Lead", "maanav"),
    P("Kisor G", "SIG Glitch Lead", "kisore"),
    P("Athul Gireesh", "Social Media Manager", "athul"),
    P("Gautham Krishna", "Design Lead", "gautham"),
    P("Ashwin Sabu", "Design Co-Lead", "ashwinsabu"),
  ],
  "2022-23": [
    P("R Neeraja Anand", "AI Lead", "neeraja"),
    P("Aby Stalin", "Creative Head", "aby"),
    P("Sudhin S", "Competitive Programming Lead", "sudhin"),
    P("Akhil S Kumar", "Web Lead", "akhil-s-kumar"),
    P("Vipin Venu", "Cybersecurity Lead", "vipin"),
  ],
};

function Page({
  page,
  L,
  open,
}: {
  page: PageId;
  L: (p: { to: PageId; children: ReactNode }) => ReactNode;
  open: (p: PageId) => void;
}) {
  switch (page) {
    case "home":
      return (
        <HomeExperience
          tunnelPhotos={[
            ...CORE.map((p) => img(p.photo)),
            ...FACULTY_DATA.map((f) => f.photo),
            ...(ALUMNI["2025-26"] ?? []).map((p) => img(p.photo)),
          ]}
          stats={STATS}
          goals={GOALS}
          highlights={HIGHLIGHTS}
          onNavigate={open}
        />
      );
    case "about":
      return <SigArchive />;
    case "events":
      return <EventGallery events={EVENTS} />;
    case "team":
      return (
        <>
          <RecordWall
            people={CORE.map((p) => ({ ...p, photo: img(p.photo) }))}
            socials={CLUB_SOCIALS}
          />
          <p className="px-6 py-10 text-center text-muted-foreground">
            Guided by our <L to="faculty">faculty</L>, inspired by our <L to="alumni">alumni</L>.
          </p>
        </>
      );
    case "faculty":
      return <FacultyExperience />;
    case "alumni":
      return <AlumniPage />;
  }
}

const ALUMNI_ERA_LABELS: Record<string, string> = {
  "2025-26": "Era IV",
  "2024-25": "Era III",
  "2023-24": "Era II",
  "2022-23": "Era I",
};

const ALUMNI_COHORTS: AlumniYearCardData[] = Object.keys(ALUMNI).map((y, idx) => {
  const people = ALUMNI[y] ?? [];
  return {
    year: y,
    count: people.length,
    photos: people.map((p) => img(p.photo)),
    eraLabel: ALUMNI_ERA_LABELS[y] ?? `0${idx + 1}`,
  };
});

const ALUMNI_GALLERY_PEOPLE: Record<string, Person[]> = Object.fromEntries(
  Object.entries(ALUMNI).map(([year, list]) => [
    year,
    list.map((p) => ({ ...p, photo: img(p.photo) })),
  ]),
);

function AlumniPage() {
  const [galleryYear, setGalleryYear] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const openYearGallery = (selectedYear: string) => {
    setGalleryYear(selectedYear);
    const scroller = containerRef.current?.closest(".overflow-y-auto");
    if (scroller) scroller.scrollTop = 0;
  };

  if (galleryYear) {
    const people = ALUMNI_GALLERY_PEOPLE[galleryYear] ?? [];
    return (
      <AlumniCinematicGallery
        key={galleryYear}
        year={galleryYear}
        people={people}
        onBack={() => setGalleryYear(null)}
      />
    );
  }

  return (
    <div ref={containerRef} className="h-full min-h-[540px] w-full">
      <AlumniYearReel cohorts={ALUMNI_COHORTS} onSelectYear={openYearGallery} />
    </div>
  );
}
