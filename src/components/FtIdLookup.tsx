import { useRef, useState } from "react";
import { AlertCircle, BadgeCheck, Info, Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lookupFtId, type LookupResult } from "@/lib/ftIdLookup";

/** ช่องตรวจเลขบัตรประชาชนฝาแตก 13 หลัก (อ่านอย่างเดียว) · วางในหน้าตั้งค่าบัญชี */
export function FtIdLookup() {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const complete = value.length === 13;

  const check = async () => {
    if (!complete || busy) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = window.setTimeout(() => ctrl.abort(), 15000);
    setBusy(true);
    setResult(null);
    try {
      setResult(await lookupFtId(value, ctrl.signal));
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
      <div>
        <h2 className="flex items-center gap-1.5 font-semibold">
          <BadgeCheck className="size-4" aria-hidden /> ตรวจสอบเลขบัตรประชาชนฝาแตก
        </h2>
        <p className="text-xs text-muted-foreground">กรอกเลข 13 หลักเพื่อดูว่าตรงกับชื่อใดในทะเบียนของชุมชน (อ่านอย่างเดียว)</p>
      </div>

      <div className="flex gap-2">
        <Input
          inputMode="numeric"
          autoComplete="off"
          placeholder="เลข 13 หลัก"
          aria-label="เลขบัตรประชาชนฝาแตก 13 หลัก"
          value={value}
          maxLength={13}
          onChange={(e) => {
            setValue(e.target.value.replace(/\D/g, "").slice(0, 13));
            setResult(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void check();
          }}
        />
        <Button className="gap-1.5" disabled={!complete || busy} onClick={() => void check()}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
          ตรวจสอบ
        </Button>
      </div>
      <p className="text-right text-xs text-muted-foreground">{value.length}/13</p>

      <div aria-live="polite">
        {result?.status === "found" && (
          <p className="flex items-center gap-2 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
            <BadgeCheck className="size-5 shrink-0 text-primary-deep" aria-hidden />
            <span>
              พบข้อมูล · <b>{result.name}</b>
            </span>
          </p>
        )}
        {result?.status === "not_found" && (
          <p className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
            <Info className="size-5 shrink-0" aria-hidden />
            ยังไม่พบเลขนี้ในทะเบียน ลองตรวจตัวเลขอีกครั้ง หรือติดต่อผู้ดูแลชุมชนนะครับ
          </p>
        )}
        {result?.status === "error" && (
          <p className="flex items-center gap-2 rounded-xl bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="size-5 shrink-0" aria-hidden />
            {result.message}
          </p>
        )}
      </div>
    </section>
  );
}
