import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";
import {
  buildFaqPageJsonLd,
  buildOrganizationJsonLd,
  buildPageHead,
  buildWebPageSpeakableJsonLd,
  buildWebSiteJsonLd,
  CHAPTER_EMAIL,
  CHAPTER_JOIN_URL,
} from "@/lib/seo";

const HOME_TITLE = "ACM Amritapuri — Amrita ACM Student Chapter";
const HOME_DESCRIPTION =
  "ACM Student Chapter at Amrita Vishwa Vidyapeetham, Amritapuri — home to Special Interest Groups in AI, Web & App, Cyber, and Glitch, plus workshops, hackathons, research, and a thriving student computing community.";

const HOME_FAQS = [
  {
    question: "What is ACM Amritapuri?",
    answer:
      "ACM Amritapuri is the official student chapter of the Association for Computing Machinery (ACM) at Amrita Vishwa Vidyapeetham, Amritapuri Campus (Kollam, Kerala, India). Built around self-education, group-based learning, and Special Interest Groups across semesters S1 through S8, the chapter has earned 8+ hackathon awards, shipped 100+ projects, hosted 26+ events, published 8+ research papers, and won the ACM India Outstanding Chapter Activities Award 2025.",
  },
  {
    question: "How can I join ACM Amritapuri?",
    answer: `Students can join ACM Amritapuri through the official join page at ${CHAPTER_JOIN_URL} or reach out for chapter inquiries at ${CHAPTER_EMAIL}.`,
  },
  {
    question: "What are the four Special Interest Groups (SIGs) at ACM Amritapuri?",
    answer:
      "The chapter runs four Special Interest Groups: SIG AI (GenAI & LLMs, Reinforcement & Quantum AI, NLP & Voice AI, Computer Vision, Robotics & Embodied AI), SIG Web & App (Full Stack Development, App Development, Blockchain Development, Cloud Engineering), SIG Cyber (Web Security, Cryptography, Digital Forensics, Reversing & Pwn), and SIG Glitch (Gameplay Programming, Game AI, Level Design, Graphics & Shaders, Multiplayer Systems, Optimization).",
  },
  {
    question: "What flagship events and workshops does ACM Amritapuri host?",
    answer:
      "ACM Amritapuri hosts technical workshops, hackathons, and community sessions including ACM Ideathon, EpochOn 2.0, Agentic AI Workshop, Active Directory Workshop, Bridge Course 2.0, Cyber Trends, Debugging Session, and participation in the ACM India Annual Event.",
  },
  {
    question: "How do I contact ACM Amritapuri?",
    answer: `You can contact ACM Amritapuri by email at ${CHAPTER_EMAIL} or connect via the chapter's official GitHub, LinkedIn, and Instagram channels.`,
  },
];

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
      jsonLd: [
        buildOrganizationJsonLd(),
        buildWebSiteJsonLd(HOME_DESCRIPTION),
        buildWebPageSpeakableJsonLd({
          name: HOME_TITLE,
          description: HOME_DESCRIPTION,
          path: "/",
          cssSelectors: ["h1", ".acm-home-heading"],
        }),
        buildFaqPageJsonLd(HOME_FAQS),
      ],
    }),
  component: HomeRoute,
});

function HomeRoute() {
  return <AppShell routePage="home" />;
}
