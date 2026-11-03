import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type PushPermission =
  | "granted"
  | "denied"
  | "default"
  | "unsupported"
  | "iframe";

/**
 * การแจ้งเตือนจริงของเบราว์เซอร์ (Web Notifications API)
 * เมื่อผู้ใช้อนุญาตแล้ว จะเด้งป๊อปอัปทันทีที่มีการแจ้งเตือนใหม่แบบเรียลไทม์
 * คลิกที่ป๊อปอัปเพื่อเปิดหน้าการแจ้งเตือนของแอป
 */
export function useBrowserNotifications(userId: string | null | undefined) {
  const [permission, setPermission] = useState<PushPermission>("default");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission as PushPermission);
  }, []);

  const enable = useCallback(async (): Promise<PushPermission> => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
      return "unsupported";
    }
    // ตัวอย่างหน้าเว็บใน Lovable รันใน iframe — เบราว์เซอร์จะไม่ขออนุญาตให้
    if (window.top !== window.self) {
      setPermission("iframe");
      return "iframe";
    }
    try {
      const p = await Notification.requestPermission();
      setPermission(p as PushPermission);
      return p as PushPermission;
    } catch {
      setPermission("iframe");
      return "iframe";
    }
  }, []);

  useEffect(() => {
    if (!userId || permission !== "granted") return;

    const channel = supabase
      .channel(`fatak-push-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as { id?: string; message?: string };
          try {
            const options: NotificationOptions = {
              body: row.message ?? "มีการแจ้งเตือนใหม่",
              icon: "/favicon.png",
            };
            if (row.id) options.tag = row.id;
            const n = new Notification("Fā Taek Social", options);
            n.onclick = () => {
              window.focus();
              n.close();
              window.location.href = "/notifications";
            };
          } catch {
            // บางเบราว์เซอร์บล็อก constructor — ไม่ต้องทำอะไร
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, permission]);

  return { permission, enable };
}
