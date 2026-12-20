export const FT_ID_WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbx3L7DSG8CQgW8GkmC9csq6Rg1di7-qVlYvUt9gAMG8Lh70yhu8T9zYegIrbV3EdA9Bjw/exec";

export type LookupResult =
  | { status: "found"; name: string; nameTH?: string; nameEN?: string; issueStr?: string; expiryStr?: string }
  | { status: "not_found" }
  | { status: "error"; message: string };

function normalizePayload(raw: unknown): LookupResult {
  if (!raw || typeof raw !== "object") {
    return { status: "error", message: "รูปแบบข้อมูลจากฐานข้อมูลไม่ถูกต้อง" };
  }
  const data = raw as Record<string, unknown>;
  if (data.ok === false && data.found !== true) {
    return {
      status: "error",
      message: typeof data.error === "string" && data.error ? data.error : "ตรวจสอบเลขบัตรไม่สำเร็จ",
    };
  }
  if (data.found === true) {
    const nameTH = typeof data.nameTH === "string" ? data.nameTH.trim() : "";
    const nameEN = typeof data.nameEN === "string" ? data.nameEN.trim() : "";
    const fallbackName = typeof data.name === "string" ? data.name.trim() : "";
    const name = nameTH || nameEN || fallbackName || "ไม่ระบุชื่อ";
    return {
      status: "found",
      name,
      nameTH: nameTH || undefined,
      nameEN: nameEN || undefined,
      issueStr: typeof data.issueStr === "string" ? data.issueStr : undefined,
      expiryStr: typeof data.expiryStr === "string" ? data.expiryStr : undefined,
    };
  }
  return { status: "not_found" };
}

function lookupViaJsonp(cleanId: string, signal?: AbortSignal): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const cbName = `__ftIdLookupCb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const win = window as unknown as Record<string, unknown>;

    const cleanup = () => {
      script.remove();
      delete win[cbName];
      signal?.removeEventListener("abort", onAbort);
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
      reject(new Error("JSONP load failed"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });
    const url = `${FT_ID_WEB_APP_URL}?action=lookup&id=${encodeURIComponent(cleanId)}&callback=${encodeURIComponent(cbName)}`;
    script.src = url;
    document.body.appendChild(script);
  });
}

export async function lookupFtId(id: string, signal?: AbortSignal): Promise<LookupResult> {
  const cleanId = id.replace(/\D/g, "");
  if (cleanId.length !== 13) {
    return { status: "error", message: "กรุณากรอกเลขบัตรให้ครบ 13 หลัก" };
  }

  const url = `${FT_ID_WEB_APP_URL}?action=lookup&id=${encodeURIComponent(cleanId)}`;
  try {
    const res = await fetch(url, { method: "GET", signal, redirect: "follow" });
    if (!res.ok) {
      return { status: "error", message: `เชื่อมต่อฐานข้อมูลไม่สำเร็จ (HTTP ${res.status})` };
    }
    const text = await res.text();
    return normalizePayload(JSON.parse(text));
  } catch (err) {
    if (signal?.aborted) {
      return { status: "error", message: "หมดเวลาการเชื่อมต่อ ลองใหม่อีกครั้ง" };
    }
    try {
      const jsonpPayload = await lookupViaJsonp(cleanId, signal);
      return normalizePayload(jsonpPayload);
    } catch {
      return {
        status: "error",
        message: err instanceof Error && err.message ? "เชื่อมต่อฐานข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง" : "เชื่อมต่อฐานข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง",
      };
    }
  }
}
