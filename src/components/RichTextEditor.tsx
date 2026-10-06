import { useEffect, useRef } from "react";
import { Bold, Braces, Eraser, Heading1, Heading2, Heading3, Italic, Link2, List, ListOrdered, Pilcrow, Quote, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

type Tool = { icon: LucideIcon; label: string; run: () => void };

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
    { icon: Pilcrow, label: "ข้อความปกติ", run: () => exec("formatBlock", "<p>") },
    { icon: Heading1, label: "หัวข้อ H1", run: () => exec("formatBlock", "<h1>") },
    { icon: Heading2, label: "หัวข้อ H2", run: () => exec("formatBlock", "<h2>") },
    { icon: Heading3, label: "หัวข้อ H3", run: () => exec("formatBlock", "<h3>") },
    { icon: Bold, label: "ตัวหนา", run: () => exec("bold") },
    { icon: Italic, label: "ตัวเอียง", run: () => exec("italic") },
    { icon: Link2, label: "ใส่ลิงก์", run: () => {
      const url = window.prompt("ใส่ลิงก์ (https://...)");
      if (url) exec("createLink", url);
    } },
    { icon: ListOrdered, label: "รายการลำดับเลข", run: () => exec("insertOrderedList") },
    { icon: List, label: "รายการจุด", run: () => exec("insertUnorderedList") },
    { icon: Quote, label: "อ้างอิง", run: () => exec("formatBlock", "<blockquote>") },
    { icon: Braces, label: "โค้ด", run: () => exec("formatBlock", "<pre>") },
    { icon: Eraser, label: "ล้างรูปแบบ", run: () => exec("removeFormat") },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap gap-1 border-b border-border bg-secondary/60 p-2">
        {tools.map((t) => (
          <Button
            key={t.label}
            type="button"
            title={t.label}
            aria-label={t.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(t.run)}
            variant="ghost"
            size="icon"
            className="size-8"
          >
            <t.icon className="size-4" aria-hidden />
          </Button>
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
