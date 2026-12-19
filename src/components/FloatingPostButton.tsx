import { useState } from "react";
import { Clapperboard, Plus, SquarePen, X } from "lucide-react";

import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";
import { ShortcutTooltip } from "@/components/ShortcutTooltip";

/** ปุ่มโพสต์ลอยมุมขวาล่าง กดแล้วเลือก "สร้างโพสต์" หรือ "อัปโหลดรีล" (รีลเปิดเป็นหน้าใหม่) */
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
      {/* มือถือเว้นพื้นที่ให้แถบนำทางล่าง (bottom-24) */}
      <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2 pb-[env(safe-area-inset-bottom)] md:bottom-8 md:right-8">
        {open && (
          <div className="w-44 space-y-0.5 rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)] animate-scale-in origin-bottom-right">
            <ComposerDialog
              trigger={
                <ShortcutTooltip label="สร้างโพสต์" shortcut="createPost" side="left">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary"
                  >
                    <SquarePen className="mr-2 inline size-4" aria-hidden /> สร้างโพสต์
                  </button>
                </ShortcutTooltip>
              }
            />
            <ReelUploader
              trigger={
                <ShortcutTooltip label="อัปโหลดรีล" shortcut="uploadReel" side="left">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary"
                  >
                    <Clapperboard className="mr-2 inline size-4" aria-hidden /> อัปโหลดรีล
                  </button>
                </ShortcutTooltip>
              }
            />
          </div>
        )}
        <button
          type="button"
          aria-label={open ? "ปิดเมนูสร้าง" : "สร้างโพสต์หรืออัปโหลดรีล"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-lift)] transition-transform active:scale-95"
        >
          {open ? <X className="size-6" aria-hidden /> : <Plus className="size-6" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
