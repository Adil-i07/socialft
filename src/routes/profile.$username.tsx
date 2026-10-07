import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { CalendarDays, Globe, Link2, Loader2, MapPin, Pencil, Search, UserCheck, UserPlus } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { PostCard } from "@/components/PostCard";
import { CoverBanner, UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchFollows,
  fetchFollowStatus,
  fetchPostsByAuthor,
  fetchProfileByUsername,
  followProfile,
  unfollowProfile,
  type ReelRow,
} from "@/lib/queries";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReelCard } from "@/components/ReelCard";

export const Route = createFileRoute("/profile/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `โปรไฟล์ ${params.username} — Fā Taek Social` },
      { name: "description", content: `ดูโปรไฟล์ ผู้ติดตาม และโพสต์ทั้งหมดของ ${params.username} บน Fā Taek Social` },
      { property: "og:title", content: `โปรไฟล์ ${params.username} — Fā Taek Social` },
      { property: "og:description", content: `โพสต์และประวัติของ ${params.username}` },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

type SocialLink = { label?: string; url?: string };

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">{children}</div>;
}

function ProfilePage() {
  const { username } = Route.useParams();
  const { profile: me } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data: user, isLoading } = useQuery({
    queryKey: ["profile", username],
    queryFn: () => fetchProfileByUsername(username),
  });
  const { data: posts = [] } = useQuery({
    queryKey: ["profile-posts", user?.id],
    queryFn: () => fetchPostsByAuthor(user!.id),
    enabled: !!user?.id,
  });
  const { data: follows = [] } = useQuery({
    queryKey: ["follows", user?.id],
    queryFn: () => fetchFollows(user!.id),
    enabled: !!user?.id,
  });
  const { data: followId } = useQuery({
    queryKey: ["follow-status", me?.id, user?.id],
    queryFn: () => fetchFollowStatus(me!.id, user!.id),
    enabled: !!me && !!user && me.id !== user.id,
  });

  const links: SocialLink[] = Array.isArray(user?.social_links) ? (user!.social_links as SocialLink[]) : [];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/profile/${username}`);
      toast.success("คัดลอกลิงก์แล้ว");
    } catch {
      toast.error("คัดลอกไม่สำเร็จ");
    }
  };

  const toggleFollow = async () => {
    if (!me || !user) {
      toast.error("กรุณาเข้าสู่ระบบก่อน");
      return;
    }
    setBusy(true);
    try {
      if (followId) await unfollowProfile(me.id, user.id);
      else await followProfile(me.id, user.id);
      await qc.invalidateQueries({ queryKey: ["follow-status"] });
      await qc.invalidateQueries({ queryKey: ["follows"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="กำลังโหลด" />
      </AppShell>
    );
  }
  if (!user) {
    return (
      <AppShell>
        <Empty><Search className="mx-auto mb-2 size-6" />ไม่พบ “{username}”</Empty>
      </AppShell>
    );
  }

  const isMe = me?.id === user.id;
  const followers = follows.filter((f) => f.followee_id === user.id).length;
  const following = follows.filter((f) => f.follower_id === user.id).length;
  const postsOnly = posts.filter((p) => p.kind !== "reel");
  const reelsOnly = posts.filter((p) => p.kind === "reel");

  return (
    <AppShell>
      <div className="space-y-5">
        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <CoverBanner value={user.cover_url} className="rounded-none border-0" />
          <div className="-mt-10 flex flex-wrap items-end gap-4 px-5 pb-4">
            <UserAvatar value={user.avatar_url} size={88} className="border-4 border-card" />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl font-bold">{user.display_name || user.username}</h1>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="icon" aria-label="คัดลอกลิงก์" title="คัดลอกลิงก์" onClick={() => void copyLink()}>
                <Link2 className="size-4" />
              </Button>
              {isMe ? (
                <Link to="/profile/edit">
                  <Button size="icon" aria-label="แก้ไขโปรไฟล์" title="แก้ไขโปรไฟล์"><Pencil className="size-4" /></Button>
                </Link>
              ) : (
                <Button size="sm" variant={followId ? "secondary" : "default"} disabled={busy} onClick={() => void toggleFollow()}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : followId ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
                  {followId ? "กำลังติดตาม" : "ติดตาม"}
                </Button>
              )}
            </div>
          </div>
          <div className="flex gap-6 px-5 pb-3 text-sm">
            <span><b>{posts.length}</b> <span className="text-muted-foreground">โพสต์</span></span>
            <span><b>{followers}</b> <span className="text-muted-foreground">ผู้ติดตาม</span></span>
            <span><b>{following}</b> <span className="text-muted-foreground">กำลังติดตาม</span></span>
          </div>
          <div className="space-y-2 border-t border-border px-5 py-4 text-sm">
            {user.bio && <p className="whitespace-pre-wrap">{user.bio}</p>}
            {user.location && <p className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-4" />{user.location}</p>}
            {user.website && (
              <a href={user.website} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1.5 text-primary-deep hover:underline">
                <Globe className="size-4" />{user.website}
              </a>
            )}
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {links.map((l, i) => (
                  <a key={i} href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold hover:bg-accent">
                    <Link2 className="size-3" />{l.label || l.url}
                  </a>
                ))}
              </div>
            )}
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" />{new Date(user.created_at).toLocaleDateString("th-TH")}
            </p>
          </div>
        </section>

        <Tabs defaultValue="posts">
          <TabsList aria-label="เลือกแสดง">
            <TabsTrigger value="posts">โพสต์ {postsOnly.length}</TabsTrigger>
            <TabsTrigger value="reels">รีล {reelsOnly.length}</TabsTrigger>
          </TabsList>
          <TabsContent value="posts" className="space-y-4 pt-3">
            {postsOnly.length === 0 && <Empty>ยังไม่มีโพสต์</Empty>}
            {postsOnly.map((p) => <PostCard key={p.id} post={p} />)}
          </TabsContent>
          <TabsContent value="reels" className="space-y-4 pt-3">
            {reelsOnly.length === 0 && <Empty>ยังไม่มีรีล</Empty>}
            {reelsOnly.map((r) => (
              <ReelCard key={r.id} reel={{ ...r, saves: [] } as ReelRow} active={false} />
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
