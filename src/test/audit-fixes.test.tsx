import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VanteRibbon } from "@/components/VanteRibbon";
import { EventGallery, type GalleryEvent } from "@/components/EventGallery";
import { RecordWall, type WallPerson } from "@/components/RecordWall";

vi.mock("three", () => ({
  WebGLRenderer: class {
    constructor() {
      throw new Error("WebGL unsupported in test");
    }
  },
  Scene: class {},
  PerspectiveCamera: class {},
  Vector3: class {},
  Vector2: class {},
  Raycaster: class {},
}));

describe("Audit fixes", () => {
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
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders accessible HTML fallback SIG buttons when WebGL fails in VanteRibbon", async () => {
    const onNavigate = vi.fn();
    render(<VanteRibbon onNavigate={onNavigate} />);

    const aiBtn = await screen.findByRole("button", { name: "Open SIG AI page" });
    const webBtn = screen.getByRole("button", { name: "Open Web & App page" });
    const cyberBtn = screen.getByRole("button", { name: "Open SIG Cyber page" });
    const glitchBtn = screen.getByRole("button", { name: "Open Glitch page" });

    for (const btn of [aiBtn, webBtn, cyberBtn, glitchBtn]) {
      expect(btn).toHaveAttribute("aria-disabled", "false");
      expect(btn).toHaveAttribute("tabindex", "0");
    }

    fireEvent.click(aiBtn);
    expect(onNavigate).toHaveBeenCalledWith("sig-ai");

    fireEvent.keyDown(cyberBtn, { key: "Enter" });
    expect(onNavigate).toHaveBeenCalledWith("sig-cyber");
  });

  it("switches EventGallery to list view when WebGL fails and supports grouped event photos", async () => {
    const sampleEvents: GalleryEvent[] = [
      {
        title: "ACM Ideathon",
        type: "Ideation & Innovation Event",
        year: "2025–2026",
        date: "2025–2026",
        format: "Collaborative ideation",
        audience: "Students",
        text: "Ideathon summary",
        tags: ["Ideation"],
        image: "/events/ideathon-auditorium.webp",
        images: ["/events/ideathon-auditorium.webp", "/events/ideathon-team.webp"],
      },
      {
        title: "EpochOn 2.0",
        type: "Innovation & Build Event",
        year: "2025–2026",
        date: "2025–2026",
        format: "Build",
        audience: "Students",
        text: "EpochOn summary",
        tags: ["Hackathon"],
        image: "/events/epochon-2-0-1.jpg",
      },
    ];

    const { container } = render(<EventGallery events={sampleEvents} />);

    await waitFor(() => {
      expect(container.querySelector(".eg")).toHaveAttribute("data-view", "list");
    });

    expect(screen.getByText("ACM Events — all 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /ACM Ideathon/i }));
    const photo2Btn = await screen.findByRole("button", {
      name: "View photo 2 of 2 for ACM Ideathon",
    });
    fireEvent.click(photo2Btn);
    expect(photo2Btn).toHaveAttribute("aria-pressed", "true");
  });

  it("labels chapter social fallbacks vs member-specific social links in RecordWall", () => {
    const people: WallPerson[] = [
      { name: "Anaswara A", role: "Chair", photo: "/team/anashwara.webp" },
      {
        name: "Poonguzhali",
        role: "Cyber Co-Lead",
        photo: "/team/poonguzhaly.webp",
        github: "https://github.com/poonguzhali20",
      },
      {
        name: "Rajmohith",
        role: "Cyber Core Member",
        photo: "/team/rajmohith.webp",
        instagram: "https://www.instagram.com/rajmohith_007/",
        github: "https://github.com/rajmohith-reddy",
      },
    ];
    const socials = {
      instagram: "https://www.instagram.com/acm.amrita/",
      linkedin: "https://www.linkedin.com/company/acm-student-chapter-amrita-amritapuri/",
      github: "https://github.com/ACM-Amrita-Amritapuri",
    };

    render(<RecordWall people={people} socials={socials} />);

    expect(screen.getByRole("link", { name: "ACM Amritapuri on Instagram" })).toHaveAttribute(
      "href",
      socials.instagram,
    );
    expect(screen.getByRole("link", { name: "ACM Amritapuri on GitHub" })).toHaveAttribute(
      "href",
      socials.github,
    );

    fireEvent.click(screen.getByRole("button", { name: "Poonguzhali, Cyber Co-Lead" }));
    expect(screen.getByRole("link", { name: "Poonguzhali on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/poonguzhali20",
    );
    expect(screen.getByRole("link", { name: "ACM Amritapuri on Instagram" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Rajmohith, Cyber Core Member" }));
    expect(screen.getByRole("link", { name: "Rajmohith on Instagram" })).toHaveAttribute(
      "href",
      "https://www.instagram.com/rajmohith_007/",
    );
    expect(screen.getByRole("link", { name: "Rajmohith on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/rajmohith-reddy",
    );
  });
});
