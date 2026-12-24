import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FacultyExperience } from "@/components/FacultyExperience";
import { FACULTY_DATA, sortFacultyByHierarchy } from "@/data/faculty";

describe("FacultyExperience 3D queue & alternating full-screen profiles", () => {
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
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const advanceFrames = (steps: number, dtMs = 120) => {
    for (let i = 0; i < steps; i++) {
      now += dtMs;
      const batch = [...rafQueue];
      rafQueue = [];
      act(() => {
        for (const item of batch) item.cb(now);
      });
    }
  };

  it("orders faculty by professional role hierarchy while preserving equivalent order", () => {
    const sample = [
      FACULTY_DATA[1]!,
      FACULTY_DATA[0]!,
      FACULTY_DATA[2]!,
      {
        id: "chair-test",
        name: "Dr. Test Chair",
        designation: "Chairperson",
        department: "ACM Amritapuri",
        photo: "/team/binupk.webp",
      },
    ];
    const sorted = sortFacultyByHierarchy(sample);
    expect(sorted.map((m) => m.designation)).toEqual([
      "Chairperson",
      "Faculty Sponsor",
      "Executive Committee Member",
      "Executive Committee Member",
    ]);
    expect(sorted[2]!.id).toBe(FACULTY_DATA[1]!.id);
    expect(sorted[3]!.id).toBe(FACULTY_DATA[2]!.id);
  });

  it("renders remaining 6 landscape 4:3 cards without Jyothisha/Priya or pause button, and advances at ~1s cadence", () => {
    vi.useFakeTimers();
    render(<FacultyExperience />);
    advanceFrames(2);

    expect(FACULTY_DATA).toHaveLength(6);
    expect(screen.queryByText(/Jyothis/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Priya/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pause|play/i })).not.toBeInTheDocument();

    const showcase = screen.getByRole("region", {
      name: "Faculty 3D perspective showcase",
    });
    const allStageButtons = within(showcase).getAllByRole("button");
    const queueCards = FACULTY_DATA.map((member) => {
      const btn = allStageButtons.find(
        (el) => el.getAttribute("aria-label") === `${member.name}, ${member.designation}`,
      );
      expect(btn).toBeDefined();
      return btn!;
    });
    expect(queueCards).toHaveLength(6);

    for (const card of queueCards) {
      const w = parseFloat(card.style.width);
      const h = parseFloat(card.style.height);
      expect(w).toBeGreaterThan(h);
      expect(Math.round(w * 0.75)).toBe(Math.round(h));
    }

    expect(queueCards[0]!.dataset["featured"]).toBe("true");
    expect(parseFloat(queueCards[0]!.style.opacity)).toBe(1);
    expect(queueCards[1]!.dataset["featured"]).toBe("false");
    expect(parseFloat(queueCards[1]!.style.opacity)).toBeLessThan(1);

    // ~1 second auto-advance advances automatically from Faculty Sponsor to Executive Committee Member
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    advanceFrames(15);

    expect(
      screen.getByRole("heading", { level: 2, name: FACULTY_DATA[1]!.name }),
    ).toBeInTheDocument();
  });

  it("renders alternating Image-Left / Details-Left full-screen profiles and supports queue jump", () => {
    const { container, unmount } = render(<FacultyExperience />);
    advanceFrames(2);

    expect(container.querySelector("[data-cosmic-atmosphere]")).toBeInTheDocument();
    const facultyRoot = container.firstElementChild as HTMLElement;
    expect(facultyRoot.className).toContain("abril-fatface-regular");
    expect(facultyRoot.className).toContain("acm-faculty-typography");
    expect(
      screen.getByRole("heading", { level: 1, name: /Mentors who make it possible\./i }).className,
    ).toContain("text-[28px]");

    const detailsSection = screen.getByRole("region", {
      name: "Detailed faculty profiles",
    });
    const profiles = within(detailsSection).getAllByRole("article");
    expect(profiles).toHaveLength(6);

    profiles.forEach((profile, index) => {
      expect(profile.getAttribute("data-layout")).toBe(
        index % 2 === 0 ? "image-left" : "details-left",
      );
      const frame = profile.querySelector(".fac-profile-frame") as HTMLElement;
      expect(frame.className).toContain("max-w-[860px]");
    });

    const showcase = screen.getByRole("region", {
      name: "Faculty 3D perspective showcase",
    });

    // Clicking the tab in the 3D showcase queue updates the featured faculty profile
    fireEvent.click(
      within(showcase).getByRole("tab", { name: `Feature ${FACULTY_DATA[5]!.name}` }),
    );
    advanceFrames(18);

    expect(
      screen.getByRole("heading", { level: 2, name: FACULTY_DATA[5]!.name }),
    ).toBeInTheDocument();

    // Keyboard & Next button navigation
    fireEvent.keyDown(showcase, { key: "ArrowRight" });
    advanceFrames(15);
    expect(
      screen.getByRole("heading", { level: 2, name: FACULTY_DATA[0]!.name }),
    ).toBeInTheDocument();

    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });

  it("renders on demand without looping under prefers-reduced-motion and pauses in hidden tabs", () => {
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });

    // 1. Hidden tab pauses rAF under normal motion
    const { unmount } = render(<FacultyExperience />);
    expect(rafQueue).toHaveLength(1);

    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(0);

    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(rafQueue).toHaveLength(1);
    unmount();

    // 2. Reduced motion renders on demand with 0 rAF calls and updates on click/keyboard
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });

    try {
      render(<FacultyExperience />);
      expect(rafQueue).toHaveLength(0);
      expect(
        screen.getByRole("heading", { level: 2, name: FACULTY_DATA[0]!.name }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Next faculty member" }));
      expect(rafQueue).toHaveLength(0);
      expect(
        screen.getByRole("heading", { level: 2, name: FACULTY_DATA[1]!.name }),
      ).toBeInTheDocument();

      const showcase = screen.getByRole("region", {
        name: "Faculty 3D perspective showcase",
      });
      fireEvent.keyDown(showcase, { key: "ArrowLeft" });
      expect(rafQueue).toHaveLength(0);
      expect(
        screen.getByRole("heading", { level: 2, name: FACULTY_DATA[0]!.name }),
      ).toBeInTheDocument();
    } finally {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
    }
  });
});
