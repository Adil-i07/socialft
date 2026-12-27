import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { History, Pencil } from "lucide-react";
import { toast } from "sonner";

import { RichHtml } from "@/components/RichHtml";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTimeFT } from "@/lib/ft-date";
import { sanitizeInput } from "@/lib/sanitize";

type Revision = {
  rev: number; title: string; content_html: string; summary: string | null; created_at: string;
  editor: { username: string } | null;
};

// ตารางใหม่ยังไม่อยู่ใน type ที่ generate ไว้
const db = supabase as any;

async function fetchHistory(id: string) {
  const [post, revs] = await Promise.all([
    db.from("posts").select("rev,title,content_html,edited_at").eq("id", id).single(),
    db.from("article_revisions")
      .select("rev,title,content_html,summary,created_at,editor:profiles(username)")
      .eq("post_id", id).order("rev", { ascending: false }).limit(30),
  ]);
  if (post.error) throw post.error;
  if (revs.error) throw revs.error;
  return {
    post: post.data as { rev: number; title: string | null; content_html: string; edited_at: string | null },
    revs: revs.data as Revision[],
  };
}

export function when(iso: string) {
  const sec = (new Date(iso).getTime() - Date.now()) / 1000;
  const [unit, size] = Math.abs(sec) < 3600 ? (["minute", 60] as const)
    : Math.abs(sec) < 86400 ? (["hour", 3600] as const) : (["day", 86400] as const);
  const rel = new Intl.RelativeTimeFormat("th", { numeric: "auto" }).format(Math.round(sec / size), unit);
  const zone = new Intl.DateTimeFormat("th", { timeZoneName: "short" })
    .formatToParts(new Date(iso)).find((p) => p.type === "timeZoneName")?.value;
  return `${rel} (${formatDateTimeFT(iso)} ${zone ?? ""})`;
}

export function ArticleEditor({ id }: { id: string }) {
  const { session } = useAuth();
  const router = useRouter();
  const { data, refetch } = useQuery({ queryKey: ["article-history", id], queryFn: () => fetchHistory(id) });
  const [draft, setDraft] = useState<{ base: number; title: string; html: string; summary: string } | null>(null);
  const [view, setView] = useState<Revision | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!data) return null; // ยังไม่ได้รัน migration หรือกำลังโหลด: อ่านบทความได้ตามปกติ

  const start = async (from?: Revision) => {
    const latest = (await refetch()).data?.post ?? data.post;
    const source = from ?? latest;
    setConflict(false);
    setDraft({
      base: latest.rev,
      title: source.title ?? "",
      // ต้อง sanitize ก่อนใส่ในตัวแก้ไข เพราะคนอื่นเป็นผู้เขียน HTML นี้ได้
      html: await sanitizeInput(source.content_html),
      summary: from ? `ย้อนกลับไปฉบับที่ ${from.rev}` : "",
    });
  };

  const save = async (overwrite = false) => {
    if (!draft) return;
    setSaving(true);
    const base = overwrite ? ((await refetch()).data?.post.rev ?? draft.base) : draft.base;
    const { error } = await db.rpc("edit_article", {
      _id: id, _base_rev: base, _title: draft.title, _html: await sanitizeInput(draft.html), _summary: draft.summary || null,
    });
    setSaving(false);
    if (error) {
      if (error.message.includes("rev_conflict")) {
        setConflict(true);
        void refetch();
      } else toast.error("บันทึกไม่สำเร็จ ลองอีกครั้ง");
      return;
    }
    setDraft(null);
    setConflict(false);
    toast.success("บันทึกแล้ว");
    void refetch();
    void router.invalidate();
  };

  return (
    <section className="no-print space-y-3 border-t border-border pt-4">
      {data.post.edited_at && <p className="text-sm text-muted-foreground">แก้ไขล่าสุด {when(data.post.edited_at)} โดย @{data.revs[0]?.editor?.username ?? "ผู้ใช้"}</p>}
      <div className="flex flex-wrap gap-2">
        {session && !draft && (
          <Button size="sm" className="gap-1.5" onClick={() => void start()}><Pencil className="size-4" aria-hidden />แก้ไขบทความ</Button>
        )}
        <Button size="sm" variant="secondary" className="gap-1.5" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>
          <History className="size-4" aria-hidden />ประวัติการแก้ไข
        </Button>
      </div>

      {draft && (
        <div className="space-y-2">
          <input aria-label="ชื่อบทความ" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full rounded-lg border border-border bg-card px-3 py-2 font-semibold" />
          <RichTextEditor value={draft.html} onChange={(html) => setDraft((d) => d && { ...d, html })} minHeight={280} />
          <input aria-label="สรุปการแก้ไข" placeholder="สรุปการแก้ไข (ไม่บังคับ)" value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm" />
          {conflict && <p role="alert" className="text-sm text-destructive">มีคนบันทึกก่อนคุณ ร่างของคุณยังอยู่ เปิดประวัติเพื่อเทียบก่อน แล้วเลือกบันทึกทับได้</p>}
          <div className="flex gap-2">
            <Button size="sm" disabled={saving} onClick={() => void save(conflict)}>{conflict ? "บันทึกทับฉบับล่าสุด" : "บันทึก"}</Button>
            <Button size="sm" variant="secondary" onClick={() => setDraft(null)}>ยกเลิก</Button>
          </div>
        </div>
      )}

      {showHistory && (
        <ul className="divide-y divide-border text-sm">
          {data.revs.length === 0 && <li className="py-2 text-muted-foreground">ยังไม่เคยมีการแก้ไข</li>}
          {data.revs.map((r) => (
            <li key={r.rev} className="space-y-2 py-2">
              <button type="button" className="text-left hover:underline" onClick={() => setView(view?.rev === r.rev ? null : r)}>
                ฉบับที่ {r.rev} โดย @{r.editor?.username ?? "ผู้ใช้"} · {when(r.created_at)}{r.summary ? ` — ${r.summary}` : ""}
              </button>
              {view?.rev === r.rev && (
                <div className="space-y-2 rounded-xl bg-secondary/40 p-3">
                  <p className="font-semibold">{r.title}</p>
                  <RichHtml html={r.content_html} />
                  {session && <Button size="sm" variant="secondary" onClick={() => void start(r)}>ใช้ฉบับนี้เป็นร่าง</Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
