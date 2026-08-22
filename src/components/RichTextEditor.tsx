import { useEffect, useRef } from "react";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

type Tool = { emoji: string; label: string; run: () => void };

function exec(cmd: string, arg?: string) {
  document.execCommand(cmd, false, arg);
}

/** แถบเครื่องมือแต่งข้อความ (Emoji icons ทั้งหมด) */
export function RichTextEditor({ value, onChange, placeholder, minHeight = 140 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

  const emit = () => onChange(ref.current?.innerHTML ?? "");

  const apply = (fn: () => void) => {
    ref.current?.focus();
    fn();
    emit();
  };

  const tools: Tool[] = [
    { emoji: "🔠", label: "ข้อความปกติ", run: () => exec("formatBlock", "<p>") },
    { emoji: "1️⃣", label: "หัวข้อ H1", run: () => exec("formatBlock", "<h1>") },
    { emoji: "2️⃣", label: "หัวข้อ H2", run: () => exec("formatBlock", "<h2>") },
    { emoji: "3️⃣", label: "หัวข้อ H3", run: () => exec("formatBlock", "<h3>") },
    { emoji: "🅱️", label: "ตัวหนา", run: () => exec("bold") },
    { emoji: "✍️", label: "ตัวเอียง", run: () => exec("italic") },
    { emoji: "🔗", label: "ใส่ลิงก์", run: () => {
      const url = window.prompt("ใส่ลิงก์ (https://...)");
      if (url) exec("createLink", url);
    } },
    { emoji: "🔢", label: "รายการลำดับเลข", run: () => exec("insertOrderedList") },
    { emoji: "🔘", label: "รายการจุด", run: () => exec("insertUnorderedList") },
    { emoji: "❝", label: "อ้างอิง (Blockquote)", run: () => exec("formatBlock", "<blockquote>") },
    { emoji: "💻", label: "โค้ด (Code Block)", run: () => exec("formatBlock", "<pre>") },
    { emoji: "🧹", label: "ล้างรูปแบบ", run: () => exec("removeFormat") },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap gap-1 border-b border-border bg-secondary/60 p-2">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            aria-label={t.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(t.run)}
            className="rounded-lg px-2 py-1 text-base transition-colors hover:bg-primary/40"
          >
            <span aria-hidden>{t.emoji}</span>
          </button>
        ))}
      </div>
      <div
        ref={ref}
        role="textbox"
        aria-multiline="true"
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder ?? "เขียนอะไรสักหน่อย..."}
        onInput={emit}
        onBlur={emit}
        style={{ minHeight }}
        className="prose-ft w-full px-4 py-3 text-[1.05rem] outline-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]"
      />
    </div>
  );
}
