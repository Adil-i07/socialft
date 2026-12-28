import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Loader2, Send, X } from "lucide-react";

import { uploadMedia } from "@/lib/media";

type Props = {
  userId: string | undefined;
  placeholder: string;
  autoFocus?: boolean;
  busy: boolean;
  /** คืนค่า true เมื่อส่งสำเร็จ แล้วกล่องจะล้างตัวเอง */
  onSend: (content: string) => Promise<boolean>;
};

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const icon = "press grid size-10 shrink-0 place-items-center rounded-full disabled:opacity-50";

/** แถบพิมพ์ความคิดเห็นทรงแคปซูล แนบรูปได้ 1 รูป */
export function CommentBox({ userId, placeholder, autoFocus, busy, onSend }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ path: string; preview: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => () => { if (image) URL.revokeObjectURL(image.preview); }, [image]);

  const pick = async (file: File) => {
    if (!userId) return void toast.error("กรุณาเข้าสู่ระบบก่อนแนบรูป");
    if (!TYPES.includes(file.type)) return void toast.error("แนบได้เฉพาะรูป JPG, PNG หรือ WebP");
    if (file.size > 10 * 1024 * 1024) return void toast.error("รูปใหญ่เกิน 10 MB");
    setUploading(true);
    try {
      const { path } = await uploadMedia(file, userId);
      setImage({ path, preview: URL.createObjectURL(file) });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const send = async () => {
    if (busy || uploading) return;
    const content = [text.trim(), image && `[img:${image.path}]`].filter(Boolean).join("\n");
    if (await onSend(content)) {
      setText("");
      setImage(null);
    }
  };

  return (
    <div className="space-y-2">
      {image && (
        <div className="relative ml-4 w-fit">
          <img src={image.preview} alt="รูปที่จะแนบ" className="h-24 rounded-2xl border border-border object-cover" />
          <button type="button" aria-label="เอารูปออก" onClick={() => setImage(null)}
            className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border border-border bg-card shadow">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <div className="flex items-center gap-1 rounded-full border border-border bg-card/70 p-1 pl-4 shadow-lg backdrop-blur-2xl focus-within:ring-2 focus-within:ring-ring">
        <input
          autoFocus={autoFocus}
          value={text}
          maxLength={900}
          aria-label={placeholder}
          placeholder={placeholder}
          enterKeyHint="send"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) void send();
          }}
          className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
        <input ref={input} type="file" accept={TYPES.join(",")} className="hidden" onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void pick(f);
        }} />
        <button type="button" className={`${icon} hover:bg-secondary`} disabled={uploading}
          aria-label={image ? "เปลี่ยนรูป" : "แนบรูป"} title={image ? "เปลี่ยนรูป" : "แนบรูป"} onClick={() => input.current?.click()}>
          {uploading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ImageIcon className="size-5" aria-hidden />}
        </button>
        <button type="button" className={`${icon} bg-primary text-primary-foreground`} disabled={busy || uploading}
          aria-label="ส่ง" title="ส่ง" onClick={() => void send()}>
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
