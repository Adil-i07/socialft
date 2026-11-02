import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone, Plus, Leaf, Tag, Sprout, Vote } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { CommunityMedia } from "@/components/CommunityMedia";
import { CommunityEditor } from "@/components/CommunityEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import {
  errorMessage,
  fetchPages,
  isUniqueViolation,
  normalizeSlug,
  validatePageSlug,
} from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

// หมายเหตุ: เปลี่ยนชื่อไฟล์จาก pages.tsx เป็น pages.index.tsx
// เพื่อให้ /pages/$slug และ /pages/ect เป็น route ลูกที่แสดงผลแยกหน้าได้
export const Route = createFileRoute("/pages/")({
  head: () => ({
    meta: [
      { title: "เพจ — Fā Taek Social" },
      {
        name: "description",
        content: "รวมเพจของร้านค้า ชุมชน และผู้สร้างสรรค์บน Fā Taek Social พร้อมสร้างเพจของคุณเอง",
      },
      { property: "og:title", content: "เพจ — Fā Taek Social" },
      { property: "og:description", content: "รวมเพจของชุมชน Fā Taek และสร้างเพจใหม่ได้ทันที" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PagesPage,
});

function PagesPage() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState("");
  const [desc, setDesc] = useState("");

  const { data: pages = [] } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });

  const onNameChange = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(normalizeSlug(v));
  };

  const create = async () => {
    if (!profile) { toast.error("กรุณาเข้าสู่ระบบ"); return; }
    if (name.trim().length < 2) { toast.error("ตั้งชื่อเพจอย่างน้อย 2 ตัวอักษร"); return; }
    const finalSlug = normalizeSlug(slug || name);
    const slugErr = validatePageSlug(finalSlug);
    if (slugErr) { toast.error(slugErr); return; }

    const { error } = await supabase.from("pages").insert({
      owner_id: profile.id,
      name: name.trim().slice(0, 100),
      slug: finalSlug,
      category: category.trim().slice(0, 60) || null,
      description: desc.trim().slice(0, 500) || null,
    });
    if (error) {
      toast.error(isUniqueViolation(error) ? "slug นี้ถูกใช้แล้ว กรุณาเปลี่ยน" : errorMessage(error));
      return;
    }
    setName("");
    setSlug("");
    setSlugTouched(false);
    setCategory("");
    setDesc("");
    toast.success("สร้างเพจแล้ว");
    void qc.invalidateQueries({ queryKey: ["pages"] });
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
          <Megaphone className="size-7" aria-hidden />
          เพจ
        </h1>

        <Link
          to="/pages/ect"
          className="flex items-center gap-2 rounded-3xl border border-border bg-accent p-4 text-accent-foreground card-motion"
        >
          <Vote className="size-5" aria-hidden />
          <span className="font-semibold">เลือกตั้ง ผู้ว่าฯ/สก. นครราชธานี</span>
          <span className="text-sm">ดูกำหนดการและเพจหาเสียงของพรรค →</span>
        </Link>

        {profile && (
          <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <Plus className="size-4" aria-hidden />
              สร้างเพจใหม่
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                placeholder="ชื่อเพจ"
                value={name}
                maxLength={100}
                onChange={(e) => onNameChange(e.target.value)}
              />
              <Input
                placeholder="หมวดหมู่"
                value={category}
                maxLength={60}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <Input
              placeholder="slug (ลิงก์ของเพจ เช่น my-shop)"
              value={slug}
              maxLength={60}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(normalizeSlug(e.target.value));
              }}
            />
            <p className="text-xs text-muted-foreground">
              ลิงก์เพจ: /pages/{normalizeSlug(slug || name) || "slug-ของคุณ"} · พิมพ์ @
              {normalizeSlug(slug || name) || "slug"} ในโพสต์เพื่อ mention เพจนี้
            </p>
            <Textarea
              placeholder="คำอธิบายเพจ"
              value={desc}
              maxLength={500}
              onChange={(e) => setDesc(e.target.value)}
            />
            <div className="flex justify-end">
              <Button className="gap-1.5" onClick={() => void create()}>
                <Leaf className="size-4" aria-hidden />
                สร้างเพจ
              </Button>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {pages.map((p) => (
            <div
              key={p.id}
              className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion"
            >
              <CommunityMedia
                table="pages"
                id={p.id}
                avatarUrl={p.avatar_url}
                coverUrl={p.cover_url}
                emoji="P"
                isOwner={!!profile && profile.id === p.owner_id}
                userId={profile?.id}
                onSaved={() => void qc.invalidateQueries({ queryKey: ["pages"] })}
              />
              <h3 className="text-lg font-bold">
                <Link to="/pages/$slug" params={{ slug: p.slug }} className="hover:underline">
                  {p.name}
                </Link>
              </h3>
              <p className="text-xs text-muted-foreground">@{p.slug}</p>
              {p.category && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">
                  <Tag className="size-3.5" aria-hidden />
                  {p.category}
                </span>
              )}
              <p className="mt-2 text-sm text-muted-foreground">{p.description ?? "—"}</p>
              {!!profile && profile.id === p.owner_id && (
                <CommunityEditor
                  table="pages"
                  id={p.id}
                  name={p.name}
                  description={p.description}
                  category={p.category}
                  onSaved={() => void qc.invalidateQueries({ queryKey: ["pages"] })}
                />
              )}
            </div>
          ))}
        </div>

        {pages.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Sprout className="size-6" aria-hidden />
            ยังไม่มีเพจ สร้างเพจแรกกันเลย
          </div>
        )}
      </div>
    </AppShell>
  );
}
