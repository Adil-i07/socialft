import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

/**
 * ประวัติบัญชีที่เคยล็อกอินในเครื่องนี้ เพื่อสลับบัญชีได้รวดเร็ว
 * เก็บใน localStorage เฉพาะที่จำเป็น: id · อีเมล · username · ชื่อ · รูป · refresh token
 * (ไม่เก็บ access token และไม่เก็บรหัสผ่าน) · ใช้บนอุปกรณ์ส่วนตัวเท่านั้น
 */

const KEY = "ft-accounts-v1";
const HINT_KEY = "ft-login-hint";
const EVENT = "ft-accounts-changed";
const MAX_ACCOUNTS = 5;

export type SavedAccount = {
  id: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  /** null = ต้องล็อกอินใหม่ (เช่น ออกจากระบบแล้ว หรือเซสชันหมดอายุ) */
  refreshToken: string | null;
  lastActive: number;
};

const read = (): SavedAccount[] => {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (a): a is SavedAccount => !!a && typeof a === "object" && typeof (a as SavedAccount).id === "string",
    );
  } catch {
    return [];
  }
};

const write = (list: SavedAccount[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_ACCOUNTS)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* localStorage ใช้ไม่ได้ (โหมดส่วนตัว/เต็ม) */
  }
};

function upsert(id: string, patch: Partial<SavedAccount>) {
  const list = read();
  const i = list.findIndex((a) => a.id === id);
  const base: SavedAccount =
    i >= 0
      ? list[i]!
      : { id, email: null, username: null, displayName: null, avatarUrl: null, refreshToken: null, lastActive: Date.now() };
  const next: SavedAccount = { ...base, ...patch, id };
  if (i >= 0) list[i] = next;
  else list.push(next);
  list.sort((a, b) => b.lastActive - a.lastActive);
  write(list);
}

/** เรียกเมื่อมี session (เข้าสู่ระบบ / รีเฟรช token) */
export function rememberSession(session: Session) {
  upsert(session.user.id, {
    email: session.user.email ?? null,
    refreshToken: session.refresh_token,
    lastActive: Date.now(),
  });
}

/** เรียกเมื่อโหลดโปรไฟล์ได้ เพื่อแสดงชื่อ/รูปในรายการสลับบัญชี */
export function rememberProfile(p: {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}) {
  upsert(p.id, { username: p.username, displayName: p.display_name, avatarUrl: p.avatar_url });
}

export const listAccounts = () => read().sort((a, b) => b.lastActive - a.lastActive);
export const forgetAccount = (id: string) => write(read().filter((a) => a.id !== id));
/** ลบเฉพาะ token (คงชื่อ/รูปไว้) ใช้ตอนออกจากระบบหรือ token หมดอายุ */
export const clearToken = (id: string) => upsert(id, { refreshToken: null });

export function useSavedAccounts(): SavedAccount[] {
  const [list, setList] = useState<SavedAccount[]>([]);
  useEffect(() => {
    const sync = () => setList(listAccounts());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);
  return list;
}

/** สลับไปบัญชีที่เก็บไว้ · "expired" = ต้องล็อกอินใหม่ */
export async function switchToAccount(id: string): Promise<"ok" | "expired"> {
  const target = read().find((a) => a.id === id);
  if (!target?.refreshToken) return "expired";

  // เก็บ refresh token ล่าสุดของบัญชีปัจจุบันไว้ก่อน เพื่อสลับกลับมาได้
  const { data: cur } = await supabase.auth.getSession();
  if (cur.session) rememberSession(cur.session);

  const { data, error } = await supabase.auth.refreshSession({ refresh_token: target.refreshToken });
  if (error || !data.session) {
    clearToken(id);
    return "expired";
  }
  rememberSession(data.session);
  return "ok";
}

/** เตรียม "เพิ่มบัญชีอื่น": เก็บบัญชีปัจจุบันไว้ แล้วออกจากเครื่องนี้แบบ local (ไม่เพิกถอน token บนเซิร์ฟเวอร์) */
export async function leaveCurrentSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) rememberSession(data.session);
  await supabase.auth.signOut({ scope: "local" });
}

/** ส่งคำใบ้ให้หน้าเข้าสู่ระบบกรอกอีเมล/ชื่อผู้ใช้รอไว้ (หน้า /auth เรียก consumeLoginHint()) */
export function setLoginHint(hint: { email: string | null; username: string | null }) {
  try {
    sessionStorage.setItem(HINT_KEY, JSON.stringify(hint));
  } catch {
    /* ไม่มี sessionStorage */
  }
}

export function consumeLoginHint(): { email: string | null; username: string | null } | null {
  try {
    const raw = sessionStorage.getItem(HINT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(HINT_KEY);
    return JSON.parse(raw) as { email: string | null; username: string | null };
  } catch {
    return null;
  }
}
