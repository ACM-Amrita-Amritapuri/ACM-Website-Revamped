import { createFileRoute } from "@tanstack/react-router";
import { AppShell, preloadPage, registerPreloadedPage } from "@/components/AcmAppShell";
import { VanteRibbon } from "@/components/VanteRibbon";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildFaqPageJsonLd,
  buildPageHead,
  CHAPTER_EMAIL,
  CHAPTER_JOIN_URL,
} from "@/lib/seo";
import { SIG_GROUPS } from "@/lib/sigs";

const SIGS_TITLE = "Special Interest Groups (SIGs) — ACM Amritapuri";
const SIGS_DESCRIPTION =
  "Explore ACM Amritapuri's four Special Interest Groups: SIG AI (machine learning & LLMs), SIG Web & App (full-stack, mobile, blockchain & cloud), SIG Cyber (security & CTFs), and SIG Glitch (game dev & creative computing).";

const SIGS_FAQS = [
  {
    question: "What do the four Special Interest Groups at ACM Amritapuri focus on?",
    answer:
      "SIG AI focuses on GenAI & LLMs, Reinforcement & Quantum AI, NLP & Voice AI, Computer Vision, and Robotics & Embodied AI. SIG Web & App spans Full Stack Development, Mobile App Development, Blockchain Development, and Cloud Engineering. SIG Cyber covers Web Security, Cryptography, Digital Forensics, and Reversing & Pwn. SIG Glitch focuses on Gameplay Programming, Game AI, Level Design, Graphics & Shaders, Multiplayer Systems, and Optimization.",
  },
  {
    question: "What hands-on projects, competitions, and research come out of the SIGs?",
    answer:
      "Members ship real projects across AI labs, deployed Flutter/React/Go/Web3 applications, custom security tools (such as WebFuzzer, CrumbJack, and IDS DoS Firewall), and playable Unity/Unreal Engine games. SIG teams have achieved publications at ICVGIP 2025, ACL Student Workshop 2025, TQCEBT'26, IEEE ICEARS 2026, ICCCNT IIT Indore, and ICSRF 2025, along with podium finishes at TECHNOIR CTF, Kerala Police Dome CTF, Buffer CTF, IIT Madras Embedded CTF, and Evolumin National Level Hackathon (Top 10 Finalists).",
  },
  {
    question: "How do students participate in ACM Amritapuri SIGs?",
    answer: `Students across semesters S1 through S8 can join ACM Amritapuri at ${CHAPTER_JOIN_URL} or email ${CHAPTER_EMAIL} to collaborate in self-education tracks, group-based learning sessions, workshops, CTFs, game jams, and research projects within any SIG.`,
  },
];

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
        buildFaqPageJsonLd(SIGS_FAQS),
      ],
    }),
  loader: () => preloadPage("about"),
  component: SigsRoute,
});

function SigsRoute() {
  registerPreloadedPage("about", VanteRibbon);
  return <AppShell routePage="about" />;
}
