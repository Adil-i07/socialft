import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/map")({ component: MapPage });

function MapPage() {
  // ใส่เวลาต่อท้าย URL ทุกครั้งที่เปิดหน้า จะได้ไม่ใช้แผนที่เก่าจากแคช
  const [src, setSrc] = useState<string>();
  useEffect(() => setSrc(`https://postalcodeft.wasmer.app/?embed=1&t=${Date.now()}`), []);

  return (
    <AppShell bare>
      <iframe
        src={src}
        title="แผนที่"
        allow="geolocation"
        className="block h-dvh w-full border-0"
      />
    </AppShell>
  );
}
