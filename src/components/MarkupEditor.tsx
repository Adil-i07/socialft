import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Bold, Code, Eye, EyeOff, Heading1, Heading2, Heading3, Italic, Link2, Pencil, Quote, Strikethrough, Underline,
} from "lucide-react";

import { renderMarkup, type MarkupMode } from "@/lib/ftmark";
import { handleMarkupClick, handleMarkupKeyDown } from "@/lib/markupInteractions";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (v: string) => void;
  mode: MarkupMode;
  onModeChange: (m: MarkupMode) => void;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
  className?: string;
};

function ToolBtn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      // กัน textarea เสียโฟกัส/การเลือกข้อความตอนกดปุ่ม
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="press grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-border" aria-hidden />;

const CHEAT: Record<MarkupMode, [string, string][]> = {
  ft: [
    ["**หนา**", "ตัวหนา"],
    ["*เอียง*", "ตัวเอียง"],
    ["__เส้นใต้__", "ขีดเส้นใต้"],
    ["~~ขีดฆ่า~~", "ขีดฆ่า"],
    ["> คำพูด", "ข้อความคำพูด"],
    ["`โค้ด`", "โค้ด/ข้อความสำหรับคัดลอก (กดเพื่อคัดลอก)"],
    ["||ซ่อน||", "กดเพื่อแสดง"],
    ["^บน^  ^{มี เว้นวรรค}", "ยกกำลัง/ตัวเล็กอยู่บน"],
    ["_ล่าง_  _{มี เว้นวรรค}", "ตัวเล็กอยู่ล่าง"],
    ["# / ## / ###", "ใหญ่มาก / ใหญ่ / หนาอีกแบบ"],
    ["-# เล็กบาง", "ตัวบางเล็ก"],
    ["(ข้อความ)[ลิงก์.com]", "ลิงก์"],
    ["```  (บรรทัดเดี่ยว)", "บล็อกโค้ดหลายบรรทัด"],
  ],
  md: [
    ["**หนา**  __หนา__", "ตัวหนา"],
    ["*เอียง*  _เอียง_", "ตัวเอียง"],
    ["~~ขีดฆ่า~~", "ขีดฆ่า"],
    ["> คำพูด", "ข้อความคำพูด"],
    ["`โค้ด`", "โค้ดในบรรทัด"],
    ["# หัวข้อ", "หัวข้อ (ระดับ 1–3 แสดงผลจริง)"],
    ["- รายการ / 1. รายการ", "ลิสต์"],
    ["[ข้อความ](ลิงก์)", "ลิงก์"],
    ["---", "เส้นคั่น"],
  ],
};

/**
 * ช่องเขียนข้อความพร้อมแถบเครื่องมือ (ลำดับตามภาพ: B I U S | คำพูด โค้ด ซ่อน)
 * สลับโหมดภาษา FT / .md ได้ และมีแท็บดูตัวอย่าง
 */
