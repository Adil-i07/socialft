import { useState } from "react";
import { Clapperboard, Pencil, X } from "lucide-react";

import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";

/** ปุ่มโพสต์เดียว มุมขวาล่าง — กดแล้วเลือกสร้างโพสต์ หรืออัปโหลดรีล */
export function PostFab() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
      {open && (
        <button
          type="button"
          aria-label="ปิดเมนูสร้าง"
          className="fixed inset-0 z-[-1] cursor-default bg-foreground/10"
          onClick={() => setOpen(false)}
        />
      )}

      {open && (
        <div className="flex flex-col items-end gap-2 animate-slide-up">
          <ComposerDialog
            trigger={
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="press flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium shadow-[var(--shadow-card)] hover:bg-secondary"
              >
                <Pencil className="size-4" aria-hidden />
                สร้างโพสต์
              </button>
            }
          />
          <ReelUploader
            trigger={
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="press flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium shadow-[var(--shadow-card)] hover:bg-secondary"
              >
                <Clapperboard className="size-4" aria-hidden />
                อัปโหลดรีล
              </button>
            }
          />
        </div>
      )}

      <button
        type="button"
        aria-label={open ? "ปิดเมนูสร้าง" : "สร้างโพสต์หรือรีล"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="press grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-card)] transition-transform active:scale-90"
      >
        {open ? <X className="size-6" aria-hidden /> : <Pencil className="size-6" aria-hidden />}
      </button>
    </div>
  );
}
