import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Search } from "lucide-react";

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
          <Button variant="secondary" size="sm" className="gap-1.5">
            <ArrowLeft className="size-4" aria-hidden />
            กลับหน้าฟีด
          </Button>
        </Link>
        {isLoading && (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            กำลังโหลด...
          </p>
        )}
        {!isLoading && !post && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Search className="size-6" aria-hidden />
            ไม่พบโพสต์นี้ หรือโพสต์ถูกลบไปแล้ว
          </div>
        )}
        {post && <PostCard key={post.id} post={post} defaultOpenComments />}
      </div>
    </AppShell>
  );
}
