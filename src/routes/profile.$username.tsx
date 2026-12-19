import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import {
  CalendarDays,
  Globe,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Search,
  Send,
  Share2,
  UserCheck,
  UserPlus,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { PostCard } from "@/components/PostCard";
import { CoverBanner, UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchFollowCounts,
  fetchFollowStatus,
  fetchPostsByAuthor,
  fetchProfileByUsername,
  followProfile,
  unfollowProfile,
  type ReelRow,
} from "@/lib/queries";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReelCard } from "@/components/ReelCard";
import { formatDateFT } from "@/lib/ft-date";
import { getStatus } from "@/lib/status";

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
  const { data: followCounts } = useQuery({
    queryKey: ["follow-counts", user?.id],
    queryFn: () => fetchFollowCounts(user!.id),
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

  // แชร์โปรไฟล์: ใช้ Web Share API ถ้ามี (มือถือ) ไม่งั้นคัดลอกลิงก์แทน
  const shareProfile = async () => {
    const url = `${window.location.origin}/profile/${username}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: user?.display_name || username, url });
        return;
      } catch {
        // ผู้ใช้ยกเลิกการแชร์ -> ตกไปคัดลอกลิงก์
      }
    }
    void copyLink();
  };

  const inviteFriends = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      toast.success("คัดลอกลิงก์เชิญเพื่อนแล้ว");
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
  const followers = followCounts?.followers ?? 0;
  const following = followCounts?.following ?? 0;
  const postsOnly = posts.filter((p) => p.kind !== "reel");
  const reelsOnly = posts.filter((p) => p.kind === "reel");

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="grid gap-6 lg:grid-cols-2">
          {/* มือถือ: ปกอยู่บน / เดสก์ท็อป: ปกอยู่ฝั่งขวา */}
          <div className="lg:order-2">
            <CoverBanner
              value={user.cover_url}
              className="h-44 rounded-3xl border-0 bg-muted sm:h-56 lg:h-[340px]"
            />
          </div>

          <div className="relative -mt-12 space-y-4 lg:order-1 lg:mt-0">
            <div className="flex items-end justify-between px-1">
              <UserAvatar
                value={user.avatar_url}
                size={96}
                status={user.status}
                className="border-4 border-background shadow-[var(--shadow-card)]"
              />
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="คัดลอกลิงก์"
                  title="คัดลอกลิงก์"
                  onClick={() => void copyLink()}
                >
                  <Link2 className="size-5" />
                </Button>
                {isMe && (
                  <Link
                    to="/profile/edit"
                    aria-label="แก้ไขโปรไฟล์"
                    title="แก้ไขโปรไฟล์"
                    className="press grid size-10 place-items-center rounded-full hover:bg-secondary"
                  >
                    <Pencil className="size-5" />
                  </Link>
                )}
              </div>
            </div>

            <div className="space-y-1 px-1">
              <h1 className="truncate text-3xl font-bold">{user.display_name || user.username}</h1>
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>@{user.username}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-foreground">
                  <span className={`size-2 rounded-full ${getStatus(user.status).dot}`} aria-hidden />
                  {getStatus(user.status).label}
                </span>
                <span aria-hidden>·</span>
                <span><b className="text-foreground">{followers}</b> ผู้ติดตาม</span>
              </p>
            </div>

            <div className="space-y-2 px-1 text-sm">
              {user.bio && <p className="whitespace-pre-wrap text-muted-foreground">{user.bio}</p>}
              {user.location && (
                <p className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" />{user.location}</p>
              )}
              {user.website && (
                <a
                  href={user.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-2 text-primary-deep hover:underline"
                >
                  <Globe className="size-4" />{user.website}
                </a>
              )}
              {links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {links.map((l, i) => (
                    <a
                      key={i}
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold hover:bg-accent"
                    >
                      <Link2 className="size-3" />{l.label || l.url}
                    </a>
                  ))}
                </div>
              )}
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" />{formatDateFT(user.created_at)}
              </p>
            </div>

            {/* กล่องสถิติ */}
            <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-3 text-center lg:max-w-md">
              <div>
                <div className="text-xl font-bold">{posts.length}</div>
                <div className="text-xs text-muted-foreground">โพสต์</div>
              </div>
              <div>
                <div className="text-xl font-bold">{followers}</div>
                <div className="text-xs text-muted-foreground">ผู้ติดตาม</div>
              </div>
              <div>
                <div className="text-xl font-bold">{following}</div>
                <div className="text-xs text-muted-foreground">กำลังติดตาม</div>
              </div>
            </div>

            {/* ปุ่มหลัก */}
            <div className="grid grid-cols-2 gap-3 lg:max-w-md">
              <Button
                className="h-12 gap-2 rounded-full bg-foreground text-background hover:bg-foreground/90"
                onClick={() => void shareProfile()}
              >
                <Share2 className="size-4" />แชร์โปรไฟล์
              </Button>
              {isMe ? (
                <Button variant="secondary" className="h-12 gap-2 rounded-full" onClick={() => void inviteFriends()}>
                  <Send className="size-4" />ชวนเพื่อน
                </Button>
              ) : (
                <Button
                  variant={followId ? "secondary" : "default"}
                  className="h-12 gap-2 rounded-full"
                  disabled={busy}
                  onClick={() => void toggleFollow()}
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : followId ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
                  {followId ? "กำลังติดตาม" : "ติดตาม"}
                </Button>
              )}
            </div>
          </div>
        </section>

        <Tabs defaultValue="posts">
          <TabsList
            aria-label="เลือกแสดง"
            className="h-auto w-full justify-start gap-6 rounded-none border-b border-border bg-transparent p-0"
          >
            <TabsTrigger
              value="posts"
              className="rounded-none border-b-2 border-transparent px-1 pb-3 text-base shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-bold data-[state=active]:shadow-none"
            >
              โพสต์ {postsOnly.length}
            </TabsTrigger>
            <TabsTrigger
              value="reels"
              className="rounded-none border-b-2 border-transparent px-1 pb-3 text-base shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-bold data-[state=active]:shadow-none"
            >
              รีล {reelsOnly.length}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="posts" className="space-y-4 pt-4">
            {postsOnly.length === 0 && <Empty>ยังไม่มีโพสต์</Empty>}
            {postsOnly.map((p) => <PostCard key={p.id} post={p} />)}
          </TabsContent>
          <TabsContent value="reels" className="space-y-4 pt-4">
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
