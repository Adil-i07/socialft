import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { CommentThread } from "@/components/CommentThread";
import { ImageZoom } from "@/components/ImageZoom";
import { RichHtml } from "@/components/RichHtml";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { CATEGORIES, db, uploadPdf } from "@/lib/encyclopedia";
import { resolveMediaUrl } from "@/lib/media";

type Meta = { rev: number; category: string | null; infobox: [string, string][]; is_book: boolean; pdf_path: string | null; content_html: string };

/** ลิงก์เปล่ากลายเป็นลิงก์กดได้ ลิงก์รูปกลายเป็นรูป */
const linkify = (html: string) =>
  html.replace(/(<a\b[\s\S]*?<\/a>|<[^>]+>)|(https?:\/\/[^\s<"]+)/g, (_m, tag, url) =>
    tag ?? (/\.(png|jpe?g|gif|webp)$/i.test(url) ? `<img src="${url}" alt="">` : `<a href="${url}">${url}</a>`));

export function ArticleBody({ id, slug, html }: { id: string; slug: string; html: string }) {
  const { session, profile } = useAuth();
  const meta = useQuery({
    queryKey: ["article-history", id, "meta"],
    queryFn: async () => {
      const { data, error } = await db.from("posts").select("rev,category,infobox,is_book,pdf_path,content_html").eq("id", id).single();
      if (error) throw error;
      return data as Meta;
    },
  });
  const m = meta.data;
  const pdf = useQuery({ queryKey: ["pdf", m?.pdf_path], queryFn: () => resolveMediaUrl(m!.pdf_path), enabled: !!m?.pdf_path });
  const links = useQuery({
    queryKey: ["backlinks", slug],
    queryFn: async () => {
      const { data } = await db.from("posts").select("id,title,slug,kind").eq("visibility", "public").neq("id", id)
        .or(`content_html.ilike.%/encyclopedia/${slug}%,content_html.ilike.%/encyclopedia/${encodeURIComponent(slug)}%`).limit(20);
      return (data ?? []) as { id: string; title: string | null; slug: string | null; kind: string }[];
    },
  });
  const [page, setPage] = useState(0);
  const [form, setForm] = useState<{ base: number; category: string; info: string; book: boolean; file: File | null } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setPage(0), [id]);

  const sections = (m?.content_html ?? html).split(/(?=<h[12][\s>])/i).filter((s) => s.trim());
  const titles = sections.map((s) => /^<h[12][^>]*>([\s\S]*?)<\/h[12]>/i.exec(s)?.[1]?.replace(/<[^>]+>|&nbsp;/g, " ").trim() || "บทนำ");
  const current = Math.min(page, sections.length - 1);
  const go = (i: number) => (m?.is_book ? setPage(i) : document.getElementById(`sec-${i}`)?.scrollIntoView());

  const save = async () => {
    if (!form || !m || !profile) return;
    setBusy(true);
    try {
      const path = form.file ? await uploadPdf(form.file, profile.id) : m.pdf_path;
      const infobox = form.info.split("\n").filter((l) => l.includes(":")).map((l) => {
        const i = l.indexOf(":");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      });
      const { error } = await db.rpc("save_article_meta", { _id: id, _base_rev: form.base, _category: form.category || null, _infobox: infobox, _is_book: form.book, _pdf: path });
      if (error) throw new Error(error.message.includes("rev_conflict") ? "มีคนบันทึกก่อนคุณ ปิดแล้วเปิดฟอร์มใหม่" : "บันทึกไม่สำเร็จ");
      setForm(null);
      await meta.refetch();
    } catch (e) {
      toast.error((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      {m?.category && <Link to="/encyclopedia" className="inline-block rounded-full bg-secondary px-3 py-1 text-xs">{m.category}</Link>}
      {!!m?.infobox?.length && (
        <dl className="rounded-xl border border-border bg-secondary/40 p-3 text-sm md:float-right md:ml-4 md:w-64">
          {m.infobox.map(([k, v], i) => (<div key={i} className="flex gap-2 py-1"><dt className="w-24 shrink-0 font-semibold">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>))}
        </dl>
      )}
      {sections.length > 1 && (
        <nav aria-label="สารบัญ" className="w-fit rounded-xl border border-border p-3 text-sm">
          <p className="font-semibold">สารบัญ</p>
          <ol className="list-decimal pl-5">{titles.map((t, i) => (<li key={i}><button type="button" className={`text-left hover:underline ${m?.is_book && i === current ? "font-bold" : ""}`} onClick={() => go(i)}>{t}</button></li>))}</ol>
        </nav>
      )}
      <ImageZoom>
      {sections.map((s, i) => (!m?.is_book || i === current) && <div key={i} id={`sec-${i}`}><RichHtml html={linkify(s)} /></div>)}
      </ImageZoom>
      {m?.is_book && sections.length > 1 && (
        <div className="flex items-center justify-between">
          <Button variant="secondary" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>ก่อนหน้า</Button>
          <span className="text-sm text-muted-foreground">{current + 1} / {sections.length}</span>
          <Button variant="secondary" size="sm" disabled={current === sections.length - 1} onClick={() => setPage(current + 1)}>ถัดไป</Button>
        </div>
      )}
      {pdf.data && (
        <div className="space-y-1">
          <iframe src={pdf.data} title="ไฟล์ PDF" className="h-[70dvh] w-full rounded-xl border border-border" />
          <a href={pdf.data} target="_blank" rel="noreferrer" className="text-sm underline">เปิด PDF ในแท็บใหม่</a>
        </div>
      )}

      {session && m && !form && (
        <Button size="sm" variant="secondary" className="no-print" onClick={() => setForm({ base: m.rev, category: m.category ?? "", info: (m.infobox ?? []).map((r) => r.join(": ")).join("\n"), book: m.is_book, file: null })}>หมวด / Infobox / PDF</Button>
      )}
      {form && (
        <div className="no-print space-y-2 rounded-xl border border-border p-3 text-sm">
          <select aria-label="หมวดหมู่" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-border bg-card p-2">
            <option value="">ไม่ระบุหมวด</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <textarea aria-label="Infobox" rows={4} placeholder={"Infobox บรรทัดละ หัวข้อ: ค่า"} value={form.info} onChange={(e) => setForm({ ...form, info: e.target.value })} className="w-full rounded-lg border border-border bg-card p-2" />
          <label className="flex gap-2"><input type="checkbox" checked={form.book} onChange={(e) => setForm({ ...form, book: e.target.checked })} />โหมดหนังสือ (แบ่งบทตามหัวข้อ H1/H2)</label>
          <label className="block">อัปโหลด/แทนที่ PDF <input type="file" accept="application/pdf" onChange={(e) => setForm({ ...form, file: e.target.files?.[0] ?? null })} /></label>
          <div className="flex gap-2"><Button size="sm" disabled={busy} onClick={() => void save()}>บันทึก</Button><Button size="sm" variant="secondary" onClick={() => setForm(null)}>ยกเลิก</Button></div>
        </div>
      )}

      {!!links.data?.length && (
        <section className="text-sm">
          <h2 className="font-semibold">หน้าที่เชื่อมโยงมาที่นี่</h2>
          {links.data.map((l) => l.kind === "encyclopedia"
            ? <Link key={l.id} to="/encyclopedia/$slug" params={{ slug: l.slug ?? "" }} className="block underline">{l.title}</Link>
            : <Link key={l.id} to="/post/$id" params={{ id: l.id }} className="block underline">{l.title ?? (l.kind === "reel" ? "รีล" : "โพสต์")}</Link>)}
        </section>
      )}
      <section className="no-print clear-both border-t border-border pt-3"><h2 className="font-semibold">ความคิดเห็น</h2><CommentThread postId={id} /></section>
    </div>
  );
}
