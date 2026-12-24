import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildAbsoluteUrl,
  CANONICAL_ROUTES,
  serializeJsonLd,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import { Route as RootRoute } from "@/routes/__root";
import { Route as IndexRoute } from "@/routes/index";
import { Route as HomeRoute } from "@/routes/home";
import { Route as SigsRoute } from "@/routes/sigs";
import { Route as EventsRoute } from "@/routes/events";
import { Route as CoreRoute } from "@/routes/core";
import { Route as FacultyRoute } from "@/routes/faculty";
import { Route as AlumniRoute } from "@/routes/alumni";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

type MetaEntry = {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
};
type LinkEntry = { rel?: string; href?: string };
type ScriptEntry = { type?: string; children?: string };
type HeadOutput = {
  meta?: MetaEntry[];
  links?: LinkEntry[];
  scripts?: ScriptEntry[];
};

function callHead(route: { options: { head?: (ctx: never) => unknown } }): HeadOutput {
  const headFn = route.options.head;
  expect(headFn).toBeTypeOf("function");
  return (headFn!(undefined as never) ?? {}) as HeadOutput;
}

function getMetaContent(
  meta: MetaEntry[],
  key: "name" | "property",
  value: string,
): string | undefined {
  return meta.find((entry) => entry[key] === value)?.content;
}

function toPublicFilePath(url: string): string {
  const pathname = new URL(url).pathname;
  return path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ""));
}

describe("SEO utilities", () => {
  it("builds normalized absolute URLs and passes through external URLs", () => {
    expect(SITE_URL).toBe("https://acm-amritapuri.vercel.app");
    expect(buildAbsoluteUrl("/")).toBe(`${SITE_URL}/`);
    expect(buildAbsoluteUrl("/sigs")).toBe(`${SITE_URL}/sigs`);
    expect(buildAbsoluteUrl("events")).toBe(`${SITE_URL}/events`);
    expect(buildAbsoluteUrl("https://example.com/image.png")).toBe("https://example.com/image.png");
  });

  it("escapes '<' characters when serializing JSON-LD", () => {
    const serialized = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
    expect(JSON.parse(serialized)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("Static SEO files", () => {
  it("provides a valid sitemap.xml containing all canonical routes and excluding /home", () => {
    const sitemapPath = path.join(PUBLIC_DIR, "sitemap.xml");
    expect(fs.existsSync(sitemapPath)).toBe(true);

    const xml = fs.readFileSync(sitemapPath, "utf-8");
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain("<urlset");
    expect(xml).toContain("</urlset>");

    const urlBlocks = xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];
    expect(urlBlocks).toHaveLength(CANONICAL_ROUTES.length);

    for (const route of CANONICAL_ROUTES) {
      const expectedLoc = buildAbsoluteUrl(route.path);
      const block = urlBlocks.find((item) => item.includes(`<loc>${expectedLoc}</loc>`));
      expect(block, `Missing sitemap entry for ${expectedLoc}`).toBeDefined();
      expect(block).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
      expect(block).toContain(`<changefreq>${route.changefreq}</changefreq>`);
      expect(block).toContain(`<priority>${route.priority.toFixed(1)}</priority>`);
    }

    expect(xml).not.toContain(`${SITE_URL}/home</loc>`);
  });

  it("declares the sitemap and allows crawling in robots.txt", () => {
    const robotsPath = path.join(PUBLIC_DIR, "robots.txt");
    expect(fs.existsSync(robotsPath)).toBe(true);

    const content = fs.readFileSync(robotsPath, "utf-8");
    expect(content).toContain("Allow: /");
    expect(content).toContain("Sitemap: https://acm-amritapuri.vercel.app/sitemap.xml");
  });

  it("provides a valid site.webmanifest with required metadata", () => {
    const manifestPath = path.join(PUBLIC_DIR, "site.webmanifest");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
      name: string;
      short_name: string;
      description: string;
      start_url: string;
      display: string;
      background_color: string;
      theme_color: string;
      icons: Array<{ src: string; sizes: string; type: string }>;
    };

    expect(manifest.name).toContain(SITE_NAME);
    expect(manifest.short_name).toBe(SITE_NAME);
    expect(manifest.description.length).toBeGreaterThan(20);
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#070a14");
    expect(manifest.theme_color).toBe("#070a14");
    expect(manifest.icons.length).toBeGreaterThan(0);
    expect(manifest.icons.some((i) => i.src === "/icon-192.png" && i.sizes === "192x192")).toBe(
      true,
    );
    expect(manifest.icons.some((i) => i.src === "/icon-512.png" && i.sizes === "512x512")).toBe(
      true,
    );
    for (const icon of manifest.icons) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, icon.src.replace(/^\/+/, "")))).toBe(true);
    }
  });

  it("provides the Google Search Console HTML verification file", () => {
    const verificationPath = path.join(PUBLIC_DIR, "googled0b20615ca6bddaf.html");
    expect(fs.existsSync(verificationPath)).toBe(true);
    expect(fs.readFileSync(verificationPath, "utf-8").trim()).toBe(
      "google-site-verification: googled0b20615ca6bddaf.html",
    );
  });
});

