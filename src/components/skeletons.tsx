import type { ReactNode } from "react";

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
