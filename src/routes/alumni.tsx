import { createFileRoute } from "@tanstack/react-router";
import { AppShell, preloadPage, registerPreloadedPage } from "@/components/AcmAppShell";
import { AlumniYearReel } from "@/components/AlumniYearReel";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageHead,
  ORGANIZATION_ID,
} from "@/lib/seo";

const ALUMNI_TITLE = "Alumni — ACM Amritapuri";
const ALUMNI_DESCRIPTION =
  "Discover ACM Amritapuri alumni batches and engineers contributing to leading global technology companies, research labs, and startups worldwide.";

const ALUMNI_BATCHES = [
  {
    batch: "2025-26",
    era: "Era IV",
    memberCount: 12,
    description:
      "ACM Amritapuri 2025-26 alumni batch (Era IV, 12 members) including Chair/Cyber Lead Vasu, Vice Chairs Johan Rajesh and Abinav Manoj, Webmaster/Treasurer Ananthakrishnan S, Secretary Keerthana, AI Lead Advyth, App Dev Lead Vaishnav, Web Dev Lead Ghanasyam, Glitch Lead Abhinav G Nair, Media Lead Aditi S, Vignesh, and Karthik Kishor.",
  },
  {
    batch: "2024-25",
    era: "Era III",
    memberCount: 7,
    description:
      "ACM Amritapuri 2024-25 alumni advisors (Era III, 7 members): Akhil Menon M, Hari G Narayan, Gowri P Shenoy, Ajan S, Lokesh Yarramallu, Surya Kiran, and Navneeth N.",
  },
  {
    batch: "2023-24",
    era: "Era II",
    memberCount: 10,
    description:
      "ACM Amritapuri 2023-24 alumni batch (Era II, 10 members) including Chair Adithya S Nair, Vice Chair Akarsh S Nair, Secretary Aadithyan Raju, SIG AI Lead Dhruv R Krishnan, SIG AI Co-Lead A P Krishna, SIG CP Lead Maanav Thalapilly, SIG Glitch Lead Kisor G, Social Media Manager Athul Gireesh, Design Lead Gautham Krishna, and Design Co-Lead Ashwin Sabu.",
  },
  {
    batch: "2022-23",
    era: "Era I",
    memberCount: 5,
    description:
      "ACM Amritapuri 2022-23 alumni batch (Era I, 5 members) including AI Lead R Neeraja Anand, Creative Head Aby Stalin, Competitive Programming Lead Sudhin S, Web Lead Akhil S Kumar, and Cybersecurity Lead Vipin Venu.",
  },
] as const;

export const Route = createFileRoute("/alumni")({
  head: () =>
    buildPageHead({
      title: ALUMNI_TITLE,
      description: ALUMNI_DESCRIPTION,
      path: "/alumni",
      keywords:
        "ACM Amritapuri alumni, Amrita ACM graduates, alumni network, software engineers, tech placements",
      imagePath: "/home/home-01.jpeg",
      imageAlt: "ACM Amritapuri alumni network and student chapter community",
      imageWidth: 1437,
      imageHeight: 792,
      jsonLd: [
        buildCollectionPageJsonLd({
          name: ALUMNI_TITLE,
          description: ALUMNI_DESCRIPTION,
          path: "/alumni",
          items: ALUMNI_BATCHES.map((cohort) => ({
            "@type": "Organization",
            name: `ACM Amritapuri Alumni Batch ${cohort.batch} (${cohort.era})`,
            description: cohort.description,
            url: buildAbsoluteUrl("/alumni"),
            parentOrganization: { "@id": ORGANIZATION_ID },
          })),
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alumni", path: "/alumni" },
        ]),
      ],
    }),
  loader: () => preloadPage("alumni"),
  component: AlumniRoute,
});

function AlumniRoute() {
  registerPreloadedPage("alumni", AlumniYearReel);
  return <AppShell routePage="alumni" />;
}
