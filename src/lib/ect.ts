import type { EctContest } from "@/lib/queries";

export const ECT_PROVINCE = "นครราชธานี";
export const ECT_LINE_OPENCHAT_NAME = "รัฐสภา";
export const ECT_LINE_OPENCHAT_URL =
  "https://line.me/ti/g2/BVwZBxk6LEETqxqJI9b9dul1m-K9ul4hUNbXiQ?utm_source=invitation&utm_medium=link_copy&utm_campaign=default";

export const ECT_CONTEST_LABEL: Record<EctContest, string> = {
  governor: "ผู้ว่าฯ",
  pao: "สก.",
};

// เวลาทั้งหมดเป็นเวลาไทย (UTC+7)
export const ECT_REGISTER_START = new Date("2026-11-02T00:00:00+07:00");
export const ECT_REGISTER_END = new Date("2026-11-04T23:59:59+07:00");
export const ECT_ELECTION_START = new Date("2026-11-05T00:00:00+07:00");
export const ECT_ELECTION_END = new Date("2026-11-05T23:59:59+07:00");

export const ECT_SCHEDULE = [
  {
    key: "register",
    label: "รับสมัครผู้สมัคร ผู้ว่าฯ/สก.",
    dateText: "2–4 พฤศจิกายน 2026 (พ.ศ. 2569)",
  },
  {
    key: "election",
    label: "วันเลือกตั้ง",
    dateText: "5 พฤศจิกายน 2026 (พ.ศ. 2569)",
  },
] as const;

export type EctPhase = "before" | "registering" | "waiting" | "election-day" | "finished";

export function getEctPhase(now: Date = new Date()): EctPhase {
  if (now < ECT_REGISTER_START) return "before";
  if (now <= ECT_REGISTER_END) return "registering";
  if (now < ECT_ELECTION_START) return "waiting";
  if (now <= ECT_ELECTION_END) return "election-day";
  return "finished";
}

export const ECT_PHASE_LABEL: Record<EctPhase, string> = {
  before: "ยังไม่เปิดรับสมัคร",
  registering: "เปิดรับสมัครอยู่ตอนนี้",
  waiting: "ปิดรับสมัครแล้ว รอวันเลือกตั้ง",
  "election-day": "วันนี้คือวันเลือกตั้ง",
  finished: "การเลือกตั้งสิ้นสุดแล้ว",
};
