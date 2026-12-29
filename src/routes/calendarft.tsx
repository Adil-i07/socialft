import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";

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
 * ครอบด้วย AppShell: แถบหลัก ปุ่ม + ค้นหา และแจ้งเตือนยังอยู่ ปุ่มค้นหาจะค้นเฉพาะในปฏิทิน
 * ตัวปฏิทินเป็นไฟล์ /calendarft.html (public/) ที่ฝังด้วย iframe
 * เพื่อไม่ให้ CSS/สคริปต์ของมันชนกับแอป ปุ่ม < ย้อนกลับอยู่ในแถบล่างของปฏิทินเอง
 * - iframe ส่งข้อความมาทาง postMessage: "back" (กดย้อนกลับ) · "hash" · "title" · "req" (อ่าน/เขียนบันทึก)
 * - ข้อมูลบันทึกอยู่ที่ตาราง Supabase `calendarft_notes` ฝั่งนี้อ่าน/เขียนให้ด้วย session เดียวกับแอป
 * - #hash ในปฏิทิน (เช่น #/day/40/5) จะถูกสะท้อนมาที่ URL ของหน้านี้ด้วย
 */
function CalendarFtPage() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const router = useRouter();
  const navigate = useNavigate();
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // อ่าน #hash จาก URL ตอนเปิดหน้า (ลิงก์ที่แชร์มา) แล้วส่งต่อให้ iframe
  useEffect(() => {
    setSrc(`/calendarft.html${window.location.hash}`);
  }, []);

  useEffect(() => {
    // ย้อนกลับหน้าก่อนหน้า ถ้าเปิดลิงก์ตรงมาแล้วไม่มีประวัติ ให้ไปหน้าฟีดหลัก
    // (การเปลี่ยน #hash ในปฏิทินใช้ replaceState จึงไม่เพิ่มประวัติ กดครั้งเดียวก็ออกได้)
    const goBack = () => {
      if (window.history.length > 1) router.history.back();
      else void navigate({ to: "/" });
    };

    const onMessage = (e: MessageEvent) => {
      const frame = frameRef.current?.contentWindow;
      if (!frame || e.source !== frame || e.origin !== window.location.origin) return;
      const d = e.data as { ft?: string; rid?: number; op?: string; hash?: string; title?: string } | null;
      if (!d || typeof d !== "object") return;

      if (d.ft === "back") {
        goBack();
      } else if (d.ft === "hash" && typeof d.hash === "string" && /^(#[\w/-]*)?$/.test(d.hash)) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${d.hash}`);
      } else if (d.ft === "title" && typeof d.title === "string") {
        document.title = d.title;
      } else if (d.ft === "req" && typeof d.rid === "number") {
        const rid = d.rid;
        // ตอบกลับเสมอ แม้ฝั่งฐานข้อมูลจะ error — ไม่งั้นปฏิทินจะรอจนครบ 20 วินาทีแล้วขึ้นว่า "โหลดไม่ได้"
        handleCalendarNotes(d as unknown as NotesRequest)
          .catch((err: unknown) => ({
            ok: false,
            error: err instanceof Error ? err.message : "unknown_error",
          }))
          .then((res) => {
            frame.postMessage({ ...res, ft: "res", rid }, window.location.origin);
          });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router, navigate]);

  // ปุ่มค้นหาของแถบบน -> เปิดช่องค้นหาของปฏิทิน (เรียกตรงในจังหวะกด คีย์บอร์ดมือถือจึงมีโอกาสเด้ง)
  const searchCalendar = () => {
    const frame = frameRef.current?.contentWindow as (Window & { ftOpenSearch?: () => void }) | null | undefined;
    frame?.focus();
    frame?.ftOpenSearch?.();
  };

  return (
    <AppShell immersive fullBleed onSearch={searchCalendar}>
      {/* ดึงขึ้นไปใต้แถบบน (สูง 3.5rem) ให้ปฏิทินเต็มจอ แถบหลักลอยอยู่ข้างบน */}
      <div className="relative -mt-14 h-dvh">
        {!ready && <Skeleton className="absolute inset-0 rounded-none" />}
        {src && (
          <iframe
            ref={frameRef}
            onLoad={() => setReady(true)}
            src={src}
            title="ปฏิทินศักราชฝาแตก (ฝ.ต.)"
            className={`relative block h-full w-full border-0 ${ready ? "bg-background" : "opacity-0"}`}
          />
        )}
      </div>
    </AppShell>
  );
}
