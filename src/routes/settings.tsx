import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  browserNotifyEnabled,
  browserNotifySupported,
  disableBrowserNotify,
  enableBrowserNotify,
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
  const { profile, session, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [notifOn, setNotifOn] = useState(false);
  const notifSupported = browserNotifySupported();

  useEffect(() => {
    setNotifOn(browserNotifyEnabled());
  }, []);
  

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
    } else if (perm === "denied") {
      toast.error("เบราว์เซอร์บล็อกการแจ้งเตือนไว้ ไปเปิดอนุญาตที่การตั้งค่าเว็บไซต์ของเบราว์เซอร์");
    } else {
      toast.error("เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน");
    }
  };

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? "");
    setUsername(profile.username);
    setBio(profile.bio ?? "");
    setLocation(profile.location ?? "");
    setWebsite(profile.website ?? "");
  }, [profile]);

  if (!profile) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          🔑 กรุณาเข้าสู่ระบบเพื่อตั้งค่าบัญชี
        </div>
      </AppShell>
    );
  }

  const save = async () => {
    const uname = username.trim();
    if (!/^[\p{L}\p{N}._-]{3,32}$/u.test(uname)) {
      toast.error("ชื่อผู้ใช้ต้องมี 3–32 ตัวอักษร (ตัวอักษร ตัวเลข . _ - เท่านั้น)");
      return;
    }
    if (website && !/^https?:\/\//i.test(website.trim())) {
      toast.error("เว็บไซต์ต้องขึ้นต้นด้วย http:// หรือ https://");
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim().slice(0, 60) || null,
        username: uname,
        bio: bio.trim().slice(0, 1000) || null,
        location: location.trim().slice(0, 80) || null,
        website: website.trim().slice(0, 200) || null,
      })
      .eq("id", profile.id);
    setBusy(false);
    if (error) {
      toast.error(error.code === "23505" ? "ชื่อผู้ใช้นี้ถูกใช้แล้ว 🙈" : error.message);
      return;
    }
    await refreshProfile();
    void qc.invalidateQueries({ queryKey: ["posts"] });
    toast.success("บันทึกการตั้งค่าแล้ว ✅");
  };

  const handleSignOut = async () => {
    qc.clear();
    await signOut();
    toast.success("ออกจากระบบแล้ว 👋");
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="brush text-3xl text-primary-deep">⚙️ ตั้งค่าบัญชี</h1>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="font-semibold">🙂 ข้อมูลบัญชี</h2>
          <div className="space-y-1">
            <Label>🏷️ ชื่อที่แสดง</Label>
            <Input
              value={displayName}
              maxLength={60}
              placeholder="เช่น ฟ้าแตก ใจดี"
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label>🔖 ชื่อผู้ใช้ (Username)</Label>
            <Input
              value={username}
              maxLength={32}
              onChange={(e) => setUsername(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              ลิงก์โปรไฟล์ของคุณ: /profile/{username || "username"}
            </p>
          </div>
          <div className="space-y-1">
            <Label>💬 ประวัติส่วนตัว</Label>
            <Textarea
              value={bio}
              maxLength={1000}
              rows={4}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label>📍 สถานที่</Label>
            <Input value={location} maxLength={80} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>🌐 เว็บไซต์</Label>
            <Input
              value={website}
              maxLength={200}
              placeholder="https://..."
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Link to="/profile/edit">
              <Button variant="secondary">🎨 แต่งรูปโปรไฟล์ / รูปปก</Button>
            </Link>
            <Button disabled={busy} onClick={() => void save()}>
              {busy ? "⏳ กำลังบันทึก..." : "💾 บันทึก"}
            </Button>
          </div>
        </section>
  <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="font-semibold">🪪 ตรวจสอบเลขบัตรประชาชนฝาแตก (13 หลัก)</h2>
          <p className="text-sm text-muted-foreground">
            ตรวจสอบแบบอ่านอย่างเดียว ไม่แก้ไขข้อมูลในทะเบียนต้นทาง
          </p>
          <FtIdLookup />
        </section>
        
        <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="font-semibold">🔔 การแจ้งเตือนบนเบราว์เซอร์</h2>
          <p className="text-sm text-muted-foreground">
            แสดงป๊อปอัปเมื่อมีคนกดถูกใจ คอมเมนต์ หรือติดตามคุณ ขณะที่เปิดแอปไว้ในเบราว์เซอร์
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
          <h2 className="font-semibold">🔒 ความเป็นส่วนตัวและความปลอดภัย</h2>
          <p className="text-sm text-muted-foreground">
            📧 อีเมลที่ใช้เข้าสู่ระบบ: <span className="font-medium">{profile.email}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            👀 โปรไฟล์และโพสต์สาธารณะของคุณ ผู้เข้าชมทุกคนสามารถมองเห็นได้
          </p>
          <p className="text-sm text-muted-foreground">
            💬 ข้อความส่วนตัวจะเห็นได้เฉพาะคู่สนทนาในห้องนั้นเท่านั้น
          </p>
          {session && (
            <div className="flex justify-end pt-2">
              <Button variant="destructive" onClick={() => void handleSignOut()}>
                🚪 ออกจากระบบ
              </Button>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
