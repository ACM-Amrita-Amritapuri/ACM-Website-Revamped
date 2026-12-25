import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/index";

describe("Core Team page", () => {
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
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("displays Anaswara A by default, replaces Sai Anand's photo, and keeps profile switching intact", async () => {
    const IndexComp = Route.options.component!;
    render(<IndexComp />);

    fireEvent.click(screen.getByRole("link", { name: "Core Team" }));

    // Anaswara A is selected by default
    const defaultCover = await screen.findByRole(
      "button",
      { name: /Anaswara A's record/i },
      { timeout: 5000 },
    );
    expect(defaultCover).toBeInTheDocument();
    const anaswaraImg = defaultCover.querySelector("img");
    expect(anaswaraImg).toHaveAttribute("src", "/team/anashwara.webp");
    expect(anaswaraImg?.style.objectPosition).toBe("50% 15%");

    // Banner shows Anaswara A's role by default
    expect(screen.getByText("Chair", { selector: ".rw-mono" })).toBeInTheDocument();

    // Clicking Sai Anand's spine switches to his profile with the replacement Web Master photo & framing
    const saiSpine = screen.getByRole("button", { name: "Sai Anand, Web Master" });
    fireEvent.click(saiSpine);
    const saiCover = screen.getByRole("button", { name: /Sai Anand's record/i });
    expect(saiCover).toBeInTheDocument();
    const saiImg = saiCover.querySelector("img");
    expect(saiImg).toHaveAttribute("src", "/team/sai-anand-webmaster.webp");
    expect(saiImg?.style.objectPosition).toBe("100% 80%");
    expect(saiImg?.style.transform).toContain("scale(");
    expect(screen.getByText("Web Master", { selector: ".rw-mono" })).toBeInTheDocument();

    // Clicking another member switches back cleanly
    fireEvent.click(screen.getByRole("button", { name: "Sanjay, Vice Chair" }));
    expect(screen.getByRole("button", { name: /Sanjay's record/i })).toBeInTheDocument();
    expect(screen.getByText("Vice Chair", { selector: ".rw-mono" })).toBeInTheDocument();
  });

  it("downloads every portrait when the page opens, before any member is picked", async () => {
    const requested: string[] = [];
    vi.stubGlobal(
      "Image",
      class {
        set src(value: string) {
          requested.push(value);
        }
      },
    );
    const IndexComp = Route.options.component!;
    render(<IndexComp />);

    fireEvent.click(screen.getByRole("link", { name: "Core Team" }));
    await screen.findByRole("button", { name: /Anaswara A's record/i }, { timeout: 5000 });

    expect(requested).toContain("/team/sreelaya.webp");
    expect(requested).toContain("/team/tenisha.webp");
    expect(requested).toContain("/team/ai-mohith.webp");
  });

  it.each([
    ["sideways phone", 844, 390, true],
    ["upright tablet", 768, 1024, true],
    ["tablet on its side", 1024, 768, false],
    ["laptop", 1366, 700, false],
  ])("picks a readable layout for a %s", async (_, width, height, stacked) => {
    vi.stubGlobal("innerWidth", width);
    vi.stubGlobal("innerHeight", height);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private cb: ResizeObserverCallback) {}
        observe(target: Element) {
          const entry = { target, contentRect: { width, height } } as ResizeObserverEntry;
          this.cb([entry], this as unknown as ResizeObserver);
        }
        disconnect() {}
        unobserve() {}
      },
    );
    const IndexComp = Route.options.component!;
    const { container } = render(<IndexComp />);

    fireEvent.click(screen.getByRole("link", { name: "Core Team" }));
    await screen.findByRole("button", { name: /Anaswara A's record/i }, { timeout: 5000 });

    // The scaled desktop wall is the only layout with this canvas.
    expect(container.querySelector(".rw-stage-canvas") === null).toBe(stacked);
  });

  it("includes Anirudh and Gowri in the Core Team cards", async () => {
    const IndexComp = Route.options.component!;
    render(<IndexComp />);

    fireEvent.click(screen.getByRole("link", { name: "Core Team" }));

    fireEvent.click(
      await screen.findByRole(
        "button",
        { name: "Anirudh Suresh, Web & App Development Lead" },
        { timeout: 5000 },
      ),
    );
    const anirudhCover = screen.getByRole("button", { name: /Anirudh Suresh's record/i });
    expect(anirudhCover.querySelector("img")).toHaveAttribute("src", "/team/anirudh.webp");

    fireEvent.click(screen.getByRole("button", { name: "Gowri Menon, Web & App Co-Lead" }));
    const gowriCover = screen.getByRole("button", { name: /Gowri Menon's record/i });
    expect(gowriCover.querySelector("img")).toHaveAttribute("src", "/team/web-gowri-menon.webp");
    expect(screen.getByText("Web & App Co-Lead", { selector: ".rw-mono" })).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Poonguzhali, Cyber Co-Lead" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Poonguzhaly/i })).not.toBeInTheDocument();
  });
});
