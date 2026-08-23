import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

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
        <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          🔑 กรุณาเข้าสู่ระบบเพื่อแก้ไขโปรไฟล์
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
    toast.success("บันทึกโปรไฟล์แล้ว ✅");
    void navigate({ to: "/profile/$username", params: { username: profile.username } });
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="brush text-3xl text-primary-deep">🎨 แก้ไขโปรไฟล์</h1>

        <div className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <ImageUploadField
            label="รูปปก / ภาพหลัง"
            emoji="🖼️"
            value={cover}
            userId={profile.id}
            onChange={setCover}
          />
          <ImageUploadField
            label="รูปโปรไฟล์"
            emoji="🙂"
            preview="avatar"
            value={avatar}
            userId={profile.id}
            onChange={setAvatar}
          />
        </div>

        <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="font-semibold">📝 ข้อมูลส่วนตัว</h2>
          <Input
            placeholder="🏷️ ชื่อที่แสดง"
            value={displayName}
            maxLength={60}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <Textarea
            placeholder="💬 ประวัติส่วนตัว (Bio)"
            value={bio}
            maxLength={1000}
            rows={4}
            onChange={(e) => setBio(e.target.value)}
          />
          <Input
            placeholder="📍 สถานที่"
            value={location}
            maxLength={80}
            onChange={(e) => setLocation(e.target.value)}
          />
          <Input
            placeholder="🌐 เว็บไซต์ (https://...)"
            value={website}
            maxLength={200}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="font-semibold">🔗 ลิงก์ภายนอก</h2>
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
                onClick={() => setLinks(links.filter((_, j) => j !== i))}
              >
                🗑️
              </Button>
            </div>
          ))}
          {links.length < 8 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLinks([...links, { label: "", url: "" }])}
            >
              ➕ เพิ่มลิงก์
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
          <Button disabled={busy} onClick={() => void save()}>
            {busy ? "⏳ กำลังบันทึก..." : "💾 บันทึกโปรไฟล์"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