describe("Root route head()", () => {
  it("sets clean defaults without @Lovable, og:image, or twitter:image, and links the manifest", () => {
    const head = callHead(RootRoute);
    const meta = head.meta ?? [];
    const links = head.links ?? [];

    expect(meta.some((entry) => entry.content?.includes("@Lovable"))).toBe(false);
    expect(getMetaContent(meta, "property", "og:image")).toBeUndefined();
    expect(getMetaContent(meta, "name", "twitter:image")).toBeUndefined();
    expect(getMetaContent(meta, "property", "og:site_name")).toBe(SITE_NAME);
    expect(getMetaContent(meta, "property", "og:locale")).toBe("en_IN");
    expect(getMetaContent(meta, "name", "twitter:card")).toBe("summary_large_image");
    expect(getMetaContent(meta, "name", "google-site-verification")).toBe(
      "jSfkZTgG_QOndCiT00ncC4dzp-sA1cZYCnihybKjJMA",
    );
    expect(meta.some((entry) => entry.title?.includes(SITE_NAME))).toBe(true);
    expect(getMetaContent(meta, "name", "description")?.length).toBeGreaterThan(20);
    expect(links.some((link) => link.rel === "manifest" && link.href === "/site.webmanifest")).toBe(
      true,
    );
    expect(
      links.some(
        (link) => link.rel === "apple-touch-icon" && link.href === "/apple-touch-icon.png",
      ),
    ).toBe(true);
    expect(links.some((link) => link.rel === "icon" && link.href === "/icon-192.png")).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "apple-touch-icon.png"))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "icon-192.png"))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, "icon-512.png"))).toBe(true);

    const fontLinks = links.filter(
      (link) =>
        link.rel === "stylesheet" && link.href?.startsWith("https://fonts.googleapis.com/css2"),
    );
    expect(fontLinks).toHaveLength(1);
    const fontHref = fontLinks[0]?.href ?? "";
    for (const family of [
      "Abril+Fatface",
      "DM+Mono",
      "JetBrains+Mono",
      "Manrope",
      "Newsreader",
      "Oswald",
    ]) {
      expect(fontHref).toContain(family);
    }
    expect(fontHref).not.toContain("Inter");
  });
});

