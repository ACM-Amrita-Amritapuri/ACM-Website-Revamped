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

  it("displays Anaswara A by default, replaces Sai Anand's photo, and keeps profile switching intact", () => {
    const IndexComp = Route.options.component!;
    render(<IndexComp />);

    fireEvent.click(screen.getByRole("button", { name: "Core Team" }));

    // Anaswara A is selected by default (Pull Anaswara A's record)
    const defaultCover = screen.getByRole("button", { name: "Pull Anaswara A's record" });
    expect(defaultCover).toBeInTheDocument();
    const anaswaraImg = defaultCover.querySelector("img");
    expect(anaswaraImg).toHaveAttribute("src", "/team/anashwara.webp");
    expect(anaswaraImg?.style.objectPosition).toBe("50% 15%");

    // Caption shows Anaswara A's details by default
    expect(
      screen.getByText("Anaswara A", { selector: ".rw-caption .font-semibold" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Chair", { selector: ".rw-caption div" })).toBeInTheDocument();

    // Sai Anand has the new Web Master photograph with face framing and preserved details
    const saiCover = screen.getByRole("button", { name: "Sai Anand" });
    const saiImg = saiCover.querySelector("img");
    expect(saiImg).toHaveAttribute("src", "/team/sai-anand.jpg");
    expect(saiImg?.style.objectPosition).toBe("100% 80%");
    expect(saiImg?.style.transform).toBe("scale(1.38)");

    // Clicking Sai Anand switches the active focused profile
    fireEvent.click(saiCover);
    expect(screen.getByRole("button", { name: "Pull Sai Anand's record" })).toBeInTheDocument();
    expect(
      screen.getByText("Sai Anand", { selector: ".rw-caption .font-semibold" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Web Master", { selector: ".rw-caption div" })).toBeInTheDocument();

    // Clicking another member switches back cleanly
    fireEvent.click(screen.getByRole("button", { name: "Sanjay" }));
    expect(screen.getByRole("button", { name: "Pull Sanjay's record" })).toBeInTheDocument();
    expect(
      screen.getByText("Sanjay", { selector: ".rw-caption .font-semibold" }),
    ).toBeInTheDocument();
  });

  it("includes Anirudh and Gowri in the Core Team cards", () => {
    const IndexComp = Route.options.component!;
    render(<IndexComp />);

    fireEvent.click(screen.getByRole("button", { name: "Core Team" }));

    const anirudhCover = screen.getByRole("button", { name: "Anirudh Suresh" });
    expect(anirudhCover.querySelector("img")).toHaveAttribute("src", "/team/anirudh.webp");

    const gowriCover = screen.getByRole("button", { name: "Gowri Menon" });
    expect(gowriCover.querySelector("img")).toHaveAttribute("src", "/team/web-gowri-menon.jpg");

    fireEvent.click(gowriCover);
    expect(
      screen.getByText("Gowri Menon", { selector: ".rw-caption .font-semibold" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Web & App Co-Lead", { selector: ".rw-caption div" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Poonguzhali" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Poonguzhaly" })).not.toBeInTheDocument();
  });
});
