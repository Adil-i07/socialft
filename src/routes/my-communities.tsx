import { CardGridSkeleton } from "@/components/skeletons";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  Clock,
  Crown,
  FileText,
  FolderKanban,
  KeyRound,
  Megaphone,
  Pencil,
  RefreshCw,
  Settings,
  Sprout,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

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
  const { profile, loading: authLoading } = useAuth();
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

  if (authLoading) {
    return (
      <AppShell>
        <CardGridSkeleton />
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground animate-fade-in">
          <KeyRound className="size-5" aria-hidden /> เข้าสู่ระบบเพื่อดูกลุ่มและเพจของคุณ
        </div>
      </AppShell>
    );
  }

  const totalPosts = communities.reduce((n, c) => n + c.posts.length, 0);

  return (
    <AppShell>
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
            <FolderKanban className="size-7" aria-hidden />
            กลุ่มและเพจของฉัน
          </h1>
          <div className="ml-auto">
            <ComposerDialog
              trigger={
                <Button size="sm" className="press gap-1.5">
                  <Pencil className="size-4" aria-hidden /> สร้างโพสต์
                </Button>
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/groups">
            <Button size="sm" variant="secondary" className="press gap-1.5">
              <Users className="size-4" aria-hidden /> ดูกลุ่มทั้งหมด
            </Button>
          </Link>
          <Link to="/pages">
            <Button size="sm" variant="secondary" className="press gap-1.5">
              <Megaphone className="size-4" aria-hidden /> ดูเพจทั้งหมด
            </Button>
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 stagger-children">
          <StatCard icon={Users} label="กลุ่ม" value={communities.filter((c) => c.kind === "group").length} />
          <StatCard icon={Megaphone} label="เพจ" value={communities.filter((c) => c.kind === "page").length} />
          <StatCard icon={FileText} label="โพสต์ในชุมชน" value={totalPosts} />
        </div>

        {isLoading && (
          <CardGridSkeleton />
        )}

        {isError && (
          <div className="space-y-2 rounded-3xl border border-destructive/40 bg-destructive/5 p-6 text-center animate-fade-in">
            <p className="flex items-center justify-center gap-2 text-sm text-destructive">
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              โหลดข้อมูลไม่สำเร็จ: {error instanceof Error ? error.message : "เกิดข้อผิดพลาด"}
            </p>
            <Button size="sm" variant="secondary" className="gap-1.5" onClick={() => void refetch()}>
              <RefreshCw className="size-4" aria-hidden /> ลองใหม่
            </Button>
          </div>
        )}

        {!isLoading && !isError && communities.length === 0 && (
          <div className="space-y-3 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground animate-fade-in">
            <Sprout className="mx-auto size-6" aria-hidden />
            คุณยังไม่มีกลุ่มหรือเพจ
            <div className="flex justify-center gap-2">
              <Link to="/groups">
                <Button size="sm" variant="secondary" className="press gap-1.5">
                  <Users className="size-4" aria-hidden /> สร้างกลุ่ม
                </Button>
              </Link>
              <Link to="/pages">
                <Button size="sm" variant="secondary" className="press gap-1.5">
                  <Megaphone className="size-4" aria-hidden /> สร้างเพจ
                </Button>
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
                {c.kind === "group" ? (
                  <Users className="size-7 shrink-0 text-primary-deep" aria-hidden />
                ) : (
                  <Megaphone className="size-7 shrink-0 text-primary-deep" aria-hidden />
                )}
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{c.name}</h2>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    {c.role === "owner" ? (
                      <>
                        <Crown className="size-3.5" aria-hidden /> เจ้าของ
                      </>
                    ) : (
                      <>
                        <User className="size-3.5" aria-hidden /> สมาชิก
                      </>
                    )}
                    <span aria-hidden>·</span> {c.posts.length} โพสต์
                  </p>
                </div>
                <Link to={c.kind === "group" ? "/groups" : "/pages"} className="ml-auto">
                  <Button size="sm" variant="secondary" className="press gap-1.5">
                    <Settings className="size-4" aria-hidden /> จัดการ
                  </Button>
                </Link>
              </div>

              {c.description && (
                <p className="line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
              )}

              <div className="space-y-1.5">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Clock className="size-4" aria-hidden /> โพสต์ล่าสุด
                </h3>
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
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="size-3" aria-hidden /> {formatDateFT(p.created_at)}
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

function StatCard({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)] card-motion">
      <Icon className="size-7 shrink-0 text-primary-deep" aria-hidden />
      <div>
        <p className="text-xl font-semibold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
