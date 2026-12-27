import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Leaf, UserRoundCheck, Users } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";
import { PostCard } from "@/components/PostCard";
import { FeedReelStrip } from "@/components/FeedReelStrip";
import { RouteErrorState } from "@/components/RouteErrorState";
import { FeedPostSkeleton, MOBILE_CLEARANCE } from "@/components/skeletons";
import { FEED_PAGE_SIZE, fetchPostsPage, fetchFollowingPostsPage } from "@/lib/queries";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fā Taek Social" },
      {
        name: "description",
        content:
          "ฟีดหลักของ Fā Taek Social รวมโพสต์ล่าสุดจากเพื่อน กลุ่ม และเพจ พร้อมสารานุกรมเสรีของชุมชน",
      },
      { property: "og:title", content: "Fā Taek Social — ฟีดชุมชน" },
      {
        property: "og:description",
        content: "โพสต์ แชร์ และเก็บความรู้ลงสารานุกรมเสรีของชุมชน Fā Taek",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FeedPage,
});

type FeedTab = "all" | "following";

function FeedPage() {
  const { session } = useAuth();
  const [selectedTab, setTab] = useState<FeedTab>("all");
  const userId = session?.user.id;
  const tab: FeedTab = userId ? selectedTab : "all";

  const {
    data,
    isPending,
    isError,
    fetchStatus,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery({
    queryKey:
      tab === "following"
        ? ["posts", "following", userId]
        : ["posts", "post", userId ?? "anon"],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      if (tab === "following") {
        if (!userId) return [];
        return fetchFollowingPostsPage(userId, pageParam);
      }
      return fetchPostsPage(pageParam);
    },
    getNextPageParam: (lastPage) => {
      const last = lastPage[lastPage.length - 1];
      return lastPage.length === FEED_PAGE_SIZE && last ? last.created_at : undefined;
    },
    enabled: tab === "all" || !!userId,
    retry: 1,
  });

  const posts = useMemo(() => {
    const seen = new Set<string>();
    return (data?.pages.flat() ?? []).filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [data]);

  // ออฟไลน์ (paused) โดยไม่มีข้อมูล นับเป็นโหลดไม่สำเร็จ
  const failed = !data && (isError || fetchStatus === "paused");
  const isLoading = isPending && !failed;

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, posts.length]);

  return (
    <AppShell>
      <div className={cn("space-y-5 animate-slide-up", MOBILE_CLEARANCE)}>
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep animate-fade-in">
          <Leaf className="size-7" aria-hidden />
          ฟีดหลัก
        </h1>

        {session && (
          <div
            role="tablist"
            aria-label="ตัวเลือกฟีด"
            className="flex gap-1 rounded-xl border border-border bg-secondary/50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "all"}
              onClick={() => setTab("all")}
              className={cn(
                "press flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                tab === "all"
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <Users className="size-4" aria-hidden />
              ทั้งหมด
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "following"}
              onClick={() => setTab("following")}
              className={cn(
                "press flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                tab === "following"
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <UserRoundCheck className="size-4" aria-hidden />
              กำลังติดตาม
            </button>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <ComposerDialog />
          <ReelUploader />
        </div>

        {tab === "all" && <FeedReelStrip />}

        {isLoading && <FeedPostSkeleton count={3} />}
        {failed && <RouteErrorState title="โหลดโพสต์ไม่สำเร็จ" onRetry={() => refetch()} />}
        {!isPending && !failed && posts.length === 0 && (
          <RouteErrorState
            variant="empty"
            title={tab === "following" ? "ยังไม่มีโพสต์จากบัญชีที่คุณติดตาม" : "ยังไม่มีโพสต์"}
            description={tab === "following" ? undefined : "เริ่มเขียนโพสต์แรกของชุมชนกันเลย"}
          >
            {tab === "following" && (
              <Link to="/friends" className="text-sm text-primary-deep hover:underline">
                ค้นหาบัญชีเพื่อติดตาม
              </Link>
            )}
          </RouteErrorState>
        )}
        <div className="space-y-5 stagger-children">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>

        <div ref={sentinelRef} aria-hidden className="h-px" />
        {isFetchingNextPage && <FeedPostSkeleton count={1} />}
        {isFetchNextPageError && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => void fetchNextPage()}
              className="press rounded-lg border border-border px-4 py-1.5 text-sm hover:bg-secondary"
            >
              โหลดเพิ่มไม่สำเร็จ ลองอีกครั้ง
            </button>
          </div>
        )}
        {!hasNextPage && !isLoading && posts.length > 0 && (
          <p className="text-center text-xs text-muted-foreground">ดูครบทุกโพสต์แล้ว</p>
        )}
      </div>
    </AppShell>
  );
}
