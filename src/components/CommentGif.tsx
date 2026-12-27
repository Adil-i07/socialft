import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlay, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { resolveMediaUrl, uploadMedia } from "@/lib/media";

const GIF = /\[gif:([^\]\s]+)\]|(https:\/\/\S+?\.gif(?:\?\S*)?)(?=\s|$)/i;

/** แยกข้อความกับ GIF ออกจากเนื้อหาคอมเมนต์ */
export function splitGif(content: string) {
  const m = content.match(GIF);
  return m ? { text: content.replace(m[0], "").trim(), gif: (m[1] ?? m[2])! } : { text: content, gif: null };
}

export function GifImage({ value }: { value: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void resolveMediaUrl(value).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [value]);
  return url ? <img src={url} alt="GIF" loading="lazy" referrerPolicy="no-referrer" className="mt-1 max-h-52 max-w-full rounded-xl" /> : null;
}

export function GifPicker({ userId, value, onChange }: { userId: string | undefined; value: string | null; onChange: (v: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File) => {
    if (!userId) return void toast.error("กรุณาเข้าสู่ระบบก่อนส่ง GIF");
    if (file.type !== "image/gif") return void toast.error("เลือกไฟล์ GIF เท่านั้น");
    if (file.size > 10 * 1024 * 1024) return void toast.error("ไฟล์ GIF ใหญ่เกิน 10 MB");
    setBusy(true);
    try {
      onChange((await uploadMedia(file, userId)).path);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input ref={input} type="file" accept="image/gif" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) void pick(f);
      }} />
      <Button type="button" size="sm" variant="secondary" aria-label={value ? "เอา GIF ออก" : "แนบ GIF"} disabled={busy} onClick={() => (value ? onChange(null) : input.current?.click())}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : value ? <X className="size-4" aria-hidden /> : <ImagePlay className="size-4" aria-hidden />}
        GIF
      </Button>
    </>
  );
}
