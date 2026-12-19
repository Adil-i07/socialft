import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Leaf, Loader2, Sprout, UserRoundCheck, Users } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";
import { PostCard } from "@/components/PostCard";
import { FeedReelStrip } from "@/components/FeedReelStrip";
import { FeedPostSkeleton } from "@/components/Skeletons";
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
    isLoading,
    isError,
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
      <div className="space-y-5 animate-slide-up">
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
        {isError && !data && (
          <div
            role="alert"
            className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-destructive/40 p-10 text-center text-destructive"
          >
            โหลดโพสต์ไม่สำเร็จ
            <button
              type="button"
              onClick={() => refetch()}
              className="press rounded-lg border border-border px-4 py-1.5 text-sm text-foreground hover:bg-secondary"
            >
              ลองอีกครั้ง
            </button>
          </div>
        )}
        {!isLoading && !isError && posts.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Sprout className="size-6" aria-hidden />
            {tab === "following" ? (
              <>
                ยังไม่มีโพสต์จากบัญชีที่คุณติดตาม{" "}
                <Link to="/friends" className="text-primary-deep hover:underline">
                  ค้นหาบัญชีเพื่อติดตาม
                </Link>
              </>
            ) : (
              "ยังไม่มีโพสต์ เริ่มเขียนโพสต์แรกของชุมชนกันเลย"
            )}
          </div>
        )}
        <div className="space-y-5 stagger-children">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>

        <div ref={sentinelRef} aria-hidden className="h-px" />
        {isFetchingNextPage && (
          <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            กำลังโหลดโพสต์เพิ่ม...
          </p>
        )}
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
```[cite: 11, 12]

### 2. `pages.$slug.tsx` (หน้าเพจย่อย)
```tsx
import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Megaphone, Newspaper, Sprout, Tag } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { CommunityMedia } from "@/components/CommunityMedia";
import { CommunityEditor } from "@/components/CommunityEditor";
import { FeedPostSkeleton } from "@/components/Skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTimeFT } from "@/lib/ft-date";
import {
  errorMessage,
  fetchPageBySlug,
  fetchPostsByPageId,
  htmlToExcerpt,
  isUniqueViolation,
  normalizeSlug,
  PAGE_POSTS_PAGE_SIZE,
  updateCommunity,
  validatePageSlug,
} from "@/lib/queries";

export const Route = createFileRoute("/pages/$slug")({
  head: () => ({
    meta: [
      { title: "เพจ — Fā Taek Social" },
      { name: "description", content: "หน้าเพจบน Fā Taek Social และโพสต์ของเพจนี้" },
    ],
  }),
  component: PageDetail,
});

