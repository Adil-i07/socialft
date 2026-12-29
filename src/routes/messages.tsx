import { ListSkeleton } from "@/components/skeletons";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, MessageCircle, Search, Sprout, Hand, Clock, Send } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchConversations,
  fetchMessages,
  getOrCreateConversation,
  searchProfiles,
  type MiniProfile,
} from "@/lib/queries";

export const Route = createFileRoute("/messages")({
  validateSearch: (search: Record<string, unknown>) => ({
    c: typeof search["c"] === "string" ? (search["c"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "ข้อความ — Fā Taek Social" },
      {
        name: "description",
        content: "ห้องแชทส่วนตัวแบบเรียลไทม์ พูดคุยกับเพื่อน ๆ ในชุมชน Fā Taek Social",
      },
      { property: "og:title", content: "ข้อความ — Fā Taek Social" },
      { property: "og:description", content: "แชทเรียลไทม์กับเพื่อนในชุมชน" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { c: activeId } = Route.useSearch();

  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<MiniProfile[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading: conversationsLoading } = useQuery({
    queryKey: ["conversations", profile?.id],
    queryFn: () => fetchConversations(profile!.id),
    enabled: !!profile,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ["messages", activeId],
    queryFn: () => fetchMessages(activeId!),
    enabled: !!activeId,
  });

  const active = conversations.find((c) => c.id === activeId) ?? null;

  // เรียลไทม์: ข้อความใหม่ในทุกห้องของเรา
  useEffect(() => {
    if (!profile) return;
    const channel = supabase
      .channel(`fatak-messages-${profile.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        void qc.invalidateQueries({ queryKey: ["messages"] });
        void qc.invalidateQueries({ queryKey: ["conversations"] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [profile, qc]);

  // ทำเครื่องหมายว่าอ่านแล้ว
  useEffect(() => {
    if (!profile || !activeId) return;
    void supabase
      .from("conversation_participants")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", activeId)
      .eq("user_id", profile.id)
      .then(() => qc.invalidateQueries({ queryKey: ["conversations"] }));
  }, [profile, activeId, messages.length, qc]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, activeId]);

  useEffect(() => {
    if (!profile) return;
    const t = setTimeout(() => {
      void searchProfiles(term, profile.id).then(setFound);
    }, 250);
    return () => clearTimeout(t);
  }, [term, profile]);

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
        <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <KeyRound className="size-6" aria-hidden />
          กรุณาเข้าสู่ระบบเพื่อใช้งานข้อความ
        </div>
      </AppShell>
    );
  }

  const openWith = async (otherId: string) => {
    try {
      const id = await getOrCreateConversation(profile.id, otherId);
      setTerm("");
      setFound([]);
      void qc.invalidateQueries({ queryKey: ["conversations"] });
      void navigate({ to: "/messages", search: { c: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "เปิดห้องแชทไม่สำเร็จ");
    }
  };

  const send = async () => {
    const content = text.trim();
    if (!content || !activeId) return;
    if (content.length > 2000) {
      toast.error("ข้อความยาวเกิน 2000 ตัวอักษร");
      return;
    }
    setText("");
    const { error } = await supabase
      .from("messages")
      .insert({ conversation_id: activeId, sender_id: profile.id, content });
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["messages", activeId] });
    void qc.invalidateQueries({ queryKey: ["conversations"] });
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
          <MessageCircle className="size-7" aria-hidden />
          ข้อความ
        </h1>

        <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
          {/* รายการบทสนทนา */}
          <aside className="space-y-2 rounded-3xl border border-border bg-card p-3 shadow-[var(--shadow-card)] animate-fade-in">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                className="pl-9"
                placeholder="ค้นหาผู้ใช้เพื่อเริ่มแชท"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </div>
            {found.length > 0 && (
              <div className="space-y-1 rounded-2xl bg-muted p-2">
                {found.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => void openWith(p.id)}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-card"
                  >
                    <UserAvatar value={p.avatar_url} size={28} />
                    {p.username}
                  </button>
                ))}
              </div>
            )}

            {conversationsLoading && <ListSkeleton count={4} />}

            {!conversationsLoading && conversations.length === 0 && (
              <p className="flex items-center gap-1.5 p-3 text-sm text-muted-foreground">
                <Sprout className="size-4" aria-hidden />
                ยังไม่มีบทสนทนา ลองค้นหาเพื่อนด้านบน
              </p>
            )}

            {conversations.map((c) => {
              const other = c.others[0];
              const isActive = c.id === activeId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void navigate({ to: "/messages", search: { c: c.id } })}
                  className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left transition-colors ${
                    isActive ? "bg-primary text-primary-foreground" : "hover:bg-secondary"
                  }`}
                >
                  <UserAvatar value={other?.avatar_url} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {other?.username ?? "ผู้ใช้"}
                    </span>
                    <span className="block truncate text-xs opacity-80">
                      {c.lastMessage ?? "เริ่มบทสนทนากันเลย"}
                    </span>
                  </span>
                  {c.unread && !isActive && (
                    <span
                      aria-label="ข้อความใหม่"
                      title="ข้อความใหม่"
                      className="size-2 shrink-0 rounded-full bg-primary"
                    />
                  )}
                </button>
              );
            })}
          </aside>

          {/* กล่องข้อความ */}
          <section className="flex min-h-[26rem] flex-col rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] animate-fade-in">
            {!activeId ? (
              <div className="grid flex-1 place-items-center p-10 text-center text-muted-foreground">
                <span className="flex flex-col items-center gap-2">
                  <MessageCircle className="size-6" aria-hidden />
                  เลือกบทสนทนาทางซ้าย หรือค้นหาผู้ใช้เพื่อเริ่มแชท
                </span>
              </div>
            ) : (
              <>
                <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                  <UserAvatar value={active?.others[0]?.avatar_url} size={34} />
                  <span className="font-semibold">{active?.others[0]?.username ?? "บทสนทนา"}</span>
                </header>

                <div className="flex-1 space-y-2 overflow-y-auto p-4" style={{ maxHeight: "24rem" }}>
                  {messagesLoading && <ListSkeleton count={4} />}
                  {!messagesLoading && messages.length === 0 && (
                    <p className="flex items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
                      <Hand className="size-4" aria-hidden />
                      ยังไม่มีข้อความ ทักทายกันก่อนเลย
                    </p>
                  )}
                  {messages.map((m) => {
                    const mine = m.sender_id === profile.id;
                    return (
                      <div key={m.id} className={`flex animate-fade-in ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                            mine
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.content}</p>
                          <span className="mt-1 flex items-center gap-1 text-[0.65rem] opacity-70">
                            <Clock className="size-3" aria-hidden />
                            {new Date(m.created_at).toLocaleTimeString("th-TH", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                <div className="flex gap-2 border-t border-border p-3">
                  <Input
                    value={text}
                    maxLength={2000}
                    placeholder="พิมพ์ข้อความ..."
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void send();
                      }
                    }}
                  />
                  <Button className="gap-1.5" onClick={() => void send()}>
                    <Send className="size-4" aria-hidden />
                    ส่ง
                  </Button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
