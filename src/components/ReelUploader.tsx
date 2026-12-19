import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Clapperboard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

/**
 * ปุ่มอัปโหลดรีล: กดแล้วเปิดหน้าใหม่ /create/reel (ไม่ใช่กล่องโต้ตอบ)
 * ฟอร์มจริงอยู่ที่ routes/create.reel.tsx
 */
export function ReelUploader({ trigger }: { trigger?: ReactNode }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  if (!profile) return null;

  return (
    <span role="presentation" className="contents" onClick={() => void navigate({ to: "/create/reel" })}>
      {trigger ?? (
        <Button
          variant="secondary"
          className="press w-full justify-start gap-2 rounded-xl py-6 text-base shadow-[var(--shadow-card)]"
        >
          <Clapperboard className="size-4" /> อัปโหลดรีล
        </Button>
      )}
    </span>
  );
}

/** ปุ่มลอยอัปโหลดรีลสำหรับมือถือ */
export function ReelFab() {
  return (
    <div className="fixed bottom-36 right-4 z-40 md:hidden animate-scale-in">
      <ReelUploader
        trigger={
          <Button
            aria-label="อัปโหลดรีล"
            title="อัปโหลดรีล"
            variant="secondary"
            className="press size-14 rounded-full p-0 shadow-[var(--shadow-card)]"
          >
            <Clapperboard className="size-5" />
          </Button>
        }
      />
    </div>
  );
}
