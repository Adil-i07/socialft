import type { ReactNode } from "react";
import { useState } from "react";

import { useIsMobile } from "@/hooks/use-mobile";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

export type AdaptiveMenuItem = {
  label: ReactNode;
  onSelect: () => void;
  danger?: boolean;
};

/** เมนูตัวเลือก: มือถือ → Bottom Sheet · เดสก์ท็อป → Dropdown */
export function AdaptiveMenu({
  trigger,
  items,
  title = "ตัวเลือก",
}: {
  trigger: ReactNode;
  items: AdaptiveMenuItem[];
  title?: string;
}) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle className="px-5 pt-3 text-base font-semibold">{title}</DrawerTitle>
          <div className="space-y-1 p-3 pb-6">
            {items.map((it, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setOpen(false);
                  setTimeout(it.onSelect, 120);
                }}
                className={`press block w-full rounded-2xl px-4 py-3 text-left text-base hover:bg-secondary ${
                  it.danger ? "text-destructive" : ""
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {items.map((it, i) => (
          <DropdownMenuItem
            key={i}
            onSelect={() => it.onSelect()}
            className={it.danger ? "text-destructive" : ""}
          >
            {it.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
