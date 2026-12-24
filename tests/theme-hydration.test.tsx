import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/AcmAppShell";

describe("Theme hydration and localStorage handling", () => {
  beforeEach(() => {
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
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: vi.fn().mockResolvedValue([]) },
    });
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
  });

  it("preserves saved light mode without overwriting localStorage before reading", () => {
    const writes: string[] = [];
    const store = new Map<string, string>([["acm-theme", "light"]]);
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          writes.push(`${k}=${v}`);
          store.set(k, v);
        },
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });

    render(<AppShell routePage="faculty" />);

    expect(writes).not.toContain("acm-theme=dark");
    expect(store.get("acm-theme")).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(store.get("acm-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("defaults to dark mode when no preference is stored", () => {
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

    render(<AppShell routePage="faculty" />);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
  });

  it("handles localStorage access throwing on both read and write", () => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: () => {
          throw new DOMException("Storage disabled", "SecurityError");
        },
        setItem: () => {
          throw new DOMException("Storage disabled", "SecurityError");
        },
        removeItem: () => {},
        clear: () => {},
      },
    });

    expect(() => render(<AppShell routePage="faculty" />)).not.toThrow();
    const toggle = screen.getByRole("button", { name: "Switch to light mode" });
    expect(() => fireEvent.click(toggle)).not.toThrow();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("renders initial dark markup consistently on SSR even when localStorage has light", () => {
    const store = new Map<string, string>([["acm-theme", "light"]]);
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });

    const html = renderToString(<AppShell routePage="faculty" />);
    expect(html).toContain("Switch to light mode");
    expect(store.get("acm-theme")).toBe("light");
  });
});
