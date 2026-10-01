import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fetchPosts } from "@/lib/queries";
import { htmlToText } from "@/lib/sanitize";

export const Route = createFileRoute("/ai")({
  head: () => ({
    meta: [
      { title: "✦ ผู้ช่วย AI — Fā Taek Social" },
      {
        name: "description",
        content:
          "ผู้ช่วย AI ของ Fā Taek Social สรุปข่าว ค้นข้อมูลในสารานุกรมเสรี หรือเลือกบุคลิกผู้ช่วยได้ตามใจ",
      },
      { property: "og:title", content: "✦ ผู้ช่วย AI — Fā Taek Social" },
      {
        property: "og:description",
        content: "สรุปข่าว ถามสารานุกรมเสรี และผู้ช่วยส่วนตัวในที่เดียว",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AiPage,
});

type Msg = { role: "user" | "assistant"; content: string };
type Thread = { id: string; title: string; updatedAt: number; messages: Msg[] };

const MODES = [
  { id: "news", emoji: "📰", label: "สรุปข่าว" },
  { id: "encyclopedia", emoji: "📚", label: "ผู้ช่วยสารานุกรม" },
  { id: "assistant", emoji: "✦", label: "ผู้ช่วยส่วนตัว" },
] as const;

const PERSONAS = [
  { id: "friendly", label: "🙂 เป็นกันเอง" },
  { id: "expert", label: "🎓 ผู้เชี่ยวชาญ" },
  { id: "teacher", label: "🧑‍🏫 ครูสอนทีละขั้น" },
  { id: "editor", label: "✍️ บรรณาธิการ" },
] as const;

const STORE_KEY = "fa_ai_threads";

function loadThreads(): Thread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Thread[];
    return Array.isArray(arr)
      ? arr.filter((t) => t && typeof t.id === "string" && Array.isArray(t.messages))
      : [];
  } catch {
    return [];
  }
}

function saveThreads(threads: Thread[]) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(threads));
  } catch {
    /* ignore */
  }
}

function newThread(): Thread {
  return {
    id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: "บทสนทนาใหม่",
    updatedAt: Date.now(),
    messages: [],
  };
}

function AiPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<string>("assistant");
  const [persona, setPersona] = useState<string>("friendly");
  const [userName, setUserName] = useState("");
  const [aiName, setAiName] = useState("✦ J.Reel");
  const [articleId, setArticleId] = useState("");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const touchStartX = useRef<number | null>(null);
  const booted = useRef(false);

  const { data: articles = [] } = useQuery({
    queryKey: ["posts", "encyclopedia"],
    queryFn: () => fetchPosts("encyclopedia"),
  });

  // Boot: load threads once (guarded against StrictMode double-mount)
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const existing = loadThreads();
    if (existing.length) {
      setThreads(existing);
      setActiveId(existing[0]!.id);
    } else {
      const t = newThread();
      setThreads([t]);
      setActiveId(t.id);
      saveThreads([t]);
    }
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeId]);

  const active = useMemo(
    () => threads.find((t) => t.id === activeId) ?? null,
    [threads, activeId],
  );
  const messages = active?.messages ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  const updateThreads = (fn: (prev: Thread[]) => Thread[]) => {
    setThreads((prev) => {
      const next = fn(prev);
      saveThreads(next);
      return next;
    });
  };

  const setActiveMessages = (msgs: Msg[]) => {
    updateThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeId) return t;
        const firstUser = msgs.find((m) => m.role === "user");
        return {
          ...t,
          messages: msgs,
          updatedAt: Date.now(),
          title:
            t.title === "บทสนทนาใหม่" && firstUser
              ? firstUser.content.slice(0, 40)
              : t.title,
        };
      }),
    );
  };

  const startNewChat = () => {
    const t = newThread();
    updateThreads((prev) => [t, ...prev]);
    setActiveId(t.id);
    setDrawerOpen(false);
    setSearchOpen(false);
  };

  const openThread = (id: string) => {
    setActiveId(id);
    setDrawerOpen(false);
    setSearchOpen(false);
  };

  const deleteThread = (id: string) => {
    updateThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        const t = newThread();
        setActiveId(t.id);
        return [t];
      }
      if (id === activeId) setActiveId(next[0]!.id);
      return next;
    });
  };

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [threads, searchQuery]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const article = articles.find((a) => a.id === articleId);
    const context = article
      ? `หัวข้อ: ${article.title ?? ""}\n\n${htmlToText(article.content_html).slice(0, 12000)}`
      : "";

    const next: Msg[] = [...messages, { role: "user", content: text }];
    setActiveMessages([...next, { role: "assistant", content: "" }]);
    setDraft("");
    setBusy(true);

    const nameInfo = `${userName ? `ชื่อผู้ใช้: ${userName}. ` : ""}${aiName ? `ชื่อของคุณคือ "${aiName}". ` : ""}`;

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next,
          mode,
          persona,
          context: `${nameInfo}${context ? `\n\n${context}` : ""}`,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const err = await res.text().catch(() => "");
        throw new Error(err || "เรียก AI ไม่สำเร็จ");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setActiveMessages([...next, { role: "assistant", content: acc }]);
      }
      if (!acc.trim()) {
        setActiveMessages([
          ...next,
          { role: "assistant", content: "ขออภัย ยังไม่มีคำตอบ ลองถามใหม่อีกครั้งนะ 🌱" },
        ]);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        toast.error((e as Error).message);
      }
      setActiveMessages(next);
    } finally {
      setBusy(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  };

  const activeMode = MODES.find((m) => m.id === mode)!;
  const activePersona = PERSONAS.find((p) => p.id === persona)!;

  const historyPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="font-semibold">💬 บทสนทนา</span>
        <button
          type="button"
          onClick={startNewChat}
          className="press rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
        >
          🆕 แชทใหม่
        </button>
      </div>
      <div className="stagger-children min-h-0 flex-1 overflow-y-auto p-2">
        {filteredThreads.length === 0 && (
          <p className="p-4 text-center text-sm text-muted-foreground">
            ไม่พบบทสนทนา 🌱
          </p>
        )}
        {filteredThreads.map((t) => (
          <div
            key={t.id}
            className={`animate-fade-in group flex items-center gap-1 rounded-xl px-3 py-2 text-sm ${
              t.id === activeId ? "bg-primary/10 font-medium" : "hover:bg-secondary"
            }`}
          >
            <button
              type="button"
              onClick={() => openThread(t.id)}
              className="press min-w-0 flex-1 truncate text-left"
            >
              {t.title}
              <span className="block text-xs font-normal text-muted-foreground">
                {new Date(t.updatedAt).toLocaleDateString("th-TH")}
              </span>
            </button>
            <button
              type="button"
              aria-label="ลบบทสนทนา"
              title="ลบบทสนทนา"
              onClick={() => deleteThread(t.id)}
              className="press shrink-0 rounded-full px-1.5 text-muted-foreground opacity-60 hover:text-destructive hover:opacity-100"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-background"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (dx > 70 && !drawerOpen) setDrawerOpen(true);
        if (dx < -70 && drawerOpen) setDrawerOpen(false);
      }}
    >
      {/* ===== Top bar ===== */}
      <header className="z-40 shrink-0 border-b border-border/60 bg-background/90 px-2 py-2 backdrop-blur-xl md:border-0 md:bg-transparent md:px-4 md:pb-0 md:pt-3">
        <div className="mx-auto flex h-12 max-w-4xl items-center gap-2 rounded-full border border-white/60 bg-white/40 px-3 shadow-[0_8px_32px_oklch(0.35_0.06_130_/_0.08)] backdrop-blur-xl md:h-14">
          <Link
            to="/"
            aria-label="กลับไปหน้าฟีด"
            title="กลับไปหน้าฟีด"
            className="press shrink-0 rounded-full px-2 py-1 text-lg hover:bg-secondary md:text-xl"
          >
            ⬅️
          </Link>
          <button
            type="button"
            aria-label="เมนูแชท"
            title="เมนูแชท"
            onClick={() => setDrawerOpen(true)}
            className="press shrink-0 rounded-full px-2 py-1 text-lg hover:bg-secondary md:text-xl"
          >
            ☰
          </button>
          <div className="min-w-0 flex-1 truncate text-center">
            <span className="brush text-base text-primary-deep md:text-lg">
              {aiName || "✦ ผู้ช่วย AI"}
            </span>
            <span className="ml-1 hidden text-xs text-muted-foreground sm:inline">
              {activeMode.emoji} {activeMode.label} · {activePersona.label}
            </span>
          </div>
          <button
            type="button"
            aria-label="เริ่มแชทใหม่"
            title="เริ่มแชทใหม่"
            onClick={startNewChat}
            className="press shrink-0 rounded-full px-2 py-1 text-lg hover:bg-secondary md:text-xl"
          >
            🆕
          </button>
          <button
            type="button"
            aria-label="ค้นหาแชท"
            title="ค้นหาแชท"
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchQuery("");
            }}
            className="press shrink-0 rounded-full px-2 py-1 text-lg hover:bg-secondary md:text-xl"
          >
            🔍
          </button>
        </div>
        {searchOpen && (
          <div className="mx-auto mt-2 max-w-4xl animate-scale-in rounded-3xl border border-white/60 bg-white/85 p-2 shadow-xl backdrop-blur-xl">
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาในประวัติแชท..."
              className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/40"
            />
            <div className="max-h-64 overflow-y-auto">{historyPanel}</div>
          </div>
        )}
      </header>

      {/* ===== Body: desktop sidebar + chat ===== */}
      <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 gap-4 overflow-hidden md:px-4 md:py-3">
        {/* Desktop history sidebar */}
        <aside className="hidden w-64 shrink-0 overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] md:block">
          {historyPanel}
        </aside>

        {/* Chat column */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-card px-4 py-5 md:rounded-3xl md:border md:border-border md:shadow-[var(--shadow-card)]">
            {messages.length === 0 && (
              <div className="py-10 text-center">
                <div className="animate-pop text-4xl">✦</div>
                <p className="mt-2 text-muted-foreground">
                  สวัสดี{userName ? ` คุณ${userName}` : ""}! เริ่มพิมพ์คำถามได้เลย
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {activeMode.emoji} {activeMode.label} · {activePersona.label}
                </p>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`animate-fade-in flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap px-4 py-2 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "rounded-2xl bg-primary text-primary-foreground"
                      : "text-foreground"
                  }`}
                >
                  {m.content || (busy ? "✦ กำลังคิด..." : "")}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* ===== Bottom composer ===== */}
          <div className="relative z-30 flex shrink-0 items-end gap-2 border-t border-border/70 bg-background/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_oklch(0.35_0.03_130_/_0.08)] backdrop-blur-xl md:mt-3 md:rounded-2xl md:border md:p-2 md:shadow-[var(--shadow-card)]">
            {plusOpen && (
              <div className="animate-scale-in absolute bottom-full left-0 mb-2 w-72 space-y-2 rounded-3xl border border-white/60 bg-white/85 p-3 shadow-xl backdrop-blur-xl origin-bottom-left">
                <p className="px-1 text-xs font-semibold text-muted-foreground">
                  ⚡ ปรับแบบเร็ว
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`press rounded-full border px-3 py-1 text-xs ${
                        mode === m.id
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "border-border bg-card hover:bg-secondary"
                      }`}
                    >
                      {m.emoji} {m.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PERSONAS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPersona(p.id)}
                      className={`press rounded-full border px-3 py-1 text-xs ${
                        persona === p.id
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "border-border bg-card hover:bg-secondary"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                {mode === "encyclopedia" && (
                  <select
                    aria-label="เลือกบทความสารานุกรม"
                    value={articleId}
                    onChange={(e) => setArticleId(e.target.value)}
                    className="h-9 w-full rounded-xl border border-input bg-background px-2 text-xs"
                  >
                    <option value="">📚 เลือกบทความอ้างอิง (ถ้ามี)</option>
                    {articles.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title ?? "ไม่มีชื่อเรื่อง"}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPlusOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="press w-full rounded-xl border border-border bg-card px-3 py-1.5 text-left text-xs hover:bg-secondary"
                >
                  ⚙️ ตั้งค่าชื่อ & บุคลิกแบบละเอียด
                </button>
              </div>
            )}
            <button
              type="button"
              aria-label="เพิ่มข้อมูลหรือปรับตั้งค่า"
              title="เพิ่มข้อมูลหรือปรับตั้งค่า"
              onClick={() => setPlusOpen((v) => !v)}
              className={`press size-11 shrink-0 rounded-2xl border text-xl shadow-[var(--shadow-card)] ${
                plusOpen
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-secondary"
              }`}
            >
              {plusOpen ? "✖️" : "➕"}
            </button>
            <Textarea
              ref={inputRef}
              rows={1}
              value={draft}
              placeholder="พิมพ์ข้อความถึงผู้ช่วย ✦"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl bg-card"
            />
            {busy ? (
              <Button
                variant="secondary"
                className="h-11 shrink-0 rounded-2xl"
                onClick={() => abortRef.current?.abort()}
              >
                ⏹️
              </Button>
            ) : (
              <Button
                aria-label="ส่งข้อความ"
                className="h-11 shrink-0 rounded-2xl px-3 sm:px-4"
                disabled={!draft.trim()}
                onClick={() => void send()}
              >
                <span className="sm:hidden">➤</span>
                <span className="hidden sm:inline">✦ ส่ง</span>
              </Button>
            )}
          </div>
        </main>
      </div>

      {/* ===== Drawer (mobile + ☰) ===== */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="ปิดเมนู"
            className="absolute inset-0 bg-foreground/30 backdrop-blur-sm animate-fade-in"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] animate-slide-in-right flex-col rounded-r-3xl border-r border-white/60 bg-white/90 shadow-2xl backdrop-blur-xl">
            <div className="border-b border-border p-3">
              <div className="stagger-children space-y-1">
                <button
                  type="button"
                  onClick={startNewChat}
                  className="press flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  🆕 เริ่มแชทใหม่
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(true);
                    setDrawerOpen(false);
                  }}
                  className="press flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  🔍 ค้นหาแชท
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLibraryOpen(true);
                    setDrawerOpen(false);
                  }}
                  className="press flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  📚 Library (สารานุกรม)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(true);
                    setDrawerOpen(false);
                  }}
                  className="press flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  ⚙️ ตั้งค่า (โหมด/บุคลิก/ชื่อ)
                </button>
              </div>
            </div>
            <p className="px-4 pt-3 text-xs font-semibold text-muted-foreground">
              🕘 ประวัติแชท
            </p>
            <div className="min-h-0 flex-1 overflow-hidden">{historyPanel}</div>
          </div>
        </div>
      )}

      {/* ===== Settings sheet ===== */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="ปิดตั้งค่า"
            className="absolute inset-0 bg-foreground/30 backdrop-blur-sm animate-fade-in"
            onClick={() => setSettingsOpen(false)}
          />
          <div className="animate-slide-up relative w-full max-w-md space-y-4 rounded-t-3xl border border-white/60 bg-white/90 p-5 shadow-2xl backdrop-blur-xl md:rounded-3xl">
            <h2 className="brush text-xl text-primary-deep">⚙️ ตั้งค่าผู้ช่วย</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                ชื่อของเรา
                <input
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="เช่น อดิล"
                  className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="text-sm">
                ชื่อ AI
                <input
                  value={aiName}
                  onChange={(e) => setAiName(e.target.value)}
                  placeholder="✦ J.Reel"
                  className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                />
              </label>
            </div>
            <div>
              <p className="mb-1 text-sm">โหมด</p>
              <div className="flex flex-wrap gap-1.5">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`press rounded-full border px-3 py-1.5 text-xs ${
                      mode === m.id
                        ? "border-transparent bg-primary text-primary-foreground"
                        : "border-border bg-card hover:bg-secondary"
                    }`}
                  >
                    {m.emoji} {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm">บุคลิก</p>
              <div className="flex flex-wrap gap-1.5">
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPersona(p.id)}
                    className={`press rounded-full border px-3 py-1.5 text-xs ${
                      persona === p.id
                        ? "border-transparent bg-primary text-primary-foreground"
                        : "border-border bg-card hover:bg-secondary"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <Button className="w-full rounded-2xl" onClick={() => setSettingsOpen(false)}>
              ✅ เสร็จสิ้น
            </Button>
          </div>
        </div>
      )}

      {/* ===== Library sheet ===== */}
      {libraryOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="ปิด Library"
            className="absolute inset-0 bg-foreground/30 backdrop-blur-sm animate-fade-in"
            onClick={() => setLibraryOpen(false)}
          />
          <div className="animate-slide-up relative flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-3xl border border-white/60 bg-white/90 p-5 shadow-2xl backdrop-blur-xl md:rounded-3xl">
            <h2 className="brush text-xl text-primary-deep">📚 Library — สารานุกรมเสรี</h2>
            <p className="text-xs text-muted-foreground">
              เลือกบทความเพื่อใช้เป็นข้อมูลอ้างอิงในแชทนี้
            </p>
            <div className="stagger-children mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto">
              {articles.length === 0 && (
                <p className="p-4 text-center text-sm text-muted-foreground">
                  ยังไม่มีบทความ 🌱
                </p>
              )}
              {articles.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setArticleId(a.id);
                    setMode("encyclopedia");
                    setLibraryOpen(false);
                    toast.success(`เลือกอ้างอิง: ${a.title ?? "บทความ"}`);
                  }}
                  className={`press w-full rounded-xl border px-3 py-2 text-left text-sm ${
                    articleId === a.id
                      ? "border-transparent bg-primary/10 font-medium"
                      : "border-border bg-card hover:bg-secondary"
                  }`}
                >
                  📄 {a.title ?? "ไม่มีชื่อเรื่อง"}
                </button>
              ))}
            </div>
            <Button
              variant="secondary"
              className="mt-3 w-full rounded-2xl"
              onClick={() => setLibraryOpen(false)}
            >
              ปิด
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