describe("Content route head() metadata and structured data", () => {
  const routes = [
    {
      label: "/",
      route: IndexRoute,
      expectedCanonical: buildAbsoluteUrl("/"),
      expectJsonLd: true,
    },
    {
      label: "/home",
      route: HomeRoute,
      expectedCanonical: buildAbsoluteUrl("/"),
      expectedRobots: "noindex, follow",
      expectJsonLd: false,
    },
    {
      label: "/sigs",
      route: SigsRoute,
      expectedCanonical: buildAbsoluteUrl("/sigs"),
      expectJsonLd: true,
    },
    {
      label: "/events",
      route: EventsRoute,
      expectedCanonical: buildAbsoluteUrl("/events"),
      expectJsonLd: true,
    },
    {
      label: "/core",
      route: CoreRoute,
      expectedCanonical: buildAbsoluteUrl("/core"),
      expectJsonLd: true,
    },
    {
      label: "/faculty",
      route: FacultyRoute,
      expectedCanonical: buildAbsoluteUrl("/faculty"),
      expectJsonLd: true,
    },
    {
      label: "/alumni",
      route: AlumniRoute,
      expectedCanonical: buildAbsoluteUrl("/alumni"),
      expectJsonLd: true,
    },
  ];

  for (const entry of routes) {
    it(`provides complete SEO metadata for ${entry.label}`, () => {
      const head = callHead(entry.route);
      const meta = head.meta ?? [];
      const links = head.links ?? [];
      const scripts = head.scripts ?? [];

      const title = meta.find((item) => typeof item.title === "string")?.title;
      const description = getMetaContent(meta, "name", "description");
      const ogTitle = getMetaContent(meta, "property", "og:title");
      const ogDescription = getMetaContent(meta, "property", "og:description");
      const ogUrl = getMetaContent(meta, "property", "og:url");
      const ogImage = getMetaContent(meta, "property", "og:image");
      const ogImageAlt = getMetaContent(meta, "property", "og:image:alt");
      const twitterCard = getMetaContent(meta, "name", "twitter:card");
      const twitterTitle = getMetaContent(meta, "name", "twitter:title");
      const twitterDescription = getMetaContent(meta, "name", "twitter:description");
      const twitterImage = getMetaContent(meta, "name", "twitter:image");
      const twitterImageAlt = getMetaContent(meta, "name", "twitter:image:alt");
      const canonical = links.find((link) => link.rel === "canonical")?.href;

      expect(title?.trim().length).toBeGreaterThan(0);
      expect(description?.trim().length).toBeGreaterThan(20);
      expect(canonical).toBe(entry.expectedCanonical);
      expect(ogUrl).toBe(entry.expectedCanonical);
      expect(ogTitle).toBe(title);
      expect(ogDescription).toBe(description);
      expect(ogImage).toBeTruthy();
      expect(ogImageAlt).toBeTruthy();
      expect(fs.existsSync(toPublicFilePath(ogImage!))).toBe(true);
      expect(twitterCard).toBe("summary_large_image");
      expect(twitterTitle).toBe(title);
      expect(twitterDescription).toBe(description);
      expect(twitterImage).toBe(ogImage);
      expect(twitterImageAlt).toBe(ogImageAlt);

      if (entry.expectedRobots) {
        expect(getMetaContent(meta, "name", "robots")).toBe(entry.expectedRobots);
      }

      expect(Array.isArray(scripts)).toBe(true);
      if (entry.expectJsonLd) {
        expect(scripts.length).toBeGreaterThan(0);
        for (const script of scripts) {
          expect(script.type).toBe("application/ld+json");
          expect(script.children).toBeTruthy();
          const parsed = JSON.parse(script.children!) as Record<string, unknown>;
          expect(parsed["@context"]).toBe("https://schema.org");
          expect(parsed["@type"]).toBeTruthy();

          const mainEntity = parsed["mainEntity"] as
            { itemListElement?: Array<{ item?: Record<string, unknown> }> } | undefined;
          for (const listItem of mainEntity?.itemListElement ?? []) {
            if (listItem.item?.["@type"] === "Event") {
              expect(listItem.item["startDate"]).toBeTruthy();
              expect(listItem.item["location"]).toBeTruthy();
            }
          }
        }
      }
    });
  }
});
