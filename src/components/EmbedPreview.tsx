import { useEffect, useState } from "react";

import { toEmbed } from "@/lib/embed";
import { sanitizeInput } from "@/lib/sanitize";

export function EmbedPreview({ value }: { value: string }) {
  const [html, setHtml] = useState("");
  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => void sanitizeInput(toEmbed(value)).then((h) => alive && setHtml(h)), 400);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [value]);
  if (!value.trim()) return null;
  return html.trim() ? (
    <div aria-label="ตัวอย่าง Embed" className="rounded-xl border border-border p-2" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <p className="text-sm text-destructive">ยังแสดงไม่ได้ ลองวางลิงก์ YouTube, Vimeo, Spotify หรือ Google Drive</p>
  );
}
