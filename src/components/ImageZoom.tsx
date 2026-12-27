import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Media = { src: string; video: boolean };

/** รูป/วิดีโอข้างในเป็นรูปเล็กเอียงสลับ · กดดูเต็มจอ ปิดด้วยกากบาท, Esc หรือปัดลง */
export function ImageZoom({ children, disabled = false }: { children: ReactNode; disabled?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [media, setMedia] = useState<Media | null>(null);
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
    if (tile) return setMedia({ src: tile.dataset['videoSrc']!, video: true });
    const m = el as HTMLImageElement | HTMLVideoElement;
    setMedia({ src: m.currentSrc || m.src, video: m instanceof HTMLVideoElement });
  };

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
      <Dialog open={!!media} onOpenChange={(o) => !o && setMedia(null)}>
        <DialogContent
          data-no-swipe
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()}
          onTouchStart={(e) => (startY.current = e.touches.length === 1 ? e.touches[0]!.clientY : null)}
          onTouchMove={(e) => startY.current !== null && setDrag(Math.max(0, e.touches[0]!.clientY - startY.current))}
          onTouchEnd={() => {
            if (drag > 100) setMedia(null);
            setDrag(0);
            startY.current = null;
          }}
          className="flex h-dvh w-screen max-w-none touch-none items-center justify-center border-0 bg-black p-4 sm:max-w-none sm:rounded-none [&>button]:top-[calc(env(safe-area-inset-top)+0.75rem)] [&>button]:z-10 [&>button]:rounded-full [&>button]:bg-white/20 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100"
        >
          <DialogTitle className="sr-only">ดูสื่อเต็มจอ</DialogTitle>
          <DialogDescription className="sr-only">กด Esc หรือปัดลงเพื่อปิด</DialogDescription>
          <div className="flex size-full items-center justify-center" style={{ translate: `0 ${drag}px`, opacity: 1 - Math.min(drag, 300) / 400 }}>
            {media?.video ? (
              <video src={media.src} controls autoPlay playsInline className="max-h-full max-w-full" />
            ) : (
              media && <img src={media.src} alt="" className="max-h-full max-w-full object-contain" />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
