import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface VercelHeaderRule {
  source: string;
  headers: Array<{ key: string; value: string }>;
}

interface VercelConfig {
  framework?: string;
  headers?: VercelHeaderRule[];
}

function readVercelConfig(): VercelConfig {
  const filePath = path.resolve(process.cwd(), "vercel.json");
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as VercelConfig;
}

describe("vercel.json static media cache headers", () => {
  it("matches public media files by extension without caching page routes or /assets", () => {
    const config = readVercelConfig();
    expect(config.framework).toBe("tanstack-start");
    expect(config.headers).toHaveLength(2);

    const rule = config.headers!.find((header) =>
      header.headers.some((item) => item.key.toLowerCase() === "cache-control"),
    )!;
    const cacheHeader = rule.headers.find((h) => h.key.toLowerCase() === "cache-control");
    expect(cacheHeader?.value).toBe(
      "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
    );
    expect(cacheHeader?.value).not.toContain("immutable");

    const pattern = new RegExp(`^${rule.source}$`);

    // Matches non-hashed static media across extensions
    for (const mediaPath of [
      "/favicon.ico",
      "/icon-192.png",
      "/team/anashwara.webp",
      "/events/acm-annual-event-2026-1.jpg",
      "/home/home-01.jpeg",
      "/sigs/sig-ai-card.png",
      "/alumni-logos/amazon.svg",
      "/media/demo.mp4",
    ]) {
      expect(pattern.test(mediaPath), `Expected match for ${mediaPath}`).toBe(true);
    }

    // Must NOT match page routes (even those sharing folder names) or /assets/*
    for (const nonMediaPath of [
      "/",
      "/home",
      "/sigs",
      "/events",
      "/core",
      "/faculty",
      "/alumni",
      "/events/",
      "/sigs/",
      "/home/",
      "/assets/logo-abc123.png",
      "/assets/hero-abc123.webp",
      "/assets/index-abc123.js",
      "/assets/styles-abc123.css",
      "/events/photo.jpg.html",
      "/llms.txt",
      "/sitemap.xml",
    ]) {
      expect(pattern.test(nonMediaPath), `Expected NO match for ${nonMediaPath}`).toBe(false);
    }
  });

  it("retains the site-wide security headers", () => {
    const config = readVercelConfig();
    const rule = config.headers!.find((header) => header.source === "/(.*)");

    expect(rule?.headers.map((header) => header.key)).toEqual([
      "Content-Security-Policy-Report-Only",
      "X-Frame-Options",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
    ]);
  });
});
