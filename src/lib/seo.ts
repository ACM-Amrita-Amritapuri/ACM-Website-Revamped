export const SITE_URL = (
  (import.meta.env?.["VITE_SITE_URL"] as string | undefined)?.trim() || "https://aseam.acm.org"
).replace(/\/+$/, "");

export const SITE_NAME = "ACM Amritapuri";
export const CHAPTER_FULL_NAME = "ACM Student Chapter, Amrita Vishwa Vidyapeetham, Amritapuri";
export const CHAPTER_EMAIL = "acmchapter@am.amrita.edu";
export const CHAPTER_AUTHOR = "ACM Amritapuri Student Chapter";
export const DEFAULT_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

export const SOCIAL_LINKS = [
  "https://www.instagram.com/acm.amrita/",
  "https://www.linkedin.com/company/acm-student-chapter-amrita-amritapuri/",
  "https://github.com/ACM-Amrita-Amritapuri",
] as const;

export interface CanonicalRoute {
  path: string;
  priority: number;
  changefreq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
}

export const CANONICAL_ROUTES: readonly CanonicalRoute[] = [
  { path: "/", priority: 1.0, changefreq: "weekly" },
  { path: "/sigs", priority: 0.9, changefreq: "monthly" },
  { path: "/events", priority: 0.9, changefreq: "weekly" },
  { path: "/core", priority: 0.8, changefreq: "monthly" },
  { path: "/faculty", priority: 0.8, changefreq: "monthly" },
  { path: "/alumni", priority: 0.8, changefreq: "monthly" },
] as const;

export function buildAbsoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface PageHeadConfig {
  title: string;
  description: string;
  path: string;
  canonicalPath?: string;
  keywords?: string;
  imagePath: string;
  imageAlt: string;
  imageWidth?: number;
  imageHeight?: number;
  ogType?: string;
  robots?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export type HeadMetaTag =
  { title: string } | { name: string; content: string } | { property: string; content: string };

export interface HeadLinkTag {
  rel: string;
  href: string;
}

export interface HeadScriptTag {
  type: "application/ld+json";
  children: string;
}

export interface PageHeadResult {
  meta: HeadMetaTag[];
  links: HeadLinkTag[];
  scripts: HeadScriptTag[];
}

export function buildPageHead(config: PageHeadConfig): PageHeadResult {
  const {
    title,
    description,
    path,
    canonicalPath,
    keywords,
    imagePath,
    imageAlt,
    imageWidth,
    imageHeight,
    ogType = "website",
    robots = DEFAULT_ROBOTS,
    jsonLd,
  } = config;

  const canonicalUrl = buildAbsoluteUrl(canonicalPath ?? path);
  const imageUrl = buildAbsoluteUrl(imagePath);

  const meta: HeadMetaTag[] = [
    { title },
    { name: "description", content: description },
    ...(keywords ? [{ name: "keywords", content: keywords }] : []),
    { name: "author", content: CHAPTER_AUTHOR },
    { name: "robots", content: robots },
    { property: "og:type", content: ogType },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "en_IN" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: imageUrl },
    { property: "og:image:alt", content: imageAlt },
    ...(imageWidth !== undefined
      ? [{ property: "og:image:width", content: String(imageWidth) }]
      : []),
    ...(imageHeight !== undefined
      ? [{ property: "og:image:height", content: String(imageHeight) }]
      : []),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
    { name: "twitter:image:alt", content: imageAlt },
  ];

  const links: HeadLinkTag[] = [{ rel: "canonical", href: canonicalUrl }];

  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  const scripts: HeadScriptTag[] = schemas.map((schema) => ({
    type: "application/ld+json",
    children: serializeJsonLd(schema),
  }));

  return { meta, links, scripts };
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: CHAPTER_FULL_NAME,
    alternateName: ["ACM Amritapuri", "ASEAM ACM", "ACM Amritapuri Student Chapter"],
    url: buildAbsoluteUrl("/"),
    logo: buildAbsoluteUrl("/home/home-01.jpeg"),
    email: CHAPTER_EMAIL,
    sameAs: [...SOCIAL_LINKS],
    parentOrganization: {
      "@type": "CollegeOrUniversity",
      name: "Amrita Vishwa Vidyapeetham, Amritapuri Campus",
      url: "https://www.amrita.edu/campus/amritapuri/",
    },
    memberOf: {
      "@type": "Organization",
      name: "Association for Computing Machinery",
      url: "https://www.acm.org/",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: "Amritapuri, Clappana P.O.",
      addressLocality: "Kollam",
      addressRegion: "Kerala",
      postalCode: "690525",
      addressCountry: "IN",
    },
  };
}

export function buildWebSiteJsonLd(
  description = "Official website of the ACM Student Chapter at Amrita Vishwa Vidyapeetham, Amritapuri — featuring Special Interest Groups, events, workshops, research, core team, faculty mentors, and alumni.",
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: CHAPTER_FULL_NAME,
    url: buildAbsoluteUrl("/"),
    description,
    inLanguage: "en",
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path),
    })),
  };
}

export interface CollectionPageJsonLdConfig {
  name: string;
  description: string;
  path: string;
  items?: Array<Record<string, unknown>>;
}

export function buildCollectionPageJsonLd({
  name,
  description,
  path,
  items,
}: CollectionPageJsonLdConfig): Record<string, unknown> {
  const pageUrl = buildAbsoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: pageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: buildAbsoluteUrl("/"),
    },
    ...(items && items.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              item,
            })),
          },
        }
      : {}),
  };
}
