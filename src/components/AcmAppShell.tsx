import { useLocation, useMatches, useNavigate, useRouter } from "@tanstack/react-router";
import {
  Suspense,
  createContext,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RecordWall } from "@/components/RecordWall";
import type { GalleryEvent } from "@/components/EventGallery";
import { NextbotWarmProvider } from "@/components/NextbotWarmHost";
import type { AlumniYearCardData } from "@/components/AlumniYearReel";
import { HomeExperience } from "@/components/HomeExperience";
import { AcmIntroLoader } from "@/components/AcmIntroLoader";
import { SearchAnimation } from "@/components/SearchAnimation";
import { FACULTY_DATA } from "@/data/faculty";

const EventGallery = lazy(() =>
  import("@/components/EventGallery").then((m) => ({ default: m.EventGallery })),
);
const SigShowcase = lazy(() =>
  import("@/components/SigShowcase").then((m) => ({ default: m.SigShowcase })),
);
const VanteRibbon = lazy(() =>
  import("@/components/VanteRibbon").then((m) => ({ default: m.VanteRibbon })),
);
const AlumniCinematicGallery = lazy(() =>
  import("@/components/AlumniCinematicGallery").then((m) => ({
    default: m.AlumniCinematicGallery,
  })),
);
const AlumniYearReel = lazy(() =>
  import("@/components/AlumniYearReel").then((m) => ({ default: m.AlumniYearReel })),
);
const FacultyExperience = lazy(() =>
  import("@/components/FacultyExperience").then((m) => ({ default: m.FacultyExperience })),
);
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  Home,
  Lock,
  Menu,
  Moon,
  Plus,
  RotateCw,
  Sun,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

