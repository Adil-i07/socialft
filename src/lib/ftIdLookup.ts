/**
 * ตรวจเลขบัตรประชาชนฝาแตก 13 หลัก (อ่านอย่างเดียว) จาก Google Apps Script
 * - ใช้ GET อย่างเดียว ไม่เขียน/แก้ข้อมูลต้นทาง
 * - ข้อมูลที่ดึงมาใช้เทียบในฟังก์ชันนี้แล้วทิ้งทันที ไม่เก็บลง state/localStorage
 * - รองรับรูปแบบ JSON หลายแบบ: [{...}] · [[หัวตาราง],[แถว]] · { data|rows|values|records: [...] }
 */
export const FT_ID_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbx3L7DSG8CQgW8GkmC9csq6Rg1di7-qVlYvUt9gAMG8Lh70yhu8T9zYegIrbV3EdA9Bjw/exec";

export type LookupResult =
  | { status: "found"; name: string }
  | { status: "not_found" }
  | { status: "error"; message: string };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

/** แปลงผลลัพธ์ JSON ให้เป็นแถวแบบ { ชื่อคอลัมน์: ค่า } */
export function normalizeRows(json: unknown): Record<string, unknown>[] {
  if (Array.isArray(json)) {
    if (json.length > 0 && json.every(Array.isArray)) {
      const [head, ...rest] = json as unknown[][];
      const headers = (head ?? []).map((h, i) => text(h) || `col${i}`);
      return rest.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i]])));
    }
    return json.filter(isObj);
  }
  if (isObj(json)) {
    for (const k of ["data", "rows", "values", "records", "items", "result", "results"]) {
      if (k in json) {
        const rows = normalizeRows(json[k]);
        if (rows.length) return rows;
      }
    }
    return Object.values(json).flatMap((v) => (Array.isArray(v) ? normalizeRows(v) : []));
  }
  return [];
}

/** เทียบเฉพาะตัวเลข (ตัดขีด/ช่องว่าง) และเติม 0 นำหน้าให้เซลล์ที่ Sheets ตัดศูนย์ทิ้ง */
const asId = (v: unknown) => {
  const d = text(v).replace(/\D/g, "");
  return d.length >= 10 && d.length < 13 ? d.padStart(13, "0") : d;
};

function pickName(row: Record<string, unknown>, id: string): string {
  const entries = Object.entries(row).filter(([, v]) => text(v) && asId(v) !== id);
  const notNumeric = ([, v]: [string, unknown]) => !/^[\d\s.,-]+$/.test(text(v));

  const full = entries.find(([k]) => /(ชื่อ.*สกุล|ชื่อ-สกุล|full.?name)/i.test(k));
  if (full) return text(full[1]);

  const first = entries.find(([k, v]) => /(ชื่อ|name)/i.test(k) && !/(สกุล|last|surname|user|ผู้ใช้)/i.test(k) && notNumeric([k, v]));
  const last = entries.find(([k]) => /(สกุล|last|surname)/i.test(k));
  const joined = [first && text(first[1]), last && text(last[1])].filter(Boolean).join(" ");
  if (joined) return joined;

  const any = entries.find((e) => notNumeric(e) && text(e[1]).length >= 2);
  return any ? text(any[1]) : "";
}

export function findInRows(rows: Record<string, unknown>[], id: string): LookupResult {
  for (const row of rows) {
    if (Object.values(row).some((v) => asId(v) === id)) {
      const name = pickName(row, id);
      return name ? { status: "found", name } : { status: "found", name: "(ไม่ระบุชื่อ)" };
    }
  }
  return { status: "not_found" };
}

export async function lookupFtId(id: string, signal?: AbortSignal): Promise<LookupResult> {
  if (!/^\d{13}$/.test(id)) return { status: "error", message: "กรอกเลข 13 หลักให้ครบ" };
  let res: Response;
  try {
    res = await fetch(FT_ID_SCRIPT_URL, {
      method: "GET",
      cache: "no-store",
      ...(signal ? { signal } : {}),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      return { status: "error", message: "การเชื่อมต่อใช้เวลานานเกินไป ลองใหม่อีกครั้ง" };
    }
    return { status: "error", message: "เชื่อมต่อฐานข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
  if (!res.ok) return { status: "error", message: "ฐานข้อมูลตอบกลับไม่สำเร็จ ลองใหม่อีกครั้ง" };

  let json: unknown;
  try {
    json = JSON.parse(await res.text());
  } catch {
    return { status: "error", message: "รูปแบบข้อมูลไม่ถูกต้อง" };
  }
  return findInRows(normalizeRows(json), id);
}
