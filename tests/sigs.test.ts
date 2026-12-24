import { describe, expect, it } from "vitest";
import { SIG_GROUPS } from "@/lib/sigs";

describe("SIG ribbon collection", () => {
  it("contains the four requested groups, each with its own image", () => {
    expect(SIG_GROUPS.map((sig) => sig.id)).toEqual([
      "sig-ai",
      "sig-web",
      "sig-cyber",
      "sig-glitch",
    ]);
    expect(new Set(SIG_GROUPS.map((sig) => sig.image)).size).toBe(4);
    expect(
      SIG_GROUPS.every((sig) => sig.image.startsWith("/sigs/") && sig.image.endsWith("-card.webp")),
    ).toBe(true);
  });

  it("lists every SIG entry only once", () => {
    for (const sig of SIG_GROUPS) {
      for (const list of [
        sig.domains,
        sig.projects,
        sig.papers,
        sig.whyJoin?.benefits,
        sig.explorations?.items,
      ]) {
        const entries = (list ?? []).map((entry) => JSON.stringify(entry));
        expect(new Set(entries).size, sig.id).toBe(entries.length);
      }
    }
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
    expect(
      cyberMembers.every(
        (member) =>
          Boolean(member.photo) && member.tier === (member.name === "Tenisha" ? "Core" : "Member"),
      ),
    ).toBe(true);
  });

  it("uses Core Team's replacement photo and framing for Sai Anand in Web & App SIG", () => {
    const webSig = SIG_GROUPS.find((sig) => sig.id === "sig-web");
    const saiAnand = webSig?.members.find((member) => member.name === "Sai Anand");

    expect(saiAnand?.photo).toBe("/team/sai-anand-webmaster.webp");
    expect(saiAnand?.photoPosition).toBe("100% 80%");
    expect(saiAnand?.photoScale).toBe(1.38);
    expect(saiAnand?.photoOrigin).toBe("98% 56%");
  });
});
