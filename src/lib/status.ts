/** สถานะผู้ใช้ (ระบบ Available) · ค่าที่เก็บใน profiles.status */
export const STATUSES = [
  { value: "available", label: "ว่าง", dot: "bg-emerald-500" },
  { value: "away", label: "ไม่อยู่", dot: "bg-amber-400" },
  { value: "busy", label: "ไม่ว่าง", dot: "bg-red-500" },
] as const;

export type UserStatus = (typeof STATUSES)[number]["value"];

/** ค่าที่ไม่รู้จักหรือว่างจะถือเป็น "ว่าง" */
export const getStatus = (value?: string | null) =>
  STATUSES.find((s) => s.value === value) ?? STATUSES[0];
