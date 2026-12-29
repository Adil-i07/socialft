import {
  BookOpen, CalendarDays, Clapperboard, FolderKanban, Home, Mail, MapPin, Megaphone, Users,
} from "lucide-react";

/**
 * โครงเมนูหลักของแอป (ใช้ร่วมกันทั้งแถบซ้ายเดสก์ท็อป ลิ้นชักมือถือ และ Command Palette)
 *
 * คีย์ลัด 1–9 ผูกกับ NAV_SHORTCUT_ROUTES "ตามลำดับเดิม" แม้บางรายการจะไม่แสดงเป็นไอเท็มแยกในแถบซ้ายแล้ว
 * (8 = การติดตาม · 9 = การแจ้งเตือน ยังกดได้ เพราะมีปุ่มกระดิ่งที่มุมขวาบน)
 * ถ้าแก้ลำดับตรงนี้ ต้องแก้ NAV_SHORTCUT_LABELS ใน useKeyboardShortcuts.ts ให้ตรงกัน
 */
export const NAV_SHORTCUT_ROUTES = [
  "/", // 1
  "/reels", // 2
  "/encyclopedia", // 3
  "/calendarft", // 4
  "/groups", // 5
  "/pages", // 6
  "/my-communities", // 7
  "/friends", // 8
  "/notifications", // 9
] as const;

export const MAIN_NAV = [
  { to: "/", icon: Home, label: "หน้าฟีดหลัก", short: "ฟีด", key: "1" },
  { to: "/reels", icon: Clapperboard, label: "รีลสั้น", short: "รีล", key: "2" },
  { to: "/encyclopedia", icon: BookOpen, label: "สารานุกรมเสรี", short: "สารานุกรม", key: "3" },
  { to: "/calendarft", icon: CalendarDays, label: "ปฏิทิน ฝ.ต.", short: "ปฏิทิน", key: "4" },
  { to: "/map", icon: MapPin, label: "แผนที่", short: "แผนที่", key: "M" },
  { to: "/sgc", icon: Mail, label: "ส.ค.ส.", short: "ส.ค.ส.", key: "" },
] as const;

/** หมวดย่อยภายใต้ "ชุมชน" */
export const COMMUNITY_NAV = [
  { to: "/groups", icon: Users, label: "กลุ่ม", key: "5" },
  { to: "/pages", icon: Megaphone, label: "เพจ", key: "6" },
  { to: "/my-communities", icon: FolderKanban, label: "กลุ่มและเพจของฉัน", key: "7" },
] as const;

export const isCommunityPath = (pathname: string) =>
  COMMUNITY_NAV.some((c) => pathname.startsWith(c.to));

export const isNavActive = (to: string, pathname: string) =>
  to === "/" ? pathname === "/" : pathname.startsWith(to);
