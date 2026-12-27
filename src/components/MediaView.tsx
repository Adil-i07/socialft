import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media";

export function MediaView({
  value,
  type,
  alt = "สื่อประกอบโพสต์",
}: {
  value: string | null;
  type: string | null;
  alt?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let alive = true;
    void resolveMediaUrl(value).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [value]);

  if (!value || !url) return null;

  if (type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(url)) {
    if (playing)
      return <video src={url} controls autoPlay playsInline className="mt-3 w-full rounded-2xl border border-border bg-muted" />;
    // ยังไม่เล่น: แสดงไอคอน play แทนกรอบดำ (ใน ImageZoom กดแล้วเปิดเต็มจอ)
    return (
      <button
        type="button"
        aria-label="เล่นวิดีโอ"
        data-video-src={url}
        onClick={(e) => {
          if (e.currentTarget.closest("[data-zoom]")) return;
          e.stopPropagation();
          setPlaying(true);
        }}
        className="press mt-3 grid aspect-video w-full place-items-center rounded-2xl border border-border bg-secondary [[data-zoom]_&]:m-2 [[data-zoom]_&]:inline-grid [[data-zoom]_&]:size-28 [[data-zoom]_&]:align-top"
      >
        <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-lift)]">
          <Play className="size-6 translate-x-0.5 fill-current" aria-hidden />
        </span>
      </button>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className="mt-3 w-full rounded-2xl border border-border object-cover"
    />
  );
}
