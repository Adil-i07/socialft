import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/map")({ component: MapPage });

function MapPage() {
  return (
    <AppShell bare>
      <iframe
        src="https://postalcodeft.wasmer.app/?embed=1"
        title="แผนที่"
        allow="geolocation"
        className="block h-dvh w-full border-0"
      />
    </AppShell>
  );
}
