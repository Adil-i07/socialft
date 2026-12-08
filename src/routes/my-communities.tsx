import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { ComposerDialog } from "@/components/ComposerDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyCommunities } from "@/lib/queries";
import { htmlToText } from "@/lib/sanitize";
import { formatDateFT } from "@/lib/ft-date";

export const Route = createFileRoute("/my-communities")({
  head: () => ({
    meta: [
      { title: "กลุ่มและเพจของฉัน — Fā Taek Social" },
      {
        name: "description",
        content:
          "แดชบอร์ดรวมกลุ่มและเพจที่คุณเป็นเจ้าของหรือเป็นสมาชิก พร้อมสรุปกิจกรรมและโพสต์ล่าสุดของแต่ละชุมชน",
      },
      { property: "og:title", content: "กลุ่มและเพจของฉัน — Fā Taek Social" },
      { property: "og:description", content: "จัดการชุมชนและดูโพสต์ล่าสุดของคุณได้ในที่เดียว" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MyCommunitiesPage,
});

function MyCommunitiesPage() {
  const { profile } = useAuth();
  const {
    data: communities = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["my-communities", profile?.id],
    queryFn: () => fetchMyCommunities(profile!.id),
    enabled: !!profile,
  });

  if (!profile) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground animate-fade-in">
          🔑 เข้าสู่ระบบเพื่อดูกลุ่มและเพจของคุณ
        </div>
      </AppShell>
    );
  }

  const totalPosts = communities.reduce((n, c) => n + c.posts.length, 0);

  return (
    <AppShell>
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="brush text-3xl text-primary-deep">🗂️ กลุ่มและเพจของฉัน</h1>
          <div className="ml-auto">
            <ComposerDialog
              trigger={<Button size="sm" className="press">✏️ สร้างโพสต์</Button>}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/groups">
            <Button size="sm" variant="secondary" className="press">👥 ดูกลุ่มทั้งหมด</Button>
          </Link>
          <Link to="/pages">
            <Button size="sm" variant="secondary" className="press">📣 ดูเพจทั้งหมด</Button>
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 stagger-children">
          <StatCard emoji="👥" label="กลุ่ม" value={communities.filter((c) => c.kind === "group").length} />
          <StatCard emoji="📣" label="เพจ" value={communities.filter((c) => c.kind === "page").length} />
          <StatCard emoji="📝" label="โพสต์ในชุมชน" value={totalPosts} />
        </div>

        {isLoading && <p className="text-muted-foreground">⏳ กำลังโหลด...</p>}

        {isError && (
          <div className="space-y-2 rounded-3xl border border-destructive/40 bg-destructive/5 p-6 text-center animate-fade-in">
            <p className="text-sm text-destructive">
              ⚠️ โหลดข้อมูลไม่สำเร็จ: {error instanceof Error ? error.message : "เกิดข้อผิดพลาด"}
            </p>
            <Button size="sm" variant="secondary" onClick={() => void refetch()}>
              🔄 ลองใหม่
            </Button>
          </div>
        )}

        {!isLoading && !isError && communities.length === 0 && (
          <div className="space-y-3 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground animate-fade-in">
            🌱 คุณยังไม่มีกลุ่มหรือเพจ
            <div className="flex justify-center gap-2">
              <Link to="/groups">
                <Button size="sm" variant="secondary" className="press">👥 สร้างกลุ่ม</Button>
              </Link>
              <Link to="/pages">
                <Button size="sm" variant="secondary" className="press">📣 สร้างเพจ</Button>
              </Link>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 stagger-children">
          {communities.map((c) => (
            <section
              key={`${c.kind}-${c.id}`}
              className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion"
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl" aria-hidden>
                  {c.kind === "group" ? "👥" : "📣"}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{c.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {c.role === "owner" ? "👑 เจ้าของ" : "🙋 สมาชิก"} · {c.posts.length} โพสต์
                  </p>
                </div>
                <Link to={c.kind === "group" ? "/groups" : "/pages"} className="ml-auto">
                  <Button size="sm" variant="secondary" className="press">
                    ⚙️ จัดการ
                  </Button>
                </Link>
              </div>

              {c.description && (
                <p className="line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
              )}

              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">🕒 โพสต์ล่าสุด</h3>
                {c.posts.length === 0 && (
                  <p className="text-sm text-muted-foreground">ยังไม่มีโพสต์ในชุมชนนี้</p>
                )}
                {c.posts.slice(0, 4).map((p) => (
                  <Link
                    key={p.id}
                    to="/post/$id"
                    params={{ id: p.id }}
                    className="block rounded-2xl bg-muted px-3 py-2 text-sm transition-colors hover:bg-secondary"
                  >
                    <span className="line-clamp-1">
                      {p.title ?? htmlToText(p.content_html).slice(0, 90) ?? "โพสต์"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      🗓️ {formatDateFT(p.created_at)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function StatCard({ emoji, label, value }: { emoji: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)] card-motion">
      <span className="text-2xl" aria-hidden>
        {emoji}
      </span>
      <div>
        <p className="text-xl font-semibold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
