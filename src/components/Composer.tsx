import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, KeyRound, Link2, Paperclip, Pencil, Sprout } from "lucide-react";

import { MarkupEditor } from "@/components/MarkupEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { EmbedPreview } from "@/components/EmbedPreview";
import { toEmbed } from "@/lib/embed";
import { uploadMedia } from "@/lib/media";
import { sanitizeInput, htmlToText } from "@/lib/sanitize";
import { slugify } from "@/lib/queries";
import { renderMarkup, type MarkupMode } from "@/lib/ftmark";
import { supabase } from "@/integrations/supabase/client";

type Target = { pages: { id: string; name: string }[]; groups: { id: string; name: string }[] };

export type ComposerHandle = { submit: () => void };

type ComposerProps = {
  targets?: Target;
  bare?: boolean;
  onDone?: () => void;
  /** ซ่อนปุ่มโพสต์ท้ายฟอร์ม (หน้า /create/post วางปุ่มไว้ที่แถบบนแทน และสั่งผ่าน ref.submit()) */
  hideSubmit?: boolean;
  /** แจ้งสถานะให้หน้าที่ครอบรู้ (กำลังบันทึก / โหมดสารานุกรม) เพื่อแสดงปุ่มภายนอก */
  onStatusChange?: (s: { busy: boolean; isWiki: boolean }) => void;
};

