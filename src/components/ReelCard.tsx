import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bookmark, Clock, Ellipsis, Flag, Heart, Info, Loader2, Megaphone, MessageCircle, Play, Plus, Share2,
  Volume1, Volume2, VolumeX, X,
  type LucideIcon,
} from "lucide-react";

import { CommentThread } from "@/components/CommentThread";
import { RichHtml } from "@/components/RichHtml";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AdaptiveDialog } from "@/components/ui/adaptive-dialog";
import { AdaptiveMenu } from "@/components/ui/adaptive-menu";
import { useAuth } from "@/hooks/useAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { fetchFollowStatus, followProfile, type ReelRow } from "@/lib/queries";
import { setReelMuted, setReelVolume, useReelAudio } from "@/lib/reelAudio";
import { htmlToText } from "@/lib/sanitize";
import { formatDateFT, formatDateTimeFT } from "@/lib/ft-date";
import { supabase } from "@/integrations/supabase/client";

function ActionButton({
  icon: Icon,
  label,
  count,
  active,
  filled,
  overlay,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  count?: number;
  active?: boolean;
  /** เติมสีไอคอน (เช่น หัวใจที่กดแล้ว) */
  filled?: boolean;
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
          ? "size-11 justify-center bg-foreground/40 text-background backdrop-blur"
          : "size-12 justify-center border border-border bg-card shadow-[var(--shadow-card)]"
      } ${active ? "ring-2 ring-primary" : ""}`}
    >
      <span key={String(active)} className="animate-pop inline-flex" aria-hidden>
        <Icon className={`size-5 ${filled ? "fill-current" : ""} ${active && filled ? "text-rose-500" : ""}`} />
      </span>
      {count !== undefined && (
        <span className={`text-[0.6rem] font-semibold leading-none ${overlay ? "" : "text-muted-foreground"}`}>
          {count}
        </span>
      )}
    </button>
  );
}

export type ReelCardHandle = { openInfo: () => void; openReport: () => void };

/**
 * mode="reels"      : ใช้ในหน้ารีล (เดสก์ท็อป: ชื่อ/รายละเอียด/ความคิดเห็นอยู่ในแผงขวาของหน้า)
 * mode="standalone" : ใช้เดี่ยว ๆ (เช่น หน้าโปรไฟล์) มีข้อมูลและความคิดเห็นในการ์ดเอง
 */
export const ReelCard = forwardRef<
  ReelCardHandle,
  { reel: ReelRow; active: boolean; mode?: "reels" | "standalone" }
>(function ReelCard({ reel, active, mode = "standalone" }, ref) {
  const standalone = mode === "standalone";
  const { profile } = useAuth();
  const qc = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const url = useMediaUrl(reel.media_url);
  const isMobile = useIsMobile();
  const { volume, muted } = useReelAudio();

  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("เนื้อหาไม่เหมาะสม");
  const [details, setDetails] = useState("");

  useImperativeHandle(
    ref,
    () => ({ openInfo: () => setInfoOpen(true), openReport: () => setReportOpen(true) }),
    [],
  );

  const liked = !!profile && reel.likes.some((l) => l.user_id === profile.id);
  const saved = !!profile && (reel.saves ?? []).some((s) => s.user_id === profile.id);
  const description = htmlToText(reel.content_html);
  const hasVideo = reel.media_type === "video" && !!reel.media_url;
  const username = reel.author?.username;

  // เล่น/หยุดอัตโนมัติเมื่อรีลอยู่ในจอ (ลองเล่นพร้อมเสียงก่อน ถ้าเบราว์เซอร์ไม่อนุญาตจะเล่นแบบปิดเสียง)
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) {
      v.muted = muted;
      v.volume = volume;
      void v
        .play()
        .then(() => setPlaying(true))
        .catch(() => {
          v.muted = true;
          setReelMuted(true);
          void v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        });
    } else {
      v.pause();
      v.currentTime = 0;
      setPlaying(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, url]);

  // ระดับเสียงใช้ร่วมกันทุกคลิป
  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.muted = muted;
      v.volume = volume;
    }
  }, [muted, volume, url]);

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
      toast.success(saved ? "เอาออกจากรายการบันทึกแล้ว" : "บันทึกรีลแล้ว");
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ติดตามผู้โพสต์ (ปุ่ม + ใต้รูปโปรไฟล์) · เช็กสถานะเฉพาะคลิปที่กำลังเล่นเพื่อไม่ให้ยิงคำขอเยอะ
  const canFollow = !!profile && !!reel.author && profile.id !== reel.author_id;
  const { data: followId } = useQuery({
    queryKey: ["follow-status", profile?.id, reel.author_id],
    queryFn: () => fetchFollowStatus(profile!.id, reel.author_id),
    enabled: canFollow && active,
  });
  const follow = useMutation({
    mutationFn: () => followProfile(profile!.id, reel.author_id),
    onSuccess: () => {
      toast.success("ติดตามแล้ว");
      void qc.invalidateQueries({ queryKey: ["follow-status"] });
      void qc.invalidateQueries({ queryKey: ["follow-counts"] });
      void qc.invalidateQueries({ queryKey: ["follows"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const showFollow = canFollow && active && followId === null;

  const share = () => {
    const link = `${window.location.origin}/reels?r=${reel.id}`;
    void navigator.clipboard
      .writeText(link)
      .then(() => toast.success("คัดลอกลิงก์รีลแล้ว"))
      .catch(() => toast.error("คัดลอกลิงก์ไม่สำเร็จ"));
  };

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
      toast.error(error.code === "23505" ? "คุณรายงานรีลนี้ไปแล้ว" : error.message);
      return;
    }
    toast.success("ส่งรายงานแล้ว ขอบคุณที่ช่วยดูแลชุมชน");
    setDetails("");
    setReportOpen(false);
  };

  const menu = (overlay: boolean) => (
    <AdaptiveMenu
      title="ตัวเลือกรีล"
      items={[
        { label: "ดูรายละเอียด", onSelect: () => setInfoOpen(true) },
        { label: "รายงานวิดีโอ", onSelect: () => setReportOpen(true) },
      ]}
      trigger={
        <button
          type="button"
          aria-label="ตัวเลือกเพิ่มเติม"
          title="ตัวเลือกเพิ่มเติม"
          className={`press flex items-center justify-center rounded-full transition-transform hover:scale-105 ${
            overlay
              ? "size-11 bg-foreground/40 text-background backdrop-blur"
              : "size-12 border border-border bg-card shadow-[var(--shadow-card)]"
          }`}
        >
          <Ellipsis className="size-5" aria-hidden />
        </button>
      }
    />
  );

  const thread = (
    <CommentThread postId={reel.id} onChanged={() => void refresh()} enabled={commentsOpen} />
  );

  /** รูปโปรไฟล์ผู้โพสต์ (แนวเดียวกับปุ่มหัวใจ) + ปุ่ม + เล็ก ๆ เพื่อติดตาม · ไม่แสดงชื่อ */
  const authorButton = (overlay: boolean) => {
    const size = overlay ? 44 : 48;
    const avatar = (
      <UserAvatar
        value={reel.author?.avatar_url}
        size={size}
        status={reel.author?.status}
        className="ring-2 ring-background/80"
      />
    );
    return (
      <div className="relative mb-2">
        {username ? (
          <Link
            to="/profile/$username"
            params={{ username }}
            aria-label={`โปรไฟล์ ${username}`}
            title={username}
            className="press block rounded-full transition-transform hover:scale-105"
          >
            {avatar}
          </Link>
        ) : (
          avatar
        )}
        {showFollow && (
          <button
            type="button"
            aria-label="ติดตาม"
            title="ติดตาม"
            disabled={follow.isPending}
            onClick={() => follow.mutate()}
            className="press absolute -bottom-2 left-1/2 grid size-5 -translate-x-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow ring-2 ring-background"
          >
            {follow.isPending ? (
              <Loader2 className="size-3 animate-spin" aria-hidden />
            ) : (
              <Plus className="size-3.5" strokeWidth={3} aria-hidden />
            )}
          </button>
        )}
      </div>
    );
  };

  const actions = (overlay: boolean) => (
    <>
      {authorButton(overlay)}
      <ActionButton
        icon={Heart}
        label="ถูกใจ"
        count={reel.likes.length}
        active={liked}
        filled={liked}
        overlay={overlay}
        onClick={() => toggleLike.mutate()}
      />
      {/* หน้ารีลบนเดสก์ท็อปมีแผงความคิดเห็นด้านขวาอยู่แล้ว จึงไม่ต้องมีปุ่มนี้ */}
      {(overlay || standalone) && (
        <ActionButton
          icon={MessageCircle}
          label="ความคิดเห็น"
          count={reel.comments.length}
          overlay={overlay}
          onClick={() => setCommentsOpen(true)}
        />
      )}
      <ActionButton
        icon={Bookmark}
        label="บันทึก"
        active={saved}
        filled={saved}
        overlay={overlay}
        onClick={() => toggleSave.mutate()}
      />
      <ActionButton icon={Share2} label="แชร์" overlay={overlay} onClick={share} />
    </>
  );

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <section
      className={`relative flex w-full snap-start snap-always items-center justify-center gap-4 animate-fade-in ${
        standalone ? "h-[min(75dvh,40rem)]" : "h-full"
      }`}
    >
      {/* คลิป: เดสก์ท็อปสัดส่วน 9:16 เต็มความสูง · มือถือเต็มจอ */}
      <div
        className={`relative h-full w-full overflow-hidden bg-foreground md:aspect-[9/16] md:w-auto md:rounded-3xl md:shadow-[var(--shadow-card)] ${
          standalone ? "max-w-[26rem] md:max-w-none" : ""
        }`}
      >
        {hasVideo && url ? (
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
        ) : hasVideo ? (
          <div className="flex h-full items-center justify-center text-background">
            <Loader2 className="size-6 animate-spin" aria-label="กำลังโหลด" />
          </div>
        ) : (
          <div className="flex h-full items-start justify-center bg-card pb-52 pl-6 pr-20 pt-20 text-card-foreground md:items-center md:px-7 md:pb-40">
            <div className="w-full max-w-sm space-y-4 text-center animate-slide-up md:space-y-5">
              <Megaphone className="mx-auto size-12 text-primary-deep" aria-hidden />
              <p className="text-sm font-semibold text-destructive">ประกาศด่วน</p>
              {reel.title && <h2 className="text-3xl font-bold leading-tight">{reel.title}</h2>}
              {description && <p className="text-base leading-relaxed md:text-lg">{description}</p>}
              {reel.page && (
                <div className="mx-auto flex w-fit items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
                  <Megaphone className="size-4" aria-hidden /> เพจ · {reel.page.name}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ปุ่มเล่น/หยุด */}
        {hasVideo && (
          <button
            type="button"
            aria-label={playing ? "หยุดชั่วคราว" : "เล่นวิดีโอ"}
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center"
          >
            <Play
              className={`size-16 fill-current text-background drop-shadow-lg transition-all duration-300 ${
                playing ? "scale-75 opacity-0" : "scale-100 opacity-90 animate-scale-in"
              }`}
              aria-hidden
            />
          </button>
        )}

        {/* เสียง (ใช้ร่วมกันทุกคลิป) · มือถือเลื่อนลงให้พ้นปุ่มแถบบน */}
        {hasVideo && (
          <div className="absolute right-3 top-16 flex items-center gap-2 rounded-full bg-foreground/40 px-2.5 py-1.5 text-background backdrop-blur md:top-3">
            <button
              type="button"
              aria-label={muted ? "เปิดเสียง" : "ปิดเสียง"}
              onClick={() => setReelMuted(!muted)}
              className="press"
            >
              <VolumeIcon className="size-5" aria-hidden />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              aria-label="ระดับเสียง"
              onChange={(e) => setReelVolume(Number(e.target.value))}
              className="h-1 w-16 accent-primary"
            />
          </div>
        )}

        {/* ปุ่มโอเวอร์เลย์ด้านขวา (มือถือ) */}
        <div className="absolute bottom-32 right-3 flex flex-col items-center gap-3 md:hidden">
          {actions(true)}
          {standalone && menu(true)}
        </div>

        {/* แถบข้อมูลด้านล่าง (หน้ารีลบนเดสก์ท็อปย้ายไปแสดงที่แผงขวา) */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/90 via-foreground/50 to-transparent p-4 pb-6 text-background ${
            standalone ? "" : "md:hidden"
          }`}
        >
          <div className="pointer-events-auto space-y-1.5 pr-16">
            <div className="flex items-center gap-1.5 text-[0.7rem] opacity-80">
              <Clock className="size-3" aria-hidden /> {formatDateFT(reel.created_at)}
            </div>
            {reel.page && (
              <div className="flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                <Megaphone className="size-3.5" aria-hidden /> เพจ · {reel.page.name}
              </div>
            )}
            {hasVideo && reel.title && <h2 className="line-clamp-2 text-base font-bold">{reel.title}</h2>}
            {hasVideo && description && (
              <p className={`text-xs leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>{description}</p>
            )}
            {hasVideo && description.length > 90 && (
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
        {hasVideo && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-background/25">
            <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      {/* ข้างคลิป (เดสก์ท็อป): ปุ่มจุด 3 จุดด้านบน (แนวเดียวกับปุ่มเสียง) · ปุ่มโต้ตอบด้านล่าง */}
      <div className="hidden h-full flex-col items-center justify-between pb-8 pt-3 md:flex">
        {menu(false)}
        <div className="flex flex-col items-center gap-3">{actions(false)}</div>
      </div>

      {/* ความคิดเห็นแบบเปิดข้างการ์ด (เฉพาะใช้เดี่ยว ๆ เช่น หน้าโปรไฟล์) */}
      {standalone && commentsOpen && (
        <aside className="hidden h-full w-80 shrink-0 flex-col rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)] animate-slide-in-right md:flex">
          <div className="mb-2 flex items-center gap-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <MessageCircle className="size-4" aria-hidden /> ความคิดเห็น
            </h3>
            <button
              type="button"
              aria-label="ปิดความคิดเห็น"
              onClick={() => setCommentsOpen(false)}
              className="press ml-auto grid size-8 place-items-center rounded-full hover:bg-secondary"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pr-1">{thread}</div>
        </aside>
      )}

      {/* ความคิดเห็น (มือถือ → Bottom Sheet) */}
      {isMobile && (
        <AdaptiveDialog
          open={commentsOpen}
          onOpenChange={setCommentsOpen}
          className="sm:max-w-lg"
          title={<span className="flex items-center gap-2"><MessageCircle className="size-5" aria-hidden /> ความคิดเห็น</span>}
          description="ร่วมพูดคุยเกี่ยวกับรีลนี้"
        >
          <div className="pb-4">{thread}</div>
        </AdaptiveDialog>
      )}

      {/* รายละเอียด */}
      <AdaptiveDialog
        open={infoOpen}
        onOpenChange={setInfoOpen}
        className="sm:max-w-lg"
        title={<span className="flex items-center gap-2"><Info className="size-5" aria-hidden /> {reel.title ?? "รายละเอียดรีล"}</span>}
        description={`โดย ${reel.author?.username ?? "ผู้ใช้"} · อัปโหลดเมื่อ ${formatDateTimeFT(reel.created_at)}`}
      >
        <RichHtml html={reel.content_html} />
      </AdaptiveDialog>

      {/* รายงาน */}
      <AdaptiveDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        className="sm:max-w-md"
        title={<span className="flex items-center gap-2"><Flag className="size-5" aria-hidden /> รายงานวิดีโอนี้</span>}
        description="ช่วยบอกเหตุผลเพื่อให้ทีมงานตรวจสอบ"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" className="gap-1.5" onClick={() => void sendReport()}>
              <Flag className="size-4" aria-hidden /> ส่งรายงาน
            </Button>
          </>
        }
      >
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
      </AdaptiveDialog>
    </section>
  );
});
