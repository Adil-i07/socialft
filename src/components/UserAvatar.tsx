import type { ReactNode } from "react";
import { User } from "lucide-react";
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { cn } from "@/lib/utils";

export function UserAvatar({
  value,
  size = 40,
  fallback,
  className = "",
}: {
  value?: string | null | undefined;
  size?: number;
  fallback?: ReactNode;
  className?: string;
}) {
  const url = useMediaUrl(value);
  return (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      aria-hidden
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : (fallback ?? <User className="size-[55%]" />)}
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
        className,
      )}
    >
      {url && <img src={url} alt="" className="size-full object-cover" />}
    </div>
  );
}
