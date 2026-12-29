import { SkeletonImage, SkeletonVideo } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueries, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clapperboard, EllipsisVertical, Heart } from "lucide-react";

import { PostCard } from "@/components/PostCard";
import { RouteErrorState } from "@/components/RouteErrorState";
import { FeedPostSkeleton } from "@/components/skeletons";
import { AdaptiveMenu } from "@/components/ui/adaptive-menu";
import { supabase } from "@/integrations/supabase/client";
import { resolveMediaUrl } from "@/lib/media";
import { fetchPostById, type PostRow } from "@/lib/queries";
import { htmlToText } from "@/lib/sanitize";
import { cn } from "@/lib/utils";

const PAGE = 5;

export type ProfileIndexRow = { id: string; kind: string; created_at: string; likes: { user_id: string }[] };

/** รายการย่อของทุกโพสต์ (ใช้นับจำนวนและเรียงลำดับ) เนื้อหาจริงค่อยโหลดทีละ 5 */
export function useProfileIndex(userId: string | undefined) {
  return useQuery({
    queryKey: ["posts", "profile-index", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id,kind,created_at,likes(user_id)")
        .eq("author_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ProfileIndexRow[];
    },
  });
}

function usePagedRows(ids: string[]) {
  const [pages, setPages] = useState(1);
  const chunks = Array.from({ length: Math.min(pages, Math.ceil(ids.length / PAGE)) }, (_, i) => ids.slice(i * PAGE, (i + 1) * PAGE));
  const results = useQueries({
    queries: chunks.map((chunk) => ({
      queryKey: ["posts", "by-ids", chunk],
      queryFn: async () => (await Promise.all(chunk.map((id) => fetchPostById(id)))).filter((p): p is PostRow => !!p),
    })),
  });
  const rows = results.flatMap((r) => r.data ?? []);
  const loading = results.some((r) => r.isPending);
  const failed = results.filter((r) => r.isError && !r.data);
  const hasMore = pages * PAGE < ids.length;

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || loading || failed.length) return;
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && setPages((n) => n + 1), { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loading, failed.length, pages]);

  const retry = () => Promise.all(failed.map((r) => r.refetch()));
  return { rows, loading, failed: failed.length > 0, retry, sentinel };
}

export function ProfilePosts({ index }: { index: ProfileIndexRow[] }) {
  const { rows, loading, failed, retry, sentinel } = usePagedRows(index.map((p) => p.id));
  if (!index.length) return <RouteErrorState variant="empty" title="ยังไม่มีโพสต์" />;
  return (
    <div className="space-y-4">
      {rows.map((p) => <PostCard key={p.id} post={p} />)}
      {loading && <FeedPostSkeleton count={rows.length ? 1 : 3} />}
      {failed && <RouteErrorState title="โหลดโพสต์ไม่สำเร็จ" onRetry={retry} />}
      <div ref={sentinel} aria-hidden className="h-px" />
    </div>
  );
}

function ReelTile({ reel }: { reel: PostRow }) {
  const navigate = useNavigate();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void resolveMediaUrl(reel.media_url).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [reel.media_url]);

  const title = reel.title || htmlToText(reel.content_html) || "รีลไม่มีชื่อ";
  const open = () => void navigate({ to: "/reels", search: { r: reel.id } });
  const copy = () =>
    void navigator.clipboard
      .writeText(`${window.location.origin}/reels?r=${reel.id}`)
      .then(() => toast.success("คัดลอกลิงก์รีลแล้ว"))
      .catch(() => toast.error("คัดลอกลิงก์ไม่สำเร็จ"));

  return (
    <article className="min-w-0">
      <button type="button" onClick={open} aria-label={`เปิดรีล ${title}`} className="press relative grid aspect-[9/16] w-full place-items-center overflow-hidden rounded-xl bg-secondary">
        {!url ? (
          <Clapperboard className="size-8 text-primary-deep" aria-hidden />
        ) : reel.media_type === "image" ? (
          <SkeletonImage src={url} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <SkeletonVideo src={`${url}#t=0.1`} muted playsInline preload="metadata" className="pointer-events-none size-full object-cover" />
        )}
      </button>
      <div className="mt-2 flex items-start gap-1">
        <h3 className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold">{title}</h3>
        <AdaptiveMenu
          title="ตัวเลือกรีล"
          items={[{ label: "เปิดรีล", onSelect: open }, { label: "คัดลอกลิงก์", onSelect: copy }]}
          trigger={
            <button type="button" aria-label="ตัวเลือกรีล" className="press shrink-0 rounded-full p-1">
              <EllipsisVertical className="size-4" aria-hidden />
            </button>
          }
        />
      </div>
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        <Heart className="size-3.5" aria-hidden /> ถูกใจ {reel.likes.length}
      </p>
    </article>
  );
}

const SORTS = [["latest", "ล่าสุด"], ["popular", "ยอดนิยม"], ["oldest", "เก่าสุด"]] as const;
const GRID = "grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-2 gap-y-4";

export function ProfileReels({ index }: { index: ProfileIndexRow[] }) {
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("latest");
  const sorted =
    sort === "oldest" ? [...index].reverse() : sort === "popular" ? [...index].sort((a, b) => b.likes.length - a.likes.length) : index;
  const { rows, loading, failed, retry, sentinel } = usePagedRows(sorted.map((p) => p.id));
  if (!index.length) return <RouteErrorState variant="empty" title="ยังไม่มีรีล" />;
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {SORTS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)} className={cn("press rounded-lg px-4 py-1.5 text-sm font-semibold", sort === key ? "bg-primary text-primary-foreground" : "bg-secondary")}>
            {label}
          </button>
        ))}
      </div>
      <div className={GRID}>
        {rows.map((r) => <ReelTile key={r.id} reel={r} />)}
        {loading && Array.from({ length: PAGE }, (_, i) => <span key={i} aria-label="กำลังโหลดรีล" className="skeleton-bone block aspect-[9/16] w-full rounded-xl" />)}
      </div>
      {failed && <RouteErrorState title="โหลดรีลไม่สำเร็จ" onRetry={retry} />}
      <div ref={sentinel} aria-hidden className="h-px" />
    </div>
  );
}
