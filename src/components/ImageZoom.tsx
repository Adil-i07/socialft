import { SkeletonImage, SkeletonVideo } from "@/components/ui/skeleton";
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { mediaFileName } from "@/lib/media";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Media = { src: string; video: boolean };

/** รูป/วิดีโอข้างในเป็นรูปเล็กเอียงสลับ · กดดูเต็มจอ กด < > หรือปัดซ้ายขวาเพื่อเลื่อน · ปิดด้วยกากบาท, Esc หรือปัดลง */
export function ImageZoom({ children, disabled = false }: { children: ReactNode; disabled?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [gallery, setGallery] = useState<{ list: Media[]; i: number } | null>(null);
  const media = gallery ? gallery.list[gallery.i] : null;
  const go = (step: number) =>
    setGallery((g) => g && { ...g, i: Math.min(Math.max(g.i + step, 0), g.list.length - 1) });
  const [drag, setDrag] = useState(0);

  // สื่อโหลดทีหลังได้ จึงเฝ้าดูการเปลี่ยนแปลงแล้วจัดสไตล์ใหม่
  useEffect(() => {
    const root = box.current;
    if (!root || disabled) return;
    const decorate = () =>
      root.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img,video").forEach((el, i) => {
        el.tabIndex = 0;
        el.style.rotate = i % 2 ? "3deg" : "-3deg";
        if (el instanceof HTMLVideoElement) {
          el.controls = false;
          el.preload = "metadata";
          el.playsInline = true;
          // ให้รูปเล็กของวิดีโอเห็นเฟรมแรก ไม่เป็นกรอบดำ
          const src = el.getAttribute("src");
          if (src && !src.includes("#")) el.src = `${src}#t=0.1`;
          el.setAttribute("aria-label", "เปิดวิดีโอเต็มจอ");
        }
      });
    decorate();
    const mo = new MutationObserver(decorate);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [disabled]);

  if (disabled) return <>{children}</>;

  const open = (e: SyntheticEvent) => {
    const el = e.target;
    const tile = el instanceof Element ? el.closest<HTMLElement>("[data-video-src]") : null;
    if (!tile && !(el instanceof HTMLImageElement || el instanceof HTMLVideoElement)) return;
    e.preventDefault();
    e.stopPropagation();
    setDrag(0);
    // รวมสื่อทั้งหมดในกล่องเดียวกันตามลำดับ เพื่อเลื่อนดูต่อกันได้
    const nodes = Array.from(box.current!.querySelectorAll<HTMLElement>("img,video,[data-video-src]"));
    const list = nodes.map((n): Media => {
      if (n.dataset['videoSrc']) return { src: n.dataset['videoSrc'], video: true };
      const m = n as HTMLImageElement | HTMLVideoElement;
      return { src: m.currentSrc || m.src || m.querySelector("source")?.src || "", video: n instanceof HTMLVideoElement };
    });
    setGallery({ list, i: Math.max(0, nodes.indexOf((tile ?? el) as HTMLElement)) });
  };

  const arrow = "absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white disabled:opacity-30";

  return (
    <>
      <div
        ref={box}
        data-zoom
        onClick={open}
        onKeyDown={(e) => e.key === "Enter" && open(e)}
        className="[&_img]:!m-2 [&_img]:!inline-block [&_img]:!size-28 [&_img]:cursor-zoom-in [&_img]:rounded-2xl [&_img]:border-4 [&_img]:border-secondary [&_img]:object-cover [&_img]:shadow-md [&_video]:!m-2 [&_video]:!inline-block [&_video]:!size-28 [&_video]:cursor-zoom-in [&_video]:rounded-2xl [&_video]:border-4 [&_video]:border-primary [&_video]:bg-black [&_video]:object-cover [&_video]:shadow-md"
      >
        {children}
      </div>
      <Dialog open={!!gallery} onOpenChange={(o) => !o && setGallery(null)}>
        <DialogContent
          data-no-swipe
          overlayClassName="bg-black/55"
          onClick={(e) => {
            e.stopPropagation();
            // แตะพื้นที่ว่างรอบรูปเพื่อปิด
            if (!(e.target as Element).closest("img,video,button")) setGallery(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(-1);
            if (e.key === "ArrowRight") go(1);
            if (e.key !== "Escape") e.stopPropagation();
          }}
          onTouchStart={(e) => {
            const t = e.touches[0]!;
            // ไม่จับการปัดบนแถบควบคุมวิดีโอ (60px ล่าง)
            const onControls = e.target instanceof HTMLVideoElement && t.clientY > e.target.getBoundingClientRect().bottom - 60;
            start.current = e.touches.length === 1 && !onControls ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchMove={(e) => {
            if (!start.current) return;
            const dx = e.touches[0]!.clientX - start.current.x;
            const dy = e.touches[0]!.clientY - start.current.y;
            setDrag(dy > Math.abs(dx) ? dy : 0);
          }}
          onTouchEnd={(e) => {
            const from = start.current;
            start.current = null;
            setDrag(0);
            if (!from) return;
            const dx = e.changedTouches[0]!.clientX - from.x;
            const dy = e.changedTouches[0]!.clientY - from.y;
            if (dy > 100 && dy > Math.abs(dx)) setGallery(null);
            else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
          }}
          className="flex h-dvh w-screen max-w-none touch-none items-center justify-center border-0 bg-transparent p-4 shadow-none sm:max-w-none sm:rounded-none [&>button]:top-[calc(env(safe-area-inset-top)+0.75rem)] [&>button]:z-10 [&>button]:rounded-full [&>button]:bg-black/60 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100"
        >
          <DialogTitle className="sr-only">ดูสื่อเต็มจอ</DialogTitle>
          <DialogDescription className="sr-only">ปัดซ้ายขวาหรือกดลูกศรเพื่อเลื่อน กด Esc หรือปัดลงเพื่อปิด</DialogDescription>
          <div className="flex size-full flex-col items-center justify-center gap-2" style={{ translate: `0 ${drag}px`, opacity: 1 - Math.min(drag, 300) / 400 }}>
            {media?.video ? (
              <SkeletonVideo loadingClassName="aspect-video w-[min(80vw,56rem)]" key={media.src} src={media.src} controls autoPlay playsInline className="max-h-[80dvh] max-w-full rounded-xl" />
            ) : (
              media && <SkeletonImage loadingClassName="h-[60dvh] w-[min(80vw,56rem)]" src={media.src} alt="" className="max-h-[80dvh] max-w-[min(100%,56rem)] rounded-xl object-contain shadow-2xl" />
            )}
            {media && (
              <p className="max-w-full truncate px-4 text-xs text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">
                {mediaFileName(media.src)}
              </p>
            )}
          </div>
          {gallery && gallery.list.length > 1 && (
            // div แบบ contents: ปุ่มจะไม่โดนสไตล์ปุ่มปิดของ Dialog
            <div className="contents">
              <button type="button" aria-label="ก่อนหน้า" disabled={gallery.i === 0} onClick={() => go(-1)} className={`${arrow} left-3`}>
                <ChevronLeft className="size-6" aria-hidden />
              </button>
              <button type="button" aria-label="ถัดไป" disabled={gallery.i === gallery.list.length - 1} onClick={() => go(1)} className={`${arrow} right-3`}>
                <ChevronRight className="size-6" aria-hidden />
              </button>
              <span className="absolute bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                {gallery.i + 1}/{gallery.list.length}
              </span>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
