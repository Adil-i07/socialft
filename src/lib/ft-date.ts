/**
 * วันที่แบบ ฝ.ต. (ศักราชฝาแตก)
 *
 * ใช้นิยามเดียวกับหน้า /calendarft: "ฝ.ต. 1" = ส.ค. 2566 (ค.ศ. 2023) และเพิ่มทีละเดือน
 * เช่น พ.ย. 2569 = ฝ.ต. 40 (ตรงกับชื่อเว็บ "ปฏิทิน… 5/11 ฝ.ต.40" ในปฏิทิน)
 * คำนวณจากเวลาท้องถิ่นของเครื่อง เหมือนที่ปฏิทินทำ
 */
const FT_BASE_YEAR = 2023;
const FT_BASE_MONTH_IDX = 7; // สิงหาคม (นับจาก 0)

/** "ปี ฝ.ต." ที่จะแสดง: "index" = เลขฝ.ต. แบบในปฏิทิน (นับทีละเดือน) · "year" = ปีเต็ม (ส.ค.–ก.ค. = 1 ปี) */
export const FT_LABEL_MODE: "index" | "year" = "index";

export type DateInput = string | number | Date | null | undefined;

function toDate(input: DateInput): Date | null {
  if (input == null || input === "") return null;
  const d = input instanceof Date ? input : new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** เลข ฝ.ต. แบบปฏิทิน (เดือนที่เท่าไหร่นับจาก ส.ค. 2566) — null ถ้าก่อน ฝ.ต. 1 */
export function getFtIndex(input: DateInput): number | null {
  const d = toDate(input);
  if (!d) return null;
  const n = (d.getFullYear() - FT_BASE_YEAR) * 12 + d.getMonth() - FT_BASE_MONTH_IDX + 1;
  return n >= 1 ? n : null;
}

/** ปี ฝ.ต. เต็ม (ส.ค. 2566–ก.ค. 2567 = ปีที่ 1) — null ถ้าก่อน ฝ.ต. 1 */
export function getFtYear(input: DateInput): number | null {
  const n = getFtIndex(input);
  return n == null ? null : Math.floor((n - 1) / 12) + 1;
}

/** ข้อความ "ฝ.ต. 40" (หรือ "" ถ้าก่อนเริ่มศักราช) */
export function ftLabel(input: DateInput): string {
  const n = FT_LABEL_MODE === "year" ? getFtYear(input) : getFtIndex(input);
  return n == null ? "" : `ฝ.ต. ${n}`;
}

function join(base: string, input: DateInput): string {
  const label = ftLabel(input);
  return label ? `${base} · ${label}` : base;
}

/** แทน new Date(x).toLocaleString("th-TH") → "5/11/2569 14:30:00 · ฝ.ต. 40" */
export function formatDateTimeFT(input: DateInput, options?: Intl.DateTimeFormatOptions): string {
  const d = toDate(input);
  if (!d) return "";
  return join(options ? d.toLocaleString("th-TH", options) : d.toLocaleString("th-TH"), d);
}

/** แทน new Date(x).toLocaleDateString("th-TH") → "5/11/2569 · ฝ.ต. 40" */
export function formatDateFT(input: DateInput, options?: Intl.DateTimeFormatOptions): string {
  const d = toDate(input);
  if (!d) return "";
  return join(options ? d.toLocaleDateString("th-TH", options) : d.toLocaleDateString("th-TH"), d);
}
