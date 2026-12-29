import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/**
 * Loading Skeleton ของ Fā Taek Social (โทนขาว-เทาเท่านั้น)
 * - สี/ชิมเมอร์อยู่ใน styles.css (utility: skeleton-surface / skeleton-bone / skeleton-bar)
 * - ขนาดล็อกให้ตรงกับของจริง: PostCard · FeedReelStrip · แถบซ้ายและลิ้นชักใน AppShell (กัน Layout Shift)
 * - ทุกตัวรับ isLoading (ค่าเริ่มต้น true) และ children:
 *     <FeedPostSkeleton isLoading={isLoading}>{ของจริง}</FeedPostSkeleton>
 *   isLoading=true -> แสดง skeleton · false -> แสดง children (ถ้าไม่มี children ไม่แสดงอะไร)
 */

type Gate = {
  isLoading?: boolean;
  children?: ReactNode;
  className?: string;
};

/** แท่งโหลดพร้อมชิมเมอร์ */
function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton-bone block", className)} />;
}

/** แท่งนิ่ง สีเทาเข้มกว่าเล็กน้อย ใช้วางบนพื้นที่เป็น Bone อยู่แล้ว */
function Bar({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton-bar block", className)} />;
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(Math.round(n), min), max);

/* ───────────────────────── 1) FeedPostSkeleton ─────────────────────────
 * ตรงกับ PostCard: p-5 · แถวหัว 40px · พาดหัว mt-3 บรรทัดละ 28px ·
 * เนื้อหา mt-2 บรรทัดละ 27.2px (leading 1.7) · ท้ายการ์ด mt-4 + เส้นคั่น + ปุ่ม h-9 */

const TITLE_W = ["w-3/4", "w-1/2"];
const BODY_W = ["w-full", "w-11/12", "w-2/3"];
const NAME_W = ["w-28", "w-24", "w-32"];

type FeedPostSkeletonProps = Gate & {
  /** จำนวนการ์ด (1–10) */
  count?: number;
  /** บรรทัดพาดหัว 1–2 */
  titleLines?: 1 | 2;
  /** บรรทัดเนื้อหา 2–3 */
  bodyLines?: 2 | 3;
  /** ป้าย badge ขวาบน (เพจ/กลุ่ม/สารานุกรม) */
  showBadge?: boolean;
  /** เผื่อพื้นที่รูปภาพ/วิดีโอ */
  showMedia?: boolean;
};

function PostCardBone({
  index,
  titleLines,
  bodyLines,
  showBadge,
  showMedia,
}: {
  index: number;
  titleLines: 1 | 2;
  bodyLines: 2 | 3;
  showBadge: boolean;
  showMedia: boolean;
}) {
  return (
    <article className="skeleton-surface rounded-xl border p-5 shadow-sm">
      {/* หัวโพสต์: อวาตาร์ 40px + จุดสถานะ + ชื่อ/เวลา + badge + เมนู */}
      <div className="flex items-center gap-2">
        <div className="relative size-10 shrink-0">
          <Bone className="size-10 rounded-full" />
          <Bar className="absolute bottom-0 right-0 size-2.5 rounded-full ring-2 ring-[var(--sk-surface)]" />
        </div>
        <div className="min-w-0">
          <div className="flex h-6 items-center">
            <Bone className={cn("h-4 rounded", NAME_W[index % NAME_W.length])} />
          </div>
          <div className="flex h-4 items-center">
            <Bone className="h-2.5 w-36 rounded" />
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          {showBadge && <Bone className="h-6 w-28 rounded-md" />}
          <Bone className="size-7 rounded-full" />
        </div>
      </div>

      {/* พาดหัว: บรรทัดละ 28px (text-xl) */}
      <div className="mt-3">
        {Array.from({ length: titleLines }).map((_, i) => (
          <div key={i} className="flex h-7 items-center">
            <Bone className={cn("h-5 rounded", TITLE_W[i] ?? "w-1/2")} />
          </div>
        ))}
      </div>

      {/* เนื้อหา: บรรทัดละ 27.2px (prose-ft) */}
      <div className="mt-2">
        {Array.from({ length: bodyLines }).map((_, i) => (
          <div key={i} className="flex h-[1.7rem] items-center">
            <Bone className={cn("h-3.5 rounded", i === bodyLines - 1 ? "w-2/3" : BODY_W[(i + index) % 2])} />
          </div>
        ))}
      </div>

      {showMedia && <Bone className="mt-3 aspect-video w-full rounded-lg" />}

      {/* ท้ายการ์ด: ถูกใจ · คอมเมนต์ · (ขวา) แชร์ · เปิดโพสต์ */}
      <div className="skeleton-divider mt-4 flex items-center gap-2 border-t pt-3">
        <Bone className="h-9 w-16 rounded-md" />
        <Bone className="h-9 w-16 rounded-md" />
        <Bone className="ml-auto h-9 w-11 rounded-md" />
        <Bone className="h-9 w-11 rounded-md" />
      </div>
    </article>
  );
}

export function FeedPostSkeleton({
  isLoading = true,
  children,
  className,
  count = 3,
  titleLines = 2,
  bodyLines = 3,
  showBadge = true,
  showMedia = false,
}: FeedPostSkeletonProps) {
  if (!isLoading) return <>{children}</>;
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={cn("space-y-4", className)}>
      <span className="sr-only">กำลังโหลดโพสต์</span>
      {Array.from({ length: clamp(count, 1, 10) }).map((_, i) => (
        <PostCardBone
          key={i}
          index={i}
          titleLines={i % 2 === 1 && titleLines === 2 ? 1 : titleLines}
          bodyLines={bodyLines}
          showBadge={showBadge && i % 2 === 0}
          showMedia={showMedia}
        />
      ))}
    </div>
  );
}

