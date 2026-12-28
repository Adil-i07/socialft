import type { ReactNode } from "react";
import { Keyboard } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  NAV_SHORTCUT_LABELS,
  SHORTCUT_META,
  shortcutTokens,
  usePlatform,
  type ShortcutId,
} from "@/hooks/useKeyboardShortcuts";

function Keys({ tokens }: { tokens: readonly string[] }) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      {tokens.map((t, i) => (
        <kbd
          key={`${t}-${i}`}
          className="min-w-6 rounded-md border border-border bg-secondary px-1.5 py-0.5 text-center font-mono text-xs font-semibold text-secondary-foreground shadow-[0_1px_0_var(--border)]"
        >
          {t}
        </kbd>
      ))}
    </span>
  );
}

function Row({ label, tokens }: { label: string; tokens: readonly string[] }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-secondary/60">
      <span>{label}</span>
      <Keys tokens={tokens} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 px-2 text-xs font-semibold tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

/** หน้าต่างสรุปคีย์ลัดทั้งหมด (เปิด/ปิดด้วย ? หรือ Esc) */
export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { isMac } = usePlatform();
  const row = (id: ShortcutId) => <Row key={id} label={SHORTCUT_META[id].label} tokens={shortcutTokens(id, isMac)} />;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-2xl border-border bg-background sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 brush text-2xl text-primary-deep">
            <Keyboard className="size-6" aria-hidden />
            คีย์ลัด
          </DialogTitle>
          <DialogDescription>
            ใช้งานได้บนคอมพิวเตอร์ · ปุ่มเดี่ยว (/ ? M 1–9) จะไม่ทำงานขณะกำลังพิมพ์
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Section title="ทั่วไป">
            {row("search")}
            {row("help")}
            {row("back")}
          </Section>

          <Section title="ไปยังหน้า (เมนูแถบซ้าย)">
            <div className="grid gap-x-4 sm:grid-cols-2">
              {NAV_SHORTCUT_LABELS.flatMap((label, i) => [
                <Row key={label} label={label} tokens={[String(i + 1)]} />,
                // แผนที่อยู่ต่อจากปฏิทินเหมือนในแถบเมนู
                ...(i === 3 ? [<Row key="map" label="แผนที่" tokens={shortcutTokens("map", isMac)} />] : []),
              ])}
            </div>
          </Section>

          <Section title="สร้างและบัญชี">
            {row("createPost")}
            {row("createArticle")}
            {row("uploadReel")}
            {row("profile")}
            {row("settings")}
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
