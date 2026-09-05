import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";

import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";

/** แถบนำทางด้านล่างสำหรับมือถือ: 🏡 ฟีด | 📚 สารานุกรม | ➕ | 🤝 เพื่อน */
export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [plusOpen, setPlusOpen] = useState(false);

  const item = (to: string, emoji: string, label: string, exact = false) => {
    const active = exact ? pathname === to : pathname.startsWith(to);
    return (
      <Link
        to={to}
        onClick={() => setPlusOpen(false)}
        className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.65rem] ${
          active ? "text-primary-deep font-semibold" : "text-muted-foreground"
        }`}
      >
        <span
          className={`text-xl transition-transform duration-200 ${active ? "scale-110" : ""}`}
          aria-hidden
        >
          {emoji}
        </span>
        {label}
        <span
          className={`absolute bottom-1 h-1.5 rounded-full bg-primary transition-all duration-300 ${
            active ? "w-1.5 opacity-100" : "w-0 opacity-0"
          }`}
        />
      </Link>
    );
  };

  return (
    <>
      {plusOpen && (
        <button
          type="button"
          aria-label="ปิดเมนู"
          className="fixed inset-0 z-40 bg-foreground/20 md:hidden"
          onClick={() => setPlusOpen(false)}
        />
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur md:hidden">
        {plusOpen && (
          <div className="absolute bottom-full left-1/2 mb-3 w-44 -translate-x-1/2 space-y-1 rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-card)] animate-scale-in origin-bottom">
            <ComposerDialog
              trigger={
                <button
                  type="button"
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  ✏️ สร้างโพสต์
                </button>
              }
            />
            <ReelUploader
              trigger={
                <button
                  type="button"
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  🎬 อัปโหลดรีล
                </button>
              }
            />
            <Link
              to="/groups"
              onClick={() => setPlusOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
            >
              👥 กลุ่ม
            </Link>
            <Link
              to="/pages"
              onClick={() => setPlusOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
            >
              📣 เพจ
            </Link>
            <Link
              to="/my-communities"
              onClick={() => setPlusOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
            >
              🗂️ กลุ่ม/เพจของฉัน
            </Link>
            <Link
              to="/reels"
              onClick={() => setPlusOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
            >
              🎬 รีลสั้น
            </Link>
          </div>
        )}

        <div className="mx-auto flex max-w-md items-center gap-1 px-2 pb-[env(safe-area-inset-bottom)] pt-1">
          {item("/", "🏡", "ฟีด", true)}
          {item("/encyclopedia", "📚", "สารานุกรม")}
          <button
            type="button"
            aria-label="เมนูเพิ่มเติม"
            aria-expanded={plusOpen}
            onClick={() => setPlusOpen((v) => !v)}
            className="mx-1 flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-2xl text-primary-foreground shadow-[var(--shadow-card)] transition-transform active:scale-95"
          >
            {plusOpen ? "✖️" : "➕"}
          </button>
          {item("/friends", "🤝", "เพื่อน")}
          {item("/settings", "⚙️", "ตั้งค่า")}
        </div>
      </nav>
      <div className="h-16 md:hidden" />
    </>
  );
}
