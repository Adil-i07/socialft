/**
 * ตรวจเลขบัตรประชาชนฝาแตก 13 หลัก (อ่านอย่างเดียว) ผ่าน Google Apps Script Web App
 *   GET {URL}?action=lookup&id=<13 หลัก>[&callback=<ชื่อฟังก์ชัน>]
 *
 * ลำดับการเรียก:
 *   1) fetch JSON  -> ใช้ได้เมื่อ Web App ตั้งสิทธิ์ "Anyone" และเบราว์เซอร์ผ่าน CORS
 *   2) JSONP (<script>) -> สำรองเฉพาะเมื่อ fetch ล้มเหลวด้วยปัญหาเครือข่าย/CORS
 *
 * ผลลัพธ์แยกชัดเจน:
 *   found      = เซิร์ฟเวอร์ตอบ { ok:true, found:true }
 *   not_found  = เซิร์ฟเวอร์ตอบ { ok:true, found:false }   <- "ไม่พบข้อมูล" จริง ๆ
 *   error      = เชื่อมต่อไม่ได้ / หมดเวลา / เซิร์ฟเวอร์รายงานข้อผิดพลาด / รูปแบบข้อมูลผิด (มี reason บอกสาเหตุ)
 */
export const FT_ID_WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbx3L7DSG8CQgW8GkmC9csq6Rg1di7-qVlYvUt9gAMG8Lh70yhu8T9zYegIrbV3EdA9Bjw/exec";

export type LookupErrorReason =
  | "invalid_id" // กรอกไม่ครบ 13 หลัก
  | "network" // ต่อเซิร์ฟเวอร์ไม่ได้ (รวม CORS/สิทธิ์ Web App)
  | "http" // เซิร์ฟเวอร์ตอบสถานะผิดปกติ (ไม่ใช่ 2xx)
  | "parse" // ตอบกลับมาแต่ไม่ใช่ JSON (เช่น หน้าเข้าสู่ระบบ/หน้า error ของ Google)
  | "timeout" // เกินเวลาที่กำหนด
  | "aborted" // ถูกยกเลิก (เช่น ออกจากหน้า)
  | "server" // Apps Script ตอบ ok:false
  | "format"; // JSON ถูกต้องแต่โครงสร้างไม่ตรงที่คาด

export type LookupResult =
  | { status: "found"; name: string; nameTH?: string; nameEN?: string; issueStr?: string; expiryStr?: string }
  | { status: "not_found" }
  | { status: "error"; message: string; reason: LookupErrorReason };

const MESSAGES: Record<LookupErrorReason, string> = {
  invalid_id: "กรุณากรอกเลขบัตรให้ครบ 13 หลัก",
  network: "เชื่อมต่อฐานข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง",
  http: "ฐานข้อมูลตอบกลับไม่สำเร็จ ลองใหม่อีกครั้ง",
  parse: "ได้รับข้อมูลที่อ่านไม่ได้ ลองใหม่อีกครั้ง",
  timeout: "หมดเวลาการเชื่อมต่อ ลองใหม่อีกครั้ง",
  aborted: "ยกเลิกการตรวจสอบแล้ว",
  server: "ตรวจสอบเลขบัตรไม่สำเร็จ ลองใหม่อีกครั้ง",
  format: "รูปแบบข้อมูลจากฐานข้อมูลไม่ถูกต้อง",
};

const fail = (reason: LookupErrorReason, message?: string): LookupResult => ({
  status: "error",
  reason,
  message: message || MESSAGES[reason],
});

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** แปลง JSON จาก Apps Script เป็นผลลัพธ์ · "ไม่พบ" ต้องมี ok:true และ found:false เท่านั้น */
export function normalizePayload(raw: unknown): LookupResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("format");
  const d = raw as Record<string, unknown>;

  if (d["ok"] === false) return fail("server", str(d["error"]));

  if (d["ok"] === true && d["found"] === true) {
    const nameTH = str(d["nameTH"]);
    const nameEN = str(d["nameEN"]);
    return {
      status: "found",
      name: nameTH || nameEN || str(d["name"]) || "ไม่ระบุชื่อ",
      ...(nameTH ? { nameTH } : {}),
      ...(nameEN ? { nameEN } : {}),
      ...(str(d["issueStr"]) ? { issueStr: str(d["issueStr"]) } : {}),
      ...(str(d["expiryStr"]) ? { expiryStr: str(d["expiryStr"]) } : {}),
    };
  }

  if (d["ok"] === true && d["found"] === false) return { status: "not_found" };
  return fail("format"); // เช่น {} หรือ JSON ของที่อื่น -> ห้ามตีเป็น "ไม่พบ"
}

