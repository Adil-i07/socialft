import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeftRight, ChevronRight, Loader2, UserPlus, X } from "lucide-react";

import { UserAvatar } from "@/components/UserAvatar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/hooks/useAuth";
import {
  forgetAccount,
  leaveCurrentSession,
  setLoginHint,
  switchToAccount,
  useSavedAccounts,
  type SavedAccount,
} from "@/lib/accounts";

/** รายการ "สลับบัญชี" + "เพิ่มบัญชีอื่น" ในเมนูบัญชี (ใช้ร่วมกันทั้งเดสก์ท็อปและมือถือ) */
export function AccountSwitcher({ onDone }: { onDone?: () => void }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const accounts = useSavedAccounts();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!profile) return null;
  const others = accounts.filter((a) => a.id !== profile.id);

  const goLogin = async (hint?: SavedAccount) => {
    await leaveCurrentSession();
    if (hint) setLoginHint({ email: hint.email, username: hint.username });
    onDone?.();
    void navigate({ to: "/auth" });
  };

  const switchTo = async (a: SavedAccount) => {
    setBusyId(a.id);
    const result = await switchToAccount(a.id);
    setBusyId(null);
    if (result === "ok") {
      void qc.resetQueries(); // ล้างข้อมูลของบัญชีเดิมแล้วโหลดใหม่
      toast.success(`สลับเป็น @${a.username ?? "ผู้ใช้"} แล้ว`);
      onDone?.();
      void navigate({ to: "/" });
      return;
    }
    toast.error("เซสชันของบัญชีนี้หมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง");
    await goLogin(a);
  };

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="press flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-secondary"
      >
        <ArrowLeftRight className="size-4" aria-hidden />
        <span className="flex-1 text-left">สลับบัญชี</span>
        {others.length > 0 && (
          <span className="rounded-full bg-secondary px-1.5 text-xs text-secondary-foreground">{others.length}</span>
        )}
        <ChevronRight
          className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div className="ml-5 mt-1 space-y-0.5 border-l border-border pl-2 animate-scale-in">
          {others.map((a) => (
            <div key={a.id} className="flex items-center gap-1">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void switchTo(a)}
                className="press flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary disabled:opacity-60"
              >
                <UserAvatar value={a.avatarUrl} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 font-semibold">
                    <span className="truncate">{a.displayName || a.username || a.email || "บัญชี"}</span>
                    <VerifiedBadge username={a.username} />
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {a.refreshToken ? `@${a.username ?? "—"}` : "ต้องเข้าสู่ระบบใหม่"}
                  </span>
                </span>
                {busyId === a.id && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />}
              </button>
              <button
                type="button"
                aria-label="ลืมบัญชีนี้ออกจากเครื่อง"
                title="ลืมบัญชีนี้ออกจากเครื่อง"
                onClick={() => forgetAccount(a.id)}
                className="press grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => void goLogin()}
            className="press flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary"
          >
            <span className="grid size-7 place-items-center rounded-full bg-secondary">
              <UserPlus className="size-4" aria-hidden />
            </span>
            เพิ่มบัญชีอื่น
          </button>
        </div>
      )}
    </div>
  );
}
