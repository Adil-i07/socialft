import { useState, type ReactNode, type SyntheticEvent } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** รูปข้างในแสดงเป็นรูปเล็ก เอียง มุมโค้ง · กดหรือ Enter เพื่อดูเต็มจอ */
export function ImageZoom({ children }: { children: ReactNode }) {
  const [src, setSrc] = useState<string | null>(null);
  const open = (e: SyntheticEvent) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    e.preventDefault(); // รูปที่อยู่ในลิงก์: ขยายแทนการเปิดลิงก์
    setSrc(e.target.currentSrc || e.target.src);
  };

  return (
    <>
      <div
        onClick={open}
        onKeyDown={(e) => e.key === "Enter" && open(e)}
        onLoadCapture={(e) => {
          if (e.target instanceof HTMLImageElement) e.target.tabIndex = 0;
        }}
        className="[&_img]:!m-2 [&_img]:!inline-block [&_img]:!size-28 [&_img]:-rotate-3 [&_img]:cursor-zoom-in [&_img]:rounded-2xl [&_img]:border-4 [&_img]:border-card [&_img]:object-cover [&_img]:shadow-md [&_img:nth-of-type(even)]:rotate-3"
      >
        {children}
      </div>
      <Dialog open={!!src} onOpenChange={(o) => !o && setSrc(null)}>
        <DialogContent className="flex h-dvh w-screen max-w-none items-center justify-center border-0 bg-black/95 p-4 sm:max-w-none sm:rounded-none [&>button]:text-white">
          <DialogTitle className="sr-only">ดูรูปเต็มจอ</DialogTitle>
          <DialogDescription className="sr-only">กด Esc เพื่อปิด</DialogDescription>
          {src && <img src={src} alt="" className="max-h-full max-w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
