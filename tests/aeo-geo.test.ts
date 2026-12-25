import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FACULTY_DATA } from "@/data/faculty";
import {
  buildAbsoluteUrl,
  CANONICAL_ROUTES,
  CHAPTER_EMAIL,
  CHAPTER_JOIN_URL,
  CHAPTER_REDIRECT_URL,
  ORGANIZATION_ID,
  SITE_URL,
  SOCIAL_LINKS,
  WEBSITE_ID,
} from "@/lib/seo";
import { Route as RootRoute } from "@/routes/__root";
import { Route as IndexRoute } from "@/routes/index";
import { Route as SigsRoute } from "@/routes/sigs";
import { Route as EventsRoute } from "@/routes/events";
import { Route as CoreRoute } from "@/routes/core";
import { Route as FacultyRoute } from "@/routes/faculty";
import { Route as AlumniRoute } from "@/routes/alumni";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

type LinkEntry = { rel?: string; type?: string; title?: string; href?: string };
type ScriptEntry = { type?: string; children?: string };
type HeadOutput = {
  links?: LinkEntry[];
  scripts?: ScriptEntry[];
};

function callHead(route: { options: { head?: (ctx: never) => unknown } }): HeadOutput {
  const headFn = route.options.head;
  expect(headFn).toBeTypeOf("function");
  return (headFn!(undefined as never) ?? {}) as HeadOutput;
}

function parseJsonLd(route: {
  options: { head?: (ctx: never) => unknown };
}): Record<string, unknown>[] {
  const head = callHead(route);
  return (head.scripts ?? []).map((script) => {
    expect(script.type).toBe("application/ld+json");
    return JSON.parse(script.children ?? "{}") as Record<string, unknown>;
  });
}

describe("LLMs.txt and robots.txt AEO/GEO files", () => {
  it("provides a valid public/llms.txt following llmstxt.org conventions", () => {
    const llmsPath = path.join(PUBLIC_DIR, "llms.txt");
    expect(fs.existsSync(llmsPath)).toBe(true);

    const content = fs.readFileSync(llmsPath, "utf-8");
    expect(content.startsWith("# ")).toBe(true);
    expect(content).toContain("\n> ");
    expect(content).not.toContain("@Lovable");

    for (const route of CANONICAL_ROUTES) {
      expect(content).toContain(buildAbsoluteUrl(route.path));
    }

    expect(SITE_URL).toBe("https://acm-amritapuri.vercel.app");
    expect(CHAPTER_JOIN_URL).toBe("https://aseam.acm.org/join");
    expect(content).toContain("https://acm-amritapuri.vercel.app/llms-full.txt");
    expect(content).toContain("https://acm-amritapuri.vercel.app/sitemap.xml");
    expect(content).toContain(CHAPTER_JOIN_URL);
    expect(content).toContain(CHAPTER_EMAIL);
    for (const socialUrl of SOCIAL_LINKS) {
      expect(content).toContain(socialUrl);
    }

    expect(content).toContain("SIG AI");
    expect(content).toContain("SIG Web & App");
    expect(content).toContain("SIG Cyber");
    expect(content).toContain("SIG Glitch");
  });

  it("provides a comprehensive, factual public/llms-full.txt", () => {
    const fullPath = path.join(PUBLIC_DIR, "llms-full.txt");
    expect(fs.existsSync(fullPath)).toBe(true);

    const content = fs.readFileSync(fullPath, "utf-8");
    expect(content.startsWith("# ")).toBe(true);
    expect(content).not.toContain("@Lovable");

    for (const sigName of ["SIG AI", "SIG Web & App", "SIG Cyber", "SIG Glitch"]) {
      expect(content).toContain(sigName);
    }

    for (const mentor of FACULTY_DATA) {
      expect(content).toContain(mentor.name);
    }

    for (const eventName of [
      "ACM Ideathon",
      "ACM India Annual Event",
      "Active Directory Workshop",
      "Agentic AI Workshop",
      "Bridge Course 2.0",
      "Cyber Trends",
      "Debugging Session",
      "EpochOn 2.0",
    ]) {
      expect(content).toContain(eventName);
    }

    for (const coreLead of ["Anaswara A", "Sanjay", "Nishanth", "Sreelaya", "Punit", "Parth"]) {
      expect(content).toContain(coreLead);
    }

    for (const batch of ["2025–26", "2024–25", "2023–24"]) {
      expect(content).toContain(batch);
    }

    expect(content).toContain("## Frequently Asked Questions");
  });

  it("explicitly allows major AI search and generative crawlers in public/robots.txt", () => {
    const robotsPath = path.join(PUBLIC_DIR, "robots.txt");
    const content = fs.readFileSync(robotsPath, "utf-8");

    for (const bot of [
      "OAI-SearchBot",
      "ChatGPT-User",
      "GPTBot",
      "PerplexityBot",
      "Perplexity-User",
      "ClaudeBot",
      "Claude-SearchBot",
      "anthropic-ai",
      "Google-Extended",
      "Applebot-Extended",
    ]) {
      expect(content).toContain(`User-agent: ${bot}`);
    }

    expect(content).toContain("Sitemap: https://acm-amritapuri.vercel.app/sitemap.xml");
    expect(content).toContain("# LLMs.txt: https://acm-amritapuri.vercel.app/llms.txt");
  });
});

