import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import {
  browserNotifyAsked,
  browserNotifySupported,
  enableBrowserNotify,
  showBrowserNotification,
} from "@/lib/browserNotify";

/** ครั้งแรกหลังเข้าสู่ระบบบนเครื่องนี้ ต้องเปิดการแจ้งเตือนก่อนใช้งานต่อ */
export function NotificationPrompt() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<"denied" | "default" | null>(null);

  useEffect(() => {
    // ใน iframe (หน้าตัวอย่าง) เบราว์เซอร์ไม่ยอมให้ขอสิทธิ์ จึงไม่บังคับ
    if (!profile || !browserNotifySupported() || window.top !== window.self) return;
    if (!browserNotifyAsked()) setOpen(true);
  }, [profile]);

  const enable = async () => {
    const permission = await enableBrowserNotify();
    if (permission === "granted") {
      setOpen(false);
      await showBrowserNotification("เปิดการแจ้งเตือนสำเร็จแล้ว");
    } else setResult(permission === "denied" ? "denied" : "default");
  };

  const block = (e: Event) => e.preventDefault();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        onEscapeKeyDown={block}
        onInteractOutside={block}
        className="rounded-3xl [&>button]:hidden"
      >
        <DialogTitle>เปิดการแจ้งเตือน</DialogTitle>
        <DialogDescription>
          {result === "denied"
            ? "เบราว์เซอร์บล็อกการแจ้งเตือนไว้ กดไอคอนแม่กุญแจข้างที่อยู่เว็บ แล้วอนุญาตการแจ้งเตือน จากนั้นเปิดได้ที่หน้าตั้งค่า"
            : "กดปุ่มด้านล่าง แล้วเลือก “อนุญาต” เพื่อรู้ทันทีเมื่อมีคนถูกใจ คอมเมนต์ ติดตาม หรือส่งข้อความถึงคุณ"}
        </DialogDescription>
        <div className="flex justify-end gap-2">
          {/* ทางออกเมื่อเบราว์เซอร์ไม่ให้สิทธิ์ เพื่อไม่ให้ผู้ใช้ติดอยู่หน้านี้ */}
          {result && (
            <Button variant="secondary" onClick={() => setOpen(false)}>
              ปิด
            </Button>
          )}
          {result !== "denied" && <Button onClick={() => void enable()}>เปิดการแจ้งเตือน</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
