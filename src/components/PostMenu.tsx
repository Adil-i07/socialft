import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RichTextEditor } from "@/components/RichTextEditor";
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
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeInput, htmlToText } from "@/lib/sanitize";
import { supabase } from "@/integrations/supabase/client";
import type { PostRow } from "@/lib/queries";

const REASONS = [
  { value: "spam", label: "🚫 สแปม / โฆษณา" },
  { value: "harassment", label: "😠 คุกคาม / ใช้ถ้อยคำรุนแรง" },
  { value: "misinformation", label: "❓ ข้อมูลเท็จ" },
  { value: "sexual", label: "🔞 เนื้อหาไม่เหมาะสม" },
  { value: "other", label: "📝 อื่น ๆ" },
];

export function PostMenu({ post }: { post: PostRow }) {
  const { profile } = useAuth();
  const qc = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState(post.title ?? "");
  const [html, setHtml] = useState(post.content_html);
  const [embed, setEmbed] = useState(post.embed_html ?? "");

  const [reason, setReason] = useState(REASONS[0]!.value);
  const [details, setDetails] = useState("");

  const isOwner = !!profile && profile.id === post.author_id;

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["posts"] });
    void qc.invalidateQueries({ queryKey: ["profile-posts"] });
  };

  const saveEdit = async () => {
    if (!htmlToText(html) && !embed.trim()) {
      toast.error("เนื้อหาโพสต์ว่างเปล่า");
      return;
    }
    setBusy(true);
    try {
      const cleanHtml = await sanitizeInput(html);
      const cleanEmbed = embed.trim() ? await sanitizeInput(embed) : null;
      const { error } = await supabase
        .from("posts")
        .update({
          title: title.trim() ? title.trim().slice(0, 200) : null,
          content_html: cleanHtml,
          embed_html: cleanEmbed,
          updated_at: new Date().toISOString(),
        })
        .eq("id", post.id);
      if (error) throw new Error(error.message);
      toast.success("แก้ไขโพสต์แล้ว ✏️");
      setEditOpen(false);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "แก้ไขไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const removePost = async () => {
    setBusy(true);
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("ลบโพสต์แล้ว 🗑️");
    setDelOpen(false);
    refresh();
  };

  const sendReport = async () => {
    if (!profile) {
      toast.error("กรุณาเข้าสู่ระบบก่อนรายงาน");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("reports").insert({
      post_id: post.id,
      reporter_id: profile.id,
      reason,
      details: details.trim().slice(0, 1000) || null,
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.code === "23505" ? "คุณรายงานโพสต์นี้ไปแล้ว 🙏" : error.message,
      );
      return;
    }
    toast.success("ส่งรายงานแล้ว ขอบคุณที่ช่วยดูแลชุมชน 🙏");
    setDetails("");
    setReportOpen(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="ตัวเลือกโพสต์"
            className="rounded-full px-2 py-1 text-lg leading-none hover:bg-secondary"
          >
            ⋯
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {isOwner ? (
            <>
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>✏️ แก้ไขโพสต์</DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setDelOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                🗑️ ลบโพสต์
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem onSelect={() => setReportOpen(true)}>🚩 รายงานโพสต์</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* แก้ไขโพสต์ */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>✏️ แก้ไขโพสต์</DialogTitle>
            <DialogDescription>ปรับปรุงหัวข้อ เนื้อหา หรือโค้ด Embed ของโพสต์นี้</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="📝 หัวข้อ (ถ้ามี)"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
            />
            <RichTextEditor value={html} onChange={setHtml} placeholder="เขียนเนื้อหา..." />
            <Textarea
              placeholder="🔗 โค้ด HTML Embed (YouTube, แผนที่ ฯลฯ)"
              value={embed}
              onChange={(e) => setEmbed(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              ยกเลิก
            </Button>
            <Button disabled={busy} onClick={() => void saveEdit()}>
              {busy ? "⏳ กำลังบันทึก..." : "💾 บันทึก"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ยืนยันลบ */}
      <Dialog open={delOpen} onOpenChange={setDelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>🗑️ ลบโพสต์นี้?</DialogTitle>
            <DialogDescription>
              เมื่อลบแล้วจะไม่สามารถกู้คืนได้ ความคิดเห็นและไลก์ทั้งหมดจะถูกลบไปด้วย
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDelOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void removePost()}>
              {busy ? "⏳ กำลังลบ..." : "🗑️ ลบเลย"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* รายงาน */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>🚩 รายงานโพสต์</DialogTitle>
            <DialogDescription>เลือกเหตุผลที่โพสต์นี้ไม่เหมาะสม</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {REASONS.map((r) => (
              <label
                key={r.value}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                  reason === r.value ? "border-primary bg-secondary" : "border-border"
                }`}
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => setReason(r.value)}
                />
                {r.label}
              </label>
            ))}
            <Textarea
              placeholder="📝 รายละเอียดเพิ่มเติม (ไม่บังคับ)"
              value={details}
              maxLength={1000}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              ยกเลิก
            </Button>
            <Button disabled={busy} onClick={() => void sendReport()}>
              {busy ? "⏳ กำลังส่ง..." : "🚩 ส่งรายงาน"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
