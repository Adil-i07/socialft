import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { showBrowserNotification } from "@/lib/browserNotify";

/** ฟังการเปลี่ยนแปลงแบบเรียลไทม์ของ likes / comments / notifications */
export function useRealtime(userId: string | null | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`fatak-realtime-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, () => {
        void qc.invalidateQueries({ queryKey: ["posts"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, () => {
        void qc.invalidateQueries({ queryKey: ["posts"] });
        void qc.invalidateQueries({ queryKey: ["comments"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => {
        void qc.invalidateQueries({ queryKey: ["posts"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "follows" }, () => {
        void qc.invalidateQueries({ queryKey: ["posts"] });
        void qc.invalidateQueries({ queryKey: ["follows"] });
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`fatak-notif-${userId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          void qc.invalidateQueries({ queryKey: ["notifications"] });
          if (payload.eventType === "INSERT") {
            const row = payload.new as { id?: string; message?: string };
            if (row.message) void showBrowserNotification(row.message, row.id);
          }
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);
}