function buildUrl(cleanId: string, callback?: string) {
  const qs = new URLSearchParams({ action: "lookup", id: cleanId });
  if (callback) qs.set("callback", callback);
  return `${FT_ID_WEB_APP_URL}?${qs.toString()}`;
}

/** สำรอง: โหลดผ่าน <script> (JSONP) · มีเวลาจำกัดของตัวเอง เพราะ onerror ไม่ทำงานเมื่อได้ JS ที่อ่านไม่ได้ */
function lookupViaJsonp(cleanId: string, signal: AbortSignal, timeoutMs = 8000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const cbName = `__ftIdLookupCb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const win = window as unknown as Record<string, unknown>;
    const script = document.createElement("script");
    let timer = 0;

    const cleanup = () => {
      window.clearTimeout(timer);
      script.remove();
      delete win[cbName];
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    win[cbName] = (payload: unknown) => {
      cleanup();
      resolve(payload);
    };
    script.onerror = () => {
      cleanup();
      reject(new Error("jsonp_load_failed"));
    };
    timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("jsonp_timeout"));
    }, timeoutMs);

    if (signal.aborted) return onAbort();
    signal.addEventListener("abort", onAbort, { once: true });
    script.async = true;
    script.src = buildUrl(cleanId, cbName);
    document.body.appendChild(script);
  });
}

/**
 * @param id        เลขบัตร (ตัดตัวที่ไม่ใช่ตัวเลขออกให้เอง)
 * @param signal    ยกเลิกจากภายนอก (เช่น ออกจากหน้า)
 * @param timeoutMs เวลารวมสูงสุดของการตรวจ (ค่าเริ่มต้น 15 วินาที)
 */
export async function lookupFtId(id: string, signal?: AbortSignal, timeoutMs = 15000): Promise<LookupResult> {
  const cleanId = id.replace(/\D/g, "");
  if (cleanId.length !== 13) return fail("invalid_id");

  // รวมสัญญาณยกเลิกจากภายนอกกับตัวจับเวลาภายใน แล้วแยกสาเหตุได้ (timeout / aborted)
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  const onExternalAbort = () => ctrl.abort();
  if (signal?.aborted) ctrl.abort();
  else signal?.addEventListener("abort", onExternalAbort, { once: true });
  const aborted = () => fail(timedOut ? "timeout" : "aborted");

  try {
    // 1) fetch แบบ JSON (ไม่ส่งคุกกี้ เพื่อให้ผ่าน CORS แบบ Access-Control-Allow-Origin: *)
    let res: Response;
    try {
      res = await fetch(buildUrl(cleanId), {
        method: "GET",
        cache: "no-store",
        credentials: "omit",
        redirect: "follow",
        signal: ctrl.signal,
      });
    } catch {
      if (ctrl.signal.aborted) return aborted();
      // เครือข่าย/CORS ล้มเหลว -> ลอง JSONP
      try {
        return normalizePayload(await lookupViaJsonp(cleanId, ctrl.signal));
      } catch {
        return ctrl.signal.aborted ? aborted() : fail("network");
      }
    }

    if (!res.ok) return fail("http", `${MESSAGES.http} (HTTP ${res.status})`);

    let data: unknown;
    try {
      data = JSON.parse(await res.text());
    } catch {
      // ได้ 200 แต่ไม่ใช่ JSON (มักเป็นหน้าเข้าสู่ระบบ Google เมื่อ Web App ไม่ได้เปิดสิทธิ์ "Anyone")
      return ctrl.signal.aborted ? aborted() : fail("parse");
    }
    return normalizePayload(data);
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}
