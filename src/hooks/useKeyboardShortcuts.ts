import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";

import { useAuth } from "@/hooks/useAuth";

/* ───────────────────────── แพลตฟอร์ม ───────────────────────── */

export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? navigator.platform ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform) || /Mac OS X/.test(navigator.userAgent);
}

/** ใช้แสดงผล (Tooltip/Dialog) · เริ่มเป็น false ตอน SSR แล้วอัปเดตหลัง mount กัน hydration ไม่ตรงกัน */
export function usePlatform() {
  const [isMac, setIsMac] = useState(false);
  useEffect(() => setIsMac(isMacPlatform()), []);
  return { isMac };
}

/* ───────────────────────── ตารางคีย์ลัด (ใช้ร่วมกับ Dialog/Tooltip) ───────────────────────── */

export type ShortcutId = "search" | "help" | "back" | "createPost" | "createArticle" | "uploadReel" | "profile" | "settings" | "map";

export const SHORTCUT_META: Record<ShortcutId, { label: string; mac: string[]; other: string[] }> = {
  search: { label: "โฟกัสช่องค้นหา", mac: ["/"], other: ["/"] },
  help: { label: "เปิด/ปิดหน้าต่างคีย์ลัด", mac: ["?"], other: ["?"] },
  back: { label: "ปิดหน้าต่าง หรือย้อนกลับ", mac: ["Esc"], other: ["Esc"] },
  createPost: { label: "สร้างโพสต์ใหม่", mac: ["⇧", "⌘", "O"], other: ["Ctrl", "O"] },
  createArticle: { label: "เขียนบทความสารานุกรม", mac: ["⇧", "⌘", "E"], other: ["Ctrl", "E"] },
  uploadReel: { label: "อัปโหลดรีลสั้น", mac: ["⇧", "⌘", "U"], other: ["Ctrl", "U"] },
  map: { label: "ไปหน้าแผนที่", mac: ["M"], other: ["M"] },
  settings: { label: "ตั้งค่าบัญชี", mac: ["⇧", "⌘", "S"], other: ["Ctrl", "S"] },
  profile: { label: "ไปหน้าโปรไฟล์ของฉัน", mac: ["⇧", "⌘", "P"], other: ["Ctrl", "P"] },
};

/** ชื่อเมนูแถบซ้ายตามคีย์ 1–9 (ลำดับต้องตรงกับ SIDEBAR_NAV ใน AppShell) */
export const NAV_SHORTCUT_LABELS = [
  "หน้าฟีดหลัก",
  "รีลสั้น",
  "สารานุกรมเสรี",
  "ปฏิทิน ฝ.ต.",
  "กลุ่ม",
  "เพจ",
  "ชุมชนของฉัน",
  "การติดตาม",
  "การแจ้งเตือน",
] as const;

export const shortcutTokens = (id: ShortcutId, isMac: boolean) =>
  isMac ? SHORTCUT_META[id].mac : SHORTCUT_META[id].other;

/* ───────────────────────── ตรวจว่ากำลังพิมพ์อยู่หรือไม่ ───────────────────────── */

/** input ชนิดที่ไม่ได้พิมพ์ข้อความ (เช่น แถบเลื่อนเสียงรีล) ไม่ถือว่ากำลังพิมพ์ */
const NON_TEXT_INPUT = new Set([
  "checkbox", "radio", "range", "button", "submit", "reset", "file", "image", "color",
]);

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") return !NON_TEXT_INPUT.has((target as HTMLInputElement).type);
  return !!target.closest(
    '[role="textbox"], [role="searchbox"], [role="combobox"], [contenteditable=""], [contenteditable="true"]',
  );
}

/* ───────────────────────── แปลงเหตุการณ์ปุ่มเป็นคำสั่ง (ฟังก์ชันล้วน ทดสอบง่าย) ───────────────────────── */

export type Resolved =
  | { kind: "escape" }
  | { kind: "help" }
  | { kind: "search" }
  | { kind: "map" }
  | { kind: "nav"; index: number } // 0–8
  | { kind: "combo"; id: "createPost" | "createArticle" | "uploadReel" | "profile" | "settings" };

type KeyLike = Pick<KeyboardEvent, "key" | "code" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">;

const COMBO_BY_LETTER: Record<string, "createPost" | "createArticle" | "uploadReel" | "profile" | "settings"> = {
  s: "settings",
  o: "createPost",
  e: "createArticle",
  u: "uploadReel",
  p: "profile",
};
const COMBO_BY_CODE: Record<string, "createPost" | "createArticle" | "uploadReel" | "profile" | "settings"> = {
  KeyS: "settings",
  KeyO: "createPost",
  KeyE: "createArticle",
  KeyU: "uploadReel",
  KeyP: "profile",
};

/**
 * ใช้ทั้ง e.key (เลย์เอาต์ละติน) และ e.code (ตำแหน่งปุ่มจริง) เพราะผู้ใช้ไทยมักพิมพ์ด้วยเลย์เอาต์ไทย
 * ซึ่ง e.key จะเป็นตัวอักษรไทย (เช่น ปุ่ม 1 ได้ "ๅ") การดูที่ e.code จึงทำให้ใช้งานได้ทุกภาษา
 */
