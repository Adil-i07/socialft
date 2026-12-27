import type { LucideIcon } from "lucide-react";
import { Home, Compass, User } from "lucide-react"; // เปลี่ยนไอคอนตามที่ใช้จริง

export type SwipeNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export const SWIPE_NAV: SwipeNavItem[] = [
  { to: "/", label: "หน้าหลัก", icon: Home },
  { to: "/explore", label: "สำรวจ", icon: Compass },
  { to: "/profile", label: "โปรไฟล์", icon: User },
];

import { useEffect, useRef, useState, type RefObject } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

import { SWIPE_NAV } from "@/lib/nav";

/* ───────────────────────── ค่าที่ปรับได้ ───────────────────────── */

/** ต้องลากเกินสัดส่วนนี้ของความกว้างจอ "ปล่อยแล้ว" จึงเปลี่ยนหน้า (0.5 = ครึ่งจอ) */
export const SWIPE_COMMIT_RATIO = 0.5;
/** ไม่รับการสะบัดสั้น ๆ: ต้องลากถึงเกณฑ์จริงเท่านั้น */
export const SWIPE_EDGE_IGNORE_PX = 29; // เริ่มแตะใกล้ขอบซ้ายสุด = ท่าย้อนกลับของ iOS ไม่ยุ่ง
const LOCK_PX = 10;
const ANIM_MS = 200;

/* ───────────────────────── ฟังก์ชันล้วน (ทดสอบได้) ───────────────────────── */

/** ตัดสินแกนของท่าทางหลังขยับเกิน LOCK_PX: x = ปัดแนวนอน · y = เลื่อนแนวตั้ง · null = ยังไม่ชัด */
export function lockAxis(dx: number, dy: number): "x" | "y" | null {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < LOCK_PX && ay < LOCK_PX) return null;
  return ax > ay * 1.5 ? "x" : "y";
}

/** ปล่อยแล้วต้องเปลี่ยนหน้าหรือไม่ (ลากถึงเกณฑ์เท่านั้น ไม่มีโหมดสะบัด) */
export function shouldCommit(dx: number, width: number): boolean {
  return width > 0 && Math.abs(dx) >= width * SWIPE_COMMIT_RATIO;
}

/** ไม่มีหน้าถัดไป/ก่อนหน้า: ให้ยืดหยุ่นได้นิดเดียวแล้วเด้งกลับ */
export function rubberBand(dx: number): number {
  return Math.sign(dx) * Math.min(48, Math.abs(dx) * 0.3);
}

/** ตำแหน่งของ pathname ในลำดับปัด (-1 = หน้านี้ไม่เปิดการปัด) */
export function swipeIndexOf(pathname: string): number {
  if (pathname === "/") return 0;
  return SWIPE_NAV.findIndex((n) => n.to !== "/" && (pathname === n.to || pathname.startsWith(`${n.to}/`)));
}

function shouldIgnoreStart(target: EventTarget | null): boolean {
  const el = target instanceof HTMLElement ? target : null;
  if (!el) return true;
  if (
    el.closest(
      "[data-no-swipe], input, textarea, select, [contenteditable], video, [role='slider'], [role='dialog'], .no-swipe",
    )
  )
    return true;
  // เริ่มปัดในแถบเลื่อนแนวนอน (เช่น แถบรีลในฟีด) -> ปล่อยให้เลื่อนแถบนั้น
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    const s = getComputedStyle(n);
    if ((s.overflowX === "auto" || s.overflowX === "scroll") && n.scrollWidth > n.clientWidth + 1) return true;
  }
  return false;
}

/* ───────────────────────── Hook ───────────────────────── */

export type SwipePeek = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** หน้าตัวอย่างเลื่อนเข้ามาจากด้านไหน */
  from: "left" | "right";
  /** ลากถึงเกณฑ์แล้ว (ปล่อยเพื่อไป) */
  ready: boolean;
};

/**
 * ปัดซ้าย-ขวาบนมือถือเพื่อเปลี่ยนหน้า
 * - หน้าปัจจุบันเลื่อนตามนิ้ว และมี "หน้าตัวอย่าง" ของหน้าถัดไปเลื่อนเข้ามาพร้อมกัน
 * - ต้องลากถึงเกณฑ์ (ครึ่งจอ) แล้วปล่อยจึงเปลี่ยนหน้า · ลากไม่ถึงจะเด้งกลับ
 * - ไม่ทำงานเมื่อเริ่มแตะในช่องพิมพ์ / วิดีโอ / แถบเลื่อนแนวนอน / [data-no-swipe] / หน้าต่างที่เปิดอยู่
 *
 * @param contentRef องค์ประกอบที่จะเลื่อนตามนิ้ว (ห้ามครอบปุ่ม fixed เช่น แถบล่าง)
 * @returns peekRef ผูกกับกล่องหน้าตัวอย่าง (fixed เต็มจอ) · peek ข้อมูลที่แสดงในกล่องนั้น
 */
