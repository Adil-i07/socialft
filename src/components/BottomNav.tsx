import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";

import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";
import { BookOpen, Clapperboard, FolderKanban, Home, Megaphone, Plus, Settings, Sparkles, SquarePen, UserRoundCheck, Users, X } from "lucide-react";

/** แถบนำทางด้านล่างสำหรับมือถือ: 🏡 ฟีด | 📚 สารานุกรม | ➕ | 🤝 เพื่อน */
export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [plusOpen, setPlusOpen] = useState(false);

  const item = (to: string, Icon: typeof Home, label: string, exact = false) => {
    const active = exact ? pathname === to : pathname.startsWith(to);
    return (
      <Link
        to={to}
        onClick={() => setPlusOpen(false)}
        className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.65rem] ${
          active ? "text-primary-deep font-semibold" : "text-muted-foreground"
        }`}
      >
        <Icon className={`size-5 transition-transform duration-200 ${active ? "scale-110" : ""}`} aria-hidden />
        <span className="sr-only">{label}</span>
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

      <nav className="fixed bottom-4 left-4 right-4 z-50 h-16 rounded-[2rem] border border-white/60 bg-card/70 px-2 shadow-lg backdrop-blur-2xl md:hidden">
        {plusOpen && (
          <div className="absolute bottom-full left-1/2 mb-3 w-44 -translate-x-1/2 space-y-1 rounded-3xl border border-white/60 bg-white/85 p-2 shadow-xl backdrop-blur-xl animate-scale-in origin-bottom">
            <ComposerDialog
              trigger={
                <button
                  type="button"
                  className="block w-full rounded-2xl px-3 py-2 text-left text-sm hover:bg-secondary/80"
                >
                  <SquarePen className="mr-2 inline size-4" /> สร้างโพสต์
                </button>
              }
            />
            <ReelUploader
              trigger={
                <button
                  type="button"
                  className="block w-full rounded-2xl px-3 py-2 text-left text-sm hover:bg-secondary/80"
                >
                  <Clapperboard className="mr-2 inline size-4" /> อัปโหลดรีล
                </button>
              }
            />
            <Link
              to="/groups"
              onClick={() => setPlusOpen(false)}
              className="block rounded-2xl px-3 py-2 text-sm hover:bg-secondary/80"
            >
              <Users className="mr-2 inline size-4" /> กลุ่ม
            </Link>
            <Link
              to="/pages"
              onClick={() => setPlusOpen(false)}
              className="block rounded-2xl px-3 py-2 text-sm hover:bg-secondary/80"
            >
              <Megaphone className="mr-2 inline size-4" /> เพจ
            </Link>
            <Link
              to="/my-communities"
              onClick={() => setPlusOpen(false)}
              className="block rounded-2xl px-3 py-2 text-sm hover:bg-secondary/80"
            >
              <FolderKanban className="mr-2 inline size-4" /> ชุมชนของฉัน
            </Link>
            <Link
              to="/reels"
              onClick={() => setPlusOpen(false)}
              className="block rounded-2xl px-3 py-2 text-sm hover:bg-secondary/80"
            >
              <Clapperboard className="mr-2 inline size-4" /> รีลสั้น
            </Link>
            <Link
              to="/ai"
              onClick={() => setPlusOpen(false)}
              className="block rounded-2xl px-3 py-2 text-sm hover:bg-secondary/80"
            >
              <Sparkles className="mr-2 inline size-4" /> ผู้ช่วย AI
            </Link>
          </div>
        )}

        <div className="mx-auto flex h-full max-w-md items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-1">
          {item("/", Home, "ฟีด", true)}
          {item("/encyclopedia", BookOpen, "สารานุกรม")}
          <button
            type="button"
            aria-label="เมนูเพิ่มเติม"
            aria-expanded={plusOpen}
            onClick={() => setPlusOpen((v) => !v)}
            className="-mt-7 mx-1 flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl text-primary-foreground shadow-xl border-4 border-background transition-transform active:scale-95"
          >
            {plusOpen ? <X className="size-6" /> : <Plus className="size-6" />}
          </button>
          {item("/friends", UserRoundCheck, "ติดตาม")}
          {item("/settings", Settings, "ตั้งค่า")}
        </div>
      </nav>
      <div className="h-24 md:hidden" />
    </>
  );
}
