import type { KeyboardEvent, MouseEvent } from "react";
import { toast } from "sonner";

/**
 * พฤติกรรมคลิกของข้อความที่แปลงแล้ว ใช้กับทุกที่ที่แสดงผล (ตัวอย่างในหน้าเขียน, RichHtml ฯลฯ)
 *  - กด ||ข้อความซ่อน|| เพื่อแสดง/ซ่อน
 *  - กดโค้ดในบรรทัด `...` เพื่อคัดลอก
 * ใช้เป็น onClick / onKeyDown ของกล่องที่ครอบเนื้อหา (event delegation)
 */
export function handleMarkupClick(e: MouseEvent<HTMLElement>) {
  const target = e.target as HTMLElement;

  const spoiler = target.closest<HTMLElement>(".ft-spoiler");
  if (spoiler) {
    if (!spoiler.classList.contains("is-open")) {
      e.preventDefault(); // ลิงก์ในข้อความซ่อนจะยังไม่เปิดจนกว่าจะแสดง
      spoiler.classList.add("is-open");
    } else if (!target.closest("a")) {
      spoiler.classList.remove("is-open");
    }
    return;
  }

  const code = target.closest<HTMLElement>("code.ft-code");
  if (code && !window.getSelection()?.toString()) {
    void navigator.clipboard
      .writeText(code.textContent ?? "")
      .then(() => toast.success("คัดลอกแล้ว"))
      .catch(() => toast.error("คัดลอกไม่สำเร็จ"));
  }
}

export function handleMarkupKeyDown(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "Enter" && e.key !== " ") return;
  const spoiler = (e.target as HTMLElement).closest<HTMLElement>(".ft-spoiler");
  if (!spoiler) return;
  e.preventDefault();
  spoiler.classList.toggle("is-open");
}
