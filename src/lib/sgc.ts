import { supabase } from "@/integrations/supabase/client";

// ตารางใหม่ยังไม่อยู่ใน types.ts ที่สร้างอัตโนมัติ
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabase as any;

export const CATEGORIES = { christmas: "คริสต์มาส", newyear: "ปีใหม่", children: "วันเด็ก", teacher: "วันครู", mother: "วันแม่" } as const;
export type Category = keyof typeof CATEGORIES;

const LATER_FROM = new Date("2027-01-02T00:00:00+07:00");
export const openCategories = (now = new Date()): Category[] =>
  now >= LATER_FROM ? ["christmas", "newyear", "children", "teacher", "mother"] : ["christmas", "newyear"];

export type PostMode = "me" | "selected" | "everyone";
type Person = { username: string };
export type Album = { id: string; owner_id: string; person_id: string; title: string; post_mode: PostMode; person: Person };
export type Card = {
  id: string; album_id: string; author_id: string; image_path: string; title: string; description: string;
  category: Category; author: Person; album: { owner_id: string; person_id: string; title: string };
};

export const ALBUM_SELECT = "*, person:profiles!sgc_albums_person_id_fkey(username)";
const CARD_SELECT = "*, author:profiles!sgc_cards_author_id_fkey(username), album:sgc_albums!inner(owner_id,person_id,title)";

export async function fetchCards(by: { albumId?: string; personId?: string }): Promise<Card[]> {
  let q = db.from("sgc_cards").select(CARD_SELECT).order("created_at", { ascending: false });
  if (by.albumId) q = q.eq("album_id", by.albumId);
  if (by.personId) q = q.eq("album.person_id", by.personId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}

/** โยน error ถ้าคำสั่งไม่สำเร็จ หรือไม่มีแถวถูกแก้ (สิทธิ์ไม่พอ) */
export async function must(query: PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  if (Array.isArray(data) && !data.length) throw new Error("ไม่มีสิทธิ์ทำรายการนี้");
  return data;
}
