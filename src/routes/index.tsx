import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { Composer } from "@/components/Composer";
import { PostCard } from "@/components/PostCard";
import { fetchPosts, fetchPages, fetchGroups } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fā Taek Social — ฟีดชุมชนโทนเขียว-ครีม" },
      {
        name: "description",
        content:
          "ฟีดหลักของ Fā Taek Social รวมโพสต์ล่าสุดจากเพื่อน กลุ่ม และเพจ พร้อมสารานุกรมเสรีของชุมชน",
      },
      { property: "og:title", content: "Fā Taek Social — ฟีดชุมชน" },
      {
        property: "og:description",
        content: "โพสต์ แชร์ และเก็บความรู้ลงสารานุกรมเสรีของชุมชน Fā Taek",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FeedPage,
});

function FeedPage() {
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["posts", "post"],
    queryFn: () => fetchPosts("post"),
  });
  const { data: pages = [] } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: groups = [] } = useQuery({ queryKey: ["groups"], queryFn: fetchGroups });

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="brush text-3xl text-primary-deep">🌿 ฟีดหลัก</h1>
        <Composer
          targets={{
            pages: pages.map((p) => ({ id: p.id, name: p.name })),
            groups: groups.map((g) => ({ id: g.id, name: g.name })),
          }}
        />
        {isLoading && <p className="text-muted-foreground">⏳ กำลังโหลดโพสต์...</p>}
        {!isLoading && posts.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            🌱 ยังไม่มีโพสต์ เริ่มเขียนโพสต์แรกของชุมชนกันเลย
          </div>
        )}
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
    </AppShell>
  );
}
