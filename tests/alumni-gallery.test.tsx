import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AlumniCinematicGallery,
  type AlumniGalleryPerson,
} from "@/components/AlumniCinematicGallery";
import { Route } from "@/routes/index";

const SAMPLE_PEOPLE: AlumniGalleryPerson[] = [
  { name: "Alice", role: "Chair", photo: "/team/vasu.webp" },
  { name: "Bob", role: "Vice Chair", photo: "/team/johan.webp" },
  { name: "Charlie", role: "Secretary", photo: "/team/keerthana.webp" },
];

describe("AlumniCinematicGallery", () => {
  let now = 0;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;

  beforeEach(() => {
    now = 0;
    rafQueue = [];
    nextRafId = 1;

    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const advanceTo = (ms: number) => {
    now = ms;
    const batch = [...rafQueue];
    rafQueue = [];
    act(() => {
      for (const item of batch) item.cb(now);
    });
  };

  it("reveals each alumnus at 1-second intervals, builds continuously rotating ring, and keeps rotating while hovering cards", () => {
    const onBack = vi.fn();
    render(<AlumniCinematicGallery year="2025-26" people={SAMPLE_PEOPLE} onBack={onBack} />);

    // Card 0 at center spotlight (0..1000ms) -> blurred ambient backdrop reflects Alice
    advanceTo(200);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.queryByText(/1 \/ 3/)).not.toBeInTheDocument();
    const galleryEl = screen.getByRole("region", { name: "2025-26 Alumni 3D Gallery" });
    expect(galleryEl.querySelector("[data-cosmic-atmosphere]")).toBeInTheDocument();
    expect(
      galleryEl
        .querySelector("[data-alumni-ambient-backdrop]")
        ?.getAttribute("data-backdrop-photo"),
    ).toBe(SAMPLE_PEOPLE[0]!.photo);

    // Card 1 at center spotlight (1000..2000ms); Card 0 joins background ring -> backdrop transitions to Bob
    advanceTo(1100);
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.queryByText(/2 \/ 3/)).not.toBeInTheDocument();
    expect(
      galleryEl
        .querySelector("[data-alumni-ambient-backdrop]")
        ?.getAttribute("data-backdrop-photo"),
    ).toBe(SAMPLE_PEOPLE[1]!.photo);

    // Card 2 at center spotlight (2000..3000ms); Cards 0 and 1 in background ring -> backdrop transitions to Charlie
    advanceTo(2100);
    expect(screen.getByText("Charlie")).toBeInTheDocument();
    expect(screen.queryByText(/3 \/ 3/)).not.toBeInTheDocument();
    expect(
      galleryEl
        .querySelector("[data-alumni-ambient-backdrop]")
        ?.getAttribute("data-backdrop-photo"),
    ).toBe(SAMPLE_PEOPLE[2]!.photo);

    // Complete (>= 3000ms): enters circular ring stage ("ring") with ~30px dynamic backdrop frame
    advanceTo(3100);
    expect(galleryEl.getAttribute("data-gallery-stage")).toBe("ring");
    const ambientBackdrop = galleryEl.querySelector(
      "[data-alumni-ambient-backdrop]",
    ) as HTMLElement;
    expect(ambientBackdrop.className).toContain("sm:inset-[30px]");
    const backdropImg = ambientBackdrop.querySelector("img") as HTMLImageElement;
    expect(backdropImg).toBeInTheDocument();
    expect(backdropImg.style.filter).toContain("blur(2.5px)");
    expect(backdropImg.style.filter).toContain("grayscale(");
    expect(screen.queryByText(/Amrita Amritapuri/i)).not.toBeInTheDocument();
    expect(screen.getByText("Cohort 2025-26 complete (3 alumni)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Replay/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /All Years/i })).not.toBeInTheDocument();
    expect(screen.getByText("3 alumni")).toBeInTheDocument();

    // Ring cards settle into circular slots and stay straight upright (0deg)
    advanceTo(4150);
    expect(galleryEl.getAttribute("data-gallery-stage")).toBe("ring");
    const ringCards = screen.getAllByRole("button", { name: /Alice|Bob|Charlie/ });
    expect(ringCards).toHaveLength(3);
    for (const card of ringCards) {
      expect(card.style.transform).toContain("rotate(0deg)");
    }

    // Hovering a settled ring card highlights it (1.12x scale, others 0.7 opacity) WITHOUT freezing rotation
    const firstSlot = ringCards[0]!.parentElement as HTMLElement;
    const beforeHoverTransform = firstSlot.style.transform;
    fireEvent.mouseEnter(ringCards[0]!);
    advanceTo(4200);
    expect(ringCards[0]!.style.transform).toContain("rotate(0deg) scale(1.1200)");
    expect(ringCards[1]!.style.opacity).toBe("0.7");

    advanceTo(4320);
    expect(firstSlot.style.transform).not.toBe(beforeHoverTransform);
    fireEvent.mouseLeave(ringCards[0]!);
    advanceTo(4350);
    expect(ringCards[1]!.style.opacity).toBe("1");

    // Final stage after circular stack settles (>4400ms): replaces old scatter with pinned video kinetic photo-masked showcase
    advanceTo(5800);
    expect(galleryEl.getAttribute("data-gallery-stage")).toBe("showcase");
    const kineticTitle = galleryEl.querySelector("[data-alumni-kinetic-title]") as HTMLElement;
    expect(kineticTitle).toBeInTheDocument();
    expect(Number(kineticTitle.style.opacity)).toBeGreaterThan(0.9);
    expect(kineticTitle.querySelectorAll("image").length).toBe(SAMPLE_PEOPLE.length * 2);

    // Final showcase responds smoothly to wheel scroll & keeps cards upright (0deg)
    const beforeWheel = firstSlot.style.transform;
    fireEvent.wheel(galleryEl, { deltaY: 120 });
    advanceTo(5850);
    expect(firstSlot.style.transform).not.toBe(beforeWheel);

    advanceTo(14500);
    for (const card of ringCards) {
      expect(card.style.transform).toContain("rotate(0deg)");
    }

    // Clicking a card in the final showcase brings it cleanly into center spotlight & locks backdrop to that alumnus
    fireEvent.click(ringCards[1]!);
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText(/Vice Chair.*2025-26/)).toBeInTheDocument();
    expect(ambientBackdrop.getAttribute("data-backdrop-photo")).toBe(SAMPLE_PEOPLE[1]!.photo);

    // Clicking empty stage returns to cohort label view
    fireEvent.click(galleryEl);
    expect(screen.getByText("3 alumni")).toBeInTheDocument();
  });

  it("shows soft grey initials fallback when an image fails to load", () => {
    const onBack = vi.fn();
    render(
      <AlumniCinematicGallery
        year="2025-26"
        people={[{ name: "Johan Rajesh", role: "Vice Chair", photo: "/team/missing.webp" }]}
        onBack={onBack}
      />,
    );

    const img = screen.getByRole("img");
    fireEvent.error(img);
    expect(screen.getByText("JR")).toBeInTheDocument();
  });

  it("cancels animation and calls onBack when Back arrow is clicked", () => {
    const onBack = vi.fn();
    render(<AlumniCinematicGallery year="2024-25" people={SAMPLE_PEOPLE} onBack={onBack} />);

    advanceTo(200);
    expect(screen.getByText("Alice")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Back to Alumni years/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("calls onBack when Escape key is pressed", () => {
    const onBack = vi.fn();
    render(<AlumniCinematicGallery year="2023-24" people={SAMPLE_PEOPLE} onBack={onBack} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  const dispatchPointer = (
    target: EventTarget,
    type: "pointerdown" | "pointermove" | "pointerup",
    props: {
      pointerId: number;
      pointerType: "touch" | "mouse";
      clientX: number;
      clientY: number;
      button?: number;
      buttons?: number;
    },
  ) => {
    const ev = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(ev, props);
    act(() => {
      target.dispatchEvent(ev);
    });
  };

  it("ignores synthetic mouseenter after touch, supports clockwise/counterclockwise pointer drag with inertia, and never restarts on parent re-render", () => {
    const onBack = vi.fn();
    const { rerender } = render(
      <AlumniCinematicGallery year="2025-26" people={SAMPLE_PEOPLE} onBack={onBack} />,
    );

    // Complete reveal and settle cards into circular ring
    advanceTo(3100);
    advanceTo(4500);

    const ring = screen.getByTestId("alumni-circular-ring");
    expect(ring.style.touchAction).toBe("none");
    vi.spyOn(ring, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 1000,
      height: 700,
      right: 1000,
      bottom: 700,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const ringCards = screen.getAllByRole("button", { name: /Alice|Bob|Charlie/ });
    const firstSlot = ringCards[0]!.parentElement as HTMLElement;

    // 1. Touch + synthetic mouseEnter must NOT freeze rotation
    dispatchPointer(ring, "pointerdown", {
      pointerId: 1,
      pointerType: "touch",
      clientX: 700,
      clientY: 336,
    });
    dispatchPointer(ring, "pointerup", {
      pointerId: 1,
      pointerType: "touch",
      clientX: 700,
      clientY: 336,
    });
    fireEvent.mouseEnter(ring);
    fireEvent.mouseEnter(ringCards[0]!);

    const beforeTransform = firstSlot.style.transform;
    advanceTo(5500);
    expect(firstSlot.style.transform).not.toBe(beforeTransform);

    // 2. Clockwise touch drag rotates smoothly and settles with inertia without resetting reveal
    dispatchPointer(ring, "pointerdown", {
      pointerId: 2,
      pointerType: "touch",
      clientX: 700,
      clientY: 336,
    });
    now = 5540;
    dispatchPointer(ring, "pointermove", {
      pointerId: 2,
      pointerType: "touch",
      clientX: 500,
      clientY: 536,
    });
    advanceTo(5560);
    const afterClockwiseTransform = firstSlot.style.transform;
    expect(afterClockwiseTransform).not.toBe(beforeTransform);
    expect(afterClockwiseTransform).not.toContain("NaN");

    dispatchPointer(ring, "pointerup", {
      pointerId: 2,
      pointerType: "touch",
      clientX: 500,
      clientY: 536,
    });

    // Click immediately following drag release is suppressed so drag doesn't open spotlight
    fireEvent.click(ringCards[0]!);
    expect(screen.getByText("3 alumni")).toBeInTheDocument();

    // Advance frames for inertia to settle smoothly
    advanceTo(5600);
    advanceTo(6400);
    expect(screen.getByText("Cohort 2025-26 complete (3 alumni)")).toBeInTheDocument();

    // 3. Re-render with a fresh array reference for the same year must NOT restart reveal loading
    rerender(
      <AlumniCinematicGallery
        year="2025-26"
        people={SAMPLE_PEOPLE.map((p) => ({ ...p }))}
        onBack={onBack}
      />,
    );
    advanceTo(6450);
    expect(screen.getByText("Cohort 2025-26 complete (3 alumni)")).toBeInTheDocument();
    expect(screen.queryByText(/1 \/ 3/)).not.toBeInTheDocument();

    // 4. Window pointerup (off-element release) cleanly clears drag so rotation never gets stuck
    dispatchPointer(ring, "pointerdown", {
      pointerId: 3,
      pointerType: "mouse",
      button: 0,
      buttons: 1,
      clientX: 700,
      clientY: 336,
    });
    dispatchPointer(window, "pointerup", {
      pointerId: 3,
      pointerType: "mouse",
      clientX: 702,
      clientY: 336,
    });
    const afterRelease = firstSlot.style.transform;
    advanceTo(7400);
    expect(firstSlot.style.transform).not.toBe(afterRelease);
    expect(firstSlot.style.transform).not.toContain("NaN");
  });
});

describe("AlumniPage integration across all four year tabs", () => {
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

  it("waits for year click, opens each year independently, and returns cleanly on Back", async () => {
    const IndexComp = Route.options.component!;
    render(<IndexComp />);

    fireEvent.click(screen.getByRole("link", { name: "Alumni" }));

    const yearCounts: Array<[string, number]> = [
      ["2025-26", 12],
      ["2024-25", 7],
      ["2023-24", 10],
      ["2022-23", 5],
    ];

    expect(
      await screen.findByRole("button", { name: "2025-26" }, { timeout: 5000 }),
    ).toBeInTheDocument();
    for (const [year] of yearCounts) {
      expect(screen.getByRole("button", { name: year })).toBeInTheDocument();
    }
    const card2025 = screen.getByRole("button", { name: "2025-26" });
    const card2025Imgs = Array.from(card2025.querySelectorAll("img"));
    expect(card2025Imgs).toHaveLength(12);
    expect(card2025Imgs.some((el) => el.getAttribute("src") === "/team/karthik-kishor.webp")).toBe(
      true,
    );
    const preGalleryImgs = screen.getAllByRole("img");
    expect(preGalleryImgs).toHaveLength(16);
    expect(preGalleryImgs[0]?.getAttribute("src")).toMatch(/^\/alumni-logos\//);
    expect(screen.queryByRole("button", { name: /Back to Alumni years/i })).not.toBeInTheDocument();

    for (const [year, expectedCount] of yearCounts) {
      fireEvent.click(screen.getByRole("button", { name: year }));

      const gallery = await screen.findByRole(
        "region",
        { name: `${year} Alumni 3D Gallery` },
        { timeout: 5000 },
      );
      expect(gallery).toBeInTheDocument();
      expect(screen.queryByText(new RegExp(`1 / ${expectedCount}`))).not.toBeInTheDocument();
      expect(gallery.querySelector("[data-alumni-pinned-backdrop]")).toBeNull();
      if (year === "2025-26") {
        expect(gallery.querySelector('image[href="/team/alumni-2025-26.webp"]')).toBeNull();
        expect(screen.queryByText("ACM Alumnus")).not.toBeInTheDocument();
      }

      fireEvent.click(screen.getByRole("button", { name: /Back to Alumni years/i }));

      expect(
        screen.queryByRole("region", { name: `${year} Alumni 3D Gallery` }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "2025-26" })).toBeInTheDocument();
    }
  }, 15000);
});