export function useSwipeNav(
  params?: { contentRef?: RefObject<HTMLElement | null>; enabled?: boolean }
) {
  const contentRef = params?.contentRef;
  const enabled = params?.enabled ?? true;
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const peekRef = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState<SwipePeek | null>(null);

  useEffect(() => {
    const current = swipeIndexOf(pathname);
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (!enabled || current < 0 || !coarse) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tracking = false;
    let axis: "x" | "y" | null = null;
    let startX = 0;
    let startY = 0;
    let dir: 1 | -1 | 0 = 0; // 1 = ปัดซ้าย (ไปหน้าถัดไป) · -1 = ปัดขวา (ย้อนกลับ)
    let target = -1;
    let ready = false;
    let width = window.innerWidth;
    let raf = 0;
    let timer = 0;

    const content = () => contentRef.current;
    const peekEl = () => peekRef.current;

    const setTransition = (on: boolean) => {
      const t = on && !reduce ? `transform ${ANIM_MS}ms ease-out` : "none";
      if (content()) content()!.style.transition = t;
      if (peekEl()) peekEl()!.style.transition = t;
    };
    const place = (dx: number) => {
      const c = content();
      const p = peekEl();
      if (c) c.style.transform = `translate3d(${dx}px,0,0)`;
      if (p && target >= 0) p.style.transform = `translate3d(${dir > 0 ? width + dx : -width + dx}px,0,0)`;
    };
    const reset = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      const c = content();
      const p = peekEl();
      if (c) {
        c.style.transform = "";
        c.style.transition = "";
        c.style.willChange = "";
      }
      if (p) {
        p.style.visibility = "hidden";
        p.style.transition = "";
      }
      dir = 0;
      target = -1;
      ready = false;
      setPeek(null);
    };

    const onStart = (e: TouchEvent) => {
      tracking = false;
      axis = null;
      if (e.touches.length !== 1) return;
      const t = e.touches[0]!;
      if (t.clientX < SWIPE_EDGE_IGNORE_PX) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      if (shouldIgnoreStart(e.target)) return;
      tracking = true;
      startX = t.clientX;
      startY = t.clientY;
      width = window.innerWidth;
    };

    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      const t = e.touches[0]!;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (axis === null) {
        axis = lockAxis(dx, dy);
        if (axis === null) return;
        if (axis === "y") {
          tracking = false; // เลื่อนแนวตั้งตามปกติ
          return;
        }
        setTransition(false);
        if (content()) content()!.style.willChange = "transform";
      }

      if (e.cancelable) e.preventDefault(); // กันหน้าเลื่อนแนวตั้ง/ท่าย้อนกลับของเบราว์เซอร์ระหว่างปัด

      const nextDir: 1 | -1 = dx < 0 ? 1 : -1;
      if (nextDir !== dir) {
        dir = nextDir;
        const idx = current + dir;
        target = idx >= 0 && idx < SWIPE_NAV.length ? idx : -1;
        ready = false;
        const p = peekEl();
        if (target >= 0) {
          const n = SWIPE_NAV[target]!;
          if (p) {
            p.style.visibility = "visible";
            p.style.transform = `translate3d(${dir > 0 ? width : -width}px,0,0)`;
          }
          setPeek({ to: n.to, label: n.label, icon: n.icon, from: dir > 0 ? "right" : "left", ready: false });
        } else {
          if (p) p.style.visibility = "hidden";
          setPeek(null);
        }
      }

      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (target >= 0) {
          const nowReady = shouldCommit(dx, width);
          if (nowReady !== ready) {
            ready = nowReady;
            setPeek((p) => (p ? { ...p, ready: nowReady } : p));
          }
          place(Math.abs(dx) > width ? Math.sign(dx) * width : dx);
        } else {
          place(rubberBand(dx)); // ไม่มีหน้าถัดไป/ก่อนหน้า
        }
      });
    };

    const onEnd = (e: TouchEvent) => {
      if (!tracking || axis !== "x") {
        tracking = false;
        return;
      }
      tracking = false;
      cancelAnimationFrame(raf);
      const endX = (e.changedTouches[0]?.clientX ?? startX) - startX;

      if (target >= 0 && shouldCommit(endX, width)) {
        // ปัดสุดแล้ว: หน้าปัจจุบันออก หน้าตัวอย่างเข้าเต็มจอ แล้วค่อยเปลี่ยนหน้าจริง
        setTransition(true);
        place(-dir * width);
        const to = SWIPE_NAV[target]!.to;
        timer = window.setTimeout(() => {
          void navigate({ to } as never);
          // ถ้าเปลี่ยนหน้าไม่สำเร็จ ให้คืนสภาพ
          timer = window.setTimeout(reset, 800);
        }, reduce ? 0 : ANIM_MS);
      } else {
        // ไม่ถึงเกณฑ์: เด้งกลับ
        setTransition(true);
        place(0);
        const p = peekEl();
        if (p && target >= 0) p.style.transform = `translate3d(${dir > 0 ? width : -width}px,0,0)`;
        timer = window.setTimeout(reset, reduce ? 0 : ANIM_MS);
      }
    };

    const onCancel = () => {
      if (!tracking && axis !== "x") return;
      tracking = false;
      reset();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [pathname, enabled, contentRef, navigate]);

  return { peek, peekRef };
}
