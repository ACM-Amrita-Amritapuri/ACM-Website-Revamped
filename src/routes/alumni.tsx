import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/alumni")({
  head: () => ({
    meta: [{ title: "Alumni — ACM Amritapuri" }],
  }),
  component: AlumniRoute,
});

function AlumniRoute() {
  return <AppShell routePage="alumni" />;
}
