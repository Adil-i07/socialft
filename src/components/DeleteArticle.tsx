import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { db } from "@/lib/encyclopedia";
import { MEDIA_BUCKET } from "@/lib/media";

export function DeleteArticle({ id, authorId }: { id: string; authorId: string }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  if (profile?.id !== authorId) return null;

  const remove = async () => {
    setBusy(true);
    // เก็บ path ของ PDF ก่อน เพราะประวัติถูกลบตามบทความ
    const { data: revs } = await db.from("article_revisions").select("pdf_path").eq("post_id", id).not("pdf_path", "is", null);
    const { data, error } = await db.from("posts").delete().eq("id", id).eq("author_id", profile.id).select("id");
    if (error || !data?.length) {
      setBusy(false);
      toast.error("ลบไม่สำเร็จ ลองอีกครั้ง");
      return;
    }
    // ลบได้เฉพาะไฟล์ในโฟลเดอร์ของตัวเอง
    const mine = (revs ?? []).map((r: { pdf_path: string }) => r.pdf_path).filter((p: string) => p.startsWith(`${profile.id}/`));
    if (mine.length) await db.storage.from(MEDIA_BUCKET).remove(mine);
    toast.success("ลบบทความแล้ว");
    await qc.invalidateQueries({ queryKey: ["posts"] });
    void navigate({ to: "/encyclopedia" });
  };

  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-sm">
      {confirm ? (
        <>
          <span>ลบบทความ ประวัติ และความคิดเห็นถาวร?</span>
          <Button size="sm" variant="destructive" disabled={busy} onClick={() => void remove()}>ลบถาวร</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirm(false)}>ยกเลิก</Button>
        </>
      ) : (
        <Button size="sm" variant="ghost" className="gap-1.5 text-destructive" onClick={() => setConfirm(true)}>
          <Trash2 className="size-4" aria-hidden />ลบบทความ
        </Button>
      )}
    </div>
  );
}
