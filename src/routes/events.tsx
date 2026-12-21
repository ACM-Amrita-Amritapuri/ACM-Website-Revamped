import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [{ title: "Events — ACM Amritapuri" }],
  }),
  component: EventsRoute,
});

function EventsRoute() {
  return <AppShell routePage="events" />;
}
