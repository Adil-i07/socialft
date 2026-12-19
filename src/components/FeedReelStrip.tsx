import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clapperboard, Play } from "lucide-react";

import { fetchReels } from "@/lib/queries";
import { resolveMediaUrl } from "@/lib/media";
import { ReelsRowSkeleton } from "@/components/skeletons";

function ReelThumb({ id, mediaUrl, author }: { id: string; mediaUrl: string | null; author: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!mediaUrl) return;
    void resolveMediaUrl(mediaUrl)
      .then((u) => alive && setSrc(u))
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [mediaUrl]);

  return (
    <Link
      to="/reels"
      search={{ r: id }}
  className="press relative block h-52 w-32 shrink-0 snap-start overflow-hidden rounded-md border border-border bg-secondary"
    >
      {src && (
        <video
          src={`${src}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
        />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <Play className="absolute right-2 top-2 size-4 text-white" aria-hidden />
      <span className="absolute bottom-2 left-2 right-2 truncate text-xs font-medium text-white">
        {author}
      </span>
    </Link>
  );
}

/** แถบรีลสั้นแนวนอนในหน้าฟีด */
export function FeedReelStrip() {
  const { data: reels = [], isLoading } = useQuery({ queryKey: ["reels"], queryFn: fetchReels });
  return (
    <section aria-label="รีลสั้น" className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <Clapperboard className="size-4" aria-hidden /> รีลสั้น
        </h2>
        <Link
          to="/reels"
          className="press inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground shadow-[var(--shadow-card)]"
        >
          <Play className="size-3.5" aria-hidden /> ไปหน้ารีล
        </Link>
      </div>
      {!isLoading && reels.length === 0 && (
<p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">          ยังไม่มีรีล กดปุ่ม + เพื่ออัปโหลดรีลแรก
        </p>
      )}
      <ReelsRowSkeleton isLoading={isLoading} showHeader={false}>
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
          {reels.slice(0, 12).map((r) => (
            <ReelThumb key={r.id} id={r.id} mediaUrl={r.media_url} author={r.author?.username ?? "ผู้ใช้"} />
          ))}
        </div>
      </ReelsRowSkeleton>
    </section>
  );
}
