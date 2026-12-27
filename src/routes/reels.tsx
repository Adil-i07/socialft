import { useEffect, useMemo, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Bookmark, Clapperboard, Clock, Ellipsis, Loader2, Megaphone, MessageCircle, RefreshCw } from "lucide-react";

import { useReelsFeed } from "@/hooks/useReelsFeed";
import { AppShell } from "@/components/AppShell";
import { CommentThread } from "@/components/CommentThread";
import { ReelCard, type ReelCardHandle } from "@/components/ReelCard";
import { ReelUploader } from "@/components/ReelUploader";
import { ShortcutTooltip } from "@/components/ShortcutTooltip";
import { RichHtml } from "@/components/RichHtml";
import { Button } from "@/components/ui/button";
import { AdaptiveMenu } from "@/components/ui/adaptive-menu";
import { useAuth } from "@/hooks/useAuth";
import { fetchNotifications, fetchReelById, fetchSavedReels, type ReelRow } from "@/lib/queries";
import { formatDateFT } from "@/lib/ft-date";

export const Route = createFileRoute("/reels")({
  validateSearch: (search: Record<string, unknown>): { r?: string; saved?: "1" } => ({
    ...(typeof search['r'] === "string" ? { r: search['r'] as string } : {}),
    ...(search['saved'] === "1" || search['saved'] === 1 || search['saved'] === true
      ? { saved: "1" as const }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "รีลสั้น — Fā Taek Social" },
      {
        name: "description",
        content: "ดูวิดีโอสั้นแนวตั้งจากชุมชน Fā Taek Social เลื่อนดูรีล กดถูกใจ คอมเมนต์ และบันทึกได้ทันที",
      },
      { property: "og:title", content: "รีลสั้น — Fā Taek Social" },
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

function CenterMessage({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}

function ReelsPage() {
  const { r, saved } = Route.useSearch();
  const savedMode = saved === "1";
  const { session } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const feed = useReelsFeed(!savedMode);
  const savedQuery = useQuery<ReelRow[]>({
    queryKey: ["reels", "saved"],
    queryFn: fetchSavedReels,
    enabled: savedMode && !!session,
  });
  const linked = useQuery({
    queryKey: ["reels", "one", r],
    queryFn: () => fetchReelById(r!),
    enabled: !!r && !savedMode,
  });
  const reels = savedMode ? (savedQuery.data ?? []) : feed.reels;
  const isLoading = savedMode ? savedQuery.isLoading : feed.isLoading || linked.isLoading;
  // โหลดชุดถัดไปพลาดต้องไม่ล้างคลิปที่กำลังดู
  const isError = (savedMode ? savedQuery.isError : feed.isError) && reels.length === 0;
  const refetch = savedMode ? savedQuery.refetch : feed.refetch;

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
    enabled: !!session,
  });
  const unread = notifications.filter((n) => !n.is_read).length;

  const ordered = useMemo(() => {
    if (!r || savedMode) return reels;
    const target = linked.data ?? reels.find((x) => x.id === r);
    return target ? [target, ...reels.filter((x) => x.id !== r)] : reels;
  }, [reels, r, savedMode, linked.data]);

  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, ReelCardHandle>());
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

  // เหลืออีก 2 คลิปจะสุด -> โหลด 5 รีลถัดไป (activeId มาจาก IntersectionObserver ด้านบน)
  const activeIndex = ordered.findIndex((x) => x.id === activeId);
  useEffect(() => {
    if (!savedMode && activeIndex >= 0 && activeIndex >= ordered.length - 3) feed.loadMore();
  }, [savedMode, activeIndex, ordered.length, feed.hasNextPage, feed.isFetchingNextPage]);

  // สลับระหว่าง "ทั้งหมด" และ "ที่บันทึก" -> กลับไปคลิปแรก
  useEffect(() => {
    setActiveId(null);
    containerRef.current?.scrollTo({ top: 0 });
  }, [savedMode]);

  useEffect(() => {
    if (!activeId && ordered[0]) setActiveId(ordered[0].id);
  }, [ordered, activeId]);

  const activeReel = ordered.find((x) => x.id === activeId) ?? ordered[0] ?? null;

  const toggleSaved = () =>
    void navigate({ to: "/reels", search: savedMode ? {} : { saved: "1" as const } });

  // มือถือ: ปุ่มจุด 3 จุดที่แถบบน (แทนปุ่มแจ้งเตือน)
  const menuItems = [
    ...(activeReel
      ? [
          { label: "ดูรายละเอียด", onSelect: () => cardRefs.current.get(activeReel.id)?.openInfo() },
          { label: "รายงานวิดีโอ", onSelect: () => cardRefs.current.get(activeReel.id)?.openReport() },
        ]
      : []),
    { label: savedMode ? "ดูรีลทั้งหมด" : "ดูรีลที่บันทึก", onSelect: toggleSaved },
  ];
  const headerMenu = (
    <AdaptiveMenu
      title="ตัวเลือกรีล"
      items={menuItems}
      trigger={
        <button
          type="button"
          aria-label="ตัวเลือกเพิ่มเติม"
          title="ตัวเลือกเพิ่มเติม"
          className="press grid size-10 place-items-center rounded-full bg-card/80 shadow-[var(--shadow-card)] backdrop-blur-md"
        >
          <Ellipsis className="size-5" aria-hidden />
        </button>
      }
    />
  );

  return (
    <AppShell immersive showFloatingPostButton={false} headerEnd={headerMenu}>
      {/* ดึงขึ้นไปทับแถบบน (สูง 3.5rem) · มือถือเว้นพื้นที่ให้แถบนำทางล่าง */}
      <div className="relative -mt-14 flex h-[calc(100dvh-5rem)] md:h-[calc(100dvh-1.5rem)]">
        {savedMode && (
          <button
            type="button"
            onClick={toggleSaved}
            className="press absolute left-1/2 top-16 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground/50 px-3 py-1.5 text-xs font-semibold text-background backdrop-blur md:hidden"
          >
            <Bookmark className="size-3.5 fill-current" aria-hidden /> รีลที่บันทึก · แตะเพื่อดูทั้งหมด
          </button>
        )}

        <div
          ref={containerRef}
          data-no-swipe
          className="min-w-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {savedMode && !session ? (
            <CenterMessage icon={<Bookmark className="size-8" aria-hidden />}>
              <p>เข้าสู่ระบบเพื่อดูรีลที่บันทึกไว้</p>
              <Button asChild>
                <Link to="/auth">เข้าสู่ระบบ</Link>
              </Button>
            </CenterMessage>
          ) : isLoading ? (
            <CenterMessage icon={<Loader2 className="size-7 animate-spin" aria-label="กำลังโหลดรีล" />}>
              <p>กำลังโหลดรีล...</p>
            </CenterMessage>
          ) : isError ? (
            <CenterMessage icon={<Clapperboard className="size-8" aria-hidden />}>
              <p>โหลดรีลไม่สำเร็จ</p>
              <Button variant="secondary" className="gap-1.5" onClick={() => void refetch()}>
                <RefreshCw className="size-4" aria-hidden /> ลองใหม่
              </Button>
            </CenterMessage>
          ) : ordered.length === 0 ? (
            <CenterMessage icon={savedMode ? <Bookmark className="size-8" aria-hidden /> : <Clapperboard className="size-8" aria-hidden />}>
              <p>
                {savedMode
                  ? "ยังไม่มีรีลที่บันทึก กดไอคอนบุ๊กมาร์กที่รีลเพื่อเก็บไว้ดูทีหลัง"
                  : "ยังไม่มีรีล ลองอัปโหลดรีลแรกของชุมชนดูสิ"}
              </p>
              {savedMode && (
                <Button variant="secondary" onClick={toggleSaved}>
                  ดูรีลทั้งหมด
                </Button>
              )}
            </CenterMessage>
          ) : (
            ordered.map((reel) => (
              <div key={reel.id} data-reel-id={reel.id} className="h-full w-full">
                <ReelCard
                  ref={(h) => {
                    if (h) cardRefs.current.set(reel.id, h);
                    else cardRefs.current.delete(reel.id);
                  }}
                  mode="reels"
                  reel={reel}
                  active={activeId === reel.id}
                />
              </div>
            ))
          )}
          {!savedMode && feed.isFetchingNextPage && (
            <div role="status" aria-label="กำลังโหลดรีลเพิ่ม" className="mx-auto my-2 h-24 w-4/5 animate-pulse rounded-2xl bg-secondary" />
          )}
        </div>

        {/* แผงขวา (เดสก์ท็อป): ปุ่มลัด + ชื่อ/รายละเอียด + ความคิดเห็นของคลิปที่กำลังดู */}
        <aside
          data-no-swipe
          className="hidden h-full w-[22rem] shrink-0 flex-col border-l border-border bg-card md:flex xl:w-96"
        >
          <div className="flex items-center gap-2 border-b border-border p-3">
            <ReelUploader
              trigger={
                <ShortcutTooltip label="อัปโหลดรีล" shortcut="uploadReel" side="bottom">
                  <Button className="gap-1.5">
                    <Clapperboard className="size-4" aria-hidden /> อัปโหลดรีล
                  </Button>
                </ShortcutTooltip>
              }
            />
            <div className="ml-auto flex items-center gap-1 pr-[4.5rem]">
              <Button
                variant={savedMode ? "default" : "secondary"}
                size="sm"
                className="gap-1.5"
                aria-pressed={savedMode}
                onClick={toggleSaved}
              >
                <Bookmark className={`size-4 ${savedMode ? "fill-current" : ""}`} aria-hidden />
                {savedMode ? "รีลทั้งหมด" : "ที่บันทึก"}
              </Button>
              <Link
                to="/notifications"
                aria-label="การแจ้งเตือน"
                title="การแจ้งเตือน"
                className="press relative grid size-9 place-items-center rounded-full bg-secondary hover:bg-accent"
              >
                <Bell className="size-5" aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 rounded-full bg-destructive px-1.5 text-[0.65rem] font-bold text-destructive-foreground">
                    {unread}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {activeReel ? (
            <>
              <div className="max-h-[40%] space-y-2 overflow-y-auto border-b border-border p-4">
                {savedMode && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                    <Bookmark className="size-3 fill-current" aria-hidden /> รีลที่บันทึก
                  </span>
                )}
                {activeReel.title && <h2 className="text-lg font-bold leading-snug">{activeReel.title}</h2>}
                <RichHtml html={activeReel.content_html} className="text-sm [&_p]:!my-1" />
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden /> {formatDateFT(activeReel.created_at)}
                  </span>
                  {activeReel.page && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 font-semibold text-accent-foreground">
                      <Megaphone className="size-3" aria-hidden /> เพจ · {activeReel.page.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col p-4">
                <h3 className="mb-2 flex items-center gap-2 font-semibold">
                  <MessageCircle className="size-4" aria-hidden /> ความคิดเห็น
                  <span className="text-sm font-normal text-muted-foreground">({activeReel.comments.length})</span>
                </h3>
                <div className="flex-1 overflow-y-auto pr-1">
                  <CommentThread
                    key={activeReel.id}
                    postId={activeReel.id}
                    onChanged={() => void qc.invalidateQueries({ queryKey: ["reels"] })}
                  />
                </div>
              </div>
            </>
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">เลือกรีลเพื่อดูรายละเอียดและความคิดเห็น</p>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
