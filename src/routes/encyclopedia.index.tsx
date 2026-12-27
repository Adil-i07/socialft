import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, User } from "lucide-react";

import { when } from "@/components/ArticleEditor";
import { CATEGORIES } from "@/lib/encyclopedia";
import { AppShell } from "@/components/AppShell";
import { RouteErrorState } from "@/components/RouteErrorState";
import { EncyclopediaSkeleton, MOBILE_CLEARANCE } from "@/components/skeletons";
import { fetchPosts } from "@/lib/queries";
import { htmlToText } from "@/lib/sanitize";

export const Route = createFileRoute("/encyclopedia/")({
  head: () => ({
    meta: [
      { title: "สารานุกรมเสรี — Fā Taek Social" },
      {
        name: "description",
        content: "คลังความรู้เสรีของชุมชน Fā Taek อ่าน แชร์ลิงก์ และดาวน์โหลดบทความเป็น PDF/TXT/Markdown",
      },
      { property: "og:title", content: "สารานุกรมเสรี — Fā Taek Social" },
      { property: "og:description", content: "คลังความรู้เสรีของชุมชน Fā Taek" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EncyclopediaIndex,
});

function EncyclopediaIndex() {
  const { data, isPending, isError, fetchStatus, refetch } = useQuery({
    queryKey: ["posts", "encyclopedia"],
    queryFn: () => fetchPosts("encyclopedia"),
  });

  const articles = data ?? [];
  const failed = !data && (isError || fetchStatus === "paused");

  const [term, setTerm] = useState("");
  const [cat, setCat] = useState("");
  type Row = (typeof articles)[number] & { category?: string | null; edited_at?: string | null };
  const sorted = [...(articles as Row[])].sort((a, b) => (b.edited_at ?? b.created_at).localeCompare(a.edited_at ?? a.created_at));
  const shown = sorted.filter((a) => (!cat || a.category === cat) && `${a.title} ${htmlToText(a.content_html)}`.toLowerCase().includes(term.toLowerCase()));

  return (
    <AppShell>
      <div className={`space-y-5 ${MOBILE_CLEARANCE}`}>
        <div>
          <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
            <BookOpen className="size-7" aria-hidden />
            สารานุกรมเสรี
          </h1>
          <p className="text-muted-foreground">
            บทความความรู้ที่ชุมชนช่วยกันเก็บไว้ · แชร์ได้ผ่านลิงก์เฉพาะของแต่ละบทความ
          </p>
        </div>

        <input type="search" aria-label="ค้นหาบทความ" placeholder="ค้นหาบทความ" value={term} onChange={(e) => setTerm(e.target.value)} className="w-full rounded-full border border-border bg-card px-4 py-2" />
        <div className="flex flex-wrap gap-2 text-sm">
          {["", ...CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1 ${cat === c ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{c || "ทั้งหมด"}</button>
          ))}
        </div>
        {!term && !cat && shown[0] && (
          <Link to="/encyclopedia/$slug" params={{ slug: shown[0].slug ?? "" }} className="block rounded-xl bg-secondary p-5">
            <span className="text-xs">บทความแนะนำ</span>
            <span className="block text-xl font-bold">{shown[0].title}</span>
          </Link>
        )}

        {isPending && !failed && <EncyclopediaSkeleton />}
        {failed && <RouteErrorState title="โหลดบทความไม่สำเร็จ" onRetry={() => refetch()} />}
        {data && articles.length === 0 && (
          <RouteErrorState
            variant="empty"
            title="ยังไม่มีบทความ"
            description="ลองเปิดสวิตช์ “จัดเก็บเข้าสารานุกรมเสรี” ตอนเขียนโพสต์"
          />
        )}
        {articles.length > 0 && shown.length === 0 && (
          <RouteErrorState variant="empty" title="ไม่พบบทความ" description="ลองเปลี่ยนคำค้นหรือหมวดหมู่" />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {shown.map((a) => (
            <Link
              key={a.id}
              to="/encyclopedia/$slug"
              params={{ slug: a.slug ?? "" }}
              className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion"
            >
              <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                แก้ไข {when(a.edited_at ?? a.created_at)}
                <span aria-hidden>·</span>
                <User className="size-3.5" aria-hidden />
                {a.author?.username ?? "ผู้ใช้"}
              </div>
              <h2 className="mt-1 text-lg font-bold">{a.title ?? "ไม่มีชื่อเรื่อง"}</h2>
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                {htmlToText(a.content_html).slice(0, 220)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
