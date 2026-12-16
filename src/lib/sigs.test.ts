import { describe, expect, it } from "vitest";
import { SIG_GROUPS } from "./sigs";

describe("SIG ribbon collection", () => {
  it("contains the four requested groups, each with its own image", () => {
    expect(SIG_GROUPS.map((sig) => sig.id)).toEqual([
      "sig-ai",
      "sig-web",
      "sig-cyber",
      "sig-glitch",
    ]);
    expect(SIG_GROUPS.map((sig) => sig.id)).toEqual([
      "sig-ai",
      "sig-web",
      "sig-cyber",
      "sig-glitch",
    ]);
    expect(new Set(SIG_GROUPS.map((sig) => sig.image)).size).toBe(4);
    expect(
      SIG_GROUPS.every((sig) => sig.image.startsWith("/sigs/") && sig.image.endsWith("-card.png")),
    ).toBe(true);
  });

  it("lists the supplied Cyber portraits in the requested order", () => {
    const requestedNames = [
      "Tenisha",
      "Rushik",
      "Nandana",
      "Jeevita",
      "Aashiq",
      "Adwaith",
      "Karthika",
      "Navneeth",
      "Shriya",
      "Nithilan",
    ];
    const cyberMembers =
      SIG_GROUPS.find((sig) => sig.id === "sig-cyber")?.members.filter((member) =>
        requestedNames.includes(member.name),
      ) ?? [];

    expect(cyberMembers.map((member) => member.name)).toEqual(requestedNames);
    expect(cyberMembers.every((member) => member.tier === "Core" && Boolean(member.photo))).toBe(
      true,
    );
  });
});
