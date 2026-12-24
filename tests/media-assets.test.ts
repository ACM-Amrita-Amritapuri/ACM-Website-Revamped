import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FACULTY_DATA } from "@/data/faculty";
import { SIG_GROUPS } from "@/lib/sigs";
import { Route as IndexRoute } from "@/routes/index";
import { Route as HomeRoute } from "@/routes/home";
import { Route as SigsRoute } from "@/routes/sigs";
import { Route as EventsRoute } from "@/routes/events";
import { Route as CoreRoute } from "@/routes/core";
import { Route as FacultyRoute } from "@/routes/faculty";
import { Route as AlumniRoute } from "@/routes/alumni";

const SRC_DIR = path.resolve(process.cwd(), "src");
const PUBLIC_DIR = path.resolve(process.cwd(), "public");

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function collectReferencedMediaPaths(): string[] {
  const found = new Set<string>();
  const mediaRegex =
    /["'`](\/(?:team|events|home|sigs|alumni-logos)\/[^"'`\s$*]+\.(?:webp|png|jpe?g|svg|mp4|ico)|\/(?:icon-\d+\.png|apple-touch-icon\.png|favicon\.ico))["'`]/g;

  for (const file of walkFiles(SRC_DIR)) {
    const content = fs.readFileSync(file, "utf-8");
    for (const match of content.matchAll(mediaRegex)) {
      if (match[1]) found.add(match[1]);
    }
  }

  // Also include shorthand team photo slugs used with P(name, role, photoSlug) in AcmAppShell.tsx
  const appShellSource = fs.readFileSync(
    path.join(SRC_DIR, "components", "AcmAppShell.tsx"),
    "utf-8",
  );
  const pCallRegex = /\bP\(\s*"[^"]+"\s*,\s*"[^"]+"\s*,\s*"([^"]+)"/g;
  for (const match of appShellSource.matchAll(pCallRegex)) {
    const raw = match[1];
    if (!raw) continue;
    found.add(raw.startsWith("/") ? raw : `/team/${raw}.webp`);
  }

  for (const sig of SIG_GROUPS) {
    found.add(sig.image);
    found.add(sig.video);
    for (const member of sig.members) {
      if (member.photo) found.add(member.photo);
    }
  }

  for (const mentor of FACULTY_DATA) {
    found.add(mentor.photo);
  }

  const manifest = JSON.parse(
    fs.readFileSync(path.join(PUBLIC_DIR, "site.webmanifest"), "utf-8"),
  ) as { icons: Array<{ src: string }> };
  for (const icon of manifest.icons) {
    found.add(icon.src);
  }

  return [...found].sort();
}

describe("Referenced public media assets", () => {
  it("verifies every media path referenced in source files and manifest exists in public/", () => {
    const mediaPaths = collectReferencedMediaPaths();
    expect(mediaPaths.length).toBeGreaterThan(80);

    const missing = mediaPaths.filter(
      (assetPath) => !fs.existsSync(path.join(PUBLIC_DIR, assetPath.replace(/^\/+/, ""))),
    );
    expect(missing).toEqual([]);
  });

  it("keeps social preview og:image values on JPG/PNG originals that exist in public/", () => {
    const routes = [
      IndexRoute,
      HomeRoute,
      SigsRoute,
      EventsRoute,
      CoreRoute,
      FacultyRoute,
      AlumniRoute,
    ];
    for (const route of routes) {
      const headFn = route.options.head;
      expect(headFn).toBeTypeOf("function");
      const head = (headFn!(undefined as never) ?? {}) as {
        meta?: Array<Record<string, string | undefined>>;
      };
      const ogImage = head.meta?.find((m) => m["property"] === "og:image")?.["content"];
      expect(ogImage).toBeTruthy();
      expect(ogImage).toMatch(/\.(?:jpe?g|png)$/i);
      const pathname = new URL(ogImage!).pathname;
      expect(fs.existsSync(path.join(PUBLIC_DIR, pathname.replace(/^\/+/, "")))).toBe(true);
    }
  });

  it("preserves distinct existing portraits alongside new WebP copies", () => {
    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/sai-anand.webp"))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/sai-anand-webmaster.webp"))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/sai-anand.jpg"))).toBe(true);

    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/tenisha.webp"))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/cyber-tenisha.webp"))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/cyber-tenisha.png"))).toBe(true);
  });
});
