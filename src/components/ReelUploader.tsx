import { useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { uploadMedia } from "@/lib/media";
import { sanitizeInput } from "@/lib/sanitize";
import { supabase } from "@/integrations/supabase/client";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** ปุ่มอัปโหลดรีล (วิดีโอสั้นแนวตั้ง/จัตุรัส) */
export function ReelUploader({ trigger }: { trigger?: ReactNode }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [ratio, setRatio] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setRatio(null);
    setTitle("");
    setDesc("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const pick = (f: File | null) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setRatio(null);
    setFile(f);
    setPreviewUrl(f ? URL.createObjectURL(f) : null);
  };

  const submit = async () => {
    if (!profile) return;
    if (!file) {
      toast.error("เลือกไฟล์วิดีโอก่อนนะครับ 🎬");
      return;
    }
    if (title.trim().length < 2) {
      toast.error("ใส่ชื่อรีลอย่างน้อย 2 ตัวอักษร");
      return;
    }
    setBusy(true);
    try {
      const up = await uploadMedia(file, profile.id);
      if (up.type !== "video") throw new Error("รีลรองรับเฉพาะไฟล์วิดีโอ");
      const html = await sanitizeInput(
        desc.trim()
          ? desc
              .trim()
              .split(/\n{2,}/)
              .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
              .join("")
          : "",
      );
      const { error } = await supabase.from("posts").insert({
        author_id: profile.id,
        kind: "reel",
        title: title.trim().slice(0, 200),
        content_html: html,
        media_url: up.path,
        media_type: "video",
        visibility: "public",
      });
      if (error) throw new Error(error.message);
      toast.success("อัปโหลดรีลเรียบร้อย 🎬");
      reset();
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["reels"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "อัปโหลดรีลไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="secondary"
            className="press w-full justify-start rounded-2xl py-6 text-base shadow-[var(--shadow-card)]"
          >
            🎬 อัปโหลดรีล
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="brush text-2xl text-primary-deep">🎬 อัปโหลดรีล</DialogTitle>
          <DialogDescription>
            วิดีโอสั้นแนวตั้ง (9:16) หรือจัตุรัส (1:1) ไม่จำกัดความยาว
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
          />

          {previewUrl ? (
            <div className="relative mx-auto w-full max-w-[16rem] overflow-hidden rounded-2xl border border-border bg-foreground/90 animate-scale-in">
              <video
                src={previewUrl}
                className="max-h-[45vh] w-full object-contain"
                controls
                playsInline
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth && v.videoHeight)
                    setRatio((v.videoWidth / v.videoHeight).toFixed(2));
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="press flex h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border text-muted-foreground hover:bg-secondary/60"
            >
              <span className="text-3xl">📼</span>
              แตะเพื่อเลือกวิดีโอจากเครื่อง
            </button>
          )}

          {file && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>🗂️ {file.name}</span>
              {ratio && <span>· สัดส่วน {ratio}</span>}
              <button type="button" className="underline" onClick={() => pick(null)}>
                เลือกใหม่
              </button>
            </div>
          )}

          <Input
            placeholder="🏷️ ชื่อรีล"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            rows={4}
            placeholder="📝 คำอธิบายรีล..."
            value={desc}
            maxLength={2000}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            ยกเลิก
          </Button>
          <Button disabled={busy} onClick={() => void submit()}>
            {busy ? "⏳ กำลังอัปโหลด..." : "🎬 โพสต์รีล"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** ปุ่มลอยอัปโหลดรีลสำหรับมือถือ */
export function ReelFab() {
  return (
    <div className="fixed bottom-36 right-4 z-40 md:hidden animate-scale-in">
      <ReelUploader
        trigger={
          <Button
            aria-label="อัปโหลดรีล"
            variant="secondary"
            className="press size-14 rounded-full p-0 text-2xl shadow-[var(--shadow-card)]"
          >
            🎬
          </Button>
        }
      />
    </div>
  );
}