function PageDetail() {
  const { slug } = Route.useParams();
  const { profile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [newSlug, setNewSlug] = useState("");

  const pageQ = useQuery({ queryKey: ["page", slug], queryFn: () => fetchPageBySlug(slug) });
  const page = pageQ.data;
  const isOwner = !!profile && !!page && profile.id === page.owner_id;

  const postsQ = useInfiniteQuery({
    queryKey: ["page-posts", page?.id],
    queryFn: ({ pageParam }) => fetchPostsByPageId(page!.id, pageParam, PAGE_POSTS_PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_POSTS_PAGE_SIZE ? allPages.length * PAGE_POSTS_PAGE_SIZE : undefined,
    enabled: !!page,
  });
  const posts = postsQ.data?.pages.flat() ?? [];
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = postsQ;

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, posts.length]);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["page", slug] });
    void qc.invalidateQueries({ queryKey: ["pages"] });
  };

  const changeSlug = async () => {
    if (!page) return;
    const next = normalizeSlug(newSlug);
    const err = validatePageSlug(next);
    if (err) { toast.error(err); return; }
    if (next === page.slug) { toast.error("slug ตรงกับของเดิม"); return; }
    try {
      await updateCommunity("pages", page.id, { slug: next });
      toast.success("เปลี่ยน slug แล้ว");
      setNewSlug("");
      void qc.invalidateQueries({ queryKey: ["pages"] });
      void qc.invalidateQueries({ queryKey: ["page-posts"] });
      void navigate({ to: "/pages/$slug", params: { slug: next }, replace: true });
    } catch (e) {
      toast.error(isUniqueViolation(e) ? "slug นี้ถูกใช้แล้ว กรุณาเปลี่ยน" : errorMessage(e));
    }
  };

  if (pageQ.isLoading) {
    return (
      <AppShell>
        <p className="p-10 text-center text-muted-foreground">กำลังโหลด…</p>
      </AppShell>
    );
  }

  if (!page) {
    return (
      <AppShell>
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <Sprout className="size-6" aria-hidden />
          ไม่พบเพจ “{slug}”
          <Button asChild variant="outline" size="sm">
            <Link to="/pages">กลับไปหน้าเพจ</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-5">
        <Link to="/pages" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          เพจทั้งหมด
        </Link>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <CommunityMedia
            table="pages"
            id={page.id}
            avatarUrl={page.avatar_url}
            coverUrl={page.cover_url}
            emoji="P"
            isOwner={isOwner}
            userId={profile?.id}
            onSaved={refresh}
          />
          <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
            <Megaphone className="size-6" aria-hidden />
            {page.name}
          </h1>
          <p className="text-sm text-muted-foreground">@{page.slug}</p>
          {page.category && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">
              <Tag className="size-3.5" aria-hidden />
              {page.category}
            </span>
          )}
          <p className="mt-3 text-sm text-muted-foreground">{page.description ?? "—"}</p>

          {isOwner && (
            <div className="mt-4 space-y-3 border-t border-border pt-4">
              <CommunityEditor
                table="pages"
                id={page.id}
                name={page.name}
                description={page.description}
                category={page.category}
                onSaved={refresh}
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold">เปลี่ยน slug ของเพจ</p>
                <div className="flex gap-2">
                  <Input
                    placeholder={page.slug}
                    value={newSlug}
                    maxLength={60}
                    onChange={(e) => setNewSlug(normalizeSlug(e.target.value))}
                  />
                  <Button variant="outline" onClick={() => void changeSlug()}>
                    บันทึก slug
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  เมื่อเปลี่ยน slug ลิงก์เดิมจะใช้ไม่ได้อีก แต่โพสต์ของเพจยังอยู่ครบ (ผูกกับ page_id)
                </p>
              </div>
            </div>
          )}
        </div>

        <section className="space-y-3">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <Newspaper className="size-4" aria-hidden />
            โพสต์ของเพจนี้
          </h2>

          {postsQ.isLoading && <FeedPostSkeleton count={2} showBadge={false} />}

          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
            >
              <header className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{post.author?.username ?? "ไม่ทราบชื่อ"}</span>
                <time dateTime={post.created_at}>
                  {formatDateTimeFT(post.created_at, { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </header>
              {post.title && <h3 className="mt-1 font-bold">{post.title}</h3>}
              <p className="mt-1 whitespace-pre-line text-sm">{htmlToExcerpt(post.content_html, 400)}</p>
              {post.id && (
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/post/$id" params={{ id: post.id }}>
                    ดูโพสต์
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
              )}
            </article>
          ))}

          {hasNextPage && (
            <div ref={sentinelRef} className="flex justify-center py-2">
              <Button variant="ghost" size="sm" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
                {isFetchingNextPage ? "กำลังโหลด…" : "โหลดโพสต์เพิ่ม"}
              </Button>
            </div>
          )}

          {!postsQ.isLoading && posts.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              ยังไม่มีโพสต์ในเพจนี้
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
```[cite: 12, 13]

### วิธีตรวจหลังอัปเดต
* รีเฟรชหน้าฟีดหลักในโหมด Slow 3G แล้วเช็กว่าไม่เห็น `Loader2` + `กำลังโหลดโพสต์...` ค้างอยู่ แต่เห็นการ์ด Skeleton ขาว-เทา 3 ใบแทน[cite: 11, 12]
* เข้าหน้าเพจย่อย (`/pages/...`) ตอนกำลังโหลดโพสต์ แล้วเช็กว่าขึ้น Skeleton 2 ใบแทนข้อความเดิม[cite: 12, 13]