export type PageId =
  | "home"
  | "about"
  | "events"
  | "team"
  | "faculty"
  | "alumni"
  | "sig-ai"
  | "sig-web"
  | "sig-cyber"
  | "sig-glitch";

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
  "sig-ai": { title: "SIG AI", icon: BookOpen, url: "acm.amritapuri/sigs/ai", path: "/sigs" },
  "sig-web": { title: "Web & App", icon: BookOpen, url: "acm.amritapuri/sigs/web", path: "/sigs" },
  "sig-cyber": {
    title: "SIG Cyber",
    icon: BookOpen,
    url: "acm.amritapuri/sigs/cyber",
    path: "/sigs",
  },
  "sig-glitch": {
    title: "Glitch",
    icon: BookOpen,
    url: "acm.amritapuri/sigs/glitch",
    path: "/sigs",
  },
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
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return true;
    const saved = window.localStorage.getItem("acm-theme");
    return saved ? saved === "dark" : true;
  });
  const scrollerRef = useRef<HTMLDivElement>(null);
  const navToolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    window.localStorage.setItem("acm-theme", dark ? "dark" : "light");
  }, [dark]);

  const current = controller.tabs.find((t) => t.id === controller.activeId) ?? controller.tabs[0]!;
  // When mounted inside TanStack Router, routePage is authoritative except for internal SIG detail tabs under /sigs.
  const activePage =
    routePage && !(routePage === "about" && current.page.startsWith("sig-"))
      ? routePage
      : current.page;

  const [introStage, setIntroStage] = useState<IntroStage>(() =>
    activePage === "home" && !hasCompletedIntroInPageLifecycle ? "search" : "done",
  );
  const [startParticleMorph, setStartParticleMorph] = useState(false);
  const [carriedLogoSnapshot, setCarriedLogoSnapshot] = useState<HTMLCanvasElement | null>(null);
  const [homePopupDismissed, setHomePopupDismissed] = useState(false);

  // Preload homepage Abril Fatface display font during intro so animations begin without font shifts
  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    void document.fonts.load('400 48px "Abril Fatface"');
    void document.fonts.load('400 16px "Abril Fatface"');
  }, []);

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

  const handleLogoCapture = useCallback((snapshot: HTMLCanvasElement) => {
    setCarriedLogoSnapshot(snapshot);
  }, []);

  const handleLogoComplete = useCallback(() => {
    hasCompletedIntroInPageLifecycle = true;
    setStartParticleMorph(true);
    setIntroStage("done");
  }, []);

  useEffect(() => {
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    const rafId = window.requestAnimationFrame(() => {
      if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    });
    setMobileMenuOpen(false);
    return () => window.cancelAnimationFrame(rafId);
  }, [current.id, activePage, controller.reloadKey]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (navToolbarRef.current && !navToolbarRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileMenuOpen]);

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
    <NextbotWarmProvider>
      <main className="min-h-screen w-full p-0">
        {introStage === "search" && <SearchAnimation onComplete={handleSearchComplete} />}
        {introStage === "logo" && (
          <AcmIntroLoader onComplete={handleLogoComplete} onLogoCapture={handleLogoCapture} />
        )}
        {minimized && (
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border bg-card px-5 py-3 text-sm font-medium shadow-xl"
          >
            Restore ACM Browser
          </button>
        )}
        <div
          className={
            "acm-app-shell flex h-[100dvh] w-full flex-col overflow-hidden bg-card " +
            (minimized ? "hidden" : "") +
            (expanded ? " fixed inset-0 z-50" : "")
          }
        >
          <div className="flex items-center gap-1.5 border-b bg-chrome px-2.5 pt-2 backdrop-blur-xl sm:gap-2 sm:px-3">
            <div className="mr-1 flex shrink-0 gap-1.5 pb-2 sm:mr-2 sm:gap-2">
              <button
                type="button"
                aria-label="Close tab"
                title="Close"
                onClick={() => controller.closeTab(current.id)}
                className="h-3 w-3 rounded-full bg-dot-red hover:opacity-70"
              />
              <button
                type="button"
                aria-label="Minimize browser"
                title="Minimize"
                onClick={() => setMinimized((v) => !v)}
                className="h-3 w-3 rounded-full bg-dot-yellow hover:opacity-70"
              />
              <button
                type="button"
                aria-label="Toggle full screen"
                title="Full screen"
                onClick={() => setExpanded((v) => !v)}
                className="h-3 w-3 rounded-full bg-dot-green hover:opacity-70"
              />
            </div>
            <div
              role="tablist"
              aria-label="Open tabs"
              className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto"
            >
              {controller.tabs.map((t) => {
                const p = PAGES[t.page];
                const on = t.id === controller.activeId && t.page === activePage;
                const I = p.icon;
                return (
                  <div
                    key={t.id}
                    className={`tab-enter group flex min-w-[96px] max-w-[180px] shrink-0 items-center gap-1 rounded-t-lg pr-1.5 text-xs font-medium transition-colors sm:min-w-[120px] sm:max-w-[200px] ${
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
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-1.5 pl-2.5 text-left outline-none sm:gap-2 sm:pl-3"
                    >
                      <I className="h-3.5 w-3.5 shrink-0" />
                      <span className="flex-1 truncate">{p.title}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Close ${p.title}`}
                      onClick={() => controller.closeTab(t.id)}
                      className={`rounded-full p-0.5 transition-opacity hover:bg-muted focus-visible:opacity-100 ${
                        on
                          ? "opacity-75 sm:opacity-0 sm:group-hover:opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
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
                className="mb-1 shrink-0 rounded-full p-1 text-chrome-foreground hover:bg-tab"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div ref={navToolbarRef} className="relative z-30 shrink-0 border-b bg-card">
            <div className="flex items-center gap-2 px-2.5 py-2 text-sm sm:gap-3 sm:px-4">
              <div className="flex shrink-0 gap-0.5 text-muted-foreground sm:gap-1">
                <button
                  type="button"
                  aria-label="Back"
                  onClick={controller.goBack}
                  className="rounded p-1 transition-colors hover:bg-secondary hover:text-foreground sm:p-0.5"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Forward"
                  onClick={controller.goForward}
                  className="rounded p-1 transition-colors hover:bg-secondary hover:text-foreground sm:p-0.5"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Reload"
                  onClick={controller.reload}
                  className="rounded p-1 transition-colors hover:bg-secondary hover:text-foreground sm:ml-0.5 sm:p-0.5"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mx-auto flex min-w-0 flex-1 max-w-md items-center justify-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1 text-xs text-muted-foreground sm:px-4">
                <Lock className="h-3 w-3 shrink-0" />
                <span className="truncate">{PAGES[activePage].url}</span>
              </div>
              <nav
                aria-label="Primary navigation"
                className="hidden shrink-0 items-center gap-1 lg:flex"
              >
                {(Object.keys(PAGES) as PageId[])
                  .filter((k) => !k.startsWith("sig-"))
                  .map((k) => {
                    const isActive = activePage === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => controller.openPage(k)}
                        className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs transition-colors ${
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
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDark((value) => !value)}
                  aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                  title={dark ? "Switch to light mode" : "Switch to dark mode"}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-foreground transition-colors hover:bg-accent"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-primary-nav"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition-colors hover:bg-accent lg:hidden"
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div
              id="mobile-primary-nav"
              aria-hidden={!mobileMenuOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out lg:hidden ${
                mobileMenuOpen
                  ? "grid-rows-[1fr] border-t border-border opacity-100"
                  : "pointer-events-none grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <nav
                  aria-label="Mobile navigation"
                  className="grid grid-cols-2 gap-1.5 bg-card/95 p-3 backdrop-blur-xl sm:grid-cols-3"
                >
                  {(Object.keys(PAGES) as PageId[])
                    .filter((k) => !k.startsWith("sig-"))
                    .map((k) => {
                      const p = PAGES[k];
                      const Icon = p.icon;
                      const isActive = activePage === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          tabIndex={mobileMenuOpen ? 0 : -1}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => {
                            controller.openPage(k);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            isActive
                              ? "border-primary/40 bg-secondary text-foreground"
                              : "border-transparent text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="truncate">{p.title}</span>
                        </button>
                      );
                    })}
                </nav>
              </div>
            </div>
          </div>
          <div
            ref={scrollerRef}
            key={`${current.id}-${activePage}-${controller.reloadKey}`}
            className="tab-enter relative flex-1 overflow-y-auto overflow-x-hidden"
          >
            <Page
              page={activePage}
              L={L}
              open={controller.openPage}
              startParticleMorph={startParticleMorph}
              carriedLogoSnapshot={carriedLogoSnapshot}
              showHomePopup={introStage === "done" && !homePopupDismissed}
              onDismissHomePopup={() => setHomePopupDismissed(true)}
            />
          </div>
        </div>
      </main>
    </NextbotWarmProvider>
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
  instagram?: string;
  linkedin?: string;
  github?: string;
};
const P = (name: string, role: string, photo: string, area?: string): Person =>
  area ? { name, role, photo, area } : { name, role, photo };

const STATS = [
  ["08", "Hackathon awards"],
  ["100+", "Projects shipped"],
  ["08", "Events hosted"],
  ["08", "Research papers"],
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
const ANNUAL_EVENT_2026: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2026",
  title: "ACM India Annual Event",
  type: "Annual Chapter Recognition",
  date: "14 February 2026",
  format: "ACM India Annual Event · IIT Hyderabad",
  audience: "ACM chapters and members",
  text: "A celebration of the Amritapuri ACM Student Chapter’s achievements, bringing members together for recognition, awards, and the wider ACM community.",
  tags: [],
  tone: "#3A3550",
};
const ACTIVE_DIRECTORY_WORKSHOP: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2025–2026",
  title: "Active Directory Workshop",
  type: "Cybersecurity Workshop",
  date: "2025–2026",
  format: "Technical workshop and live presentations",
  audience: "Students",
  text: "A cybersecurity workshop exploring Active Directory identity management, Managed and Group Managed Service Accounts (MSA & gMSA), and Kerberos Key Distribution Center (KDC) authentication.",
  tags: ["Cybersecurity", "Active Directory", "Identity Management"],
  tone: "#3A3550",
};
const AGENTIC_AI_WORKSHOP: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2025–2026",
  title: "Agentic AI Workshop",
  type: "AI & Agents Workshop",
  date: "2025–2026",
  format: "Technical workshop and live presentations",
  audience: "Students",
  text: "An interactive session on building autonomous AI agents and connecting models to real-world tools through the Model Context Protocol (MCP).",
  tags: ["Agentic AI", "MCP", "Artificial Intelligence"],
  tone: "#3A3550",
};
const BRIDGE_COURSE_2_0: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2025–2026",
  title: "Bridge Course 2.0",
  type: "First-Year Foundation Program",
  date: "2025–2026",
  format: "Hands-on sessions and mentor guidance",
  audience: "First-year students",
  text: "A hands-on foundation program introducing incoming students to the command line, Git and GitHub workflows, and core computing skills alongside ACM mentors.",
  tags: ["CLI", "Git & GitHub", "Foundations"],
  tone: "#3A3550",
};
const CYBER_TRENDS: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2025–2026",
  title: "Cyber Trends",
  type: "Cybersecurity Session",
  date: "2025–2026",
  format: "Interactive lecture and discussion",
  audience: "Students",
  text: "A session exploring modern cybersecurity trends and social engineering threats, equipping students to recognize and defend against evolving attack techniques.",
  tags: ["Cybersecurity", "Social Engineering", "Security Awareness"],
  tone: "#3A3550",
};
const DEBUGGING_SESSION: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2025–2026",
  title: "Debugging Session",
  type: "Competitive Coding & Lab Session",
  date: "2025–2026",
  format: "Hands-on lab practice",
  audience: "Students",
  text: "A hands-on lab session focused on debugging code, tracing logic errors, and solving algorithmic challenges together.",
  tags: ["Debugging", "Problem Solving", "Algorithms"],
  tone: "#3A3550",
};
const EPOCHON_2_0: Omit<GalleryEvent, "image" | "aspect"> = {
  year: "2025–2026",
  title: "EpochOn 2.0",
  type: "Innovation & Build Event",
  date: "2025–2026",
  format: "Collaborative build and showcase",
  audience: "Students",
  text: "EpochOn 2.0 — The Next Evolution Begins: teams collaborating in the labs, building solutions, and presenting their work for recognition.",
  tags: ["Hackathon", "Collaboration", "Innovation"],
  tone: "#3A3550",
};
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
    images: ["/events/ideathon-auditorium.webp", "/events/ideathon-team.webp"],
    aspect: 400 / 382,
    tone: "#3A3550",
  },
  {
    ...ANNUAL_EVENT_2026,
    image: "/events/acm-annual-event-2026-1.jpg",
    images: [
      "/events/acm-annual-event-2026-1.jpg",
      "/events/acm-annual-event-2026-2.jpg",
      "/events/acm-annual-event-2026-3.jpg",
      "/events/acm-annual-event-2026-4.jpg",
      "/events/acm-annual-event-2026-5.jpg",
    ],
    aspect: 573 / 777,
  },
  {
    ...ACTIVE_DIRECTORY_WORKSHOP,
    image: "/events/active-directory-workshop-1.jpg",
    images: [
      "/events/active-directory-workshop-1.jpg",
      "/events/active-directory-workshop-2.jpg",
      "/events/active-directory-workshop-3.jpg",
    ],
    aspect: 941 / 687,
  },
  {
    ...AGENTIC_AI_WORKSHOP,
    image: "/events/agentic-ai-workshop-1.jpg",
    images: ["/events/agentic-ai-workshop-1.jpg", "/events/agentic-ai-workshop-2.jpg"],
    aspect: 1024 / 560,
  },
  {
    ...BRIDGE_COURSE_2_0,
    image: "/events/bridge-course-2-0-1.jpg",
    images: [
      "/events/bridge-course-2-0-1.jpg",
      "/events/bridge-course-2-0-2.jpg",
      "/events/bridge-course-2-0-3.jpg",
      "/events/bridge-course-2-0-4.jpg",
      "/events/bridge-course-2-0-5.jpg",
    ],
    aspect: 1024 / 586,
  },
  {
    ...CYBER_TRENDS,
    image: "/events/cyber-trends-1.jpg",
    images: ["/events/cyber-trends-1.jpg", "/events/cyber-trends-2.jpg"],
    aspect: 1024 / 740,
  },
  {
    ...DEBUGGING_SESSION,
    image: "/events/debugging-session-1.jpg",
    images: ["/events/debugging-session-1.jpg", "/events/debugging-session-2.jpg"],
    aspect: 593 / 735,
  },
  {
    ...EPOCHON_2_0,
    image: "/events/epochon-2-0-1.jpg",
    images: [
      "/events/epochon-2-0-1.jpg",
      "/events/epochon-2-0-2.jpg",
      "/events/epochon-2-0-3.jpg",
      "/events/epochon-2-0-4.jpg",
      "/events/epochon-2-0-5.jpg",
    ],
    aspect: 1024 / 676,
  },
];
const CORE: Person[] = [
  {
    ...P("Anaswara A", "Chair", "anashwara", "Core Committee"),
    photoPosition: "50% 15%",
    instagram: "https://www.instagram.com/anaswara_ani1?igsh=MXU5NWRranN1bXc5MQ==",
    linkedin: "https://www.linkedin.com/in/anaswara-anil-2403b3282/",
    github: "https://github.com/Atrnl",
  },
  {
    ...P("Sanjay", "Vice Chair", "sanjay", "SIG AI"),
    instagram: "https://www.instagram.com/__sanjay_hs?igsh=MWFzMXRnODhsbzFwOA==",
    linkedin:
      "https://www.linkedin.com/in/sanjay-viswakarma-hs?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    github: "https://github.com/ima-a",
  },
  {
    ...P("Nishanth", "Vice Chair", "nishanth", "SIG AI"),
    instagram: "https://www.instagram.com/nishanth_1812/",
    linkedin: "https://www.linkedin.com/in/nishanthdevabathini/",
    github: "https://github.com/Nishanth1812",
  },
  P("Sreelaya", "Secretary", "sreelaya", "Core Committee"),
  {
    ...P("Punit", "Treasurer & SIG AI Lead", "punit", "SIG AI"),
    instagram: "https://www.instagram.com/punit_279_/",
    linkedin: "https://www.linkedin.com/in/punit-raveendran-805407321",
    github: "https://github.com/PunitRaveendran",
  },
  {
    ...P("Sai Anand", "Web Master", "/team/sai-anand.jpg", "SIG Web & App"),
    photoPosition: "100% 80%",
    photoScale: 1.38,
    photoOrigin: "98% 56%",
    instagram: "https://www.instagram.com/saianand.petluri?igsh=MTR3dXczYTNweTBldw==",
    linkedin:
      "https://www.linkedin.com/in/sai-anand-petluri-50194b333?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    github: "https://github.com/Anand9876",
  },
  {
    ...P("Anirudh Suresh", "Web & App Development Lead", "/team/anirudh.webp", "SIG Web & App"),
    linkedin: "https://www.linkedin.com/in/anirudh05suresh",
    github: "https://github.com/Anirudh05bit",
  },
  {
    ...P("Semin", "Cyber SIG Lead", "semin", "SIG Cyber"),
    instagram: "https://www.instagram.com/verum_semin?igsh=OGZ2M3l1YTZlMGxk",
    linkedin:
      "https://www.linkedin.com/in/semin-achankunju-2536582ba?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    github: "https://github.com/smnachankunju",
  },
  {
    ...P("Parth", "SIG Glitch Lead", "/team/parth-glitch-lead.jpg", "SIG Glitch"),
    instagram: "https://www.instagram.com/parth.forgot.what.you.said?lqvp=MXAxamxtMGoyODQ5bA==",
    linkedin:
      "https://www.linkedin.com/in/parth-bajad-422609359?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    github: "https://github.com/Ace72-stack",
  },
  {
    ...P("Mohith Dande", "AI Co-Lead", "/team/ai-mohith.jpg", "SIG AI"),
    instagram: "https://www.instagram.com/mohithzz_07/",
    linkedin:
      "https://www.linkedin.com/in/mohith-dande-01b58a371?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    github: "https://github.com/Mohith1-stack",
  },
  P("Gowri Menon", "Web & App Co-Lead", "/team/web-gowri-menon.jpg", "SIG Web & App"),
  {
    ...P("Poonguzhali", "Cyber Co-Lead", "/team/poonguzhaly.webp", "SIG Cyber"),
    instagram: "https://www.instagram.com/kuzhalikathiravan/",
    linkedin:
      "https://www.linkedin.com/in/poonguzhali-k-8804b9401?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    github: "https://github.com/poonguzhali20",
  },
  {
    ...P("Rajmohith", "Cyber Core Member", "rajmohith", "SIG Cyber"),
    instagram: "https://www.instagram.com/rajmohith_007/",
    github: "https://github.com/rajmohith-reddy",
  },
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
    {
      ...P("Ananthakrishnan S", "Webmaster / Treasurer", "ananthan"),
      photoPosition: "50% 46%",
      photoScale: 0.9,
    },
    P("Keerthana", "Secretary", "keerthana"),
    P("Advyth", "AI Lead", "advyth1"),
    P("Vaishnav", "App Development Lead", "vasihnav2"),
    P("Ghanasyam", "Web Development Lead", "shyam"),
    P("Abhinav G Nair", "Glitch Lead", "abhinavglitch"),
    P("Aditi S", "Media Lead", "aditi"),
    {
      ...P("Vignesh", "2025–26 Batch", "/team/alumni-2025-26.jpg"),
      photoPosition: "50% 12%",
      photoScale: 1.04,
    },
    {
      ...P("Karthik Kishor", "Alumni Member", "/team/karthik-kishor.jpg"),
      photoPosition: "55% 15%",
    },
    {
      ...P("Karthik R S", "Alumni Member", "/team/karthik-rs.jpg"),
      photoPosition: "50% 15%",
    },
  ],
  "2024-25": [
    P("Akhil Menon M", "Alumni Advisor", "akhil"),
    {
      ...P("Hari G Narayan", "Alumni Advisor", "hari-blow"),
      photoPosition: "50% 48%",
      photoScale: 0.9,
    },
    P("Gowri P Shenoy", "Alumni Advisor", "gps-2"),
    { ...P("Ajan S", "Alumni Advisor", "ajan"), photoPosition: "50% 45%", photoScale: 0.92 },
    P("Lokesh Yarramallu", "Alumni Advisor", "lokesh"),
    P("Surya Kiran", "Alumni Advisor", "surya"),
    P("Navneeth N", "Alumni Advisor", "navneeth"),
  ],
  "2023-24": [
    P("Adithya S Nair", "Chair", "adithya"),
    {
      ...P("Akarsh S Nair", "Vice Chair", "akarsh2"),
      photoPosition: "50% 48%",
      photoScale: 0.92,
    },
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
    {
      ...P("R Neeraja Anand", "AI Lead", "neeraja"),
      photoPosition: "50% 52%",
      photoScale: 0.88,
    },
    { ...P("Aby Stalin", "Creative Head", "aby"), photoPosition: "50% 48%", photoScale: 0.92 },
    P("Sudhin S", "Competitive Programming Lead", "sudhin"),
    {
      ...P("Akhil S Kumar", "Web Lead", "akhil-s-kumar"),
      photoPosition: "50% 50%",
      photoScale: 0.88,
    },
    {
      ...P("Vipin Venu", "Cybersecurity Lead", "vipin"),
      photoPosition: "50% 48%",
      photoScale: 0.9,
    },
  ],
};

function Page({
  page,
  L,
  open,
  startParticleMorph = false,
  carriedLogoSnapshot = null,
  showHomePopup = true,
  onDismissHomePopup,
}: {
  page: PageId;
  L: (p: { to: PageId; children: ReactNode }) => ReactNode;
  open: (p: PageId) => void;
  startParticleMorph?: boolean | undefined;
  carriedLogoSnapshot?: HTMLCanvasElement | null | undefined;
  showHomePopup?: boolean | undefined;
  onDismissHomePopup?: (() => void) | undefined;
}) {
  switch (page) {
    case "home":
      return (
        <HomeExperience
          startParticleMorph={startParticleMorph}
          carriedLogoSnapshot={carriedLogoSnapshot}
          stats={STATS}
          goals={GOALS}
          onNavigate={open}
          showPopup={showHomePopup}
          onDismissPopup={onDismissHomePopup}
        />
      );
    case "about":
      return (
        <Suspense
          fallback={
            <div className="flex h-full min-h-[320px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          }
        >
          <VanteRibbon onNavigate={open} />
        </Suspense>
      );
    case "sig-ai":
    case "sig-web":
    case "sig-cyber":
    case "sig-glitch":
      return (
        <Suspense
          fallback={
            <div className="flex h-full min-h-[320px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          }
        >
          <SigShowcase id={page} onOpen={open} onBack={() => open("about")} />
        </Suspense>
      );
    case "events":
      return (
        <Suspense
          fallback={
            <div className="flex h-full min-h-[320px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          }
        >
          <EventGallery events={EVENTS} />
        </Suspense>
      );
    case "team":
      return (
        <div className="team-page flex min-h-full flex-col overflow-x-hidden md:h-full md:overflow-hidden">
          <RecordWall
            people={CORE.map((p) => ({ ...p, photo: img(p.photo) }))}
            socials={CLUB_SOCIALS}
          />
          <p className="shrink-0 px-6 py-4 text-center text-sm text-muted-foreground sm:py-5 sm:text-base">
            Guided by our <L to="faculty">faculty</L>, inspired by our <L to="alumni">alumni</L>.
          </p>
        </div>
      );
    case "faculty":
      return (
        <Suspense
          fallback={
            <div className="flex h-full min-h-[320px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          }
        >
          <FacultyExperience />
        </Suspense>
      );
    case "alumni":
      return (
        <Suspense
          fallback={
            <div className="flex h-full min-h-[320px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          }
        >
          <AlumniPage />
        </Suspense>
      );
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
    photoPositions: people.map((p) => p.photoPosition),
    photoScales: people.map((p) => p.photoScale),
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
    <div ref={containerRef} className="h-full min-h-[420px] w-full sm:min-h-[540px]">
      <AlumniYearReel cohorts={ALUMNI_COHORTS} onSelectYear={openYearGallery} />
    </div>
  );
}
