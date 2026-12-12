import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ACM Amritapuri — Fueling curiosity" },
      {
        name: "description",
        content:
          "ACM Amritapuri is where curious students build, research, compete, and shape what comes next.",
      },
      { name: "author", content: "ACM" },
      { property: "og:title", content: "ACM Amritapuri — Fueling curiosity" },
      {
        property: "og:description",
        content: "Explore ACM Amritapuri's SIGs, events, core team, faculty and alumni.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  return <AppShell routePage="home" />;
}
