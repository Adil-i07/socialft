import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, ChevronRight, Eye, KeyRound, Lock, LogOut, Mail, MessageCircle, Settings, UserPen } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { RouteErrorState } from "@/components/RouteErrorState";
import { MOBILE_CLEARANCE, SettingsSkeleton } from "@/components/skeletons";
import { useAuth } from "@/hooks/useAuth";
import {
  browserNotifyEnabled,
  browserNotifySupported,
  disableBrowserNotify,
  enableBrowserNotify,
  showBrowserNotification,
} from "@/lib/browserNotify";
import { FtIdLookup } from "@/components/FtIdLookup";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "ตั้งค่าบัญชี — Fā Taek Social" },
      {
        name: "description",
        content: "จัดการชื่อแสดงผล ชื่อผู้ใช้ ประวัติส่วนตัว และความเป็นส่วนตัวของบัญชี Fā Taek Social",
      },
      { property: "og:title", content: "ตั้งค่าบัญชี — Fā Taek Social" },
      { property: "og:description", content: "ปรับแต่งบัญชีและความเป็นส่วนตัวของคุณ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { profile, session, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [notifOn, setNotifOn] = useState(false);
  const notifSupported = browserNotifySupported();

  useEffect(() => {
    setNotifOn(browserNotifyEnabled());
  }, []);
  

  // รอ auth/โปรไฟล์: ยังไม่มี session รอสั้น ๆ, มี session แล้วรอโปรไฟล์นานขึ้น
  const hasSession = !!session;
  const [expiredFor, setExpiredFor] = useState<boolean | null>(null);
  useEffect(() => {
    setExpiredFor(null);
    if (profile) return;
    const timer = setTimeout(() => setExpiredFor(hasSession), hasSession ? 10_000 : 1_500);
    return () => clearTimeout(timer);
  }, [profile, hasSession]);

  const toggleNotif = async () => {
    if (notifOn) {
      disableBrowserNotify();
      setNotifOn(false);
      toast.success("ปิดการแจ้งเตือนบนเบราว์เซอร์แล้ว");
      return;
    }
    const perm = await enableBrowserNotify();
    if (perm === "granted") {
      setNotifOn(true);
      toast.success("เปิดการแจ้งเตือนบนเบราว์เซอร์แล้ว");
      void showBrowserNotification("เปิดการแจ้งเตือนสำเร็จแล้ว");
    } else if (perm === "denied") {
      toast.error("เบราว์เซอร์บล็อกการแจ้งเตือนไว้ ไปเปิดอนุญาตที่การตั้งค่าเว็บไซต์ของเบราว์เซอร์");
    } else {
      toast.error("เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน");
    }
  };

  if (!profile) {
    return (
      <AppShell>
        <div className={MOBILE_CLEARANCE}>
          {expiredFor !== hasSession ? (
            <SettingsSkeleton />
          ) : hasSession ? (
            <RouteErrorState title="โหลดข้อมูลบัญชีไม่สำเร็จ" onRetry={() => window.location.reload()} />
          ) : (
            <RouteErrorState
              variant="empty"
              icon={<KeyRound className="size-6" aria-hidden />}
              title="กรุณาเข้าสู่ระบบเพื่อตั้งค่าบัญชี"
            >
              <Link to="/auth" className="text-sm text-primary-deep hover:underline">เข้าสู่ระบบ</Link>
            </RouteErrorState>
          )}
        </div>
      </AppShell>
    );
  }

  const handleSignOut = async () => {
    qc.clear();
    await signOut();
    toast.success("ออกจากระบบแล้ว");
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <AppShell>
      <div className={`space-y-5 ${MOBILE_CLEARANCE}`}>
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep"><Settings className="size-7" aria-hidden />ตั้งค่าบัญชี</h1>

        <Link
          to="/profile/$username"
          params={{ username: profile.username }}
          search={{ edit: true }}
          className="press flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] hover:bg-secondary"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><UserPen className="size-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">ข้อมูลบัญชี รูปโปรไฟล์ และรูปปก</span>
            <span className="block text-sm text-muted-foreground">ชื่อ ชื่อผู้ใช้ ประวัติ สถานที่ เว็บไซต์ และลิงก์</span>
          </span>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
        {/* ตรวจสอบเลขบัตรประชาชนฝาแตก: FtIdLookup เป็นการ์ดในตัวเอง (ไม่ต้องครอบ <section> ซ้ำ) */}
        <FtIdLookup />

        <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="flex items-center gap-2 font-semibold"><Bell className="size-4" aria-hidden />การแจ้งเตือนบนเบราว์เซอร์</h2>
          <p className="text-sm text-muted-foreground">
            แสดงป๊อปอัปเมื่อมีคนกดถูกใจ คอมเมนต์ ตอบกลับ ติดตาม หรือส่งข้อความถึงคุณ ขณะที่เปิดแอปไว้ในเบราว์เซอร์
          </p>
          {notifSupported ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-sm">{notifOn ? "เปิดอยู่" : "ปิดอยู่"}</span>
              <Button variant={notifOn ? "secondary" : "default"} onClick={() => void toggleNotif()}>
                {notifOn ? "ปิดการแจ้งเตือน" : "เปิดการแจ้งเตือน"}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน</p>
          )}
        </section>

        <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="flex items-center gap-2 font-semibold"><Lock className="size-4" aria-hidden />ความเป็นส่วนตัวและความปลอดภัย</h2>
          <p className="text-sm text-muted-foreground">
            <Mail className="mr-1.5 inline size-4" aria-hidden />อีเมลที่ใช้เข้าสู่ระบบ: <span className="font-medium">{profile.email}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            <Eye className="mr-1.5 inline size-4" aria-hidden />โปรไฟล์และโพสต์สาธารณะของคุณ ผู้เข้าชมทุกคนสามารถมองเห็นได้
          </p>
          <p className="text-sm text-muted-foreground">
            <MessageCircle className="mr-1.5 inline size-4" aria-hidden />ข้อความส่วนตัวจะเห็นได้เฉพาะคู่สนทนาในห้องนั้นเท่านั้น
          </p>
          {session && (
            <div className="flex justify-end pt-2">
              <Button variant="destructive" onClick={() => void handleSignOut()}>
                <LogOut className="size-4" aria-hidden /> ออกจากระบบ
              </Button>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
