import { supabase } from "@/integrations/supabase/client";
import { MEDIA_BUCKET } from "@/lib/media";

export const CATEGORIES = ["ประวัติศาสตร์ ฝ.ต.", "กฎหมายตราไก่", "ภูมิศาสตร์/จังหวัด", "วัฒนธรรม/ภาษา", "บุคคลสำคัญ", "เอกสารราชการ"];
export const db = supabase as any;

export async function uploadPdf(file: File, userId: string) {
  if (file.type !== "application/pdf" || file.size > 50 * 1024 * 1024) throw new Error("รองรับ PDF ไม่เกิน 50MB");
  // สร้าง path ใหม่ทุกครั้ง ไม่ทับ object เดิม จึงไม่มีใครเขียนชนกันใน Storage
  const path = `${userId}/${crypto.randomUUID()}.pdf`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return path;
}
