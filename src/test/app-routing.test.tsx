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

vi.mock("three", () => {
  class StubObject3D {
    position = { set: vi.fn(), x: 0, y: 0, z: 0 };
    rotation = { set: vi.fn(), order: "XYZ", x: 0, y: 0, z: 0 };
    scale = { set: vi.fn() };
    add = vi.fn();
    lookAt = vi.fn();
    updateMatrixWorld = vi.fn();
  }
  return {
    Scene: StubObject3D,
    PerspectiveCamera: class extends StubObject3D {
      aspect = 1;
      updateProjectionMatrix = vi.fn();
    },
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
    AmbientLight: StubObject3D,
    DirectionalLight: StubObject3D,
    Group: StubObject3D,
    Mesh: class extends StubObject3D {
      userData = {};
    },
    PlaneGeometry: class {
      dispose = vi.fn();
    },
    BoxGeometry: class {
      dispose = vi.fn();
    },
    CylinderGeometry: class {
      dispose = vi.fn();
    },
    CircleGeometry: class {
      dispose = vi.fn();
    },
    BufferGeometry: class {
      setAttribute = vi.fn();
      dispose = vi.fn();
    },
    BufferAttribute: class {},
    Points: StubObject3D,
    ShaderMaterial: class {
      uniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uPointScale: { value: 20 },
        uDrift: { value: 1 },
        uZoomFactor: { value: 0 },
      };
      dispose = vi.fn();
    },
    MeshBasicMaterial: class {
      dispose = vi.fn();
    },
    MeshStandardMaterial: class {
      dispose = vi.fn();
    },
    CanvasTexture: class {
      colorSpace = "";
      anisotropy = 1;
      dispose = vi.fn();
    },
    TextureLoader: class {
      load = vi.fn((_url: string, onLoad?: () => void) => {
        if (onLoad) queueMicrotask(onLoad);
        return { colorSpace: "", anisotropy: 1, dispose: vi.fn() };
      });
    },
    Raycaster: class {
      setFromCamera = vi.fn();
      intersectObjects = vi.fn(() => []);
    },
    Vector2: class {
      set = vi.fn();
    },
    Color: class {},
    Fog: class {},
    SRGBColorSpace: "srgb",
    NoToneMapping: 0,
    DoubleSide: 2,
    BackSide: 1,
    AdditiveBlending: 2,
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
      expect(screen.getByText(/SPECIAL INTEREST GROUPS/i)).toBeInTheDocument();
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
      expect(screen.getByLabelText("Core team record wall")).toBeInTheDocument();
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
  await waitFor(() => {
    expect(router.state.location.pathname).toBe(expectedPath);
    expect(screen.getByText(spec.addressUrl)).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const activeNavBtn = within(nav).getByRole("button", { name: spec.buttonName });
    expect(activeNavBtn).toHaveAttribute("aria-current", "page");

    const tablist = screen.getByRole("tablist", { name: "Open tabs" });
    const selectedTabs = within(tablist)
      .getAllByRole("tab")
      .filter((t) => t.getAttribute("aria-selected") === "true");
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0]).toHaveTextContent(spec.buttonName);

    spec.assertContent();
  });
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
  });

  it("consistently navigates across repeated multi-tab sequences without stale pages or URL mismatches", async () => {
    const { router } = await renderAtPath("/");
    await assertRouteActive(router, ROUTE_SPECS.Home!);

    const nav = () => screen.getByRole("navigation", { name: "Primary navigation" });
    const clickNav = async (name: TabKey) => {
      fireEvent.click(within(nav()).getByRole("button", { name }));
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
    expect(screen.queryByText(/SPECIAL INTEREST GROUPS/i)).not.toBeInTheDocument();
    await clickNav("SIGs");
    expect(screen.queryByLabelText("Core team record wall")).not.toBeInTheDocument();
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

    fireEvent.click(within(nav()).getByRole("button", { name: "Core Team" }));
    await assertRouteActive(router, ROUTE_SPECS["Core Team"]!);

    fireEvent.click(within(nav()).getByRole("button", { name: "SIGs" }));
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

  it("exports BrowserTabsProvider cleanly", () => {
    expect(typeof BrowserTabsProvider).toBe("function");
  });
});
