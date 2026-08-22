import { useEffect, useState } from "react";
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

  useEffect(() => {
    let alive = true;
    void resolveMediaUrl(value).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [value]);

  if (!value || !url) return null;

  if (type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(url)) {
    return (
      <video
        src={url}
        controls
        className="mt-3 w-full rounded-2xl border border-border bg-muted"
      />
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
