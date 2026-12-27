import { useState, type ReactNode } from "react";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { CloudOff, RefreshCw, Sprout } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = {
  /** error = โหลดไม่สำเร็จ · empty = ไม่มีข้อมูล */
  variant?: "error" | "empty";
  title?: string;
  description?: ReactNode;
  icon?: ReactNode;
  onRetry?: () => unknown;
  /** ปุ่มหรือลิงก์เพิ่มเติม */
  children?: ReactNode;
  className?: string;
};

export function RouteErrorState({ variant = "error", title, description, icon, onRetry, children, className }: Props) {
  const [retrying, setRetrying] = useState(false);
  const failed = variant === "error";
  const Icon = failed ? CloudOff : Sprout;

  const retry = async () => {
    setRetrying(true);
    try {
      await onRetry?.();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role={failed ? "alert" : "status"}
      className={cn("flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center", className)}
    >
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-primary-deep">
        {icon ?? <Icon className="size-6" aria-hidden />}
      </span>
      <p className="font-semibold text-foreground">{title ?? (failed ? "โหลดไม่สำเร็จ" : "ยังไม่มีข้อมูล")}</p>
      {(description || failed) && (
        <p className="max-w-sm text-sm text-muted-foreground">
          {description ?? "ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง"}
        </p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={() => void retry()}
          disabled={retrying}
          className="press inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          <RefreshCw className={cn("size-4", retrying && "animate-spin")} aria-hidden />
          ลองใหม่
        </button>
      )}
      {children}
    </div>
  );
}

/** ใช้เป็น errorComponent ของ route/router */
export function DefaultRouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
      <RouteErrorState
        title="เปิดหน้านี้ไม่สำเร็จ"
        onRetry={async () => {
          await router.invalidate();
          reset();
        }}
      >
        <a href="/" className="text-sm text-primary-deep hover:underline">กลับหน้าหลัก</a>
      </RouteErrorState>
    </div>
  );
}
