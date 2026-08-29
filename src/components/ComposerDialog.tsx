import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { Composer } from "@/components/Composer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fetchGroups, fetchPages } from "@/lib/queries";

/** ปุ่มเปิดกล่องเขียนโพสต์แบบ Modal (เดสก์ท็อป) + FAB (มือถือ) */
export function ComposerDialog({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);

  const { data: pages = [] } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: groups = [] } = useQuery({ queryKey: ["groups"], queryFn: fetchGroups });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="press w-full justify-start rounded-2xl py-6 text-base shadow-[var(--shadow-card)]">
            ✏️ วันนี้อยากเล่าอะไร?
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="brush text-2xl text-primary-deep">✏️ สร้างโพสต์ใหม่</DialogTitle>
          <DialogDescription>
            เขียนข้อความ แนบภาพ/วิดีโอ ใส่ HTML embed หรือบันทึกเข้าสารานุกรมเสรี
          </DialogDescription>
        </DialogHeader>
        <Composer
          bare
          onDone={() => setOpen(false)}
          targets={{
            pages: pages.map((p) => ({ id: p.id as string, name: p.name as string })),
            groups: groups.map((g) => ({ id: g.id as string, name: g.name as string })),
          }}
        />
      </DialogContent>
    </Dialog>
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
            className="press size-14 rounded-full p-0 text-2xl shadow-[var(--shadow-card)]"
          >
            ✏️
          </Button>
        }
      />
    </div>
  );
}
