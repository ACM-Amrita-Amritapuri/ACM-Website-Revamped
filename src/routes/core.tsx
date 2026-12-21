import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/core")({
  head: () => ({
    meta: [{ title: "Core Team — ACM Amritapuri" }],
  }),
  component: CoreRoute,
});

function CoreRoute() {
  return <AppShell routePage="team" />;
}
