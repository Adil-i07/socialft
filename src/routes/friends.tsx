import { ListSkeleton } from "@/components/skeletons";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogIn, Search, UserCheck, UserPlus, Users } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { fetchFollows, followProfile, searchProfiles, unfollowProfile, type MiniProfile } from "@/lib/queries";

export const Route = createFileRoute("/friends")({
  head: () => ({
    meta: [
      { title: "การติดตาม — Fā Taek Social" },
      { name: "description", content: "ค้นหาบัญชี ดูผู้ติดตามและบัญชีที่คุณกำลังติดตามบน Fā Taek Social" },
      { property: "og:title", content: "การติดตาม — Fā Taek Social" },
      { property: "og:description", content: "ผู้ติดตามและกำลังติดตามในชุมชน Fā Taek" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FollowPage,
});

function FollowPage() {
  const { profile, loading: authLoading } = useAuth();
  const qc = useQueryClient();
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<MiniProfile[]>([]);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["follows", profile?.id],
    queryFn: () => fetchFollows(profile!.id),
    enabled: !!profile,
  });

  if (authLoading) {
    return (
      <AppShell>
        <ListSkeleton count={7} />
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <LogIn className="mx-auto mb-2 size-6" />
          <Link to="/auth" className="font-semibold text-primary-deep hover:underline">เข้าสู่ระบบ</Link>
        </div>
      </AppShell>
    );
  }

  const following = rows.filter((r) => r.follower_id === profile.id);
  const followers = rows.filter((r) => r.followee_id === profile.id);
  const followingIds = new Set(following.map((r) => r.followee_id));

  const toggle = async (id: string) => {
    try {
      if (followingIds.has(id)) await unfollowProfile(profile.id, id);
      else await followProfile(profile.id, id);
      await qc.invalidateQueries({ queryKey: ["follows"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ไม่สำเร็จ");
    }
  };

  const Row = ({ p }: { p: MiniProfile | null }) => {
    if (!p) return null;
    const on = followingIds.has(p.id);
    return (
      <div className="flex items-center gap-3 border-b border-border px-1 py-2.5 last:border-0">
        <UserAvatar value={p.avatar_url} size={40} />
        <Link to="/profile/$username" params={{ username: p.username }} className="min-w-0 flex-1 truncate font-medium hover:underline">
          {p.username}
        </Link>
        <Button size="sm" variant={on ? "secondary" : "default"} onClick={() => void toggle(p.id)}>
          {on ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
          {on ? "กำลังติดตาม" : "ติดตาม"}
        </Button>
      </div>
    );
  };

  const Empty = () => (
    <div className="p-10 text-center text-muted-foreground"><Users className="mx-auto size-6" /></div>
  );

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={term}
            placeholder="ค้นหาบัญชี"
            aria-label="ค้นหาบัญชี"
            className="rounded-xl pl-9"
            onChange={async (e) => {
              setTerm(e.target.value);
              setFound(await searchProfiles(e.target.value, profile.id));
            }}
          />
        </div>
        {term.trim() ? (
          <div className="rounded-2xl border border-border bg-card px-3">
            {found.length === 0 ? <Empty /> : found.map((p) => <Row key={p.id} p={p} />)}
          </div>
        ) : (
          <Tabs defaultValue="following">
            <TabsList className="w-full">
              <TabsTrigger value="following" className="flex-1">กำลังติดตาม {following.length}</TabsTrigger>
              <TabsTrigger value="followers" className="flex-1">ผู้ติดตาม {followers.length}</TabsTrigger>
            </TabsList>
            <TabsContent value="following" className="rounded-2xl border border-border bg-card px-3">
              {isLoading ? <ListSkeleton /> : following.length === 0 ? <Empty /> : following.map((r) => <Row key={r.id} p={r.followee} />)}
            </TabsContent>
            <TabsContent value="followers" className="rounded-2xl border border-border bg-card px-3">
              {isLoading ? <ListSkeleton /> : followers.length === 0 ? <Empty /> : followers.map((r) => <Row key={r.id} p={r.follower} />)}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppShell>
  );
}
