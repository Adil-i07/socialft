import { ListSkeleton } from "@/components/skeletons";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, KeyRound, Sprout, ThumbsUp, MessageCircle, Megaphone, Clock, Bookmark, UserPlus } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { openNotification } from "@/lib/notificationLink";
import { fetchNotifications } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTimeFT } from "@/lib/ft-date";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "การแจ้งเตือน — Fā Taek Social" },
      {
        name: "description",
        content: "ดูการแจ้งเตือนแบบเรียลไทม์เมื่อมีคนถูกใจหรือแสดงความคิดเห็นในโพสต์ของคุณ",
      },
      { property: "og:title", content: "การแจ้งเตือน — Fā Taek Social" },
      { property: "og:description", content: "การแจ้งเตือนไลก์และคอมเมนต์แบบเรียลไทม์" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { session, loading: authLoading } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
    enabled: !!session,
  });

  const markAll = async () => {
    const ids = items.filter((n) => !n.is_read).map((n) => n.id);
    if (!ids.length) return;
    await supabase.from("notifications").update({ is_read: true }).in("id", ids);
    void qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
            <Bell className="size-7" aria-hidden />
            การแจ้งเตือน
          </h1>
          <Button className="ml-auto gap-1.5" variant="secondary" size="sm" onClick={() => void markAll()}>
            <CheckCircle2 className="size-4" aria-hidden />
            อ่านทั้งหมด
          </Button>
        </div>

        {(authLoading || isLoading) && <ListSkeleton count={6} />}

        {!authLoading && !session && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <KeyRound className="size-6" aria-hidden />
            เข้าสู่ระบบเพื่อดูการแจ้งเตือนของคุณ
          </div>
        )}

        {session && !isLoading && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Sprout className="size-6" aria-hidden />
            ยังไม่มีการแจ้งเตือน
          </div>
        )}

        <div className="space-y-2">
          {items.map((n) => {
            const Icon =
              n.type === "like"
                ? ThumbsUp
                : ["comment", "reply", "message"].includes(n.type)
                  ? MessageCircle
                  : n.type === "save"
                    ? Bookmark
                    : ["follow", "group_join"].includes(n.type)
                      ? UserPlus
                      : Megaphone;
            return (
              <button
                type="button"
                onClick={() => void openNotification(n).then((href) => {
                  void qc.invalidateQueries({ queryKey: ["notifications"] });
                  router.history.push(href);
                })}
                key={n.id}
                className={`press block w-full text-left hover:bg-accent rounded-2xl border border-border p-4 shadow-[var(--shadow-card)] card-motion ${
                  n.is_read ? "bg-card" : "bg-secondary"
                }`}
              >
                <Icon className="mr-2 inline size-4" aria-hidden />
                {n.message}
                <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden />
                  {formatDateTimeFT(n.created_at)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
