import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildPageHead } from "@/lib/seo";

const ALUMNI_TITLE = "Alumni — ACM Amritapuri";
const ALUMNI_DESCRIPTION =
  "Discover ACM Amritapuri alumni batches and engineers contributing to leading global technology companies, research labs, and startups worldwide.";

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
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alumni", path: "/alumni" },
        ]),
      ],
    }),
  component: AlumniRoute,
});

function AlumniRoute() {
  return <AppShell routePage="alumni" />;
}
