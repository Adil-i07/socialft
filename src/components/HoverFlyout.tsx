import {
  cloneElement,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";

type Props = {
  /** ปุ่ม/ลิงก์ที่เอาเมาส์ไปชี้ (ต้องส่ง props ลง DOM เช่น Link หรือ button) */
  trigger: ReactElement<Record<string, unknown>>;
  /** เนื้อหาเมนูลอย · รับฟังก์ชันปิดเมนู (ใช้ตอนกดลิงก์) */
  children: (close: () => void) => ReactNode;
  /** หน่วงก่อนเปิด/ปิด (มิลลิวินาที) */
  openDelay?: number;
  closeDelay?: number;
  className?: string;
};

const GAP = 8;

/**
 * เมนูลอยด้านขวาของไอเท็มในแถบซ้ายแบบย่อ (เหมือนหมวดใน YouTube แต่ไม่มีปุ่ม "...")
 * - เมาส์ชี้ที่ไอเท็มหรือที่เมนูลอย เมนูจะค้างอยู่ · เมาส์ออกทั้งคู่จึงปิด
 * - โฟกัสด้วยคีย์บอร์ดเปิดได้ · Esc ปิด · ไม่ตอบสนองการแตะ (แตะ = กดลิงก์ของไอเท็มตามปกติ)
 * - ใช้ portal + fixed จึงไม่ถูกตัดโดย overflow ของแถบเมนู · ซ่อนบนมือถือ (hidden md:block)
 */
export function HoverFlyout({ trigger, children, openDelay = 120, closeDelay = 180, className = "" }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const cancel = () => window.clearTimeout(timer.current);
  const close = () => {
    cancel();
    setPos(null);
  };
  const scheduleClose = () => {
    cancel();
    timer.current = window.setTimeout(() => setPos(null), closeDelay);
  };
  const openFor = (el: Element, delay: number) => {
    cancel();
    timer.current = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      setPos({ x: r.right + GAP, y: r.top });
    }, delay);
  };
  useEffect(() => cancel, []);

  const props = trigger.props;
  const call = (name: string, e: SyntheticEvent) => (props[name] as ((ev: SyntheticEvent) => void) | undefined)?.(e);

  const clonedTrigger = cloneElement(trigger, {
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      call("onPointerEnter", e);
      if (e.pointerType === "mouse") openFor(e.currentTarget, pos ? 0 : openDelay);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      call("onPointerLeave", e);
      if (e.pointerType === "mouse") scheduleClose();
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      call("onFocus", e);
      if (e.currentTarget.matches(":focus-visible")) openFor(e.currentTarget, 0);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      call("onBlur", e);
      scheduleClose();
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      call("onKeyDown", e);
      if (e.key === "Escape") close();
    },
    "aria-haspopup": "menu",
    "aria-expanded": !!pos,
  });

  return (
    <>
      {clonedTrigger}
      {pos &&
        createPortal(
          <div
            role="menu"
            style={{
              position: "fixed",
              left: pos.x,
              top: Math.max(8, pos.y),
              maxHeight: `calc(100dvh - ${Math.max(8, pos.y) + 12}px)`,
              zIndex: 60,
            }}
            onPointerEnter={cancel}
            onPointerLeave={scheduleClose}
            className={`hidden w-64 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)] animate-scale-in md:block ${className}`}
          >
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}
