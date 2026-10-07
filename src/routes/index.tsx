import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Leaf, Loader2, Sprout } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";
import { PostCard } from "@/components/PostCard";
import { fetchPosts } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fā Taek Social" },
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

  return (
    <AppShell>
      <div className="space-y-5 animate-slide-up">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep animate-fade-in">
          <Leaf className="size-7" aria-hidden />
          ฟีดหลัก
        </h1>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <ComposerDialog />
          <ReelUploader />
        </div>
        {isLoading && (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            กำลังโหลดโพสต์...
          </p>
        )}
        {!isLoading && posts.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Sprout className="size-6" aria-hidden />
            ยังไม่มีโพสต์ เริ่มเขียนโพสต์แรกของชุมชนกันเลย
          </div>
        )}
        <div className="space-y-5 stagger-children">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
