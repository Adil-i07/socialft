import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

/**
 * ปุ่มเขียนโพสต์: กดแล้วเปิดหน้าใหม่ /create/post (ไม่ใช่กล่องโต้ตอบ/Bottom Sheet)
 * ฟอร์มจริงอยู่ที่ routes/create.post.tsx ซึ่งใช้ <Composer /> ตัวเดิม
 * ชื่อและ props เดิม (trigger) คงไว้ จุดที่เรียกใช้เดิมจึงไม่ต้องแก้
 */
export function ComposerDialog({ trigger }: { trigger?: ReactNode }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  if (!profile) return null;

  return (
    <span role="presentation" className="contents" onClick={() => void navigate({ to: "/create/post" })}>
      {trigger ?? (
        <Button className="press w-full justify-start gap-2 rounded-xl py-6 text-base shadow-[var(--shadow-card)]">
          <Pencil className="size-4" /> วันนี้อยากเล่าอะไร?
        </Button>
      )}
    </span>
  );
}

/** ปุ่มลอยสำหรับมือถือ */
export function ComposerFab() {
  return (
    <div className="fixed bottom-20 right-4 z-40 md:hidden animate-scale-in">
      <ComposerDialog
        trigger={
          <Button
            aria-label="สร้างโพสต์"
            title="สร้างโพสต์"
            className="press size-14 rounded-full p-0 shadow-[var(--shadow-card)]"
          >
            <Pencil className="size-5" />
          </Button>
        }
      />
    </div>
  );
}
