import { SkeletonImage, SkeletonVideo } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

type Item = { path: string; type: string };

/** รวมสื่อหลักกับสื่อเพิ่มเติมของโพสต์/บทความ */
export function postMedia(post: object): Item[] {
  const p = post as { media_url?: string | null; media_type?: string | null; media_extra?: Item[] | null };
  const main = p.media_url ? [{ path: p.media_url, type: p.media_type ?? "image" }] : [];
  return [...main, ...(p.media_extra ?? [])];
}

function Slide({ item, active, onOpen }: { item: Item; active: boolean; onOpen?: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let alive = true;
    void resolveMediaUrl(item.path).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [item.path]);
  // เลื่อนออกจากสไลด์แล้วหยุดวิดีโอ
  useEffect(() => { if (!active) video.current?.pause(); }, [active]);

  const isVideo = item.type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(item.path);
  return (
    <div className="relative flex h-full w-full shrink-0 snap-center items-center justify-center">
      {!url ? (
        <span aria-hidden className="skeleton-bone block size-full" />
      ) : isVideo ? (
        <SkeletonVideo ref={video} src={url} controls playsInline preload="metadata" className="size-full object-contain" />
      ) : (
        <SkeletonImage src={url} alt="สื่อประกอบโพสต์" loading="lazy" onClick={onOpen} className={cn("size-full object-contain", onOpen && "cursor-zoom-in")} />
      )}
      {url && isVideo && onOpen && (
        <button type="button" aria-label="ดูเต็มจอ" onClick={onOpen} className="absolute left-2 top-2 rounded-full bg-black/50 p-2 text-white">
          <Maximize2 className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

function Slider({ items, start = 0, onOpen, className }: { items: Item[]; start?: number; onOpen?: (i: number) => void; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  useEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
  }, [start]);

  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-foreground shadow disabled:hidden";

  return (
    <div
      data-no-swipe
      tabIndex={0}
      aria-label="สไลด์รูปและวิดีโอ"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
      className={cn("relative overflow-hidden", className)}
    >
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((m, i) => (
          <Slide
            key={m.path}
            item={m}
            active={i === index}
            {...(onOpen ? { onOpen: () => onOpen(i) } : {})}
          />
        ))}
      </div>
      {items.length > 1 && (
        <>
          <button type="button" aria-label="ก่อนหน้า" disabled={index === 0} onClick={() => go(index - 1)} className={cn(arrow, "left-2")}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" aria-label="ถัดไป" disabled={index >= items.length - 1} onClick={() => go(index + 1)} className={cn(arrow, "right-2")}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2.5 py-0.5 text-xs text-white">{index + 1}/{items.length}</span>
        </>
      )}
    </div>
  );
}

export function MediaCarousel({ post }: { post: object }) {
  const items = postMedia(post);
  const [full, setFull] = useState<number | null>(null);
  if (!items.length) return null;
  return (
    <>
      <Slider items={items} onOpen={setFull} className="mt-3 h-80 rounded-2xl border border-border bg-secondary sm:h-[28rem]" />
      <Dialog open={full !== null} onOpenChange={(o) => !o && setFull(null)}>
        <DialogContent data-no-swipe className="block h-dvh w-screen max-w-none border-0 bg-black p-0 sm:max-w-none sm:rounded-none [&>button]:z-20 [&>button]:rounded-full [&>button]:bg-white/20 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100">
          <DialogTitle className="sr-only">ดูสื่อเต็มจอ</DialogTitle>
          <DialogDescription className="sr-only">ปัดหรือกดลูกศรเพื่อเลื่อน กด Esc เพื่อปิด</DialogDescription>
          {full !== null && <Slider items={items} start={full} className="h-full pt-14" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
