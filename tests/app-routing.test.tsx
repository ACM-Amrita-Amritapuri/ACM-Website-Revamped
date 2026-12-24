import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
  rootRouteId,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserTabsProvider } from "@/components/AcmAppShell";
import { routeTree } from "@/routeTree.gen";

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement("canvas");
      capabilities = { getMaxAnisotropy: () => 1 };
      setPixelRatio = vi.fn();
      setSize = vi.fn();
      setClearColor = vi.fn();
      render = vi.fn();
      dispose = vi.fn();
      outputColorSpace = "";
      toneMapping = 0;
    },
    TextureLoader: class {
      load = vi.fn((_url: string, onLoad?: () => void) => {
        if (onLoad) queueMicrotask(onLoad);
        return { colorSpace: "", anisotropy: 1, dispose: vi.fn() };
      });
    },
  };
});

type ExpectedRouteSpec = {
  buttonName: string;
  path: string;
  addressUrl: string;
  assertContent: () => void;
};

type TabKey = "Home" | "SIGs" | "Events" | "Core Team" | "Faculty" | "Alumni";

const ROUTE_SPECS: Record<TabKey, ExpectedRouteSpec> = {
  Home: {
    buttonName: "Home",
    path: "/",
    addressUrl: "acm.amritapuri/home",
    assertContent: () => {
      expect(screen.getByText(/Fueling curiosity\./i)).toBeInTheDocument();
    },
  },
  SIGs: {
    buttonName: "SIGs",
    path: "/sigs",
    addressUrl: "acm.amritapuri/sigs",
    assertContent: () => {
      expect(screen.getByRole("heading", { name: "Our SIGs" })).toBeInTheDocument();
    },
  },
  Events: {
    buttonName: "Events",
    path: "/events",
    addressUrl: "acm.amritapuri/events",
    assertContent: () => {
      expect(screen.getByText(/ACM Events — all/i)).toBeInTheDocument();
    },
  },
  "Core Team": {
    buttonName: "Core Team",
    path: "/core",
    addressUrl: "acm.amritapuri/core",
    assertContent: () => {
      expect(screen.getByLabelText("Core team record shelf")).toBeInTheDocument();
    },
  },
  Faculty: {
    buttonName: "Faculty",
    path: "/faculty",
    addressUrl: "acm.amritapuri/faculty",
    assertContent: () => {
      expect(
        screen.getByRole("region", { name: "Faculty 3D perspective showcase" }),
      ).toBeInTheDocument();
    },
  },
  Alumni: {
    buttonName: "Alumni",
    path: "/alumni",
    addressUrl: "acm.amritapuri/alumni",
    assertContent: () => {
      expect(screen.getByRole("region", { name: "ACM Alumni Cohorts" })).toBeInTheDocument();
    },
  },
};

function createTestApp(initialEntries: string[] = ["/"]) {
  const queryClient = new QueryClient();
  const history = createMemoryHistory({ initialEntries });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history,
  });
  return { queryClient, history, router };
}

async function renderAtPath(initialPath: string) {
  const { queryClient, router, history } = createTestApp([initialPath]);
  await router.load();
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, history };
}

async function assertRouteActive(
  router: ReturnType<typeof createTestApp>["router"],
  spec: ExpectedRouteSpec,
  expectedPath = spec.path,
) {
  await waitFor(
    () => {
      expect(router.state.location.pathname).toBe(expectedPath);
      expect(screen.getByText(spec.addressUrl)).toBeInTheDocument();

      const nav = screen.getByRole("navigation", { name: "Primary navigation" });
      const activeNavLink = within(nav).getByRole("link", { name: spec.buttonName });
      expect(activeNavLink).toHaveAttribute("aria-current", "page");
      expect(activeNavLink).toHaveAttribute("href", spec.path);

      const tablist = screen.getByRole("tablist", { name: "Open tabs" });
      const selectedTabs = within(tablist)
        .getAllByRole("tab")
        .filter((t) => t.getAttribute("aria-selected") === "true");
      expect(selectedTabs).toHaveLength(1);
      expect(selectedTabs[0]).toHaveTextContent(spec.buttonName);

      spec.assertContent();
    },
    { timeout: 5000 },
  );
}

