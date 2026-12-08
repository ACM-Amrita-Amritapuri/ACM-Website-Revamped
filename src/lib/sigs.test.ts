import { describe, expect, it } from "vitest";
import { SIG_GROUPS } from "./sigs";

describe("SIG ribbon collection", () => {
  it("contains the four requested groups, each with its own image", () => {
    expect(SIG_GROUPS.map((sig) => sig.id)).toEqual([
      "sig-cyber",
      "sig-web",
      "sig-glitch",
      "sig-ai",
    ]);
    expect(new Set(SIG_GROUPS.map((sig) => sig.image)).size).toBe(4);
    expect(SIG_GROUPS.every((sig) => sig.image.startsWith("/__l5e/assets-v1/"))).toBe(true);
  });
});
