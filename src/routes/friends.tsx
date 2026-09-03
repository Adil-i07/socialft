import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchFriendships,
  getOrCreateConversation,
  lineLinkFrom,
  removeFriendship,
  respondFriendRequest,
  searchProfiles,
  sendFriendRequest,
  type MiniProfile,
} from "@/lib/queries";

export const Route = createFileRoute("/friends")({
  head: () => ({
    meta: [
      { title: "เพื่อน — Fā Taek Social" },
      {
        name: "description",
        content: "ค้นหาผู้ใช้ ส่งคำขอเป็นเพื่อน ตอบรับคำขอ และเริ่มแชทกับเพื่อนในชุมชน Fā Taek Social",
      },
      { property: "og:title", content: "เพื่อน — Fā Taek Social" },
      { property: "og:description", content: "ระบบเพื่อนและแชทของชุมชน Fā Taek" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FriendsPage,
});

function FriendsPage() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<MiniProfile[]>([]);

  const { data: rows = [] } = useQuery({
    queryKey: ["friendships", profile?.id],
    queryFn: () => fetchFriendships(profile!.id),
    enabled: !!profile,
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["friendships"] });

  const friends = rows.filter((r) => r.status === "accepted");
  const incoming = rows.filter((r) => r.status === "pending" && r.addressee_id === profile?.id);
  const outgoing = rows.filter((r) => r.status === "pending" && r.requester_id === profile?.id);

  const other = (r: (typeof rows)[number]) =>
    r.requester_id === profile?.id ? r.addressee : r.requester;

  const doSearch = async (value: string) => {
    setTerm(value);
    if (!profile) return;
    setFound(await searchProfiles(value, profile.id));
  };

  const invite = async (id: string) => {
    if (!profile) return;
    try {
      await sendFriendRequest(profile.id, id);
      toast.success("ส่งคำขอเป็นเพื่อนแล้ว 🤝");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ส่งคำขอไม่สำเร็จ");
    }
  };

  const openChat = async (otherId: string, socialLinks?: unknown) => {
    if (!profile) return;
    if (socialLinks !== undefined) {
      const line = lineLinkFrom(socialLinks);
      if (line) {
        window.location.href = line;
        return;
      }
      toast.info("เพื่อนคนนี้ยังไม่ได้ใส่ LINE — เปิดแชทในระบบแทน 💬");
    }
    try {
      const id = await getOrCreateConversation(profile.id, otherId);
      void navigate({ to: "/messages", search: { c: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "เปิดห้องแชทไม่สำเร็จ");
    }
  };

  if (!profile) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          🔑 เข้าสู่ระบบเพื่อใช้ระบบเพื่อน
        </div>
      </AppShell>
    );
  }

  const relatedIds = new Set(rows.map((r) => (r.requester_id === profile.id ? r.addressee_id : r.requester_id)));

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <h1 className="brush text-3xl text-primary-deep">🤝 เพื่อน</h1>
          <Link to="/messages" search={{ c: undefined }} className="ml-auto">
            <Button size="sm" variant="secondary">💬 ข้อความ</Button>
          </Link>
        </div>

        <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
          <h2 className="font-semibold">🔍 ค้นหาผู้ใช้</h2>
          <Input
            value={term}
            placeholder="พิมพ์ชื่อผู้ใช้..."
            onChange={(e) => void doSearch(e.target.value)}
          />
          <div className="space-y-2">
            {found.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-2xl bg-muted px-3 py-2">
                <UserAvatar value={p.avatar_url} size={32} />
                <Link to="/profile/$username" params={{ username: p.username }} className="font-medium hover:underline">
                  {p.username}
                </Link>
                {relatedIds.has(p.id) ? (
                  <span className="ml-auto text-xs text-muted-foreground">✅ เชื่อมต่อแล้ว</span>
                ) : (
                  <Button className="ml-auto" size="sm" onClick={() => void invite(p.id)}>
                    ➕ เพิ่มเพื่อน
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {incoming.length > 0 && (
          <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
            <h2 className="font-semibold">📥 คำขอเป็นเพื่อน ({incoming.length})</h2>
            {incoming.map((r) => (
              <div key={r.id} className="flex items-center gap-2 rounded-2xl bg-secondary px-3 py-2">
                <UserAvatar value={r.requester?.avatar_url} size={32} />
                <span className="font-medium">{r.requester?.username ?? "ผู้ใช้"}</span>
                <div className="ml-auto flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await respondFriendRequest(r.id, "accepted");
                      toast.success("เป็นเพื่อนกันแล้ว 🎉");
                      refresh();
                    }}
                  >
                    ✅ ตอบรับ
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await removeFriendship(r.id);
                      refresh();
                    }}
                  >
                    ❌ ปฏิเสธ
                  </Button>
                </div>
              </div>
            ))}
          </section>
        )}

        {outgoing.length > 0 && (
          <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
            <h2 className="font-semibold">📤 คำขอที่ส่งไป ({outgoing.length})</h2>
            {outgoing.map((r) => (
              <div key={r.id} className="flex items-center gap-2 rounded-2xl bg-muted px-3 py-2">
                <UserAvatar value={r.addressee?.avatar_url} size={32} />
                <span className="font-medium">{r.addressee?.username ?? "ผู้ใช้"}</span>
                <Button
                  className="ml-auto"
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await removeFriendship(r.id);
                    refresh();
                  }}
                >
                  🗑️ ยกเลิก
                </Button>
              </div>
            ))}
          </section>
        )}

        <section className="space-y-2">
          <h2 className="brush text-2xl text-primary-deep">👫 เพื่อนของฉัน ({friends.length})</h2>
          {friends.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
              🌱 ยังไม่มีเพื่อน ลองค้นหาผู้ใช้ด้านบนดูสิ
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {friends.map((r) => {
              const o = other(r);
              return (
                <div
                  key={r.id}
                  className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)] card-motion"
                >
                  <UserAvatar value={o?.avatar_url} size={44} />
                  <Link
                    to="/profile/$username"
                    params={{ username: o?.username ?? "" }}
                    className="font-semibold hover:underline"
                  >
                    {o?.username ?? "ผู้ใช้"}
                  </Link>
                  <div className="ml-auto flex gap-2">
                    <Button size="sm" onClick={() => void openChat(o!.id, o?.social_links)}>
                      📲 ไลน์
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => void openChat(o!.id)}>
                      💬 แชท
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await removeFriendship(r.id);
                        toast.success("ยกเลิกการเป็นเพื่อนแล้ว");
                        refresh();
                      }}
                    >
                      🗑️
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
