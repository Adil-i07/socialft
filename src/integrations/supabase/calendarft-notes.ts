import { supabase } from "@/integrations/supabase/client";

/**
 * ตัวกลางคุยกับตาราง `calendarft_notes` ให้หน้า /calendarft (iframe)
 * คอลัมน์ที่ใช้ (ตามไฟล์ CSV เดิม): id, key, type, text, by, url, ts
 *  - id  = รหัสรายการ (ต้องเป็น primary key / unique)
 *  - key = "<เลขฝ.ต.>-<วันที่>" เช่น "39-13"
 *  - ts  = เวลา (มิลลิวินาที, bigint)
 */
const TABLE = "calendarft_notes";
const COLUMNS = "id,key,type,text,by,url,ts";
const TYPES = new Set(["quote", "song", "link", "poem"]);

// ถ้า types.ts ที่ generate จาก Supabase ยังไม่มีตารางนี้ จะได้ไม่ error ตอน build
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = () => (supabase as any).from(TABLE);

export type NoteItem = { id: string; type: string; text: string; by: string; url: string; ts: number };
export type NotesMap = Record<string, NoteItem[]>;
export type NotesRequest =
  | { op: "list" }
  | { op: "upsert"; key: string; item: NoteItem }
  | { op: "delete"; key: string; id: string }
  | { op: "import"; items: Array<NoteItem & { key: string }> };
export type NotesResponse = { ok: true; notes?: NotesMap } | { ok: false; error: string };

type Row = { id: string; key: string; type: string; text: string; by: string | null; url: string | null; ts: number | string | null };

function fail(error: { code?: string; message?: string } | null | undefined): NotesResponse {
  const msg = error?.message ?? "unknown";
  if (error?.code === "42501" || /row-level security|permission denied|JWT/i.test(msg)) {
    return { ok: false, error: "unauthorized" };
  }
  return { ok: false, error: msg };
}

const KEY_RE = /^\d+-\d+$/;

function clean(key: unknown, n: Partial<NoteItem> | undefined): (NoteItem & { key: string }) | null {
  if (typeof key !== "string" || !KEY_RE.test(key) || !n) return null;
  if (typeof n.id !== "string" || !n.id || typeof n.text !== "string" || !n.text.trim()) return null;
  const url = typeof n.url === "string" ? n.url.slice(0, 2048) : "";
  if (url && !/^https?:\/\//i.test(url)) return null;
  return {
    key,
    id: n.id.slice(0, 64),
    type: TYPES.has(String(n.type)) ? String(n.type) : "quote",
    text: n.text.slice(0, 2000),
    by: String(n.by ?? "").slice(0, 120),
    url,
    ts: Number(n.ts) || Date.now(),
  };
}

async function list(): Promise<NotesResponse> {
  const notes: NotesMap = {};
  const PAGE = 1000; // Supabase ตัดที่ 1,000 แถวต่อคำขอ จึงดึงเป็นหน้า ๆ
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await table()
      .select(COLUMNS)
      .order("ts", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) return fail(error);
    const rows = (data ?? []) as Row[];
    for (const r of rows) {
      (notes[r.key] ??= []).push({
        id: r.id,
        type: r.type,
        text: r.text,
        by: r.by ?? "",
        url: r.url ?? "",
        ts: Number(r.ts) || 0,
      });
    }
    if (rows.length < PAGE) break;
  }
  return { ok: true, notes };
}

export async function handleCalendarNotes(req: NotesRequest): Promise<NotesResponse> {
  try {
    switch (req.op) {
      case "list":
        return await list();

      case "upsert": {
        const row = clean(req.key, req.item);
        if (!row) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
        const { error } = await table().upsert(row, { onConflict: "id" });
        return error ? fail(error) : { ok: true };
      }

      case "delete": {
        if (typeof req.id !== "string" || !req.id) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
        const { data, error } = await table().delete().eq("id", req.id).select("id");
        if (error) return fail(error);
        // RLS ที่ไม่อนุญาตจะไม่ error แต่ลบ 0 แถว
        return (data ?? []).length ? { ok: true } : { ok: false, error: "ไม่มีสิทธิ์ลบ หรือไม่พบรายการ" };
      }

      case "import": {
        const rows = (Array.isArray(req.items) ? req.items : [])
          .map((n) => clean(n?.key, n))
          .filter((r): r is NoteItem & { key: string } => r !== null);
        for (let i = 0; i < rows.length; i += 100) {
          const { error } = await table().upsert(rows.slice(i, i + 100), { onConflict: "id", ignoreDuplicates: true });
          if (error) return fail(error);
        }
        return { ok: true };
      }

      default:
        return { ok: false, error: "unknown op" };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "unknown" };
  }
}
