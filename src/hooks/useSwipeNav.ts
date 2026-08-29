import { useEffect } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";

/** ลำดับแท็บหลักสำหรับปัดซ้าย/ขวาบนมือถือ */
export const SWIPE_TABS = ["/", "/encyclopedia", "/groups", "/pages", "/friends", "/messages"] as const;

const THRESHOLD = 70;
const MAX_OFF_AXIS = 60;

/** ปัดซ้าย/ขวาเพื่อสลับหน้าหลักบนจอมือถือ */
export function useSwipeNav(enabled = true) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(min-width: 768px)").matches) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;

    const index = SWIPE_TABS.findIndex((t) =>
      t === "/" ? pathname === "/" : pathname.startsWith(t),
    );

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const el = e.target as HTMLElement | null;
      // ไม่แย่งการปัดจากพื้นที่ที่เลื่อนแนวนอนเอง เช่น กล่องแชท/อินพุต
      if (el?.closest("input, textarea, [contenteditable='true'], [data-no-swipe]")) return;
      startX = t.clientX;
      startY = t.clientY;
      tracking = true;
    };

    const onEnd = (e: TouchEvent) => {
      if (!tracking || index < 0) return;
      tracking = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dy) > MAX_OFF_AXIS || Math.abs(dx) < THRESHOLD) return;

      const next = dx < 0 ? index + 1 : index - 1;
      const target = SWIPE_TABS[next];
      if (!target) return;
      if (target === "/messages") {
        void navigate({ to: "/messages", search: { c: undefined } });
      } else {
        void navigate({ to: target });
      }
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [enabled, navigate, pathname]);
}
