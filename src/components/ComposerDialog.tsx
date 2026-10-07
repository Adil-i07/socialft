import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

import { Composer } from "@/components/Composer";
import { Button } from "@/components/ui/button";
import { AdaptiveDialog } from "@/components/ui/adaptive-dialog";
import { fetchGroups, fetchPages } from "@/lib/queries";

/** ปุ่มเปิดกล่องเขียนโพสต์: เดสก์ท็อป → Modal · มือถือ → Bottom Sheet */
export function ComposerDialog({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);

  const { data: pages = [] } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: groups = [] } = useQuery({ queryKey: ["groups"], queryFn: fetchGroups });

  return (
    <AdaptiveDialog
      open={open}
      onOpenChange={setOpen}
      className="sm:max-w-2xl"
      title={<span className="flex items-center gap-2"><Pencil className="size-4" /> สร้างโพสต์ใหม่</span>}
      description="เขียนข้อความ แนบภาพ/วิดีโอ ใส่ HTML embed หรือบันทึกเข้าสารานุกรมเสรี"
      trigger={
        trigger ?? (
          <Button className="press w-full justify-start gap-2 rounded-2xl py-6 text-base shadow-[var(--shadow-card)]">
            <Pencil className="size-4" /> วันนี้อยากเล่าอะไร?
          </Button>
        )
      }
    >
      <Composer
        bare
        onDone={() => setOpen(false)}
        targets={{
          pages: pages.map((p) => ({ id: p.id as string, name: p.name as string })),
          groups: groups.map((g) => ({ id: g.id as string, name: g.name as string })),
        }}
      />
    </AdaptiveDialog>
  );
}

/** ปุ่มลอยสำหรับมือถือ */
export function ComposerFab() {
  return (
    <div className="fixed bottom-20 right-4 z-40 md:hidden animate-scale-in">
      <ComposerDialog
        trigger={
          <Button
            aria-label="สร้างโพสต์"
            title="สร้างโพสต์"
            className="press size-14 rounded-full p-0 shadow-[var(--shadow-card)]"
          >
            <Pencil className="size-5" />
          </Button>
        }
      />
    </div>
  );
}
