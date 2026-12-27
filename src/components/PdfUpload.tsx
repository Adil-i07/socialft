import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/useAuth";
import { CATEGORIES, db, uploadPdf } from "@/lib/encyclopedia";

/** อัปโหลด PDF เป็นบทความในสารานุกรมเสรี */
export function PdfUpload() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [cat, setCat] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async (file?: File) => {
    if (!file || !profile || busy) return;
    setBusy(true);
    try {
      const path = await uploadPdf(file, profile.id);
      const { data, error } = await db.rpc("create_pdf_article", { _title: file.name.replace(/\.pdf$/i, ""), _category: cat || null, _pdf: path });
      if (error) throw new Error("สร้างรายการไม่สำเร็จ");
      void navigate({ to: "/encyclopedia/$slug", params: { slug: data as string } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-2">
      <label className="press flex cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed border-border bg-secondary/50 p-5 focus-within:ring-2 focus-within:ring-ring hover:bg-secondary">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <FileUp className="size-6" aria-hidden />}
        </span>
        <span>
          <span className="block font-bold">{busy ? "กำลังอัปโหลด..." : "อัปโหลดไฟล์ PDF"}</span>
          <span className="block text-sm text-muted-foreground">บันทึกเป็นบทความในสารานุกรมเสรี ไม่เกิน 50MB</span>
        </span>
        <input type="file" accept="application/pdf" className="sr-only" disabled={busy}
          onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <select aria-label="หมวดของ PDF" value={cat} onChange={(e) => setCat(e.target.value)}
        className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm">
        <option value="">ไม่ระบุหมวดของ PDF</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
    </section>
  );
}
