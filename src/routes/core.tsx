import { createFileRoute } from "@tanstack/react-router";
import { AppShell, preloadPage, registerPreloadedPage } from "@/components/AcmAppShell";
import { RecordWall } from "@/components/RecordWall";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageHead,
  ORGANIZATION_ID,
} from "@/lib/seo";

const CORE_TITLE = "Core Team — ACM Amritapuri";
const CORE_DESCRIPTION =
  "Meet the student executive committee and SIG leads running ACM Amritapuri — driving technical workshops, research collaborations, competitions, and community initiatives across campus.";

const CORE_TEAM = [
  { name: "Anaswara A", role: "Chair", photo: "/team/anashwara.webp" },
  { name: "Sanjay", role: "Vice Chair", photo: "/team/sanjay.webp" },
  { name: "Nishanth", role: "Vice Chair", photo: "/team/nishanth.webp" },
  { name: "Sreelaya", role: "Secretary", photo: "/team/sreelaya.webp" },
  { name: "Punit", role: "Treasurer & SIG AI Lead", photo: "/team/punit.webp" },
  { name: "Sai Anand", role: "Web Master", photo: "/team/sai-anand.jpg" },
  { name: "Anirudh Suresh", role: "Web & App Development Lead", photo: "/team/anirudh.webp" },
  { name: "Semin", role: "Cyber SIG Lead", photo: "/team/semin.webp" },
  { name: "Parth", role: "SIG Glitch Lead", photo: "/team/parth-glitch-lead.jpg" },
  { name: "Mohith Dande", role: "AI Co-Lead", photo: "/team/ai-mohith.jpg" },
  { name: "Gowri Menon", role: "Web & App Co-Lead", photo: "/team/web-gowri-menon.jpg" },
  { name: "Poonguzhali", role: "Cyber Co-Lead", photo: "/team/poonguzhaly.webp" },
  { name: "Rajmohith", role: "Cyber Core Member", photo: "/team/rajmohith.webp" },
  { name: "Tenisha", role: "Cyber Core Member", photo: "/team/tenisha.webp" },
] as const;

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
          items: CORE_TEAM.map((member) => ({
            "@type": "Person",
            name: member.name,
            jobTitle: member.role,
            image: buildAbsoluteUrl(member.photo),
            memberOf: { "@id": ORGANIZATION_ID },
          })),
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Core Team", path: "/core" },
        ]),
      ],
    }),
  loader: () => preloadPage("team"),
  component: CoreRoute,
});

function CoreRoute() {
  registerPreloadedPage("team", RecordWall);
  return <AppShell routePage="team" />;
}
