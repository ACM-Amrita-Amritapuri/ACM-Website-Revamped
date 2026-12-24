import { createFileRoute } from "@tanstack/react-router";
import { AppShell, preloadPage, registerPreloadedPage } from "@/components/AcmAppShell";
import { FacultyExperience } from "@/components/FacultyExperience";
import { FACULTY_DATA } from "@/data/faculty";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageHead,
  ORGANIZATION_ID,
} from "@/lib/seo";

const FACULTY_TITLE = "Faculty Mentors — ACM Amritapuri";
const FACULTY_DESCRIPTION =
  "Meet the faculty sponsor and executive committee mentors from Amrita Vishwa Vidyapeetham, Amritapuri who guide the ACM Student Chapter's research, academic, and technical initiatives.";

export const Route = createFileRoute("/faculty")({
  head: () =>
    buildPageHead({
      title: FACULTY_TITLE,
      description: FACULTY_DESCRIPTION,
      path: "/faculty",
      keywords:
        "ACM Amritapuri faculty, faculty sponsor, executive committee mentors, Amrita Vishwa Vidyapeetham computer science faculty",
      imagePath: "/home/acm-award-photo.jpg",
      imageAlt: "ACM Amritapuri faculty mentors and chapter award recognition",
      imageWidth: 677,
      imageHeight: 498,
      jsonLd: [
        buildCollectionPageJsonLd({
          name: FACULTY_TITLE,
          description: FACULTY_DESCRIPTION,
          path: "/faculty",
          items: FACULTY_DATA.map((member) => ({
            "@type": "Person",
            name: member.name,
            jobTitle: member.designation,
            image: buildAbsoluteUrl(member.photo),
            affiliation: {
              "@type": "CollegeOrUniversity",
              name: "Amrita Vishwa Vidyapeetham, Amritapuri Campus",
            },
            worksFor: { "@id": ORGANIZATION_ID },
            memberOf: { "@id": ORGANIZATION_ID },
          })),
        }),
        buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Faculty", path: "/faculty" },
        ]),
      ],
    }),
  loader: () => preloadPage("faculty"),
  component: FacultyRoute,
});

function FacultyRoute() {
  registerPreloadedPage("faculty", FacultyExperience);
  return <AppShell routePage="faculty" />;
}
