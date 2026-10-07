import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Waves, Megaphone, Loader2, Search, Sprout } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { PostCard } from "@/components/PostCard";
import { fetchProfileByUsername, fetchPostsByAuthor, slugify } from "@/lib/queries";

export const Route = createFileRoute("/flood/1-39")({
  head: () => ({
    meta: [
      { title: "น้ำท่วม — 17:4-ฝ.ต.39 — Fā Taek Social" },
      {
        name: "description",
        content: "ข้อมูลน้ำท่วม (17:4-ฝ.ต.39) และโพสต์จาก @Panrat ที่มาจากเพจ ข่าวสารจากรัฐบาล",
      },
      { property: "og:title", content: "น้ำท่วม — 17:4-ฝ.ต.39" },
      { property: "og:description", content: "รวมโพสต์และข้อมูลเหตุการณ์น้ำท่วมจากแหล่งข่าวที่เกี่ยวข้อง" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FloodPage,
});

function FloodPage() {
  // ชื่อผู้ใช้ / เพจที่ต้องการ
  const TARGET_USERNAME = "Panrat";
  const TARGET_PAGE_NAME = "ข่าวสารจากรัฐบาล";

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["profile", TARGET_USERNAME],
    queryFn: () => fetchProfileByUsername(TARGET_USERNAME),
  });

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ["profile-posts", profile?.id],
    queryFn: () => (profile ? fetchPostsByAuthor(profile.id) : Promise.resolve([])),
    enabled: !!profile?.id,
  });

  const filtered = posts.filter(
    (p) =>
      // ถ้าโพสต์เชื่อมโยงกับเพจ ให้ตรวจชื่อหรือ slug ของเพจ
      p.page &&
      (String(p.page.name ?? "").includes(TARGET_PAGE_NAME) ||
        String(p.page.slug ?? "") === slugify(TARGET_PAGE_NAME)),
  );

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
          <Waves className="size-7" aria-hidden />
          น้ำท่วม — 17:4-ฝ.ต.39
        </h1>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-lg font-semibold">ข้อมูลเหตุการณ์</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            เหตุการณ์น้ำท่วม (ชื่อทางการ: 17:4-ฝ.ต.39) — เกิดจากพายุตามฤดูกาล
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-1 text-sm">
            แหล่งข้อมูล:
            <Megaphone className="size-4" aria-hidden />
            เพจ · ข่าวสารจากรัฐบาล — โพสต์ที่รวบรวมเป็นโพสต์ของผู้ใช้{' '}
            <strong>@{TARGET_USERNAME}</strong> ที่แชร์/โพสต์มาจากเพจดังกล่าว
          </p>
          <div className="mt-3">
            <Link to="/pages">ดูเพจทั้งหมด</Link>
          </div>
        </div>

        {(profileLoading || postsLoading) && (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            กำลังโหลดข้อมูล…
          </p>
        )}

        {!profileLoading && !profile && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-6 text-muted-foreground text-center">
            <Search className="size-5" aria-hidden />
            ไม่พบโปรไฟล์ @{TARGET_USERNAME}
          </div>
        )}

        {!postsLoading && (!filtered || filtered.length === 0) && profile && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-6 text-muted-foreground text-center">
            <Sprout className="size-5" aria-hidden />
            ยังไม่มีโพสต์จาก @{TARGET_USERNAME} ที่มาจากเพจ "{TARGET_PAGE_NAME}"
          </div>
        )}

        <div className="space-y-5">
          {filtered.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
