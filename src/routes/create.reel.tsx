import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Clapperboard, FileVideo, Loader2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { uploadMedia } from "@/lib/media";
import { sanitizeInput } from "@/lib/sanitize";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/create/reel")({
  head: () => ({
    meta: [
      { title: "อัปโหลดรีล — Fā Taek Social" },
      { name: "description", content: "อัปโหลดวิดีโอสั้นแนวตั้งหรือจัตุรัสลงรีลของคุณ" },
    ],
  }),
  component: CreateReelPage,
});

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function CreateReelPage() {
  const { profile, loading } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [ratio, setRatio] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);

  // ล้าง object URL ตอนออกจากหน้า
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pick = (f: File | null) => {
    setRatio(null);
    setFile(f);
    setPreviewUrl(f ? URL.createObjectURL(f) : null);
    if (!f && fileRef.current) fileRef.current.value = "";
  };

  const goBack = () => {
    if (window.history.length > 1) router.history.back();
    else void navigate({ to: "/" });
  };

  const submit = async () => {
    if (!profile) return;
    if (!file) {
      toast.error("เลือกไฟล์วิดีโอก่อนนะครับ");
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
      toast.success("อัปโหลดรีลเรียบร้อย");
      void qc.invalidateQueries({ queryKey: ["reels"] });
      void navigate({ to: "/reels" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "อัปโหลดรีลไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <AppShell showFloatingPostButton={false}>
        <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="กำลังโหลด" />
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell showFloatingPostButton={false}>
        <div className="mx-auto max-w-md space-y-3 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <p>เข้าสู่ระบบก่อนจึงจะอัปโหลดรีลได้</p>
          <Button asChild>
            <Link to="/auth">เข้าสู่ระบบ</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      showFloatingPostButton={false}
      headerBack={goBack}
      // มือถือ: ปุ่มโพสต์ทรงแคปซูลอยู่แถบบนแทนปุ่มค้นหา/แจ้งเตือน
      headerAction={
        <Button className="h-10 rounded-full px-5 shadow-[var(--shadow-card)]" disabled={busy} onClick={() => void submit()}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {busy ? "กำลังอัปโหลด..." : "โพสต์รีล"}
        </Button>
      }
    >
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="ย้อนกลับ"
            title="ย้อนกลับ"
            onClick={goBack}
            className="press hidden size-10 shrink-0 place-items-center rounded-full hover:bg-secondary md:grid"
          >
            <ArrowLeft className="size-5" />
          </button>
          <h1 className="flex flex-1 items-center gap-2 brush text-2xl text-primary-deep">
            <Clapperboard className="size-6" aria-hidden />
            อัปโหลดรีล
          </h1>
          {/* เดสก์ท็อปเท่านั้น (มือถือใช้ปุ่มที่แถบบน) */}
          <Button className="hidden md:inline-flex" disabled={busy} onClick={() => void submit()}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {busy ? "กำลังอัปโหลด..." : "โพสต์รีล"}
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">วิดีโอสั้นแนวตั้ง (9:16) หรือจัตุรัส (1:1) ไม่จำกัดความยาว</p>

        <input
          ref={fileRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />

        {previewUrl ? (
          <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-xl border border-border bg-foreground/90 animate-scale-in">
            <video
              src={previewUrl}
              className="max-h-[55vh] w-full object-contain"
              controls
              playsInline
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (v.videoWidth && v.videoHeight) setRatio((v.videoWidth / v.videoHeight).toFixed(2));
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="press flex h-52 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-muted-foreground hover:bg-secondary/60"
          >
            <FileVideo className="size-8" aria-hidden />
            แตะเพื่อเลือกวิดีโอจากเครื่อง
          </button>
        )}

        {file && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><FileVideo className="size-3.5" /> {file.name}</span>
            {ratio && <span>· สัดส่วน {ratio}</span>}
            <button type="button" className="underline" onClick={() => pick(null)}>
              เลือกใหม่
            </button>
          </div>
        )}

        <Input placeholder="ชื่อรีล" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
        <Textarea rows={5} placeholder="คำอธิบายรีล..." value={desc} maxLength={2000} onChange={(e) => setDesc(e.target.value)} />
      </div>
    </AppShell>
  );
}
