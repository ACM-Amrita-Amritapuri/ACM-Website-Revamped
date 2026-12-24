import { createFileRoute } from "@tanstack/react-router";
import { AppShell, preloadPage, registerPreloadedPage } from "@/components/AcmAppShell";
import { EventGallery } from "@/components/EventGallery";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageHead,
  ORGANIZATION_ID,
} from "@/lib/seo";

const EVENTS_TITLE = "Events & Workshops — ACM Amritapuri";
const EVENTS_DESCRIPTION =
  "Highlights from ACM Amritapuri's workshops, hackathons, and flagship chapter events including ACM Ideathon, EpochOn 2.0, Agentic AI Workshop, Active Directory Workshop, Bridge Course 2.0, Cyber Trends, Debugging Session, and ACM India Annual Event.";

const CHAPTER_EVENTS: Array<{
  name: string;
  description: string;
  image: string;
  startDate?: string;
  location?: { name: string; locality: string; region: string };
}> = [
  {
    name: "ACM India Annual Event",
    description:
      "A celebration of the Amritapuri ACM Student Chapter's achievements, bringing members together for recognition, awards, and the wider ACM community.",
    image: "/events/acm-annual-event-2026-2.jpg",
    startDate: "2026-02-14",
    location: { name: "IIT Hyderabad", locality: "Hyderabad", region: "Telangana" },
  },
  {
    name: "ACM Ideathon",
    description:
      "An event bringing together creative minds to share ideas, collaborate, and showcase innovative solutions.",
    image: "/events/ideathon-auditorium.webp",
  },
  {
    name: "EpochOn 2.0",
    description:
      "Teams collaborating in the labs, building solutions, and presenting their work for recognition.",
    image: "/events/epochon-2-0-1.jpg",
  },
  {
    name: "Agentic AI Workshop",
    description:
      "An interactive session on building autonomous AI agents and connecting models to real-world tools through the Model Context Protocol (MCP).",
    image: "/events/agentic-ai-workshop-1.jpg",
  },
  {
    name: "Active Directory Workshop",
    description:
      "A cybersecurity workshop exploring Active Directory identity management, Managed and Group Managed Service Accounts (MSA & gMSA), and Kerberos KDC authentication.",
    image: "/events/active-directory-workshop-1.jpg",
  },
  {
    name: "Bridge Course 2.0",
    description:
      "A hands-on foundation program introducing incoming students to the command line, Git and GitHub workflows, and core computing skills alongside ACM mentors.",
    image: "/events/bridge-course-2-0-1.jpg",
  },
  {
    name: "Cyber Trends",
    description:
      "A session exploring modern cybersecurity trends and social engineering threats, equipping students to recognize and defend against evolving attack techniques.",
    image: "/events/cyber-trends-1.jpg",
  },
  {
    name: "Debugging Session",
    description:
      "A hands-on lab session focused on debugging code, tracing logic errors, and solving algorithmic challenges together.",
    image: "/events/debugging-session-1.jpg",
  },
];

export const Route = createFileRoute("/events")({
  head: () =>
    buildPageHead({
      title: EVENTS_TITLE,
      description: EVENTS_DESCRIPTION,
      path: "/events",
      keywords:
        "ACM Amritapuri events, ACM Ideathon, EpochOn 2.0, Agentic AI Workshop, Active Directory Workshop, Bridge Course 2.0, Cyber Trends, Debugging Session, ACM India Annual Event",
      imagePath: "/events/acm-annual-event-2026-2.jpg",
      imageAlt: "ACM Amritapuri recognized at the ACM India Annual Event 2026",
      imageWidth: 1024,
      imageHeight: 564,
      jsonLd: [
        buildCollectionPageJsonLd({
          name: EVENTS_TITLE,
          description: EVENTS_DESCRIPTION,
          path: "/events",
          items: CHAPTER_EVENTS.map((event) =>
            event.startDate && event.location
              ? {
                  "@type": "Event",
                  name: event.name,
                  description: event.description,
                  image: buildAbsoluteUrl(event.image),
                  startDate: event.startDate,
                  location: {
                    "@type": "Place",
                    name: event.location.name,
                    address: {
                      "@type": "PostalAddress",
                      addressLocality: event.location.locality,
                      addressRegion: event.location.region,
                      addressCountry: "IN",
                    },
                  },
                  organizer: {
                    "@type": "Organization",
                    "@id": ORGANIZATION_ID,
                    name: "ACM Amritapuri",
                    url: buildAbsoluteUrl("/"),
                  },
                }
              : {
                  "@type": "CreativeWork",
                  name: event.name,
                  description: event.description,
                  image: buildAbsoluteUrl(event.image),
                  publisher: {
                    "@type": "Organization",
                    "@id": ORGANIZATION_ID,
                    name: "ACM Amritapuri",
                    url: buildAbsoluteUrl("/"),
                  },
                },
          ),
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Events", path: "/events" },
        ]),
      ],
    }),
  loader: () => preloadPage("events"),
  component: EventsRoute,
});

function EventsRoute() {
  registerPreloadedPage("events", EventGallery);
  return <AppShell routePage="events" />;
}
