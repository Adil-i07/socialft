import { useEffect, useState } from "react";
import { sanitizeForRender } from "@/lib/sanitize";
import { handleMarkupClick, handleMarkupKeyDown } from "@/lib/markupInteractions";

/** แสดงผล HTML ของโพสต์อย่างปลอดภัย (server: regex filter, client: DOMPurify) */
export function RichHtml({ html, className = "" }: { html: string; className?: string }) {
  const [clean, setClean] = useState(() => sanitizeForRender(html));

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { sanitizeInput } = await import("@/lib/sanitize");
      const out = await sanitizeInput(html);
      if (alive) setClean(out);
    })();
    return () => {
      alive = false;
    };
  }, [html]);

  return (
    <div
      className={`prose-ft ${className}`}
      // กดข้อความซ่อน ||...|| เพื่อแสดง / กดโค้ดเพื่อคัดลอก
      onClick={handleMarkupClick}
      onKeyDown={handleMarkupKeyDown}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
