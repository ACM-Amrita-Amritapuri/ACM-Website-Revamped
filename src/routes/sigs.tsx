import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/sigs")({
  head: () => ({
    meta: [{ title: "SIGs — ACM Amritapuri" }],
  }),
  component: SigsRoute,
});

function SigsRoute() {
  return <AppShell routePage="about" />;
}
