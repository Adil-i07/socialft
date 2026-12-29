import { FormSkeleton } from "@/components/skeletons";
import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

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
      <FormSkeleton />
    </AppShell>
  );
}
