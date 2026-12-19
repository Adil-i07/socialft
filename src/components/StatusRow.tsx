import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ChevronRight } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { STATUSES, getStatus, type UserStatus } from "@/lib/status";

/** แถวเปลี่ยนสถานะ (Available / ไม่อยู่ / ไม่ว่าง) กดเพื่อกางตัวเลือก ใช้ในเมนูผู้ใช้และลิ้นชักเมนู */
export function StatusRow({ className = "" }: { className?: string }) {
  const { profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState<string | null>(null);

  if (!profile) return null;
  const current = getStatus(local ?? profile.status);

  const choose = async (value: UserStatus) => {
    const prev = local;
    setLocal(value);
    setOpen(false);
    const { error } = await supabase.from("profiles").update({ status: value }).eq("id", profile.id);
    if (error) {
      setLocal(prev);
      toast.error("เปลี่ยนสถานะไม่สำเร็จ");
      return;
    }
    toast.success(`ตั้งสถานะเป็น “${getStatus(value).label}” แล้ว`);
    await refreshProfile();
    void qc.invalidateQueries({ queryKey: ["profile"] });
    void qc.invalidateQueries({ queryKey: ["posts"] });
  };

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="press flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-secondary"
      >
        <span className={`size-2.5 rounded-full ${current.dot}`} aria-hidden />
        <span className="flex-1 text-left">{current.label}</span>
        <ChevronRight className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
      </button>
      {open && (
        <div role="radiogroup" aria-label="สถานะ" className="ml-5 mt-1 space-y-0.5 border-l border-border pl-2 animate-scale-in">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={s.value === current.value}
              onClick={() => void choose(s.value)}
              className="press flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <span className={`size-2.5 rounded-full ${s.dot}`} aria-hidden />
              <span className="flex-1 text-left">{s.label}</span>
              {s.value === current.value && <Check className="size-4" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
