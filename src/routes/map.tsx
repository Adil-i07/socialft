import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/map")({ component: MapPage });

function MapPage() {
  return (
    <AppShell immersive>
      <iframe
        src="https://postalcodeft.wasmer.app/?embed=1"
        title="แผนที่"
        allow="geolocation"
        className="fixed inset-0 z-[35] h-dvh w-full border-0 md:left-20 md:w-[calc(100%-5rem)]"
      />
    </AppShell>
  );
}