export function resolveShortcut(e: KeyLike, isMac: boolean): Resolved | null {
  if (e.key === "Escape") return { kind: "escape" };

  // คีย์ลัดที่มี modifier: Mac = ⇧⌘+ตัวอักษร · อื่น ๆ = Ctrl+ตัวอักษร (ต้องตรงเป๊ะ)
  const comboMods = isMac
    ? e.metaKey && e.shiftKey && !e.ctrlKey && !e.altKey
    : e.ctrlKey && !e.shiftKey && !e.metaKey && !e.altKey;
  if (comboMods) {
    const ch = e.key.toLowerCase();
    const id = /^[a-z]$/.test(ch) ? COMBO_BY_LETTER[ch] : COMBO_BY_CODE[e.code];
    return id ? { kind: "combo", id } : null;
  }

  // ปุ่มเดี่ยว: ห้ามมี Cmd/Ctrl/Alt (กันชน ⌘+1 สลับแท็บเบราว์เซอร์)
  if (e.metaKey || e.ctrlKey || e.altKey) return null;

  const isSlash = e.code === "Slash";
  if (e.key === "?" || (isSlash && e.shiftKey)) return { kind: "help" };
  if (!e.shiftKey && (e.key === "/" || isSlash)) return { kind: "search" };

  if (!e.shiftKey && (e.code === "KeyM" || e.key.toLowerCase() === "m")) return { kind: "map" };

  if (!e.shiftKey) {
    const d = /^Digit([1-9])$/.exec(e.code)?.[1] ?? (/^[1-9]$/.test(e.key) ? e.key : undefined);
    if (d) return { kind: "nav", index: Number(d) - 1 };
  }
  return null;
}

/* ───────────────────────── ตัวช่วยเรื่อง overlay ───────────────────────── */

const MODAL_SELECTOR = '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';
const LAYER_SELECTOR =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

const isModalOpen = () => !!document.querySelector(MODAL_SELECTOR);
const hasOpenLayer = () => !!document.querySelector(LAYER_SELECTOR);

/* ───────────────────────── Hook หลัก ───────────────────────── */

type Options = {
  /** โฟกัสช่องค้นหา (AppShell รู้ว่าเดสก์ท็อปหรือมือถือ) */
  onFocusSearch: () => void;
  onToggleHelp: () => void;
  /** เส้นทางของเมนูแถบซ้ายเรียงตามคีย์ 1–9 */
  navRoutes: readonly string[];
  /** ปิดสิ่งที่ AppShell ดูแลเอง (เช่น ช่องค้นหามือถือ) · คืน true ถ้าจัดการแล้ว */
  onEscape?: () => boolean;
  enabled?: boolean;
};

export function useKeyboardShortcuts(options: Options) {
  const navigate = useNavigate();
  const router = useRouter();
  const { profile } = useAuth();

  // เก็บค่าล่าสุดไว้ใน ref เพื่อไม่ต้องลงทะเบียน listener ใหม่ทุกครั้งที่ render
  const ref = useRef({ options, profile, navigate, router });
  ref.current = { options, profile, navigate, router };

  useEffect(() => {
    const goBack = () => {
      const idx = (window.history.state as { __TSR_index?: number } | null)?.__TSR_index;
      const canGoBack = typeof idx === "number" ? idx > 0 : window.history.length > 1;
      if (canGoBack) ref.current.router.history.back();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Radix (Dialog/Popover/Drawer) ปิดตัวเองด้วย Esc แล้วเรียก preventDefault -> ไม่ต้องทำซ้ำ
      // คีย์ที่ตัวแก้ไขข้อความจัดการแล้ว (เช่น Ctrl+U ขีดเส้นใต้) ก็ข้ามเช่นกัน
      if (e.defaultPrevented || e.isComposing || e.repeat) return;
      const { options: o, profile: me, navigate: go } = ref.current;
      if (o.enabled === false) return;

      const r = resolveShortcut(e, isMacPlatform());
      if (!r) return;
      const typing = isTypingTarget(e.target);

      switch (r.kind) {
        case "escape": {
          if (o.onEscape?.()) return;
          if (typing) {
            // ออกจากช่องพิมพ์ก่อน (ไม่ย้อนหน้า เพื่อไม่ให้ร่างโพสต์หาย)
            (e.target as HTMLElement).blur();
            return;
          }
          if (hasOpenLayer()) return;
          goBack();
          return;
        }

        case "combo": {
          e.preventDefault(); // กันชนคำสั่งเบราว์เซอร์ (เปิดไฟล์ / ดูซอร์ส / พิมพ์) · ใช้ได้แม้กำลังพิมพ์
          if (isModalOpen()) return;
          if (r.id === "createPost") void go({ to: "/create/post" });
          else if (r.id === "createArticle") void go({ to: "/create/article" });
          else if (r.id === "uploadReel") void go({ to: "/create/reel" });
          else if (r.id === "settings") void go({ to: "/settings" });
          else if (me) void go({ to: "/profile/$username", params: { username: me.username } });
          else void go({ to: "/auth" });
          return;
        }

        // ปุ่มเดี่ยว: ห้ามทำงานขณะพิมพ์
        case "help":
          if (typing) return;
          e.preventDefault();
          o.onToggleHelp();
          return;

        case "search":
          if (typing || isModalOpen()) return;
          e.preventDefault(); // กันตัวอักษร "/" ถูกพิมพ์ลงช่องค้นหาที่เพิ่งโฟกัส
          o.onFocusSearch();
          return;

        case "map":
          if (typing || isModalOpen()) return;
          e.preventDefault();
          void go({ to: "/map" });
          return;

        case "nav": {
          if (typing || isModalOpen()) return;
          const to = o.navRoutes[r.index];
          if (!to) return;
          e.preventDefault();
          void go({ to } as never);
          return;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
