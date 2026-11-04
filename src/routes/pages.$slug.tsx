import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, AtSign, Megaphone, Sprout, Tag } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { CommunityMedia } from "@/components/CommunityMedia";
import { CommunityEditor } from "@/components/CommunityEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import {
  errorMessage,
  fetchPageBySlug,
  fetchPostsMentioningPage,
  htmlToExcerpt,
  isUniqueViolation,
  normalizeSlug,
  updateCommunity,
  validatePageSlug,
} from "@/lib/queries";

export const Route = createFileRoute("/pages/$slug")({
  head: () => ({
    meta: [
      { title: "เพจ — Fā Taek Social" },
      { name: "description", content: "หน้าเพจบน Fā Taek Social และโพสต์ที่กล่าวถึงเพจนี้" },
    ],
  }),
  component: PageDetail,
});

function PageDetail() {
  const { slug } = Route.useParams();
  const { profile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [newSlug, setNewSlug] = useState("");

  const pageQ = useQuery({ queryKey: ["page", slug], queryFn: () => fetchPageBySlug(slug) });
  const page = pageQ.data;
  const isOwner = !!profile && !!page && profile.id === page.owner_id;

  const mentionsQ = useQuery({
    queryKey: ["page-mentions", page?.id],
    queryFn: () => fetchPostsMentioningPage(page!.id),
    enabled: !!page,
  });
  const posts = mentionsQ.data ?? [];

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["page", slug] });
    void qc.invalidateQueries({ queryKey: ["pages"] });
  };

  const changeSlug = async () => {
    if (!page) return;
    const next = normalizeSlug(newSlug);
    const err = validatePageSlug(next);
    if (err) { toast.error(err); return; }
    if (next === page.slug) { toast.error("slug ตรงกับของเดิม"); return; }
    try {
      await updateCommunity("pages", page.id, { slug: next });
      toast.success("เปลี่ยน slug แล้ว");
      setNewSlug("");
      void qc.invalidateQueries({ queryKey: ["pages"] });
      void qc.invalidateQueries({ queryKey: ["page-mentions"] });
      void navigate({ to: "/pages/$slug", params: { slug: next }, replace: true });
    } catch (e) {
      toast.error(isUniqueViolation(e) ? "slug นี้ถูกใช้แล้ว กรุณาเปลี่ยน" : errorMessage(e));
    }
  };

  if (pageQ.isLoading) {
    return (
      <AppShell>
        <p className="p-10 text-center text-muted-foreground">กำลังโหลด…</p>
      </AppShell>
    );
  }

  if (!page) {
    return (
      <AppShell>
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <Sprout className="size-6" aria-hidden />
          ไม่พบเพจ “{slug}”
          <Button asChild variant="outline" size="sm">
            <Link to="/pages">กลับไปหน้าเพจ</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-5">
        <Link to="/pages" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          เพจทั้งหมด
        </Link>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <CommunityMedia
            table="pages"
            id={page.id}
            avatarUrl={page.avatar_url}
            coverUrl={page.cover_url}
            emoji="P"
            isOwner={isOwner}
            userId={profile?.id}
            onSaved={refresh}
          />
          <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
            <Megaphone className="size-6" aria-hidden />
            {page.name}
          </h1>
          <p className="text-sm text-muted-foreground">@{page.slug}</p>
          {page.category && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">
              <Tag className="size-3.5" aria-hidden />
              {page.category}
            </span>
          )}
          <p className="mt-3 text-sm text-muted-foreground">{page.description ?? "—"}</p>

          {isOwner && (
            <div className="mt-4 space-y-3 border-t border-border pt-4">
              <CommunityEditor
                table="pages"
                id={page.id}
                name={page.name}
                description={page.description}
                category={page.category}
                onSaved={refresh}
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold">เปลี่ยน slug ของเพจ</p>
                <div className="flex gap-2">
                  <Input
                    placeholder={page.slug}
                    value={newSlug}
                    maxLength={60}
                    onChange={(e) => setNewSlug(normalizeSlug(e.target.value))}
                  />
                  <Button variant="outline" onClick={() => void changeSlug()}>
                    บันทึก slug
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  เมื่อเปลี่ยน slug ลิงก์เดิมจะใช้ไม่ได้อีก แต่โพสต์ที่เคยกล่าวถึงเพจนี้ยังคงอยู่ (ระบบผูกกับ page_id)
                </p>
              </div>
            </div>
          )}
        </div>

        <section className="space-y-3">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <AtSign className="size-4" aria-hidden />
            โพสต์ที่กล่าวถึงเพจนี้
          </h2>
          <p className="text-xs text-muted-foreground">
            พิมพ์ @{page.slug} ในเนื้อหาโพสต์เพื่อ mention เพจนี้ เจ้าของเพจจะได้รับการแจ้งเตือน
          </p>

          {mentionsQ.isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดโพสต์…</p>}

          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
            >
              <header className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{post.author?.username ?? "ไม่ทราบชื่อ"}</span>
                <time dateTime={post.created_at}>
                  {new Date(post.created_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </header>
              {post.title && <h3 className="mt-1 font-bold">{post.title}</h3>}
              {/* แสดงเป็นข้อความล้วนเพื่อความปลอดภัย; ถ้ามีคอมโพเนนต์ PostCard อยู่แล้วให้แทนที่ตรงนี้ */}
              <p className="mt-1 whitespace-pre-line text-sm">{htmlToExcerpt(post.content_html, 400)}</p>
            </article>
          ))}

          {!mentionsQ.isLoading && posts.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              ยังไม่มีโพสต์ที่กล่าวถึงเพจนี้
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
