import { SkeletonVideo } from "@/components/ui/skeleton";
import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Heart, Volume2, VolumeX } from "lucide-react";

import mourningPoster from "@/assets/mourning-poster.jpg.asset.json";
import mourningVideo from "@/assets/mourning-video.mp4.asset.json";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/ไว้อาลัย")({
  head: () => ({
    meta: [
      { title: "ไว้อาลัย — Fā Taek Social" },
      {
        name: "description",
        content: "พื้นที่สำหรับร่วมรำลึกและแสดงความอาลัย พร้อมวิดีโอไว้อาลัย",
      },
      { property: "og:title", content: "ไว้อาลัย — Fā Taek Social" },
      {
        property: "og:description",
        content: "ร่วมรำลึกและแสดงความอาลัยผ่านวิดีโอ",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MourningPage,
});

function MourningPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  const toggleAudio = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setMuted(video.muted);
  };

  return (
    <AppShell showFloatingPostButton={false}>
      <article className="mx-auto max-w-4xl animate-fade-in">
        <Link
          to="/"
          className="press mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm text-muted-foreground hover:bg-secondary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          กลับหน้าหลัก
        </Link>

        <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
          <div className="px-5 pb-5 pt-7 text-center sm:px-8 sm:pt-9">
            <Heart className="mx-auto size-6 text-primary-deep" aria-hidden />
            <h1 className="mt-3 brush text-3xl text-primary-deep sm:text-4xl">ไว้อาลัย</h1>
            <p className="mt-2 text-muted-foreground">ร่วมรำลึกและแสดงความอาลัย</p>
          </div>

          <div className="mx-4 overflow-hidden rounded-2xl border border-border bg-foreground sm:mx-8">
            <SkeletonVideo
              ref={videoRef}
              aria-label="วิดีโอไว้อาลัย"
              className="aspect-[32/15] w-full object-contain"
              src={mourningVideo.url}
              poster={mourningPoster.url}
              width={960}
              height={450}
              autoPlay
              muted={muted}
              playsInline
              controls
              preload="auto"
              onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
            />
          </div>

          <div className="flex flex-col items-center gap-3 px-5 pb-7 pt-5 sm:px-8 sm:pb-9">
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={muted ? "เปิดเสียงวิดีโอ" : "ปิดเสียงวิดีโอ"}
              aria-pressed={!muted}
              className="press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground shadow-[var(--shadow-card)] hover:brightness-95"
            >
              {muted ? (
                <VolumeX className="size-4" aria-hidden />
              ) : (
                <Volume2 className="size-4" aria-hidden />
              )}
              {muted ? "เปิดเสียง" : "ปิดเสียง"}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              วิดีโอเริ่มเล่นแบบปิดเสียง สามารถเปิดเสียงได้ทุกเมื่อ
            </p>
          </div>
        </section>
      </article>
    </AppShell>
  );
}