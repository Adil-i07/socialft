import { useEffect, useRef, useState } from "react";
import { AlertCircle, BadgeCheck, Info, Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lookupFtId, type LookupResult } from "@/lib/ftIdLookup";

type Found = Extract<LookupResult, { status: "found" }>;

/** วัน dd/mm/yyyy -> Date (อ่านไม่ได้คืน null) */
function parseDMY(s?: string): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s ?? "");
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function isExpired(expiryStr?: string): boolean {
  const d = parseDMY(expiryStr);
  if (!d) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}

function FoundCard({ r }: { r: Found }) {
  const expired = isExpired(r.expiryStr);
  return (
    <div className="space-y-1.5 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
      <p className="flex items-center gap-2">
        <BadgeCheck className="size-5 shrink-0 text-primary-deep" aria-hidden />
        <span>
          พบข้อมูล · <b>{r.name}</b>
        </span>
      </p>
      {r.nameEN && r.nameEN !== r.name && <p className="pl-7 text-xs opacity-80">{r.nameEN}</p>}
      {(r.issueStr || r.expiryStr) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 pl-7 text-xs">
          {r.issueStr && (
            <>
              <dt className="opacity-70">วันออกบัตร</dt>
              <dd>{r.issueStr}</dd>
            </>
          )}
          {r.expiryStr && (
            <>
              <dt className="opacity-70">วันหมดอายุ</dt>
              <dd className="flex flex-wrap items-center gap-1.5">
                {r.expiryStr}
                {expired && (
                  <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[0.65rem] font-semibold text-destructive">
                    หมดอายุแล้ว
                  </span>
                )}
              </dd>
            </>
          )}
        </dl>
      )}
    </div>
  );
}

/** ช่องตรวจเลขบัตรประชาชนฝาแตก 13 หลัก (อ่านอย่างเดียว) · วางในหน้าตั้งค่าบัญชี */
export function FtIdLookup() {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // ออกจากหน้า -> ยกเลิกคำขอที่ค้างอยู่
  useEffect(() => () => abortRef.current?.abort(), []);

  const complete = value.length === 13;

  const check = async () => {
    if (!complete || busy) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);
    setResult(null);
    const res = await lookupFtId(value, ctrl.signal); // มี timeout ในตัว (15 วินาที)
    if (ctrl.signal.aborted) return; // ออกจากหน้าไปแล้ว ไม่ต้องอัปเดตสถานะ
    if (res.status === "error") console.warn("[FtIdLookup] ตรวจไม่สำเร็จ:", res.reason, res.message);
    setResult(res);
    setBusy(false);
  };

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
      <div>
        <h2 className="flex items-center gap-1.5 font-semibold">
          <BadgeCheck className="size-4" aria-hidden /> ตรวจสอบเลขบัตรประชาชนฝาแตก (13 หลัก)
        </h2>
        <p className="text-sm text-muted-foreground">
          ตรวจสอบแบบอ่านอย่างเดียว ไม่แก้ไขข้อมูลในทะเบียนต้นทาง
        </p>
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
      <p className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{value.length > 0 && !complete ? `กรอกอีก ${13 - value.length} หลัก` : ""}</span>
        <span>{value.length}/13</span>
      </p>

      <div aria-live="polite">
        {result?.status === "found" && <FoundCard r={result} />}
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
