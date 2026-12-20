import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Globe, KeyRound, Link2, Loader2, MapPin, MessageSquare, Palette, Plus, Save, Tag, Trash2, User, type LucideIcon } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ImageUploadField } from "@/components/ImageUploadField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({
    meta: [
      { title: "แก้ไขโปรไฟล์ — Fā Taek Social" },
      {
        name: "description",
        content: "ปรับแต่งรูปโปรไฟล์ รูปปก ประวัติส่วนตัว และลิงก์โซเชียลของคุณบน Fā Taek Social",
      },
      { property: "og:title", content: "แก้ไขโปรไฟล์ — Fā Taek Social" },
      { property: "og:description", content: "ตกแต่งโปรไฟล์ของคุณให้เป็นตัวคุณ" },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditProfilePage,
});

type SocialLink = { label: string; url: string };

/** ช่องกรอกพร้อมป้ายไอคอน (แทนอิโมจิใน placeholder เดิม) */
function Field({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <Icon className="size-4" aria-hidden />
        {label}
      </span>
      {children}
    </label>
  );
}

function parseLinks(value: unknown): SocialLink[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is SocialLink => !!v && typeof v === "object" && "url" in (v as object))
    .map((v) => ({ label: String(v.label ?? "ลิงก์"), url: String(v.url ?? "") }))
    .filter((v) => v.url);
}

function EditProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? "");
    setBio(profile.bio ?? "");
    setLocation(profile.location ?? "");
    setWebsite(profile.website ?? "");
    setAvatar(profile.avatar_url);
    setCover(profile.cover_url);
    setLinks(parseLinks(profile.social_links));
  }, [profile]);

  if (!profile) {
    return (
      <AppShell>
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <KeyRound className="size-5" aria-hidden /> กรุณาเข้าสู่ระบบเพื่อแก้ไขโปรไฟล์
        </div>
      </AppShell>
    );
  }

  const save = async () => {
    if (website && !/^https?:\/\//i.test(website)) {
      toast.error("เว็บไซต์ต้องขึ้นต้นด้วย http:// หรือ https://");
      return;
    }
    const cleanLinks = links
      .map((l) => ({ label: l.label.trim().slice(0, 40) || "ลิงก์", url: l.url.trim() }))
      .filter((l) => /^https?:\/\//i.test(l.url))
      .slice(0, 8);

    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim().slice(0, 60) || null,
        bio: bio.trim().slice(0, 1000) || null,
        location: location.trim().slice(0, 80) || null,
        website: website.trim().slice(0, 200) || null,
        avatar_url: avatar,
        cover_url: cover,
        social_links: cleanLinks,
      })
      .eq("id", profile.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success("บันทึกโปรไฟล์แล้ว");
    void navigate({ to: "/profile/$username", params: { username: profile.username } });
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
          <Palette className="size-7" aria-hidden />
          แก้ไขโปรไฟล์
        </h1>

        <div className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <ImageUploadField
            label="รูปปก / ภาพหลัง"
            emoji=""
            value={cover}
            userId={profile.id}
            onChange={setCover}
          />
          <ImageUploadField
            label="รูปโปรไฟล์"
            emoji=""
            preview="avatar"
            value={avatar}
            userId={profile.id}
            onChange={setAvatar}
          />
        </div>

        <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <User className="size-4" aria-hidden /> ข้อมูลส่วนตัว
          </h2>
          <Field icon={Tag} label="ชื่อที่แสดง">
            <Input
              placeholder="ชื่อที่แสดง"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </Field>
          <Field icon={MessageSquare} label="ประวัติส่วนตัว (Bio)">
            <Textarea
              placeholder="เล่าเกี่ยวกับตัวคุณ"
              value={bio}
              maxLength={1000}
              rows={4}
              onChange={(e) => setBio(e.target.value)}
            />
          </Field>
          <Field icon={MapPin} label="สถานที่">
            <Input
              placeholder="เช่น กรุงเทพฯ"
              value={location}
              maxLength={80}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Field>
          <Field icon={Globe} label="เว็บไซต์">
            <Input
              placeholder="https://..."
              value={website}
              maxLength={200}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <Link2 className="size-4" aria-hidden /> ลิงก์ภายนอก
          </h2>
          {links.map((l, i) => (
            <div key={i} className="flex flex-col gap-2 sm:flex-row">
              <Input
                className="sm:w-40"
                placeholder="ชื่อลิงก์"
                value={l.label}
                maxLength={40}
                onChange={(e) =>
                  setLinks(links.map((x, j) => (i === j ? { ...x, label: e.target.value } : x)))
                }
              />
              <Input
                placeholder="https://..."
                value={l.url}
                maxLength={200}
                onChange={(e) =>
                  setLinks(links.map((x, j) => (i === j ? { ...x, url: e.target.value } : x)))
                }
              />
              <Button
                variant="ghost"
                size="sm"
                aria-label="ลบลิงก์"
                title="ลบลิงก์"
                onClick={() => setLinks(links.filter((_, j) => j !== i))}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
          ))}
          {links.length < 8 && (
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => setLinks([...links, { label: "", url: "" }])}
            >
              <Plus className="size-4" aria-hidden /> เพิ่มลิงก์
            </Button>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              void navigate({ to: "/profile/$username", params: { username: profile.username } })
            }
          >
            ยกเลิก
          </Button>
          <Button className="gap-1.5" disabled={busy} onClick={() => void save()}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {busy ? "กำลังบันทึก..." : "บันทึกโปรไฟล์"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
