import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";

import { SHORTCUT_META, shortcutTokens, usePlatform, type ShortcutId } from "@/hooks/useKeyboardShortcuts";

type Side = "top" | "bottom" | "left" | "right";

type Props = {
  /** ชื่อคำสั่งที่แสดงใน Tooltip */
  label: ReactNode;
  /** ดึงปุ่มลัดจากตารางกลาง (⇧⌘ บน Mac / Ctrl+ บน Windows ปรับให้อัตโนมัติ) */
  shortcut?: ShortcutId;
  /** หรือกำหนดปุ่มเอง เช่น ["1"] */
  keys?: string[];
  side?: Side;
  /** หน่วงก่อนแสดง (มิลลิวินาที) */
  delayDuration?: number;
  disabled?: boolean;
  /** ต้องเป็นอิลิเมนต์ DOM หรือคอมโพเนนต์ที่ส่ง props ลง DOM (เช่น button, Link) */
  children: ReactElement<Record<string, unknown>>;
};

const GAP = 8;
const TRANSFORM: Record<Side, string> = {
  top: "translate(-50%, -100%)",
  bottom: "translateX(-50%)",
  left: "translate(-100%, -50%)",
  right: "translateY(-50%)",
};

function place(rect: DOMRect, side: Side) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const clampX = Math.min(Math.max(cx, 96), window.innerWidth - 96);
  if (side === "top") return { x: clampX, y: rect.top - GAP };
  if (side === "bottom") return { x: clampX, y: rect.bottom + GAP };
  if (side === "left") return { x: rect.left - GAP, y: cy };
  return { x: rect.right + GAP, y: cy };
}

/**
 * ครอบปุ่มเพื่อแสดง Tooltip เล็ก ๆ (ชื่อคำสั่ง + ปุ่มลัด) เฉพาะตอนเมาส์ชี้หรือโฟกัสด้วยคีย์บอร์ด
 * - ไม่แสดงบนมือถือ (hidden md:block) และไม่ทำงานกับการแตะ (รับเฉพาะ pointer แบบเมาส์)
 * - ใช้ portal + fixed จึงไม่ถูกตัดโดย overflow ของแถบเมนู
 * - ไม่พึ่ง ui/tooltip เพื่อไม่ต้องมีแพ็กเกจเพิ่ม
 */
export function ShortcutTooltip({
  label,
  shortcut,
  keys,
  side = "bottom",
  delayDuration = 300,
  disabled = false,
  children,
}: Props) {
  const id = useId();
  const { isMac } = usePlatform();
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const clear = () => window.clearTimeout(timer.current);
  const hide = () => {
    clear();
    setPos(null);
  };
  const show = (el: Element) => {
    clear();
    timer.current = window.setTimeout(() => setPos(place(el.getBoundingClientRect(), side)), delayDuration);
  };
  useEffect(() => clear, []);

  if (disabled) return children;

  const tokens = keys ?? (shortcut ? shortcutTokens(shortcut, isMac) : []);
  const props = children.props;
  const call = (name: string, e: SyntheticEvent) => (props[name] as ((ev: SyntheticEvent) => void) | undefined)?.(e);

  const trigger = cloneElement(children, {
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      call("onPointerEnter", e);
      if (e.pointerType === "mouse") show(e.currentTarget);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      call("onPointerLeave", e);
      hide();
    },
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      call("onPointerDown", e);
      hide();
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      call("onFocus", e);
      // โฟกัสด้วยคีย์บอร์ดเท่านั้น (ไม่แสดงตอนคลิกหรือเมื่อโฟกัสช่องพิมพ์ข้างใน)
      if (e.currentTarget.matches(":focus-visible")) show(e.currentTarget);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      call("onBlur", e);
      hide();
    },
    "aria-describedby": pos ? id : props["aria-describedby"],
  });

  return (
    <>
      {trigger}
      {pos &&
        createPortal(
          <div
            role="tooltip"
            id={id}
            style={{ position: "fixed", left: pos.x, top: pos.y, transform: TRANSFORM[side], zIndex: 100 }}
            className="pointer-events-none hidden md:block"
          >
            <div className="animate-scale-in flex items-center gap-2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background shadow-md">
              <span>{label}</span>
              {tokens.length > 0 && (
                <span className="flex items-center gap-0.5">
                  {tokens.map((t, i) => (
                    <kbd
                      key={`${t}-${i}`}
                      className="min-w-4 rounded bg-background/20 px-1 py-px text-center font-mono text-[0.65rem] leading-tight"
                    >
                      {t}
                    </kbd>
                  ))}
                </span>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** ใช้แสดงชื่อคำสั่งจากตารางกลาง เช่น <ShortcutTooltip label={shortcutLabel("search")} ... /> */
export const shortcutLabel = (id: ShortcutId) => SHORTCUT_META[id].label;
