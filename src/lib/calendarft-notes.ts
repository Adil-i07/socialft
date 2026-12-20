import { supabase } from "@/integrations/supabase/client";

/**
 * ที่เก็บบันทึกของปฏิทิน ฝ.ต. = Google Sheet ผ่าน Apps Script (ดู apps-script/Code.gs)
 * - อ่าน (list): ทุกคนอ่านได้ ไม่ต้องล็อกอิน
 * - เขียน (upsert / delete / import): ต้องล็อกอินในแอปก่อน + ส่ง WRITE_TOKEN ให้ Apps Script ตรวจอีกชั้น
 * หมายเหตุ: ค่าใน VITE_* / ค่าคงที่ฝั่งเบราว์เซอร์ใครเปิด DevTools ก็เห็น จึงเป็นการกันคนทั่วไปเท่านั้น ไม่ใช่ความลับจริง
 */
const SCRIPT_URL: string =
  (import.meta.env["VITE_CALENDARFT_SCRIPT_URL"] as string | undefined) ??
  "https://script.google.com/macros/s/AKfycbyddyo1voMvA3MO3TOffcLj0wu1APIU88krxWZzeM0xBKbrNAjjKV1_UXGJN9xhPR4/exec"; // ลงท้าย /exec
const WRITE_TOKEN: string = (import.meta.env["VITE_CALENDARFT_TOKEN"] as string | undefined) ?? "Panrat15776";

export type NotesRequest = {
  op?: string;
  action?: string;
  key?: string;
  id?: string;
  item?: Record<string, unknown>;
  items?: Array<Record<string, unknown>>;
};

export type NotesResult = { ok: boolean; error?: string; notes?: Record<string, unknown[]>; added?: number };

const TIMEOUT_MS = 15000;

async function call(url: string, init?: RequestInit): Promise<NotesResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, redirect: "follow" });
    if (!res.ok) return { ok: false, error: `http_${res.status}` };
    return (await res.json()) as NotesResult;
  } catch (e) {
    return { ok: false, error: e instanceof DOMException && e.name === "AbortError" ? "timeout" : "network_error" };
  } finally {
    clearTimeout(timer);
  }
}

export async function handleCalendarNotes(req: NotesRequest): Promise<NotesResult> {
  if (!SCRIPT_URL || SCRIPT_URL.startsWith("PASTE_")) return { ok: false, error: "ยังไม่ได้ตั้งค่า URL ของ Apps Script" };
  const op = req.action ?? req.op;

  if (op === "list" || !op) {
    return call(`${SCRIPT_URL}?action=list`);
  }

  if (op === "upsert" || op === "delete" || op === "import") {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return { ok: false, error: "unauthorized" };
    // text/plain = "simple request" ไม่เกิด CORS preflight (Apps Script ไม่รองรับ OPTIONS)
    return call(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: op,
        token: WRITE_TOKEN,
        key: req.key,
        id: req.id,
        item: req.item,
        items: req.items,
      }),
    });
  }

  return { ok: false, error: "bad_action" };
}