export function MarkupEditor({
  value,
  onChange,
  mode,
  onModeChange,
  rows = 8,
  placeholder = "วันนี้อยากเล่าอะไร?",
  maxLength,
  className,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<[number, number] | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const ft = mode === "ft";

  // คืนตำแหน่งเคอร์เซอร์หลัง state เปลี่ยน
  useLayoutEffect(() => {
    const el = ref.current;
    if (pending.current && el) {
      el.focus();
      el.setSelectionRange(pending.current[0], pending.current[1]);
      pending.current = null;
    }
  }, [value, tab]);

  const html = useMemo(() => (tab === "preview" ? renderMarkup(value, mode) : ""), [tab, value, mode]);

  const apply = (next: string, a: number, b: number) => {
    if (maxLength && next.length > maxLength) return;
    pending.current = [a, b];
    if (next === value) {
      ref.current?.setSelectionRange(a, b);
      pending.current = null;
    } else onChange(next);
  };

  const wrap = (open: string, close: string, placeholderText: string) => {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const sel = value.slice(s, e);
    const alreadyWrapped =
      value.slice(s - open.length, s) === open &&
      value.slice(e, e + close.length) === close &&
      !(open === "*" && value[s - 2] === "*"); // กัน ** ถูกมองเป็น * ซ้อน
    if (alreadyWrapped) {
      apply(value.slice(0, s - open.length) + sel + value.slice(e + close.length), s - open.length, e - open.length);
      return;
    }
    const inner = sel || placeholderText;
    apply(value.slice(0, s) + open + inner + close + value.slice(e), s + open.length, s + open.length + inner.length);
  };

  /** เติม/เอา prefix หน้าบรรทัดที่เลือก (สลับเปิด-ปิดได้) */
  const linePrefix = (prefix: string, conflict: RegExp) => {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    let end = value.indexOf("\n", e);
    if (end === -1) end = value.length;
    const lines = value.slice(start, end).split("\n");
    const allHave = lines.every((l) => l.startsWith(prefix));
    const next = lines
      .map((l) => (allHave ? l.slice(prefix.length) : prefix + l.replace(conflict, "")))
      .join("\n");
    apply(value.slice(0, start) + next + value.slice(end), start, start + next.length);
  };

  const insertLink = () => {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const text = value.slice(s, e) || "ข้อความลิงก์";
    const url = "https://";
    const piece = ft ? `(${text})[${url}]` : `[${text}](${url})`;
    const urlStart = s + text.length + 3;
    apply(value.slice(0, s) + piece + value.slice(e), urlStart, urlStart + url.length);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "b") { e.preventDefault(); wrap("**", "**", "ข้อความหนา"); }
    else if (k === "i") { e.preventDefault(); wrap("*", "*", "ข้อความเอียง"); }
    else if (k === "u" && ft) { e.preventDefault(); wrap("__", "__", "ข้อความเส้นใต้"); }
    else if (k === "k") { e.preventDefault(); insertLink(); }
  };

  const headingConflict = /^(#{1,6}|-#)\s+/;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
      {/* แถบเครื่องมือ */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-secondary/50 p-1">
        <ToolBtn label="ตัวหนา (Ctrl+B)" onClick={() => wrap("**", "**", "ข้อความหนา")}><Bold className="size-4" /></ToolBtn>
        <ToolBtn label="ตัวเอียง (Ctrl+I)" onClick={() => wrap("*", "*", "ข้อความเอียง")}><Italic className="size-4" /></ToolBtn>
        {ft && <ToolBtn label="เส้นใต้ (Ctrl+U)" onClick={() => wrap("__", "__", "ข้อความเส้นใต้")}><Underline className="size-4" /></ToolBtn>}
        <ToolBtn label="ขีดฆ่า" onClick={() => wrap("~~", "~~", "ข้อความขีดฆ่า")}><Strikethrough className="size-4" /></ToolBtn>
        <Sep />
        <ToolBtn label="ข้อความคำพูด" onClick={() => linePrefix("> ", /^>\s?/)}><Quote className="size-4" /></ToolBtn>
        <ToolBtn label="โค้ด / ข้อความสำหรับคัดลอก" onClick={() => wrap("`", "`", "โค้ด")}><Code className="size-4" /></ToolBtn>
        {ft && <ToolBtn label="กดเพื่อแสดง (ซ่อนข้อความ)" onClick={() => wrap("||", "||", "ข้อความซ่อน")}><EyeOff className="size-4" /></ToolBtn>}
        <Sep />
        <ToolBtn label="ใหญ่มาก (#)" onClick={() => linePrefix("# ", headingConflict)}><Heading1 className="size-4" /></ToolBtn>
        <ToolBtn label="ใหญ่ (##)" onClick={() => linePrefix("## ", headingConflict)}><Heading2 className="size-4" /></ToolBtn>
        <ToolBtn label={ft ? "หนาอีกแบบ (###)" : "หัวข้อเล็ก (###)"} onClick={() => linePrefix("### ", headingConflict)}><Heading3 className="size-4" /></ToolBtn>
        {ft && <ToolBtn label="ตัวบางเล็ก (-#)" onClick={() => linePrefix("-# ", headingConflict)}><span className="text-xs font-semibold">-#</span></ToolBtn>}
        {ft && (
          <>
            <Sep />
            <ToolBtn label="ยกกำลัง / ตัวเล็กอยู่บน" onClick={() => wrap("^", "^", "บน")}><span className="text-sm">x²</span></ToolBtn>
            <ToolBtn label="ตัวเล็กอยู่ล่าง" onClick={() => wrap("_", "_", "ล่าง")}><span className="text-sm">x₂</span></ToolBtn>
          </>
        )}
        <ToolBtn label="ลิงก์ (Ctrl+K)" onClick={insertLink}><Link2 className="size-4" /></ToolBtn>

        <div className="ml-auto flex items-center gap-1">
          {/* สลับโหมดภาษา */}
          <div role="radiogroup" aria-label="โหมดภาษา" className="flex rounded-lg bg-card p-0.5 text-xs font-semibold">
            {(["ft", "md"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => onModeChange(m)}
                className={cn(
                  "press rounded-md px-2.5 py-1",
                  mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m === "ft" ? "FT" : ".md"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTab((t) => (t === "write" ? "preview" : "write"))}
            className="press inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-pressed={tab === "preview"}
          >
            {tab === "write" ? <Eye className="size-4" /> : <Pencil className="size-4" />}
            {tab === "write" ? "ตัวอย่าง" : "เขียน"}
          </button>
        </div>
      </div>

      {tab === "write" ? (
        <textarea
          ref={ref}
          value={value}
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          className="block w-full resize-y bg-transparent p-3 font-[inherit] text-base leading-relaxed outline-none placeholder:text-muted-foreground"
          style={{ minHeight: `${rows * 1.7}rem` }}
        />
      ) : (
        <div
          className="prose-ft min-h-32 p-3"
          onClick={handleMarkupClick}
          onKeyDown={handleMarkupKeyDown}
          // html มาจาก renderMarkup ซึ่ง escape ข้อความทั้งหมดและสร้างเฉพาะแท็กที่กำหนด
          dangerouslySetInnerHTML={{ __html: html || '<p class="text-muted-foreground">ยังไม่มีข้อความ</p>' }}
        />
      )}

      <details className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none font-semibold">
          วิธีเขียน ({mode === "ft" ? "FT" : ".md"})
        </summary>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {CHEAT[mode].map(([syntax, desc]) => (
            <div key={syntax} className="contents">
              <dt><code className="rounded bg-muted px-1.5 py-0.5 text-foreground">{syntax}</code></dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