/* ───────────────────────── 2) ReelsRowSkeleton ─────────────────────────
 * ตรงกับ FeedReelStrip: หัวแถว 32px · การ์ด h-52 w-32 (208×128) · gap-2 · เลื่อนแนวนอน */

const REEL_NAME_W = ["w-14", "w-20", "w-12", "w-16", "w-24", "w-14", "w-20"];

type ReelsRowSkeletonProps = Gate & {
  /** จำนวนการ์ด (1–12) ค่าเริ่มต้น 7 */
  count?: number;
  /** แสดงหัวแถว "รีลสั้น" + ปุ่มไปหน้ารีล · ใส่ false เมื่อใช้ภายใน FeedReelStrip ที่มีหัวแถวจริงอยู่แล้ว */
  showHeader?: boolean;
};

export function ReelsRowSkeleton({
  isLoading = true,
  children,
  className,
  count = 7,
  showHeader = true,
}: ReelsRowSkeletonProps) {
  if (!isLoading) return <>{children}</>;
  return (
    <section
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="กำลังโหลดรีลสั้น"
      className={cn(showHeader && "space-y-2", className)}
    >
      <span className="sr-only">กำลังโหลดรีลสั้น</span>
      {showHeader && (
        <div className="flex items-center justify-between">
          <div className="flex h-6 items-center gap-2">
            <Bone className="size-4 rounded" />
            <Bone className="h-4 w-16 rounded" />
          </div>
          <Bone className="h-8 w-28 rounded-lg" />
        </div>
      )}
      <div className="-mx-4 flex gap-2 overflow-hidden px-4 pb-1 md:mx-0 md:px-0">
        {Array.from({ length: clamp(count, 1, 12) }).map((_, i) => (
          <div
            key={i}
            className="skeleton-surface relative h-52 w-32 shrink-0 overflow-hidden rounded-md border"
          >
            <Bone className="absolute inset-0 rounded-none" />
            {/* ไอคอนเล่นมุมขวาบน */}
            <Bar className="absolute right-2 top-2 size-4 rounded" />
            {/* ชื่อสั้น ๆ มุมล่างซ้าย */}
            <div className="absolute inset-x-2 bottom-2 flex h-4 items-center">
              <Bar className={cn("h-2.5 rounded", REEL_NAME_W[i % REEL_NAME_W.length])} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── 3) SidebarSkeleton ─────────────────────────
 * ตรงกับแถบซ้ายเดสก์ท็อปใน AppShell: w-20 · โลโก้ 44px · ไอเท็มสูง 54.4px (ไอคอน 24 + ป้ายเล็ก)
 * โซนโปรไฟล์อยู่ล่างสุดแยกจากรายการ (รายการเมนูเป็น flex-1 + overflow-hidden จึงไม่ทับโปรไฟล์) */

const RAIL_LABEL_W = ["w-8", "w-6", "w-10", "w-9", "w-7", "w-6", "w-9", "w-8", "w-10", "w-9"];

type SidebarSkeletonProps = Gate & {
  /** จำนวนรายการเมนู (ค่าเริ่มต้น 10 = เมนูหลัก 9 + โปรไฟล์) */
  count?: number;
  /** โซนโปรไฟล์ล่างสุด (อวาตาร์ + จุดสถานะ) */
  showProfile?: boolean;
  /** true = ตรึงซ้ายเหมือน aside จริง (ใช้แทนตัวจริงตอนโหลด) · false = วางในเลย์เอาต์ปกติ */
  fixed?: boolean;
};

export function SidebarSkeleton({
  isLoading = true,
  children,
  className,
  count = 10,
  showProfile = true,
  fixed = true,
}: SidebarSkeletonProps) {
  if (!isLoading) return <>{children}</>;
  return (
    <aside
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดเมนู"
      className={cn(
        fixed ? "fixed inset-y-0 left-0 z-40" : "relative h-full",
        "hidden w-20 flex-col items-center gap-2 py-4 md:flex",
        className,
      )}
    >
      <span className="sr-only">กำลังโหลดเมนู</span>
      <Bone className="mb-2 size-11 shrink-0 rounded-2xl" />

      <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-hidden">
        {Array.from({ length: clamp(count, 1, 14) }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "flex h-[3.4rem] w-16 shrink-0 flex-col items-center gap-1 rounded-2xl px-1 py-2",
              i === 0 && "skeleton-surface border shadow-sm", // เมนูที่กำลังใช้งาน
            )}
          >
            <Bone className="size-6 rounded-md" />
            <Bone className={cn("h-[0.65rem] rounded", RAIL_LABEL_W[i % RAIL_LABEL_W.length])} />
          </div>
        ))}
      </div>

      {showProfile && (
        <div className="relative mt-1 size-10 shrink-0">
          <Bone className="size-10 rounded-full" />
          <Bar className="absolute bottom-0 right-0 size-2.5 rounded-full ring-2 ring-[var(--sk-surface)]" />
        </div>
      )}
    </aside>
  );
}

/* ───────────────────────── 4) MobileDrawerSkeleton ─────────────────────────
 * ตรงกับเนื้อหาลิ้นชักมือถือใน AppShell: รายการสูง 44px (px-3 py-2.5 · ไอคอน 20 + ตัวอักษร 24)
 * และแถบบัญชีด้านล่าง (เส้นคั่น + อวาตาร์ 44px + 2 บรรทัด + ลูกศร = สูง 60px) */

const DRAWER_LABEL_W = ["w-28", "w-20", "w-32", "w-24", "w-16", "w-12", "w-28", "w-24", "w-20"];

type MobileDrawerSkeletonProps = Gate & {
  /** จำนวนรายการเมนู (ค่าเริ่มต้น 9) */
  count?: number;
  /** all = เมนู + บัญชี · nav = เฉพาะรายการเมนู · account = เฉพาะแถบบัญชีล่าง (ใช้ตอนรอโปรไฟล์) */
  part?: "all" | "nav" | "account";
  /** ชื่อแบรนด์ด้านบน (ปกติเป็นข้อความตายตัว จึงปิดไว้) */
  showTitle?: boolean;
};

export function MobileDrawerSkeleton({
  isLoading = true,
  children,
  className,
  count = 9,
  part = "all",
  showTitle = false,
}: MobileDrawerSkeletonProps) {
  if (!isLoading) return <>{children}</>;
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn("flex min-h-0 w-full flex-col", part !== "account" && "flex-1", className)}
    >
      <span className="sr-only">กำลังโหลดเมนู</span>

      {showTitle && (
        <div className="flex h-7 items-center">
          <Bone className="h-6 w-44 rounded" />
        </div>
      )}

      {part !== "account" && (
        <div className="mt-4 flex-1 space-y-1 overflow-hidden">
          {Array.from({ length: clamp(count, 1, 14) }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "flex h-11 items-center gap-3 rounded-xl px-3",
                i === 0 && "skeleton-surface border shadow-sm",
              )}
            >
              <Bone className="size-5 shrink-0 rounded-md" />
              <Bone className={cn("h-4 rounded", DRAWER_LABEL_W[i % DRAWER_LABEL_W.length])} />
            </div>
          ))}
        </div>
      )}

      {part !== "nav" && (
        <div className="skeleton-divider mt-3 border-t pb-[env(safe-area-inset-bottom)] pt-3">
          <div className="flex h-[3.75rem] items-center gap-3 rounded-xl p-2">
            <div className="relative size-11 shrink-0">
              <Bone className="size-11 rounded-full" />
              <Bar className="absolute bottom-0 right-0 size-2.5 rounded-full ring-2 ring-[var(--sk-surface)]" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <Bone className="h-4 w-32 rounded" />
              <Bone className="h-3 w-20 rounded" />
            </div>
            <Bone className="size-4 shrink-0 rounded" />
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Skeleton รายหน้า ───────────────────────── */

/** ระยะล่างกันแถบนำทางลอยและปุ่ม "+" บนมือถือ */
export const MOBILE_CLEARANCE = "pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0";

function Status({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

function Card({ className }: { className?: string }) {
  return (
    <div className={cn("skeleton-surface space-y-3 rounded-xl border p-5", className)}>
      <Bone className="h-3 w-1/3 rounded" />
      <Bone className="h-5 w-3/4 rounded" />
      <Bone className="h-3.5 w-full rounded" />
      <Bone className="h-3.5 w-2/3 rounded" />
    </div>
  );
}

/** การ์ดรีลเต็มจอ */
export function ReelSkeleton() {
  return (
    <Status label="กำลังโหลดรีล" className="flex h-full w-full items-center justify-center p-3 pt-16">
      <div className="skeleton-surface relative h-full w-full max-w-sm overflow-hidden rounded-2xl border">
        <Bone className="absolute inset-0 rounded-none" />
        <div className="absolute bottom-24 right-3 space-y-4">
          {times(4).map((i) => <Bar key={i} className="size-10 rounded-full" />)}
        </div>
        <div className="absolute bottom-5 left-4 w-2/3 space-y-2">
          <Bar className="h-4 w-1/2 rounded" />
          <Bar className="h-3 w-full rounded" />
        </div>
      </div>
    </Status>
  );
}

/** ชุดรีลถัดไป แสดงต่อท้ายด้านล่าง */
export function ReelBatchSkeleton({ count = 5 }: { count?: number }) {
  return (
    <Status label="กำลังโหลดรีลเพิ่ม" className="grid snap-end grid-cols-5 gap-2 p-3">
      {times(count).map((i) => <Bone key={i} className="aspect-[9/16] w-full rounded-lg" />)}
    </Status>
  );
}

/** แผงรายละเอียดรีล (เดสก์ท็อป) */
export function ReelPanelSkeleton() {
  return (
    <Status label="กำลังโหลดรายละเอียดรีล" className="space-y-4 p-4">
      <Bone className="h-5 w-2/3 rounded" />
      <Bone className="h-3.5 w-full rounded" />
      <Bone className="h-3.5 w-1/2 rounded" />
      {times(3).map((i) => (
        <div key={i} className="flex gap-2 pt-2">
          <Bone className="size-8 shrink-0 rounded-full" />
          <Bone className="h-12 flex-1 rounded-lg" />
        </div>
      ))}
    </Status>
  );
}

export function EncyclopediaSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Status label="กำลังโหลดบทความ" className="space-y-4">
      <Card />
      <div className="grid gap-4 sm:grid-cols-2">
        {times(count).map((i) => <Card key={i} />)}
      </div>
    </Status>
  );
}

export function MapSkeleton() {
  return (
    <Status label="กำลังโหลดแผนที่" className="flex h-full flex-col gap-3 bg-background p-4 md:flex-row">
      <div className="order-2 space-y-3 md:order-1 md:w-80">
        <Bone className="h-10 w-full rounded-full" />
        {times(3).map((i) => <Bone key={i} className="h-16 w-full rounded-xl" />)}
      </div>
      <Bone className="order-1 min-h-0 flex-1 rounded-2xl md:order-2" />
    </Status>
  );
}

export function CommunitySkeleton({ count = 6 }: { count?: number }) {
  return (
    <Status label="กำลังโหลดชุมชน" className={cn("space-y-4", MOBILE_CLEARANCE)}>
      <Bone className="h-9 w-40 rounded" />
      <div className="grid gap-3 sm:grid-cols-2">
        {times(count).map((i) => (
          <div key={i} className="skeleton-surface flex items-center gap-3 rounded-xl border p-4">
            <Bone className="size-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-2/3 rounded" />
              <Bone className="h-3 w-1/3 rounded" />
            </div>
            <Bone className="h-8 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </Status>
  );
}

export function ProfileSkeleton() {
  return (
    <Status label="กำลังโหลดโปรไฟล์" className={cn("space-y-4", MOBILE_CLEARANCE)}>
      <Bone className="h-40 w-full rounded-2xl" />
      <Bone className="size-24 rounded-full" />
      <Bone className="h-6 w-48 rounded" />
      <Bone className="h-3.5 w-2/3 rounded" />
      <Card />
      <Card />
    </Status>
  );
}

export function SettingsSkeleton() {
  return (
    <Status label="กำลังโหลดการตั้งค่า" className="space-y-5">
      <Bone className="h-9 w-48 rounded" />
      <Bone className="h-24 w-full rounded-3xl" />
      {times(3).map((i) => <Card key={i} className="rounded-3xl" />)}
    </Status>
  );
}

/** แถวรายชื่อ: เพื่อน · คนถูกใจ · แจ้งเตือน · แชต · ผลค้นหา */
export function ListSkeleton({ count = 5, className }: { count?: number; className?: string }) {
  return (
    <Status label="กำลังโหลดรายการ" className={cn("space-y-1", className)}>
      {times(count).map((i) => (
        <div key={i} className="flex items-center gap-3 px-1 py-2.5">
          <Bone className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Bone className={cn("h-3.5 rounded", NAME_W[i % NAME_W.length])} />
            <Bone className="h-3 w-2/3 rounded" />
          </div>
        </div>
      ))}
    </Status>
  );
}

/** การ์ดเพจ / กลุ่ม / พรรค (ปก + อวาตาร์ + ข้อความ) */
export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Status label="กำลังโหลดรายการ" className="grid gap-4 sm:grid-cols-2">
      {times(count).map((i) => (
        <div key={i} className="skeleton-surface space-y-3 rounded-3xl border p-5">
          <Bone className="h-28 w-full rounded-2xl" />
          <Bone className="h-5 w-1/2 rounded" />
          <Bone className="h-3.5 w-full rounded" />
          <Bone className="h-8 w-24 rounded-lg" />
        </div>
      ))}
    </Status>
  );
}

/** หน้าเพจเดี่ยว: ปก + อวาตาร์ + โพสต์ */
export function CommunityPageSkeleton() {
  return (
    <Status label="กำลังโหลดเพจ" className={cn("space-y-4", MOBILE_CLEARANCE)}>
      <Bone className="h-40 w-full rounded-3xl" />
      <Bone className="size-20 rounded-full" />
      <Bone className="h-6 w-48 rounded" />
      <Bone className="h-3.5 w-2/3 rounded" />
      <FeedPostSkeleton count={2} showBadge={false} />
    </Status>
  );
}

/** หน้าสร้างโพสต์ / บทความ / รีล / แก้โปรไฟล์ */
export function FormSkeleton() {
  return (
    <Status label="กำลังโหลดแบบฟอร์ม" className={cn("space-y-4", MOBILE_CLEARANCE)}>
      <Bone className="h-9 w-48 rounded" />
      <Bone className="h-11 w-full rounded-xl" />
      <Bone className="h-48 w-full rounded-2xl" />
      <Bone className="ml-auto h-10 w-28 rounded-lg" />
    </Status>
  );
}

function PageShape({ path }: { path: string }) {
  if (path === "/") return <FeedPostSkeleton />;
  if (path === "/reels")
    return (
      <div className="h-[75dvh]">
        <ReelSkeleton />
      </div>
    );
  if (path === "/map" || path === "/calendarft") return <Bone className="h-[80dvh] w-full rounded-2xl" />;
  if (path === "/encyclopedia") return <EncyclopediaSkeleton />;
  if (path === "/settings") return <SettingsSkeleton />;
  if (path.startsWith("/profile/") && path !== "/profile/edit") return <ProfileSkeleton />;
  if (path.startsWith("/create/") || path === "/profile/edit" || path === "/auth") return <FormSkeleton />;
  if (["/pages", "/pages/ect", "/groups", "/my-communities"].includes(path)) return <CardGridSkeleton />;
  if (path.startsWith("/pages/")) return <CommunityPageSkeleton />;
  if (["/friends", "/messages", "/notifications"].includes(path)) return <ListSkeleton count={7} />;
  return <FeedPostSkeleton count={2} />;
}

/** ใช้ระหว่างรอเปลี่ยนหน้า: เลือกโครงตาม URL ปลายทาง */
export function PageSkeleton() {
  const path = useRouterState({ select: (s) => s.location.pathname.replace(/(.)\/$/, "$1") });
  return (
    <div className={cn("mx-auto min-h-dvh w-full max-w-2xl space-y-4 p-4", MOBILE_CLEARANCE)}>
      <Bone className="h-9 w-40 rounded" />
      <PageShape path={path} />
    </div>
  );
}
