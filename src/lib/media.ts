import { supabase } from "@/integrations/supabase/client";

export const MEDIA_BUCKET = "media";

export type UploadedMedia = { path: string; type: "image" | "video" };

/** อัปโหลดไฟล์ภาพ/วิดีโอจากเครื่องเข้าคลังสื่อของแอปโดยตรง */
export async function uploadMedia(file: File, userId: string): Promise<UploadedMedia> {
  const isVideo = file.type.startsWith("video/");
  const isImage = file.type.startsWith("image/");
  if (!isVideo && !isImage) throw new Error("รองรับเฉพาะไฟล์ภาพและวิดีโอ");
  if (file.size > 50 * 1024 * 1024) throw new Error("ไฟล์ใหญ่เกิน 50MB");

  const ext = file.name.split(".").pop()?.toLowerCase() ?? (isVideo ? "mp4" : "jpg");
  // เก็บชื่อไฟล์เดิมไว้ใน path (base64url เพราะ Storage ไม่รับชื่อภาษาไทยตรง ๆ)
  const stem = Array.from(file.name.replace(/\.[^.]*$/, "")).slice(0, 30).join("");
  const code = btoa(String.fromCharCode(...new TextEncoder().encode(stem)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const path = `${userId}/${crypto.randomUUID()}/n_${code}.${ext}`;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return { path, type: isVideo ? "video" : "image" };
}

const urlCache = new Map<string, string>();

/** แปลงค่าที่เก็บใน media_url เป็น URL ที่ใช้แสดงผลได้ (รองรับลิงก์เดิมจากระบบเก่า) */
export async function resolveMediaUrl(value: string | null): Promise<string | null> {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const cached = urlCache.get(value);
  if (cached) return cached;
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(value, 60 * 60 * 6);
  if (error || !data?.signedUrl) return null;
  urlCache.set(value, data.signedUrl);
  return data.signedUrl;
}

/** ชื่อไฟล์สำหรับแสดงใต้รูป (ไฟล์ที่อัปโหลดก่อนหน้านี้จะได้ชื่อรหัสเดิม) */
export function mediaFileName(src: string): string {
  const base = src.split(/[?#]/)[0]!.split("/").pop() ?? "";
  const m = base.match(/^n_([\w-]*)(\.\w+)$/);
  if (!m) return base;
  try {
    const bin = atob(m[1]!.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))) + m[2];
  } catch {
    return base;
  }
}
