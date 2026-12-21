import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [{ title: "Home — ACM Amritapuri" }],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  return <AppShell routePage="home" />;
}
