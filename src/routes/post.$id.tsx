import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { fetchPostById } from "@/lib/queries";

export const Route = createFileRoute("/post/$id")({
  head: () => ({
    meta: [
      { title: "โพสต์ — Fā Taek Social" },
      {
        name: "description",
        content: "อ่านโพสต์นี้บน Fā Taek Social พร้อมความคิดเห็นและการถูกใจแบบเรียลไทม์",
      },
      { property: "og:title", content: "โพสต์ — Fā Taek Social" },
      { property: "og:description", content: "อ่านโพสต์และร่วมพูดคุยในชุมชน Fā Taek" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PostPage,
});

function PostPage() {
  const { id } = Route.useParams();
  const { data: post, isLoading } = useQuery({
    queryKey: ["post", id],
    queryFn: () => fetchPostById(id),
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <Link to="/">
          <Button variant="secondary" size="sm">
            ← กลับหน้าฟีด
          </Button>
        </Link>
        {isLoading && <p className="text-muted-foreground">⏳ กำลังโหลด...</p>}
        {!isLoading && !post && (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            🔍 ไม่พบโพสต์นี้ หรือโพสต์ถูกลบไปแล้ว
          </div>
        )}
        {post && <PostCard post={post} />}
      </div>
    </AppShell>
  );
}