describe("Root head() LLMs.txt discovery link", () => {
  it("links /llms.txt as an alternate text/plain resource", () => {
    const head = callHead(RootRoute);
    const llmsLink = (head.links ?? []).find(
      (link) => link.rel === "alternate" && link.type === "text/plain" && link.href === "/llms.txt",
    );
    expect(llmsLink).toBeDefined();
  });
});

describe("JSON-LD entity graph and AEO/GEO schemas", () => {
  it("links #organization, #website, SpeakableSpecification, and FAQPage on /", () => {
    const schemas = parseJsonLd(IndexRoute);

    const org = schemas.find((s) => s["@type"] === "EducationalOrganization");
    expect(org).toBeDefined();
    expect(org?.["@id"]).toBe(ORGANIZATION_ID);
    expect(org?.["logo"]).toBe(buildAbsoluteUrl("/team/acm-blue-white.png"));
    expect(fs.existsSync(path.join(PUBLIC_DIR, "team/acm-blue-white.png"))).toBe(true);
    expect(org?.["sameAs"]).toContain(CHAPTER_REDIRECT_URL);
    expect(org?.["sameAs"]).toContain("https://aseam.acm.org/");
    expect(Array.isArray(org?.["knowsAbout"])).toBe(true);
    expect((org?.["knowsAbout"] as string[]).length).toBeGreaterThanOrEqual(11);
    expect(org?.["contactPoint"]).toMatchObject({
      "@type": "ContactPoint",
      email: CHAPTER_EMAIL,
      url: CHAPTER_JOIN_URL,
    });
    const subOrgs = org?.["subOrganization"] as Array<Record<string, unknown>> | undefined;
    expect(subOrgs).toHaveLength(4);
    expect(subOrgs?.map((item) => item["name"])).toEqual([
      "SIG AI",
      "SIG Web & App",
      "SIG Cyber",
      "SIG Glitch",
    ]);

    const website = schemas.find((s) => s["@type"] === "WebSite");
    expect(website).toBeDefined();
    expect(website?.["@id"]).toBe(WEBSITE_ID);
    expect(website?.["publisher"]).toEqual({ "@id": ORGANIZATION_ID });

    const webPage = schemas.find((s) => s["@type"] === "WebPage");
    expect(webPage).toBeDefined();
    expect(webPage?.["isPartOf"]).toEqual({ "@id": WEBSITE_ID });
    expect(webPage?.["about"]).toEqual({ "@id": ORGANIZATION_ID });
    expect(webPage?.["speakable"]).toMatchObject({
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", ".acm-home-heading"],
    });

    const faq = schemas.find((s) => s["@type"] === "FAQPage");
    expect(faq).toBeDefined();
    const questions = faq?.["mainEntity"] as Array<Record<string, unknown>> | undefined;
    expect(questions).toHaveLength(5);
  });

  it("includes FAQPage schema on /sigs alongside CollectionPage and BreadcrumbList", () => {
    const schemas = parseJsonLd(SigsRoute);
    const collection = schemas.find((s) => s["@type"] === "CollectionPage");
    expect(collection?.["isPartOf"]).toEqual({ "@id": WEBSITE_ID });
    expect(collection?.["about"]).toEqual({ "@id": ORGANIZATION_ID });

    const faq = schemas.find((s) => s["@type"] === "FAQPage");
    expect(faq).toBeDefined();
    expect((faq?.["mainEntity"] as Array<unknown> | undefined)?.length).toBe(3);
  });

  it("includes Person ItemList for all 14 Core Team members on /core", () => {
    const schemas = parseJsonLd(CoreRoute);
    const collection = schemas.find((s) => s["@type"] === "CollectionPage");
    const mainEntity = collection?.["mainEntity"] as
      { itemListElement?: Array<{ item?: Record<string, unknown> }> } | undefined;
    const list = mainEntity?.itemListElement ?? [];
    expect(list).toHaveLength(14);
    for (const entry of list) {
      expect(entry.item?.["@type"]).toBe("Person");
      expect(entry.item?.["name"]).toBeTruthy();
      expect(entry.item?.["jobTitle"]).toBeTruthy();
      expect(entry.item?.["image"]).toBeTruthy();
      expect(entry.item?.["memberOf"]).toEqual({ "@id": ORGANIZATION_ID });
    }
  });

  it("links faculty mentors to #organization on /faculty", () => {
    const schemas = parseJsonLd(FacultyRoute);
    const collection = schemas.find((s) => s["@type"] === "CollectionPage");
    const mainEntity = collection?.["mainEntity"] as
      { itemListElement?: Array<{ item?: Record<string, unknown> }> } | undefined;
    const list = mainEntity?.itemListElement ?? [];
    expect(list).toHaveLength(FACULTY_DATA.length);
    for (const entry of list) {
      expect(entry.item?.["@type"]).toBe("Person");
      expect(entry.item?.["worksFor"]).toEqual({ "@id": ORGANIZATION_ID });
      expect(entry.item?.["memberOf"]).toEqual({ "@id": ORGANIZATION_ID });
    }
  });

  it("includes alumni batch ItemList linked to #organization on /alumni", () => {
    const schemas = parseJsonLd(AlumniRoute);
    const collection = schemas.find((s) => s["@type"] === "CollectionPage");
    const mainEntity = collection?.["mainEntity"] as
      { itemListElement?: Array<{ item?: Record<string, unknown> }> } | undefined;
    const list = mainEntity?.itemListElement ?? [];
    expect(list.length).toBeGreaterThanOrEqual(3);
    const batchNames = list.map((entry) => String(entry.item?.["name"] ?? ""));
    expect(batchNames.some((n) => n.includes("2025-26"))).toBe(true);
    expect(batchNames.some((n) => n.includes("2024-25"))).toBe(true);
    expect(batchNames.some((n) => n.includes("2023-24"))).toBe(true);
    for (const entry of list) {
      expect(entry.item?.["@type"]).toBe("Organization");
      expect(entry.item?.["parentOrganization"]).toEqual({ "@id": ORGANIZATION_ID });
    }
  });

  it("links event organizer and publisher to #organization on /events", () => {
    const schemas = parseJsonLd(EventsRoute);
    const collection = schemas.find((s) => s["@type"] === "CollectionPage");
    const mainEntity = collection?.["mainEntity"] as
      { itemListElement?: Array<{ item?: Record<string, unknown> }> } | undefined;
    const list = mainEntity?.itemListElement ?? [];
    expect(list).toHaveLength(8);
    for (const entry of list) {
      const entity = entry.item ?? {};
      if (entity["@type"] === "Event") {
        expect(entity["organizer"]).toMatchObject({ "@id": ORGANIZATION_ID });
        expect(entity["startDate"]).toBeTruthy();
        expect(entity["location"]).toBeTruthy();
      } else {
        expect(entity["publisher"]).toMatchObject({ "@id": ORGANIZATION_ID });
      }
    }
  });
});
