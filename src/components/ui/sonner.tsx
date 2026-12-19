import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Toast ทรงแคปซูลมินิมอล อิงตัวแปรสีของเว็บ (--card / --border / --foreground / --primary-deep)
 * - ปัดขึ้น / ซ้าย / ขวา เพื่อปิดได้ · ปิดเองใน 3.5 วินาที
 * - ไม่ใช้ richColors (กรอบเขียวสว่างแบบเดิม) ให้สีอยู่ที่ไอคอนเท่านั้น
 */
const Toaster = (props: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      position="top-center"
      duration={3500}
      visibleToasts={3}
      gap={8}
      icons={{
        success: <CheckCircle2 className="size-4 text-primary-deep" />,
        error: <AlertCircle className="size-4 text-destructive" />,
        warning: <AlertTriangle className="size-4 text-warning-foreground" />,
        info: <Info className="size-4 text-muted-foreground" />,
        loading: <Loader2 className="size-4 animate-spin text-muted-foreground" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group !items-center !gap-2 !rounded-full !border !border-border !bg-card !px-4 !py-2.5 !text-sm !font-medium !text-foreground !shadow-[var(--shadow-lift)]",
          title: "!text-foreground",
          description: "!text-xs !font-normal !text-muted-foreground",
          icon: "!m-0",
          actionButton: "!rounded-full !bg-primary !px-3 !text-primary-foreground",
          cancelButton: "!rounded-full !bg-secondary !px-3 !text-secondary-foreground",
        },
      }}
      // swipeDirections มีใน sonner รุ่นใหม่ (2.0.4+) · ส่งผ่าน spread เพื่อไม่ให้ TypeScript ฟ้องในรุ่นเก่า
      {...({ swipeDirections: ["top", "left", "right"] } as object)}
      {...props}
    />
  );
};

export { Toaster };
