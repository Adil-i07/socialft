import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";

/** ลิงก์เก่า /profile/edit -> โหมดแก้ไขในหน้าโปรไฟล์ */
export const Route = createFileRoute("/profile/edit")({ component: EditRedirect });

function EditRedirect() {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (profile) void navigate({ to: "/profile/$username", params: { username: profile.username }, search: { edit: true }, replace: true });
    else void navigate({ to: "/auth", replace: true });
  }, [profile, loading]);
  return (
    <AppShell>
      <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="กำลังโหลด" />
    </AppShell>
  );
}
