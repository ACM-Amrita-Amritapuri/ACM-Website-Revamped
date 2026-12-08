import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AcmAppShell";

export const Route = createFileRoute("/faculty")({
  head: () => ({
    meta: [{ title: "Faculty — ACM Amritapuri" }],
  }),
  component: FacultyRoute,
});

function FacultyRoute() {
  return <AppShell routePage="faculty" />;
}
