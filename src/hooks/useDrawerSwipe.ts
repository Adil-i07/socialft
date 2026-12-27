import { useEffect } from "react";

export const DRAWER_EDGE_PX = 28;

/** มือถือ: ปัดจากขอบซ้ายไปขวาเพื่อเปิดเมนู · ปัดขวาไปซ้ายเพื่อปิด */
export function useDrawerSwipe(open: boolean, setOpen: (v: boolean) => void) {
  useEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => {
      const t = e.touches[0]!;
      // ไม่เปิดซ้อนหน้าต่างอื่น
      const ok = e.touches.length === 1 && (open || (t.clientX <= DRAWER_EDGE_PX && !document.querySelector('[role="dialog"]')));
      start = ok ? { x: t.clientX, y: t.clientY } : null;
    };
    const up = (e: TouchEvent) => {
      if (!start) return;
      const t = e.changedTouches[0]!;
      const dx = t.clientX - start.x;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.5 && (open ? dx < 0 : dx > 0)) setOpen(!open);
      start = null;
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchend", up);
    };
  }, [open, setOpen]);
}
