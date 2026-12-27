import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { RouteErrorState } from "@/components/RouteErrorState";
import { MapSkeleton, MOBILE_CLEARANCE } from "@/components/skeletons";

export const Route = createFileRoute("/map")({ component: MapPage });

const LOAD_TIMEOUT_MS = 20_000;

function MapPage() {
  // ใส่เวลาต่อท้าย URL ทุกครั้งที่เปิดหน้า จะได้ไม่ใช้แผนที่เก่าจากแคช
  const [src, setSrc] = useState<string>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const load = () => {
    if (!navigator.onLine) {
      setSrc(undefined);
      setStatus("error");
      return;
    }
    setStatus("loading");
    setSrc(`https://postalcodeft.wasmer.app/?embed=1&t=${Date.now()}`);
  };
  useEffect(load, []);

  useEffect(() => {
    if (!src || status !== "loading") return;
    const timer = setTimeout(() => setStatus("error"), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [src, status]);

  return (
    <AppShell bare>
      <div className="relative h-dvh w-full">
        {src && (
          <iframe
            key={src}
            src={src}
            title="แผนที่"
            allow="geolocation"
            onLoad={() => setStatus("ready")}
            className="block h-full w-full border-0"
          />
        )}
        {status !== "ready" && (
          <div className={`absolute inset-0 bg-background ${MOBILE_CLEARANCE}`}>
            {status === "loading" ? (
              <MapSkeleton />
            ) : (
              <RouteErrorState title="โหลดแผนที่ไม่สำเร็จ" onRetry={load} className="h-full border-0" />
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
