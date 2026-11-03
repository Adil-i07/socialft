import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Leaf, Loader2, Sprout, UserRoundCheck, Users } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ComposerDialog } from "@/components/ComposerDialog";
import { ReelUploader } from "@/components/ReelUploader";
import { PostCard } from "@/components/PostCard";
import { FeedReelStrip } from "@/components/FeedReelStrip";
import { fetchPosts, fetchFollowingPosts } from "@/lib/queries";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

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

type FeedTab = "all" | "following";

function FeedPage() {
  const { session } = useAuth();
  const [selectedTab, setTab] = useState<FeedTab>("all");
  const userId = session?.user.id;
  // ถ้าไม่ได้ล็อกอิน (หรือเพิ่งออกจากระบบ) บังคับกลับไปแท็บ "ทั้งหมด"
  // กันค้างที่แท็บ "กำลังติดตาม" ทั้งที่ปุ่มสลับแท็บถูกซ่อนไปแล้ว
  const tab: FeedTab = userId ? selectedTab : "all";

  const {
    data: posts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    // ใส่ userId ในคีย์ทั้งสองแท็บ เพราะ RLS ทำให้ผลลัพธ์ต่างกันตามผู้ใช้
    // (ไม่งั้นแคชของคนที่ยังไม่ล็อกอินจะค้างอยู่หลังล็อกอิน)
    queryKey:
      tab === "following"
        ? ["posts", "following", userId]
        : ["posts", "post", userId ?? "anon"],
    queryFn: async () => {
      if (tab === "following") {
        if (!userId) return [];
        return fetchFollowingPosts(userId);
      }
      return fetchPosts("post");
    },
    enabled: tab === "all" || !!userId,
    retry: 1,
  });

  return (
    <AppShell>
      <div className="space-y-5 animate-slide-up">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep animate-fade-in">
          <Leaf className="size-7" aria-hidden />
          ฟีดหลัก
        </h1>

        {session && (
          <div
            role="tablist"
            aria-label="ตัวเลือกฟีด"
            className="flex gap-1 rounded-full border border-border bg-secondary/50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "all"}
              onClick={() => setTab("all")}
              className={cn(
                "press flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-1.5 text-sm transition-colors",
                tab === "all"
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <Users className="size-4" aria-hidden />
              ทั้งหมด
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "following"}
              onClick={() => setTab("following")}
              className={cn(
                "press flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-1.5 text-sm transition-colors",
                tab === "following"
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <UserRoundCheck className="size-4" aria-hidden />
              กำลังติดตาม
            </button>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <ComposerDialog />
          <ReelUploader />
        </div>

        {tab === "all" && <FeedReelStrip />}

        {isLoading && (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            กำลังโหลดโพสต์...
          </p>
        )}
        {isError && (
          <div
            role="alert"
            className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-destructive/40 p-10 text-center text-destructive"
          >
            โหลดโพสต์ไม่สำเร็จ
            <button
              type="button"
              onClick={() => refetch()}
              className="press rounded-full border border-border px-4 py-1.5 text-sm text-foreground hover:bg-secondary"
            >
              ลองอีกครั้ง
            </button>
          </div>
        )}
        {!isLoading && !isError && posts.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Sprout className="size-6" aria-hidden />
            {tab === "following" ? (
              <>
                ยังไม่มีโพสต์จากบัญชีที่คุณติดตาม{" "}
                <Link to="/friends" className="text-primary-deep hover:underline">
                  ค้นหาบัญชีเพื่อติดตาม
                </Link>
              </>
            ) : (
              "ยังไม่มีโพสต์ เริ่มเขียนโพสต์แรกของชุมชนกันเลย"
            )}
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
