import { supabase } from "@/integrations/supabase/client";
import type { NotificationRow } from "@/lib/queries";

/** หาหน้าปลายทางของการแจ้งเตือน แล้วทำเครื่องหมายว่าอ่านแล้ว */
export async function openNotification(n: NotificationRow): Promise<string> {
  if (!n.is_read) await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
  if (n.type.includes("message")) return "/messages";
  if (n.post_id) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from("posts").select("kind,slug").eq("id", n.post_id).maybeSingle();
    if (data?.kind === "encyclopedia" && data.slug) return `/encyclopedia/${encodeURIComponent(data.slug)}`;
    if (data?.kind === "reel") return `/reels?r=${n.post_id}`;
    return `/post/${n.post_id}`;
  }
  return n.actor ? `/profile/${encodeURIComponent(n.actor.username)}` : "/notifications";
}
