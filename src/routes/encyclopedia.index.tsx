import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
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
  const { data: articles = [], isLoading } = useQuery({
    queryKey: ["posts", "encyclopedia"],
    queryFn: () => fetchPosts("encyclopedia"),
  });

  return (
    <AppShell>
      <div className="space-y-5">
        <div>
          <h1 className="brush text-3xl text-primary-deep">📚 สารานุกรมเสรี</h1>
          <p className="text-muted-foreground">
            บทความความรู้ที่ชุมชนช่วยกันเก็บไว้ · แชร์ได้ผ่านลิงก์เฉพาะของแต่ละบทความ
          </p>
        </div>

        {isLoading && <p className="text-muted-foreground">⏳ กำลังโหลด...</p>}
        {!isLoading && articles.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            🌱 ยังไม่มีบทความ ลองเปิดสวิตช์ “จัดเก็บเข้าสารานุกรมเสรี” ตอนเขียนโพสต์
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {articles.map((a) => (
            <Link
              key={a.id}
              to="/encyclopedia/$slug"
              params={{ slug: a.slug ?? "" }}
              className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              <div className="text-xs text-muted-foreground">
                📖 {new Date(a.created_at).toLocaleDateString("th-TH")} · 🙂{" "}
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
