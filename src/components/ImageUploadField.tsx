import { SkeletonImage } from "@/components/ui/skeleton";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { uploadMedia } from "@/lib/media";
import { useMediaUrl } from "@/hooks/useMediaUrl";

/** ปุ่มอัปโหลดรูปเดี่ยว (รูปโปรไฟล์ / รูปปก) เข้าคลังสื่อ */
export function ImageUploadField({
  label,
  value,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  emoji: _emoji,
  userId,
  onChange,
  preview = "cover",
}: {
  label: string;
  emoji?: string;
  value: string | null;
  userId: string;
  onChange: (path: string | null) => void;
  preview?: "cover" | "avatar";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = useMediaUrl(value);

  const pick = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("รองรับเฉพาะไฟล์ภาพ");
      return;
    }
    setBusy(true);
    try {
      const up = await uploadMedia(file, userId);
      onChange(up.path);
      toast.success("อัปโหลดรูปแล้ว");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-sm font-semibold">
        <ImageIcon className="size-4" /> {label}
      </div>
      {url &&
        (preview === "avatar" ? (
          <SkeletonImage src={url} alt="" className="size-20 rounded-full border border-border object-cover" />
        ) : (
          <SkeletonImage src={url} alt="" className="h-28 w-full rounded-2xl border border-border object-cover" />
        ))}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
        }}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="size-4" /> {busy ? "กำลังอัปโหลด..." : "เลือกรูป"}
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
            <Trash2 className="size-4" /> ลบรูป
          </Button>
        )}
      </div>
    </div>
  );
}
