import { SkeletonImage } from "@/components/ui/skeleton";
import type { ReactNode } from "react";
import { User } from "lucide-react";
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { cn } from "@/lib/utils";
import { getStatus } from "@/lib/status";

export function UserAvatar({
  value,
  size = 40,
  fallback,
  className = "",
  status,
}: {
  value?: string | null | undefined;
  size?: number;
  fallback?: ReactNode;
  className?: string;
  /** ใส่ค่า status ของผู้ใช้ (available | away | busy) เพื่อแสดงจุดสีมุมขวาล่าง */
  status?: string | null | undefined;
}) {
  const url = useMediaUrl(value);
  const avatar = (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary ${url === undefined ? "skeleton-bone" : ""} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      aria-hidden
    >
      {url ? <SkeletonImage src={url} alt="" className="size-full object-cover" /> : url === undefined ? null : (fallback ?? <User className="size-[55%]" />)}
    </span>
  );
  if (!status) return avatar;

  const dot = Math.max(10, Math.round(size * 0.24));
  return (
    <span className="relative inline-flex shrink-0">
      {avatar}
      <span
        className={`absolute bottom-0 right-0 rounded-full ring-2 ring-card ${getStatus(status).dot}`}
        style={{ width: dot, height: dot }}
        aria-hidden
      />
    </span>
  );
}

export function CoverBanner({
  value,
  className = "",
}: {
  value?: string | null | undefined;
  className?: string;
}) {
  const url = useMediaUrl(value);
  return (
    <div
      // ใช้ cn (tailwind-merge) เพื่อให้ className ที่ส่งเข้ามา เช่น h-44 ทับค่าเริ่มต้น h-40 ได้
      className={cn(
        "h-40 w-full overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/30 to-accent",
        url === undefined && "skeleton-bone",
        className,
      )}
    >
      {url && <SkeletonImage src={url} alt="" className="size-full object-cover" />}
    </div>
  );
}
