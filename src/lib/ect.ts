import type { EctContest } from "@/lib/queries";

export const ECT_COUNTRY = "ประเทศฝาแตก";
export const ECT_LINE_OPENCHAT_NAME = "รัฐสภา";
export const ECT_LINE_OPENCHAT_URL =
  "https://line.me/ti/g2/BVwZBxk6LEETqxqJI9b9dul1m-K9ul4hUNbXiQ?utm_source=invitation&utm_medium=link_copy&utm_campaign=default";

/** ลำดับตำแหน่งที่ใช้แสดงผลทั้งหมด */
export const ECT_CONTESTS = ["governor", "pao", "mp", "pm"] as const satisfies readonly EctContest[];

export const ECT_CONTEST_LABEL: Record<EctContest, string> = {
  governor: "ผู้ว่าฯ",
  pao: "สก.",
  mp: "สส.",
  pm: "นายก",
};

/** สีบัตรเลือกตั้ง (class เขียนเต็มเพื่อให้ Tailwind สแกนเจอ) */
export const ECT_BALLOT_COLOR: Record<EctContest, { name: string; chip: string; dot: string; border: string }> = {
  governor: { name: "เขียว", chip: "bg-green-600 text-white", dot: "bg-green-600", border: "border-green-600" },
  pao: { name: "ชมพู", chip: "bg-pink-500 text-white", dot: "bg-pink-500", border: "border-pink-500" },
  mp: { name: "เทา", chip: "bg-gray-500 text-white", dot: "bg-gray-500", border: "border-gray-500" },
  pm: { name: "ดำ", chip: "bg-neutral-900 text-white", dot: "bg-neutral-900", border: "border-neutral-900" },
};

// เวลาทั้งหมดเป็นเวลาไทย (UTC+7) — เลือกตั้งวันเดียว 6 พ.ย. 2026
export const ECT_ELECTION_START = new Date("2026-11-06T00:00:00+07:00");
export const ECT_ELECTION_END = new Date("2026-11-06T23:59:59+07:00");

export const ECT_SCHEDULE = [
  {
    key: "election",
    label: "วันเลือกตั้งทั่วไป ระดับประเทศ (ผู้ว่าฯ · สก. · สส. · นายก)",
    dateText: "6 พฤศจิกายน 2026 (พ.ศ. 2569) วันเดียว",
  },
] as const;

export type EctPhase = "before" | "election-day" | "finished";

export function getEctPhase(now: Date = new Date()): EctPhase {
  if (now < ECT_ELECTION_START) return "before";
  if (now <= ECT_ELECTION_END) return "election-day";
  return "finished";
}

export const ECT_PHASE_LABEL: Record<EctPhase, string> = {
  before: "รอวันเลือกตั้ง 6 พ.ย.",
  "election-day": "วันนี้คือวันเลือกตั้ง",
  finished: "การเลือกตั้งสิ้นสุดแล้ว",
};
