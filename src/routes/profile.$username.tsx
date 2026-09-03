import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";

import { AppShell } from "@/components/AppShell";
import { PostCard } from "@/components/PostCard";
import { CoverBanner, UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { fetchPostsByAuthor, fetchProfileByUsername, getOrCreateConversation, sendFriendRequest } from "@/lib/queries";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReelCard } from "@/components/ReelCard";

export const Route = createFileRoute("/profile/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `โปรไฟล์ ${params.username} — Fā Taek Social` },
      {
        name: "description",
        content: `ดูโปรไฟล์ ประวัติ ลิงก์ และโพสต์ทั้งหมดของ ${params.username} บน Fā Taek Social`,
      },
      { property: "og:title", content: `โปรไฟล์ ${params.username} — Fā Taek Social` },
      { property: "og:description", content: `โพสต์และประวัติของ ${params.username}` },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

type SocialLink = { label?: string; url?: string };

function ProfilePage() {
  const { username } = Route.useParams();
  const { profile: me } = useAuth();
  const navigate = useNavigate();

  const { data: user, isLoading } = useQuery({
    queryKey: ["profile", username],
    queryFn: () => fetchProfileByUsername(username),
  });

  const { data: posts = [] } = useQuery({
    queryKey: ["profile-posts", user?.id],
    queryFn: () => fetchPostsByAuthor(user!.id),
    enabled: !!user?.id,
  });

  const links: SocialLink[] = Array.isArray(user?.social_links)
    ? (user!.social_links as SocialLink[])
    : [];

  const [friendBusy, setFriendBusy] = useState(false);
  const [friendSent, setFriendSent] = useState(false);

  const copyLink = async () => {
    const url = `${window.location.origin}/profile/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("คัดลอกลิงก์โปรไฟล์แล้ว 🔗");
    } catch {
      toast.error("คัดลอกไม่สำเร็จ");
    }
  };

  const findLineLink = (links: SocialLink[] | undefined): string | null => {
    if (!links || links.length === 0) return null;
    for (const l of links) {
      const url = (l.url || "").trim();
      const label = (l.label || "").toLowerCase();
      if (!url && !label) continue;
      if (
        label.includes("line") ||
        /^line:\/\//i.test(url) ||
        url.includes("line.me") ||
        url.includes("liff.line.me")
      ) {
        return url || null;
      }
    }
    return null;
  };

  const startChat = async () => {
    if (!me || !user) {
      toast.error("กรุณาเข้าสู่ระบบก่อนส่งข้อความ");
      return;
    }

    const lineUrl = findLineLink(links);
    if (lineUrl) {
      // เปิดไปยัง LINE (จะพยายามเปิดแอป ถ้ามี scheme หรือเว็บลิงก์)
      window.location.href = lineUrl;
      return;
    }

    // ถ้าไม่มี LINE ใช้แชทในระบบแทน
    try {
      const id = await getOrCreateConversation(me.id, user.id);
      toast.info("ผู้ใช้คนนี้ยังไม่ได้ใส่ LINE — เปิดแชทในระบบแทน 💬");
      void navigate({ to: "/messages", search: { c: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "เปิดห้องแชทไม่สำเร็จ");
    }
  };

  const handleAddFriend = async () => {
    if (!me || !user) {
      toast.error("กรุณาเข้าสู่ระบบก่อนแอดเพื่อน");
      return;
    }
    if (me.id === user.id) return;
    setFriendBusy(true);
    try {
      await sendFriendRequest(me.id, user.id);
      toast.success("ส่งคำขอเป็นเพื่อนแล้ว ✨");
      setFriendSent(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ส่งคำขอไม่สำเร็จ");
    } finally {
      setFriendBusy(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <p className="text-muted-foreground">⏳ กำลังโหลดโปรไฟล์...</p>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          🔍 ไม่พบผู้ใช้ชื่อ “{username}”
        </div>
      </AppShell>
    );
  }

  const isMe = me?.id === user.id;

  // แยกโพสต์กับรีลจากรายการโพสต์ของผู้ใช้
  const postsOnly = posts.filter((p) => p.media_type !== "video");
  const reelsOnly = posts.filter((p) => p.media_type === "video");

  return (
    <AppShell>
      <div className="space-y-5">
        <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] card-motion">
          <CoverBanner value={user.cover_url} className="rounded-none border-0" />
          <div className="-mt-10 flex flex-wrap items-end gap-4 px-5 pb-5">
            <UserAvatar value={user.avatar_url} size={88} className="border-4 border-card" />
            <div className="min-w-0 flex-1">
              <h1 className="brush text-3xl text-primary-deep">
                {user.display_name || user.username}
              </h1>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => void copyLink()}>
                🔗 คัดลอกลิงก์โปรไฟล์
              </Button>
              {isMe ? (
                <Link to="/profile/edit">
                  <Button size="sm">🎨 แก้ไขโปรไฟล์</Button>
                </Link>
              ) : (
                <>
                  <Button size="sm" onClick={() => void startChat()}>
                    📲 ไลน์
                  </Button>
                  <Button
                    size="sm"
                    variant={friendSent ? "secondary" : undefined}
                    disabled={friendBusy || friendSent}
                    onClick={() => void handleAddFriend()}
                  >
                    {friendBusy ? "⏳ กำลังส่ง..." : friendSent ? "ส่งคำขอแล้ว" : "➕ แอดเพื่อน"}
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2 border-t border-border px-5 py-4 text-sm">
            {user.bio && <p className="whitespace-pre-wrap">💬 {user.bio}</p>}
            {user.location && <p className="text-muted-foreground">📍 {user.location}</p>}
            {user.website && (
              <p>
                🌐{" "}
                <a
                  href={user.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="text-primary-deep hover:underline"
                >
                  {user.website}
                </a>
              </p>
            )}
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {links.map((l, i) => (
                  <a
                    key={i}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground hover:bg-accent"
                  >
                    🔗 {l.label || l.url}
                  </a>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              🗓️ เข้าร่วมเมื่อ {new Date(user.created_at).toLocaleDateString("th-TH")}
            </p>
          </div>
        </section>

        {/* แท็บแยก โพสต์ / รีล */}
        <Tabs defaultValue="posts">
          <TabsList aria-label="เลือกแสดง">
            <TabsTrigger value="posts">📮 โพสต์ ({postsOnly.length})</TabsTrigger>
            <TabsTrigger value="reels">🎬 รีล ({reelsOnly.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="posts">
            <h2 className="brush text-2xl text-primary-deep mt-3">โพสต์</h2>
            {postsOnly.length === 0 && (
              <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
                🌱 ยังไม่มีโพสต์
              </div>
            )}
            {postsOnly.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </TabsContent>

          <TabsContent value="reels">
            <h2 className="brush text-2xl text-primary-deep mt-3">รีล</h2>
            {reelsOnly.length === 0 && (
              <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
                🌱 ยังไม่มีรีล
              </div>
            )}
            {reelsOnly.map((r) => (
              <div key={r.id} className="mb-4">
                {/* ถ้าอยากให้แสดงการ์ดรีลเต็มๆ ให้ใช้ ReelCard */}
                <ReelCard reel={r as any} active={false} />
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