export const Composer = forwardRef<ComposerHandle, ComposerProps>(function Composer(
  { targets, bare = false, onDone, hideSubmit = false, onStatusChange },
  ref,
) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState("");
  const [mode, setMode] = useState<MarkupMode>("ft");
  const [embed, setEmbed] = useState("");
  const [showEmbed, setShowEmbed] = useState(false);
  const [isWiki, setIsWiki] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [pageId, setPageId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [busy, setBusy] = useState(false);

  // จำโหมดภาษาที่ผู้ใช้เลือกไว้ (โหลดหลัง mount เพื่อไม่ให้ SSR ไม่ตรงกัน)
  useEffect(() => {
    try {
      const m = localStorage.getItem("ft-markup-mode");
      if (m === "ft" || m === "md") setMode(m);
    } catch {
      /* ไม่มี localStorage */
    }
  }, []);
  const changeMode = (m: MarkupMode) => {
    setMode(m);
    try {
      localStorage.setItem("ft-markup-mode", m);
    } catch {
      /* ไม่มี localStorage */
    }
  };

  const submitRef = useRef<() => void>(() => {});
  useImperativeHandle(ref, () => ({ submit: () => submitRef.current() }), []);
  useEffect(() => {
    onStatusChange?.({ busy, isWiki });
  }, [busy, isWiki, onStatusChange]);

  if (!profile) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 text-center shadow-[var(--shadow-card)] card-motion">
        <p className="flex items-center justify-center gap-2 text-muted-foreground">
          <KeyRound className="size-4" /> เข้าสู่ระบบเพื่อเขียนโพสต์ใหม่
        </p>
      </div>
    );
  }

  const reset = () => {
    setText("");
    setEmbed("");
    setShowEmbed(false);
    setIsWiki(false);
    setTitle("");
    setSlug("");
    setFiles([]);
    setPageId("");
    setGroupId("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const addFiles = (picked: File[]) => {
    const media: File[] = [];
    for (const f of picked) {
      if (f.type === "application/pdf" || /\.pdf$/i.test(f.name))
        toast.warning(`${f.name}: ไฟล์ PDF ให้เปลี่ยนเป็นโพสต์บทความแทน (อัปโหลดที่หน้าสารานุกรมเสรี)`);
      else if (!/^(image|video)\//.test(f.type)) toast.error(`${f.name}: ส่งได้เฉพาะรูปและวิดีโอ`);
      else if (f.size > 50 * 1024 * 1024) toast.error(`${f.name}: ไฟล์ใหญ่เกิน 50MB`);
      else media.push(f);
    }
    if (files.length + media.length > 10) toast.error("แนบรูปและวิดีโอรวมกันได้ไม่เกิน 10 ไฟล์");
    setFiles([...files, ...media].slice(0, 10));
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async () => {
    const html = renderMarkup(text, mode); // ข้อความต้นฉบับ -> HTML (แล้วยังผ่าน sanitizeInput อีกชั้น)
    const plain = htmlToText(html);
    if (!plain && !files.length && !embed.trim()) {
      toast.error("เขียนข้อความ แนบไฟล์ หรือใส่ embed อย่างน้อยหนึ่งอย่าง");
      return;
    }
    if (isWiki && title.trim().length < 2) {
      toast.error("บทความสารานุกรมต้องมีชื่อเรื่อง");
      return;
    }
    setBusy(true);
    try {
      let mediaUrl: string | null = null;
      let mediaType: string | null = null;
      const uploaded: { path: string; type: string }[] = [];
      for (const f of files) uploaded.push(await uploadMedia(f, profile.id));
      if (uploaded[0]) {
        mediaUrl = uploaded[0].path;
        mediaType = uploaded[0].type;
      }
      const extra = uploaded.slice(1);
      const cleanContent = await sanitizeInput(html);
      const cleanEmbed = embed.trim() ? await sanitizeInput(toEmbed(embed)) : null;

      const finalSlug = isWiki ? slugify(slug || title) : null;

      const { error } = await supabase.from("posts").insert({
        author_id: profile.id,
        kind: isWiki ? "encyclopedia" : "post",
        title: isWiki ? title.trim() : null,
        slug: finalSlug,
        content_html: cleanContent,
        content_src: text,
        content_mode: mode,
        media_url: mediaUrl,
        media_type: mediaType,
        embed_html: cleanEmbed,
        page_id: pageId || null,
        group_id: groupId || null,
        visibility: "public",
        ...(extra.length ? { media_extra: extra } : {}),
      } as never);
      if (error) throw new Error(error.message);

      toast.success(isWiki ? "บันทึกเข้าสารานุกรมเสรีแล้ว" : "โพสต์เรียบร้อย");
      reset();
      void qc.invalidateQueries({ queryKey: ["posts"] });
      void qc.invalidateQueries({ queryKey: ["my-communities"] });
      onDone?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "โพสต์ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  submitRef.current = () => void submit();

  return (
    <div
      className={
        bare
          ? "space-y-3 animate-fade-in"
          : "space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] animate-fade-in"
      }
    >
      {!bare && (
        <div className="flex items-center gap-2">
          <Pencil className="size-5" aria-hidden />
          <h2 className="text-lg font-semibold">สร้างโพสต์ใหม่</h2>
        </div>
      )}

      {isWiki && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            placeholder="ชื่อบทความสารานุกรม"
            value={title}
            maxLength={160}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            placeholder="slug (เว้นว่างให้สร้างอัตโนมัติ)"
            value={slug}
            maxLength={80}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
      )}

      <MarkupEditor
        value={text}
        onChange={setText}
        mode={mode}
        onModeChange={changeMode}
        placeholder={isWiki ? "เขียนเนื้อหาบทความ..." : "วันนี้อยากเล่าอะไร?"}
      />

      {showEmbed && (
        <Textarea
          rows={4}
          value={embed}
          onChange={(e) => setEmbed(e.target.value)}
          placeholder="วางลิงก์ YouTube, Vimeo, Spotify, Google Drive หรือโค้ด iframe"
          className="font-mono text-sm"
        />
      )}
      {showEmbed && <EmbedPreview value={embed} />}

      {(targets?.pages?.length || targets?.groups?.length) && (
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            value={pageId}
            onChange={(e) => setPageId(e.target.value)}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          >
            <option value="">ไม่ระบุเพจ</option>
            {targets?.pages?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          >
            <option value="">ไม่ระบุกลุ่ม</option>
            {targets?.groups?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*,.pdf"
        multiple
        className="hidden"
        onChange={(e) => addFiles(Array.from(e.target.files ?? []))}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
          <Paperclip className="size-4" /> แนบภาพ/วิดีโอ
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setShowEmbed((v) => !v)}
        >
          <Link2 className="size-4" /> HTML Embed
        </Button>
        {files.map((f, i) => (
          <span key={`${f.name}-${i}`} className="flex max-w-full items-center gap-1 rounded-full bg-secondary px-2 py-1 text-xs">
            <span className="max-w-32 truncate">{f.name}</span>
            <button type="button" className="underline" onClick={() => setFiles(files.filter((_, x) => x !== i))}>ลบ</button>
          </span>
        ))}
        {files.length > 0 && <span className="text-xs text-muted-foreground">{files.length}/10</span>}

        <div className="ml-auto flex items-center gap-2">
          <Switch id="wiki" checked={isWiki} onCheckedChange={setIsWiki} />
          <Label htmlFor="wiki" className="flex items-center gap-1.5 text-sm">
            <BookOpen className="size-4" /> จัดเก็บเข้าสารานุกรมเสรี
          </Label>
        </div>
      </div>

      {!hideSubmit && (
      <div className="flex justify-end">
        <Button onClick={() => void submit()} disabled={busy}>
          {busy ? "กำลังบันทึก..." : isWiki ? (
            <span className="flex items-center gap-1.5"><BookOpen className="size-4" /> บันทึกบทความ</span>
          ) : (
            <span className="flex items-center gap-1.5"><Sprout className="size-4" /> โพสต์เลย</span>
          )}
        </Button>
      </div>
      )}
    </div>
  );
});
