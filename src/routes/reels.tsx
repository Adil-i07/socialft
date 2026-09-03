import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { ReelCard } from "@/components/ReelCard";
import { ReelUploader } from "@/components/ReelUploader";
import { Button } from "@/components/ui/button";
import { fetchReels } from "@/lib/queries";

export const Route = createFileRoute("/reels")({
  validateSearch: (search: Record<string, unknown>): { r?: string } =>
    typeof search['r'] === "string" ? { r: search['r'] as string } : {},
  head: () => ({
    meta: [
      { title: "รีลสั้น 🎬 — Fā Taek Social" },
      {
        name: "description",
        content: "ดูวิดีโอสั้นแนวตั้งจากชุมชน Fā Taek Social เลื่อนดูรีล กดถูกใจ คอมเมนต์ และบันทึกได้ทันที",
      },
      { property: "og:title", content: "รีลสั้น 🎬 — Fā Taek Social" },
      {
        property: "og:description",
        content: "ฟีดวิดีโอสั้นของชุมชน Fā Taek Social เลื่อนดูได้ต่อเนื่องเต็มจอ",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReelsPage,
});

function ReelsPage() {
  const { r } = Route.useSearch();
  const { data: reels = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["reels"],
    queryFn: fetchReels,
  });

  const ordered = useMemo(() => {
    if (!r) return reels;
    const idx = reels.findIndex((x) => x.id === r);
    if (idx <= 0) return reels;
    return [reels[idx]!, ...reels.slice(0, idx), ...reels.slice(idx + 1)];
  }, [reels, r]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || ordered.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            setActiveId((e.target as HTMLElement).dataset['reelId'] ?? null);
          }
        }
      },
      { root, threshold: [0.6] },
    );
    root.querySelectorAll("[data-reel-id]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ordered]);

  useEffect(() => {
    if (!activeId && ordered[0]) setActiveId(ordered[0].id);
  }, [ordered, activeId]);

  return (
    <AppShell>
      <div className="space-y-0 animate-slide-up md:space-y-4">
        <div className="hidden flex-wrap items-center gap-3 md:flex">
          <h1 className="brush text-3xl text-primary-deep">🎬 รีลสั้น</h1>
          <div className="ml-auto">
            <ReelUploader />
          </div>
        </div>

        {isLoading && <p className="text-muted-foreground">⏳ กำลังโหลดรีล...</p>}
        {isError && (
          <div className="rounded-3xl border border-dashed border-border p-8 text-center">
            <p className="mb-3 text-muted-foreground">😵 โหลดรีลไม่สำเร็จ</p>
            <Button variant="secondary" onClick={() => void refetch()}>
              🔄 ลองใหม่
            </Button>
          </div>
        )}
        {!isLoading && !isError && ordered.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            🌱 ยังไม่มีรีล ลองอัปโหลดรีลแรกของชุมชนดูสิ
          </div>
        )}

        {ordered.length > 0 && (
          <div
            ref={containerRef}
            data-no-swipe
            className="-mx-4 h-[calc(100dvh-4.5rem)] snap-y snap-mandatory overflow-y-auto overscroll-contain md:mx-0 md:h-[calc(100vh-13rem)] md:rounded-3xl"
          >
            {ordered.map((reel) => (
              <div key={reel.id} data-reel-id={reel.id} className="h-full w-full">
                <ReelCard reel={reel} active={activeId === reel.id} />
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
