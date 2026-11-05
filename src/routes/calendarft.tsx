import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { handleCalendarNotes, type NotesRequest } from "@/lib/calendarft-notes";

export const Route = createFileRoute("/calendarft")({
  head: () => ({
    meta: [
      { title: "ปฏิทินศักราชฝาแตก (ฝ.ต.)" },
      {
        name: "description",
        content: "ปฏิทิน ฝ.ต. พร้อมข้างขึ้น/ข้างแรม วันสำคัญ และบันทึกคำคม เพลง ลิงก์ คำประพันธ์รายวัน",
      },
      { property: "og:title", content: "ปฏิทินศักราชฝาแตก (ฝ.ต.)" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: CalendarFtPage,
});

/**
 * ตัวปฏิทินเป็นไฟล์ /calendarft.html (public/) ที่ฝังด้วย iframe เพื่อไม่ให้ CSS/สคริปต์ของมันชนกับแอป
 * - ข้อมูลบันทึกอยู่ที่ตาราง Supabase `calendarft_notes`: iframe ส่งคำขอมาทาง postMessage
 *   แล้วฝั่งนี้ใช้ supabase client (session ล็อกอินเดียวกับแอป) อ่าน/เขียนให้
 * - #hash ในปฏิทิน (เช่น #/day/40/5) จะถูกสะท้อนมาที่ URL ของหน้านี้ด้วย
 */
function CalendarFtPage() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  // อ่าน #hash จาก URL ตอนเปิดหน้า (ลิงก์ที่แชร์มา) แล้วส่งต่อให้ iframe
  useEffect(() => {
    setSrc(`/calendarft.html${window.location.hash}`);
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const frame = frameRef.current?.contentWindow;
      if (!frame || e.source !== frame || e.origin !== window.location.origin) return;
      const d = e.data as { ft?: string; rid?: number; op?: string; hash?: string; title?: string } | null;
      if (!d || typeof d !== "object") return;

      if (d.ft === "hash" && typeof d.hash === "string" && /^(#[\w/-]*)?$/.test(d.hash)) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${d.hash}`);
      } else if (d.ft === "title" && typeof d.title === "string") {
        document.title = d.title;
      } else if (d.ft === "req" && typeof d.rid === "number") {
        const rid = d.rid;
        void handleCalendarNotes(d as unknown as NotesRequest).then((res) => {
          frame.postMessage({ ...res, ft: "res", rid }, window.location.origin);
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <AppShell>
      {src && (
        <iframe
          ref={frameRef}
          src={src}
          title="ปฏิทินศักราชฝาแตก (ฝ.ต.)"
          className="h-[calc(100dvh-8rem)] min-h-[480px] w-full rounded-xl border border-border bg-background shadow-[var(--shadow-card)]"
        />
      )}
    </AppShell>
  );
}
