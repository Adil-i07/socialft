import { useState } from "react";
import { Clapperboard, Plus, SquarePen, X } from "lucide-react";

import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";

/** ปุ่มโพสต์ลอยมุมขวาล่าง (มือถือ) กดแล้วเลือก "สร้างโพสต์" หรือ "อัปโหลดรีล" */
export function FloatingPostButton() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      {open && (
        <button
          type="button"
          aria-label="ปิดเมนู"
          className="fixed inset-0 z-40 bg-foreground/20"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="fixed bottom-5 right-4 md:bottom-8 md:right-8 z-50 flex flex-col items-end gap-2 pb-[env(safe-area-inset-bottom)]">
        {open && (
          <div className="w-44 space-y-1 rounded-3xl border border-white/60 bg-white/85 p-2 shadow-xl backdrop-blur-xl animate-scale-in origin-bottom-right">
            <ComposerDialog
              trigger={
                <button
                  type="button"
                  className="block w-full rounded-2xl px-3 py-2 text-left text-sm hover:bg-secondary/80"
                >
                  <SquarePen className="mr-2 inline size-4" aria-hidden /> สร้างโพสต์
                </button>
              }
            />
            <ReelUploader
              trigger={
                <button
                  type="button"
                  className="block w-full rounded-2xl px-3 py-2 text-left text-sm hover:bg-secondary/80"
                >
                  <Clapperboard className="mr-2 inline size-4" aria-hidden /> อัปโหลดรีล
                </button>
              }
            />
          </div>
        )}
        <button
          type="button"
          aria-label={open ? "ปิดเมนูสร้าง" : "สร้างโพสต์หรืออัปโหลดรีล"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform active:scale-95"
        >
          {open ? <X className="size-6" aria-hidden /> : <Plus className="size-6" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
