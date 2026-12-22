import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildPageHead } from "@/lib/seo";

const CORE_TITLE = "Core Team — ACM Amritapuri";
const CORE_DESCRIPTION =
  "Meet the student executive committee and SIG leads running ACM Amritapuri — driving technical workshops, research collaborations, competitions, and community initiatives across campus.";

export const Route = createFileRoute("/core")({
  head: () =>
    buildPageHead({
      title: CORE_TITLE,
      description: CORE_DESCRIPTION,
      path: "/core",
      keywords:
        "ACM Amritapuri core team, student committee, SIG leads, Amrita ACM officers, chapter leadership",
      imagePath: "/home/acm-award-photo.jpg",
      imageAlt: "ACM Amritapuri student chapter core team receiving recognition",
      imageWidth: 677,
      imageHeight: 498,
      jsonLd: [
        buildCollectionPageJsonLd({
          name: CORE_TITLE,
          description: CORE_DESCRIPTION,
          path: "/core",
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Core Team", path: "/core" },
        ]),
      ],
    }),
  component: CoreRoute,
});

function CoreRoute() {
  return <AppShell routePage="team" />;
}
