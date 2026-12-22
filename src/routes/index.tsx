import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";
import { buildOrganizationJsonLd, buildPageHead, buildWebSiteJsonLd } from "@/lib/seo";

const HOME_TITLE = "ACM Amritapuri — Amrita ACM Student Chapter";
const HOME_DESCRIPTION =
  "ACM Student Chapter at Amrita Vishwa Vidyapeetham, Amritapuri — home to Special Interest Groups in AI, Web & App, Cyber, and Glitch, plus workshops, hackathons, research, and a thriving student computing community.";

export const Route = createFileRoute("/")({
  head: () =>
    buildPageHead({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: "/",
      keywords:
        "ACM Amritapuri, Amrita ACM Student Chapter, ASEAM ACM, Amrita Vishwa Vidyapeetham, SIG AI, SIG Web, SIG Cyber, SIG Glitch, student coding club, hackathons, workshops",
      imagePath: "/home/home-01.jpeg",
      imageAlt: "ACM Amritapuri Student Chapter members and community showcase",
      imageWidth: 1437,
      imageHeight: 792,
      jsonLd: [buildOrganizationJsonLd(), buildWebSiteJsonLd(HOME_DESCRIPTION)],
    }),
  component: HomeRoute,
});

function HomeRoute() {
  return <AppShell routePage="home" />;
}
