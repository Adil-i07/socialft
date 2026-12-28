import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";

import { RichHtml } from "@/components/RichHtml";
import { handleMarkupClick, handleMarkupKeyDown } from "@/lib/markupInteractions";

const MAX_LINES = 4; // ยาวเกินนี้จึงพับ
const PREVIEW_LINES = 2; // จำนวนบรรทัดตอนพับ

/** นับบรรทัดที่เห็นจริงจากตำแหน่งของตัวอักษร (ไม่นับช่องว่างระหว่างย่อหน้า) */
function countLines(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const rects: DOMRect[] = [];
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent?.trim()) continue;
    range.selectNodeContents(walker.currentNode);
    rects.push(...Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0));
  }
  rects.sort((a, b) => a.top - b.top);
  let lines = 0;
  let bottom = -Infinity;
  for (const r of rects) {
    // กึ่งกลางอยู่ต่ำกว่าบรรทัดก่อนหน้า = ขึ้นบรรทัดใหม่
    if (r.top + r.height / 2 > bottom) {
      lines += 1;
      bottom = r.bottom;
    } else bottom = Math.max(bottom, r.bottom);
  }
  return lines;
}

function suffix() {
  const wrap = document.createElement("span");
  wrap.append(" … ");
  const button = document.createElement("button");
  button.type = "button";
  button.dataset["expand"] = "";
  button.className = "cursor-pointer font-bold hover:underline";
  button.textContent = "อ่านเพิ่มเติม";
  wrap.append(button);
  return wrap;
}

/** สำเนาของเนื้อหาที่ตัดเหลือ `length` ตัวอักษรแรก ต่อท้ายด้วย "… อ่านเพิ่มเติม" */
function cut(source: HTMLElement, length: number) {
  const copy = source.cloneNode(true) as HTMLElement;
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  let left = length;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.data.length < left) {
      left -= node.data.length;
      continue;
    }
    node.data = node.data.slice(0, left).trimEnd();
    // ลบทุกอย่างที่อยู่หลังจุดตัด
    for (let n: Node = node; n !== copy; n = n.parentNode!) {
      while (n.nextSibling) n.nextSibling.remove();
    }
    node.after(suffix());
    break;
  }
  return copy;
}

/** หาข้อความตัดที่ยาวที่สุดที่ยังอยู่ใน PREVIEW_LINES บรรทัด (คืน null ถ้าไม่ต้องพับ) */
function buildPreview(full: HTMLElement, host: HTMLElement) {
  if (countLines(full) <= MAX_LINES) return null;

  // ตัดตามขอบคำ เพื่อไม่ให้สระ/วรรณยุกต์ไทยหรืออีโมจิขาดครึ่ง
  const text = full.textContent ?? "";
  const ends = Array.from(
    new Intl.Segmenter("th", { granularity: "word" }).segment(text),
    (s) => s.index + s.segment.length,
  );

  const probe = full.cloneNode(false) as HTMLElement;
  // ต้องอยู่นอก [data-full] ไม่เช่นนั้น MutationObserver จะสั่งวัดซ้ำไม่รู้จบ
  probe.classList.add("invisible", "absolute", "inset-x-0");
  host.append(probe);
  let low = 0;
  let high = ends.length - 1;
  let best = "";
  while (low <= high) {
    const mid = (low + high) >> 1;
    const candidate = cut(full, ends[mid]!);
    probe.replaceChildren(...Array.from(candidate.childNodes));
    if (countLines(probe) <= PREVIEW_LINES) {
      best = probe.innerHTML;
      low = mid + 1;
    } else high = mid - 1;
  }
  probe.remove();
  return best || null;
}

export function ExpandableHtml({ html }: { html: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    let width = -1;
    const measure = () => {
      const full = root.querySelector<HTMLElement>("[data-full] > .prose-ft");
      if (full && root.clientWidth) setPreview(buildPreview(full, root));
    };
    // วัดใหม่เมื่อความกว้างเปลี่ยน (หมุนจอ/ย่อหน้าต่าง) หรือเนื้อหาถูกแก้ไข
    const resize = new ResizeObserver(() => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      measure();
    });
    resize.observe(root);
    const mutation = new MutationObserver(measure);
    mutation.observe(root.querySelector("[data-full]")!, { childList: true, subtree: true });
    void document.fonts.ready.then(measure);
    measure();
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [html]);

  const collapsed = preview !== null && !expanded;

  const onClick = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as Element).closest("[data-expand]")) setExpanded(true);
    else handleMarkupClick(e);
  };

  return (
    <div ref={box} className="relative">
      {/* เนื้อหาเต็มยังอยู่ในหน้าเสมอ ตอนพับแค่ซ่อนไว้เพื่อใช้วัดบรรทัด */}
      <div
        data-full
        className={collapsed ? "invisible absolute inset-x-0 top-0 h-0 overflow-hidden" : ""}
        inert={collapsed}
      >
        <RichHtml html={html} />
      </div>
      {collapsed && (
        <div
          className="prose-ft"
          onClick={onClick}
          onKeyDown={handleMarkupKeyDown}
          // HTML นี้คัดมาจาก DOM ที่ผ่านการ sanitize แล้ว
          dangerouslySetInnerHTML={{ __html: preview }}
        />
      )}
      {preview !== null && expanded && (
        <button
          type="button"
          className="cursor-pointer font-bold hover:underline"
          onClick={() => setExpanded(false)}
        >
          ดูน้อยลง
        </button>
      )}
    </div>
  );
}
