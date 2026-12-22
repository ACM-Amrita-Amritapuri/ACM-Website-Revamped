import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageHead,
} from "@/lib/seo";
import { SIG_GROUPS } from "@/lib/sigs";

const SIGS_TITLE = "Special Interest Groups (SIGs) — ACM Amritapuri";
const SIGS_DESCRIPTION =
  "Explore ACM Amritapuri's four Special Interest Groups: SIG AI (machine learning & LLMs), SIG Web & App (full-stack, mobile, blockchain & cloud), SIG Cyber (security & CTFs), and SIG Glitch (game dev & creative computing).";

export const Route = createFileRoute("/sigs")({
  head: () =>
    buildPageHead({
      title: SIGS_TITLE,
      description: SIGS_DESCRIPTION,
      path: "/sigs",
      keywords:
        "ACM Amritapuri SIGs, SIG AI, SIG Web & App, SIG Cyber, SIG Glitch, Special Interest Groups, machine learning, cybersecurity, web development, game development",
      imagePath: "/sigs/sig-ai-card.png",
      imageAlt: "SIG AI and Special Interest Groups at ACM Amritapuri",
      imageWidth: 1024,
      imageHeight: 629,
      jsonLd: [
        buildCollectionPageJsonLd({
          name: SIGS_TITLE,
          description: SIGS_DESCRIPTION,
          path: "/sigs",
          items: SIG_GROUPS.map((sig) => ({
            "@type": "Organization",
            name: sig.title,
            alternateName: sig.fullName,
            description: sig.desc,
            image: buildAbsoluteUrl(sig.image),
            url: buildAbsoluteUrl("/sigs"),
          })),
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "SIGs", path: "/sigs" },
        ]),
      ],
    }),
  component: SigsRoute,
});

function SigsRoute() {
  return <AppShell routePage="about" />;
}