describe("App routing and tab synchronization", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: vi.fn().mockResolvedValue([]) },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("matches dedicated routes for all website tabs instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of ["/", "/home", "/sigs", "/events", "/core", "/faculty", "/alumni"]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("loads the exact component, URL, and active tab when directly opening or refreshing any route", async () => {
    const directRoutes: Array<[string, ExpectedRouteSpec]> = [
      ["/", ROUTE_SPECS.Home!],
      ["/home", ROUTE_SPECS.Home!],
      ["/sigs", ROUTE_SPECS.SIGs!],
      ["/events", ROUTE_SPECS.Events!],
      ["/core", ROUTE_SPECS["Core Team"]!],
      ["/faculty", ROUTE_SPECS.Faculty!],
      ["/alumni", ROUTE_SPECS.Alumni!],
    ];

    for (const [path, spec] of directRoutes) {
      const { router } = await renderAtPath(path);
      await assertRouteActive(router, spec, path);
      cleanup();
    }
  }, 15000);

  it("consistently navigates across repeated multi-tab sequences without stale pages or URL mismatches", async () => {
    const { router } = await renderAtPath("/");
    await assertRouteActive(router, ROUTE_SPECS.Home!);

    const nav = () => screen.getByRole("navigation", { name: "Primary navigation" });
    const clickNav = async (name: TabKey) => {
      fireEvent.click(within(nav()).getByRole("link", { name }));
      await assertRouteActive(router, ROUTE_SPECS[name]);
    };

    const sequences: TabKey[][] = [
      ["Home", "SIGs", "Core Team", "Faculty"],
      ["Faculty", "Alumni", "Events", "SIGs"],
      ["Core Team", "SIGs", "Home", "Alumni"],
      ["Events", "Faculty", "Core Team", "SIGs"],
    ];

    for (let round = 0; round < 2; round++) {
      for (const seq of sequences) {
        for (const step of seq) {
          await clickNav(step);
        }
      }
    }

    // Specifically verify Core Team -> SIGs never gets stuck on Core Team / /core
    await clickNav("Core Team");
    expect(screen.queryByRole("heading", { name: "Our SIGs" })).not.toBeInTheDocument();
    await clickNav("SIGs");
    expect(screen.queryByLabelText("Core team record shelf")).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/sigs");

    // Verify clicking top browser tabs directly also switches route + content + active nav
    const tablist = screen.getByRole("tablist", { name: "Open tabs" });
    fireEvent.click(within(tablist).getByRole("tab", { name: "Core Team" }));
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);
    fireEvent.click(within(tablist).getByRole("tab", { name: "SIGs" }));
    await assertRouteActive(router, ROUTE_SPECS.SIGs!);
  }, 15000);

  it("supports browser Back/Forward history and tab closing without desync", async () => {
    const { router } = await renderAtPath("/");
    const nav = () => screen.getByRole("navigation", { name: "Primary navigation" });

    fireEvent.click(within(nav()).getByRole("link", { name: "Core Team" }));
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);

    fireEvent.click(within(nav()).getByRole("link", { name: "SIGs" }));
    await assertRouteActive(router, ROUTE_SPECS.SIGs!);

    // Toolbar Back button returns to Core Team
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);

    // Toolbar Forward button returns to SIGs
    fireEvent.click(screen.getByRole("button", { name: "Forward" }));
    await assertRouteActive(router, ROUTE_SPECS.SIGs!);

    // Closing active SIGs tab returns cleanly to previous open tab (Core Team)
    fireEvent.click(screen.getByRole("button", { name: "Close SIGs" }));
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);
  });

  it("opens and closes the mobile hamburger menu and navigates across all routes", async () => {
    const { router } = await renderAtPath("/");
    const toggleBtn = screen.getByRole("button", { name: "Open navigation menu" });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggleBtn);
    expect(screen.getByRole("button", { name: "Close navigation menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    const mobileNav = screen.getByRole("navigation", { name: "Mobile navigation" });
    expect(within(mobileNav).getByRole("link", { name: "Events" })).toHaveAttribute(
      "href",
      "/events",
    );
    expect(within(mobileNav).getByRole("link", { name: "Faculty" })).toHaveAttribute(
      "href",
      "/faculty",
    );

    fireEvent.click(within(mobileNav).getByRole("link", { name: "Events" }));
    await assertRouteActive(router, ROUTE_SPECS.Events!);
    expect(screen.getByRole("button", { name: "Open navigation menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("lets modifier and middle clicks behave natively on desktop, mobile, and inline links", async () => {
    const { router } = await renderAtPath("/core");
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const eventsLink = within(nav).getByRole("link", { name: "Events" });
    expect(eventsLink).toHaveAttribute("href", "/events");

    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ]) {
      const ev = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
      eventsLink.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
    }
    expect(router.state.location.pathname).toBe("/core");

    // Inline L helper links on Core Team page have real hrefs and respect modifier clicks
    const facultyInlineLink = screen.getByRole("link", { name: "faculty" });
    expect(facultyInlineLink).toHaveAttribute("href", "/faculty");
    const ctrlInline = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    facultyInlineLink.dispatchEvent(ctrlInline);
    expect(ctrlInline.defaultPrevented).toBe(false);
    expect(router.state.location.pathname).toBe("/core");

    // Plain left click navigates in-app
    fireEvent.click(facultyInlineLink);
    await assertRouteActive(router, ROUTE_SPECS.Faculty!);
  });

  it("supports keyboard navigation with ArrowLeft, ArrowRight, Home, End and roving tabIndex on open tabs", async () => {
    const { router } = await renderAtPath("/core");
    const nav = () => screen.getByRole("navigation", { name: "Primary navigation" });
    const tablist = () => screen.getByRole("tablist", { name: "Open tabs" });

    // Single tab edge case: ArrowRight/ArrowLeft/Home/End keep tab focused without throwing
    const initialTab = within(tablist()).getByRole("tab", { name: "Core Team" });
    expect(initialTab).toHaveAttribute("tabindex", "0");
    initialTab.focus();
    fireEvent.keyDown(initialTab, { key: "ArrowRight" });
    expect(document.activeElement).toBe(initialTab);

    // Open two more tabs: Faculty and Events
    fireEvent.click(within(nav()).getByRole("link", { name: "Faculty" }));
    await assertRouteActive(router, ROUTE_SPECS.Faculty!);
    fireEvent.click(within(nav()).getByRole("link", { name: "Events" }));
    await assertRouteActive(router, ROUTE_SPECS.Events!);

    const tabs = within(tablist()).getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute("tabindex", "-1");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
    expect(tabs[2]).toHaveAttribute("tabindex", "0");

    // ArrowRight wraps from last tab (Events) to first tab (Core Team)
    tabs[2]!.focus();
    fireEvent.keyDown(tabs[2]!, { key: "ArrowRight" });
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);
    expect(document.activeElement).toBe(tabs[0]);
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[2]).toHaveAttribute("tabindex", "-1");

    // ArrowLeft wraps from first tab (Core Team) to last tab (Events)
    fireEvent.keyDown(tabs[0]!, { key: "ArrowLeft" });
    await assertRouteActive(router, ROUTE_SPECS.Events!);
    expect(document.activeElement).toBe(tabs[2]);

    // Home jumps to first tab (Core Team)
    fireEvent.keyDown(tabs[2]!, { key: "Home" });
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);
    expect(document.activeElement).toBe(tabs[0]);

    // End jumps to last tab (Events)
    fireEvent.keyDown(tabs[0]!, { key: "End" });
    await assertRouteActive(router, ROUTE_SPECS.Events!);
    expect(document.activeElement).toBe(tabs[2]);
  }, 15000);

  it("exports BrowserTabsProvider cleanly", () => {
    expect(typeof BrowserTabsProvider).toBe("function");
  });
});
