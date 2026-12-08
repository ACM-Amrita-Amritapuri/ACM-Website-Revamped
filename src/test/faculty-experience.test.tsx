import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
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
    const shuffled = [
      FACULTY_DATA[2]!,
      FACULTY_DATA[1]!,
      FACULTY_DATA[3]!,
      FACULTY_DATA[0]!,
    ];
    const sorted = sortFacultyByHierarchy(shuffled);
    expect(sorted.map((m) => m.designation)).toEqual([
      "Chairperson",
      "Faculty Sponsor",
      "Executive Committee Member",
      "Executive Committee Member",
    ]);
    expect(sorted[2]!.id).toBe(FACULTY_DATA[2]!.id);
    expect(sorted[3]!.id).toBe(FACULTY_DATA[3]!.id);
  });

  it("renders all 8 landscape 4:3 cards, 3D depth transforms, and advances at ~1s cadence", () => {
    vi.useFakeTimers();
    render(<FacultyExperience />);
    advanceFrames(2);

    const showcase = screen.getByRole("region", {
      name: "Faculty 3D perspective showcase",
    });
    const allStageButtons = within(showcase).getAllByRole("button");
    const queueCards = FACULTY_DATA.map((member) => {
      const btn = allStageButtons.find(
        (el) =>
          el.getAttribute("aria-label") ===
          `${member.name}, ${member.designation}`,
      );
      expect(btn).toBeDefined();
      return btn!;
    });
    expect(queueCards).toHaveLength(8);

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

    // ~1 second auto-advance advances from Chairperson to Faculty Sponsor
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    advanceFrames(15);

    expect(
      screen.getByRole("heading", { level: 2, name: FACULTY_DATA[1]!.name }),
    ).toBeInTheDocument();
  });

  it("renders alternating Image-Left / Details-Left full-screen profiles and supports queue jump", () => {
    const { unmount } = render(<FacultyExperience />);
    advanceFrames(2);

    const detailsSection = screen.getByRole("region", {
      name: "Detailed faculty profiles",
    });
    const profiles = within(detailsSection).getAllByRole("article");
    expect(profiles).toHaveLength(8);

    profiles.forEach((profile, index) => {
      expect(profile.getAttribute("data-layout")).toBe(
        index % 2 === 0 ? "image-left" : "details-left",
      );
    });

    // Clicking "Feature in 3D Queue" on the last faculty profile updates the queue
    const featureButtons = within(detailsSection).getAllByRole("button", {
      name: "Feature in 3D Queue",
    });
    fireEvent.click(featureButtons[7]!);
    advanceFrames(18);

    expect(
      screen.getByRole("heading", { level: 2, name: FACULTY_DATA[7]!.name }),
    ).toBeInTheDocument();

    // Keyboard & Next button navigation
    const showcase = screen.getByRole("region", {
      name: "Faculty 3D perspective showcase",
    });
    fireEvent.keyDown(showcase, { key: "ArrowRight" });
    advanceFrames(15);
    expect(
      screen.getByRole("heading", { level: 2, name: FACULTY_DATA[0]!.name }),
    ).toBeInTheDocument();

    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});
