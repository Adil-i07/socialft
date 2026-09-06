import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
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

const MODES = [
  { id: "news", emoji: "📰", label: "สรุปข่าว", hint: "วางข่าวหรือถามประเด็นข่าว แล้วให้ AI สรุปให้" },
  {
    id: "encyclopedia",
    emoji: "📚",
    label: "ผู้ช่วยสารานุกรม",
    hint: "เลือกบทความ แล้วถามเจาะลึกจากเนื้อหาในบทความนั้น",
  },
  { id: "assistant", emoji: "✦", label: "ผู้ช่วยส่วนตัว", hint: "คุยได้ทุกเรื่อง ช่วยคิด ช่วยเขียน" },
] as const;

const PERSONAS = [
  { id: "friendly", label: "🙂 เป็นกันเอง" },
  { id: "expert", label: "🎓 ผู้เชี่ยวชาญ" },
  { id: "teacher", label: "🧑‍🏫 ครูสอนทีละขั้น" },
  { id: "editor", label: "✍️ บรรณาธิการ" },
] as const;

function AiPage() {
  const [mode, setMode] = useState<string>("assistant");
  const [persona, setPersona] = useState<string>("friendly");
  const [articleId, setArticleId] = useState<string>("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { data: articles = [] } = useQuery({
    queryKey: ["posts", "encyclopedia"],
    queryFn: () => fetchPosts("encyclopedia"),
    enabled: mode === "encyclopedia",
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const article = articles.find((a) => a.id === articleId);
    const context = article
      ? `หัวข้อ: ${article.title ?? ""}\n\n${htmlToText(article.content_html).slice(0, 12000)}`
      : "";

    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setDraft("");
    setBusy(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, mode, persona, context }),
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
        setMessages([...next, { role: "assistant", content: acc }]);
      }
      if (!acc.trim()) {
        setMessages([...next, { role: "assistant", content: "ขออภัย ยังไม่มีคำตอบ ลองถามใหม่อีกครั้งนะ 🌱" }]);
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        setMessages(next);
      } else {
        setMessages(next);
        toast.error((e as Error).message);
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const activeMode = MODES.find((m) => m.id === mode)!;

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="brush text-3xl text-primary-deep">✦ ผู้ช่วย AI</h1>
          <p className="text-muted-foreground">{activeMode.hint}</p>
        </div>

        <div className="stagger-children flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`press rounded-full border px-4 py-2 text-sm transition-colors ${
                mode === m.id
                  ? "border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                  : "border-border bg-card hover:bg-secondary"
              }`}
            >
              {m.emoji} {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-muted-foreground" htmlFor="ai-persona">
            บุคลิกผู้ช่วย
          </label>
          <select
            id="ai-persona"
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          >
            {PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          {mode === "encyclopedia" && (
            <select
              aria-label="เลือกบทความสารานุกรม"
              value={articleId}
              onChange={(e) => setArticleId(e.target.value)}
              className="h-10 min-w-48 max-w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              <option value="">📚 เลือกบทความอ้างอิง (ถ้ามี)</option>
              {articles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title ?? "ไม่มีชื่อเรื่อง"}
                </option>
              ))}
            </select>
          )}

          {messages.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() => setMessages([])}
            >
              🧹 ล้างบทสนทนา
            </Button>
          )}
        </div>

        <div className="min-h-64 space-y-3 rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          {messages.length === 0 && (
            <p className="py-10 text-center text-muted-foreground">
              ✦ เริ่มพิมพ์คำถามได้เลย เช่น “สรุปข่าวนี้ให้หน่อย” หรือ “อธิบายบทความนี้แบบง่าย ๆ”
            </p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`animate-fade-in flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground"
                }`}
              >
                {m.content || (busy ? "⏳ กำลังคิด..." : "")}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="flex items-end gap-2">
          <Textarea
            rows={2}
            value={draft}
            placeholder="พิมพ์ข้อความถึงผู้ช่วย ✦"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            className="flex-1 rounded-2xl"
          />
          {busy ? (
            <Button
              variant="secondary"
              className="rounded-2xl"
              onClick={() => abortRef.current?.abort()}
            >
              ⏹️ หยุด
            </Button>
          ) : (
            <Button className="rounded-2xl" onClick={() => void send()}>
              ✦ ส่ง
            </Button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
