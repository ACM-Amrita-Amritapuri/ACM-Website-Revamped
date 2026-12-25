import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";
import { buildPageHead } from "@/lib/seo";

const HOME_TITLE = "ACM Amritapuri — Amrita ACM Student Chapter";
const HOME_DESCRIPTION =
  "ACM Student Chapter at Amrita Vishwa Vidyapeetham, Amritapuri — home to Special Interest Groups in AI, Web & App, Cyber, and Glitch, plus workshops, hackathons, research, and a thriving student computing community.";

export const Route = createFileRoute("/home")({
  head: () =>
    buildPageHead({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: "/home",
      canonicalPath: "/",
      robots: "noindex, follow",
      imagePath: "/home/home-01.jpeg",
      imageAlt: "ACM Amritapuri Student Chapter members and community showcase",
      imageWidth: 1437,
      imageHeight: 792,
    }),
  component: HomeRoute,
});

function HomeRoute() {
  return <AppShell routePage="home" />;
}
