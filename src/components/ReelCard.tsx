import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RichHtml } from "@/components/RichHtml";
import { UserAvatar } from "@/components/UserAvatar";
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
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { fetchComments, type ReelRow } from "@/lib/queries";
import { htmlToText } from "@/lib/sanitize";
import { supabase } from "@/integrations/supabase/client";

function ActionButton({
  emoji,
  label,
  count,
  active,
  overlay,
  onClick,
}: {
  emoji: string;
  label: string;
  count?: number;
  active?: boolean;
  overlay?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`press flex flex-col items-center gap-0.5 rounded-full transition-transform hover:scale-105 ${
        overlay
          ? "size-11 justify-center bg-foreground/40 text-lg text-background backdrop-blur"
          : "size-12 justify-center border border-border bg-card text-xl shadow-[var(--shadow-card)]"
      } ${active ? "ring-2 ring-primary" : ""}`}
    >
      <span key={String(active)} className="animate-pop" aria-hidden>
        {emoji}
      </span>
      {count !== undefined && (
        <span className={`text-[0.6rem] font-semibold ${overlay ? "" : "text-muted-foreground"}`}>
          {count}
        </span>
      )}
    </button>
  );
}

export function ReelCard({ reel, active }: { reel: ReelRow; active: boolean }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const url = useMediaUrl(reel.media_url);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [progress, setProgress] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("เนื้อหาไม่เหมาะสม");
  const [details, setDetails] = useState("");
  const [draft, setDraft] = useState("");

  const liked = !!profile && reel.likes.some((l) => l.user_id === profile.id);
  const saved = !!profile && (reel.saves ?? []).some((s) => s.user_id === profile.id);
  const description = htmlToText(reel.content_html);

  // เล่น/หยุดอัตโนมัติเมื่อรีลอยู่ในจอ
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) {
      void v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      v.pause();
      v.currentTime = 0;
      setPlaying(false);
    }
  }, [active, url]);

  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.muted = muted;
      v.volume = volume;
    }
  }, [muted, volume]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play().then(() => setPlaying(true)).catch(() => undefined);
    else {
      v.pause();
      setPlaying(false);
    }
  };

  const refresh = () => qc.invalidateQueries({ queryKey: ["reels"] });

  const toggleLike = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("กรุณาเข้าสู่ระบบก่อนกดถูกใจ");
      const q = liked
        ? supabase.from("likes").delete().eq("post_id", reel.id).eq("user_id", profile.id)
        : supabase.from("likes").insert({ post_id: reel.id, user_id: profile.id });
      const { error } = await q;
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void refresh(),
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleSave = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("กรุณาเข้าสู่ระบบก่อนบันทึก");
      const q = saved
        ? supabase.from("post_saves").delete().eq("post_id", reel.id).eq("user_id", profile.id)
        : supabase.from("post_saves").insert({ post_id: reel.id, user_id: profile.id });
      const { error } = await q;
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(saved ? "เอาออกจากรายการบันทึกแล้ว" : "บันทึกรีลแล้ว 🔖");
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const share = () => {
    const link = `${window.location.origin}/reels?r=${reel.id}`;
    void navigator.clipboard
      .writeText(link)
      .then(() => toast.success("คัดลอกลิงก์รีลแล้ว 🔗"))
      .catch(() => toast.error("คัดลอกลิงก์ไม่สำเร็จ"));
  };

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", reel.id],
    queryFn: () => fetchComments(reel.id),
    enabled: commentsOpen,
  });

  const addComment = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("กรุณาเข้าสู่ระบบก่อนแสดงความคิดเห็น");
      const content = draft.trim();
      if (!content) throw new Error("พิมพ์ข้อความก่อนส่ง");
      const { error } = await supabase
        .from("comments")
        .insert({ post_id: reel.id, author_id: profile.id, content: content.slice(0, 1000) });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setDraft("");
      void qc.invalidateQueries({ queryKey: ["comments", reel.id] });
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendReport = async () => {
    if (!profile) {
      toast.error("กรุณาเข้าสู่ระบบก่อนรายงาน");
      return;
    }
    const { error } = await supabase.from("reports").insert({
      post_id: reel.id,
      reporter_id: profile.id,
      reason,
      details: details.trim().slice(0, 1000) || null,
    });
    if (error) {
      toast.error(error.code === "23505" ? "คุณรายงานรีลนี้ไปแล้ว 🙏" : error.message);
      return;
    }
    toast.success("ส่งรายงานแล้ว ขอบคุณที่ช่วยดูแลชุมชน 🙏");
    setDetails("");
    setReportOpen(false);
  };

  const menu = (overlay: boolean) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="ตัวเลือกเพิ่มเติม"
          className={`press flex items-center justify-center rounded-full transition-transform hover:scale-105 ${
            overlay
              ? "size-11 bg-foreground/40 text-lg text-background backdrop-blur"
              : "size-12 border border-border bg-card text-xl shadow-[var(--shadow-card)]"
          }`}
        >
          ⋯
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => setInfoOpen(true)}>ℹ️ ดูรายละเอียด</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setReportOpen(true)}>🚩 รายงานวิดีโอ</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const actions = (overlay: boolean) => (
    <>
      <ActionButton
        emoji={liked ? "💚" : "🤍"}
        label="ถูกใจ"
        count={reel.likes.length}
        active={liked}
        overlay={overlay}
        onClick={() => toggleLike.mutate()}
      />
      <ActionButton
        emoji="💬"
        label="ความคิดเห็น"
        count={reel.comments.length}
        overlay={overlay}
        onClick={() => setCommentsOpen(true)}
      />
      <ActionButton
        emoji={saved ? "🔖" : "📑"}
        label="บันทึก"
        active={saved}
        overlay={overlay}
        onClick={() => toggleSave.mutate()}
      />
      <ActionButton emoji="🔗" label="แชร์" overlay={overlay} onClick={share} />
      {menu(overlay)}
    </>
  );

  return (
    <section className="relative flex h-full w-full snap-start snap-always items-center justify-center gap-5 animate-fade-in">
      <div className="relative h-full w-full max-w-[26rem] overflow-hidden bg-foreground md:rounded-3xl md:shadow-[var(--shadow-card)]">
        {url ? (
          <video
            ref={videoRef}
            src={url}
            loop
            playsInline
            muted={muted}
            preload="metadata"
            className="h-full w-full object-contain"
            onClick={togglePlay}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration) setProgress((v.currentTime / v.duration) * 100);
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-background">⏳ กำลังโหลด...</div>
        )}

        {/* ปุ่มเล่น/หยุด */}
        <button
          type="button"
          aria-label={playing ? "หยุดชั่วคราว" : "เล่นวิดีโอ"}
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span
            className={`text-6xl transition-all duration-300 ${
              playing ? "scale-75 opacity-0" : "scale-100 opacity-90 animate-scale-in"
            }`}
            aria-hidden
          >
            ▶️
          </span>
        </button>

        {/* เสียง */}
        <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-foreground/40 px-2 py-1 backdrop-blur">
          <button
            type="button"
            aria-label={muted ? "เปิดเสียง" : "ปิดเสียง"}
            onClick={() => setMuted((m) => !m)}
            className="press text-lg"
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            aria-label="ระดับเสียง"
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
            }}
            className="h-1 w-16 accent-primary"
          />
        </div>

        {/* ปุ่มโอเวอร์เลย์ด้านขวา (มือถือ) */}
        <div className="absolute bottom-32 right-3 flex flex-col items-center gap-3 md:hidden">
          {actions(true)}
        </div>

        {/* แถบข้อมูลด้านล่าง */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/90 via-foreground/50 to-transparent p-4 pb-6 text-background">
          <div className="pointer-events-auto space-y-1.5">
            <div className="flex items-center gap-2">
              <UserAvatar value={reel.author?.avatar_url} />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">
                  {reel.author?.username ? (
                    <Link
                      to="/profile/$username"
                      params={{ username: reel.author.username }}
                      className="hover:underline"
                    >
                      🙂 {reel.author.username}
                    </Link>
                  ) : (
                    "ผู้ใช้"
                  )}
                </div>
                <div className="text-[0.7rem] opacity-80">
                  🕒 {new Date(reel.created_at).toLocaleDateString("th-TH")}
                </div>
              </div>
            </div>
            {reel.title && <h2 className="line-clamp-2 text-base font-bold">{reel.title}</h2>}
            {description && (
              <p className={`text-xs leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
                {description}
              </p>
            )}
            {description.length > 90 && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="press text-xs font-semibold underline"
              >
                {expanded ? "ย่อข้อความ" : "ดูเพิ่มเติม"}
              </button>
            )}
          </div>
        </div>

        {/* แถบความคืบหน้า */}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-background/25">
          <div
            className="h-full bg-primary transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* ปุ่มด้านข้าง (เดสก์ท็อป) */}
      <div className="hidden flex-col items-center gap-3 self-end pb-10 md:flex">{actions(false)}</div>

      {/* ความคิดเห็น */}
      <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>💬 ความคิดเห็น</DialogTitle>
            <DialogDescription>ร่วมพูดคุยเกี่ยวกับรีลนี้</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {comments.length === 0 && (
              <p className="text-sm text-muted-foreground">ยังไม่มีความคิดเห็น 🌱</p>
            )}
            {comments.map((c) => (
              <div key={c.id} className="rounded-2xl bg-muted px-3 py-2 text-sm animate-fade-in">
                <span className="font-semibold">🙂 {c.author?.username ?? "ผู้ใช้"}</span>{" "}
                <span className="text-xs text-muted-foreground">
                  {new Date(c.created_at).toLocaleString("th-TH")}
                </span>
                <p className="mt-1 whitespace-pre-wrap">{c.content}</p>
              </div>
            ))}
            <div className="flex gap-2">
              <Input
                value={draft}
                maxLength={1000}
                placeholder="💬 เขียนความคิดเห็น..."
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addComment.mutate();
                }}
              />
              <Button size="sm" onClick={() => addComment.mutate()}>
                ส่ง 📨
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* รายละเอียด */}
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>ℹ️ {reel.title ?? "รายละเอียดรีล"}</DialogTitle>
            <DialogDescription>
              โดย {reel.author?.username ?? "ผู้ใช้"} · อัปโหลดเมื่อ{" "}
              {new Date(reel.created_at).toLocaleString("th-TH")}
            </DialogDescription>
          </DialogHeader>
          <RichHtml html={reel.content_html} />
        </DialogContent>
      </Dialog>

      {/* รายงาน */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>🚩 รายงานวิดีโอนี้</DialogTitle>
            <DialogDescription>ช่วยบอกเหตุผลเพื่อให้ทีมงานตรวจสอบ</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              <option>เนื้อหาไม่เหมาะสม</option>
              <option>สแปมหรือหลอกลวง</option>
              <option>ละเมิดลิขสิทธิ์</option>
              <option>อื่น ๆ</option>
            </select>
            <Textarea
              rows={3}
              value={details}
              maxLength={1000}
              placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={() => void sendReport()}>
              🚩 ส่งรายงาน
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
