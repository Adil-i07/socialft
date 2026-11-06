import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, ClipboardCopy, ExternalLink, MessageCircle, Sprout, Vote } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ECT_LINE_OPENCHAT_NAME,
  ECT_LINE_OPENCHAT_URL,
  ECT_PHASE_LABEL,
  ECT_COUNTRY,
  ECT_BALLOT_COLOR,
  ECT_CONTESTS,
  ECT_SCHEDULE,
  ECT_CONTEST_LABEL,
  getEctPhase,
  buildEctVotingPrompt,
  getEctPromptCandidates,
  type EctContest,
} from "@/lib/ect";
import { fetchEctParties } from "@/lib/queries";

export const Route = createFileRoute("/pages/ect/")({
  head: () => ({
    meta: [
      { title: "เลือกตั้งทั่วไป ประเทศฝาแตก — Fā Taek Social" },
      {
        name: "description",
        content: "วันเลือกตั้งทั่วไประดับประเทศ 6 พ.ย. 2026 (วันเดียว) ผู้ว่าฯ สก. สส. นายก ประเทศฝาแตก พร้อมเพจหาเสียงของพรรค",
      },
      { property: "og:title", content: "เลือกตั้งทั่วไป ประเทศฝาแตก — Fā Taek Social" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: EctPage,
});

function EctPage() {
  const [promptOpen, setPromptOpen] = useState(false);
  const [selectedContest, setSelectedContest] = useState<EctContest | null>(null);
  const phase = useMemo(() => getEctPhase(), []);

  const { data: parties = [], isLoading } = useQuery({ queryKey: ["ect-parties"], queryFn: fetchEctParties });
  const promptText = selectedContest ? buildEctVotingPrompt(selectedContest, parties) : "";
  const promptCandidates = selectedContest ? getEctPromptCandidates(selectedContest, parties) : [];

  const copyPrompt = async () => {
    if (!promptText) return;
    try {
      await navigator.clipboard.writeText(promptText);
      toast.success("คัดลอก Prompt แล้ว");
    } catch {
      toast.error("คัดลอกไม่สำเร็จ กรุณาลองอีกครั้ง");
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <Link to="/pages" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          เพจทั้งหมด
        </Link>

        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
          <Vote className="size-7" aria-hidden />
          เลือกตั้งทั่วไป {ECT_COUNTRY}
        </h1>

        {/* ประกาศกำหนดการ */}
        <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <CalendarDays className="size-5" aria-hidden />
              ประกาศกำหนดการ
            </h2>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              {ECT_PHASE_LABEL[phase]}
            </span>
          </div>

          <ol className="space-y-3">
            {ECT_SCHEDULE.map((s, i) => (
              <li key={s.key} className="flex gap-3 rounded-2xl border border-border p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold">{s.label}</p>
                  <p className="text-sm text-muted-foreground">{s.dateText}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="text-xs text-muted-foreground">
            เป็นประกาศของชุมชน Fā Taek Social สำหรับกิจกรรมเลือกตั้ง {ECT_COUNTRY} ไม่ใช่ประกาศทางการของคณะกรรมการการเลือกตั้ง
          </p>

          {/* สีบัตรเลือกตั้ง */}
          <div className="space-y-2">
            <p className="text-sm font-semibold">สีบัตรเลือกตั้ง</p>
            <div className="flex flex-wrap gap-2">
              {ECT_CONTESTS.map((k) => (
                <span
                  key={k}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${ECT_BALLOT_COLOR[k].chip}`}
                >
                  {ECT_CONTEST_LABEL[k]} · บัตร{ECT_BALLOT_COLOR[k].name}
                </span>
              ))}
            </div>
          </div>

          {/* LINE OpenChat */}
          <div className="space-y-2 rounded-2xl bg-accent/60 p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <MessageCircle className="size-4" aria-hidden />
              คุณได้รับคำเชิญให้เข้าร่วม “{ECT_LINE_OPENCHAT_NAME}”
            </p>
            <p className="text-sm">โปรดแตะลิงก์ด้านล่างเพื่อเข้าร่วมโอเพนแชทนี้</p>
            <a
              href={ECT_LINE_OPENCHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 break-all text-sm font-medium text-primary underline"
            >
              <ExternalLink className="size-4 shrink-0" aria-hidden />
              เข้าร่วม LINE OpenChat “{ECT_LINE_OPENCHAT_NAME}”
            </a>
          </div>
        </section>

        <div className="flex justify-end">
          <Button className="gap-1.5" onClick={() => { setSelectedContest(null); setPromptOpen(true); }}>
            <ClipboardCopy className="size-4" aria-hidden />
            สร้าง Prompt
          </Button>
        </div>

        <Dialog
          open={promptOpen}
          onOpenChange={(open) => {
            setPromptOpen(open);
            if (!open) setSelectedContest(null);
          }}
        >
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedContest ? `Prompt · ${ECT_CONTEST_LABEL[selectedContest]}` : "เลือกตำแหน่งและสีบัตร"}</DialogTitle>
              <DialogDescription>
                {selectedContest
                  ? "ตรวจดูตัวเลือกผู้สมัคร แล้วคัดลอก Prompt ไปใช้กับ AI ได้เลย"
                  : "เลือกตำแหน่งเพื่อสร้าง Prompt จากข้อมูลผู้สมัครและนโยบายที่มี"}
              </DialogDescription>
            </DialogHeader>

            {!selectedContest ? (
              <div className="grid grid-cols-2 gap-3">
                {ECT_CONTESTS.map((contest) => (
                  <Button
                    key={contest}
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedContest(contest)}
                    className={`flex min-h-24 flex-col items-start justify-center gap-1 rounded-2xl p-4 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${ECT_BALLOT_COLOR[contest].chip}`}
                  >
                    <span className="font-semibold">{ECT_CONTEST_LABEL[contest]}</span>
                    <span className="text-sm text-muted-foreground">บัตร{ECT_BALLOT_COLOR[contest].name}</span>
                  </Button>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-3">
                  {promptCandidates.map((candidate, index) => (
                    <article key={`${candidate.party}-${candidate.name}`} className="space-y-1 rounded-xl border border-border p-3">
                      <h3 className="font-semibold">{index + 1}. {candidate.name}</h3>
                      <p className="text-sm">พรรค {candidate.party}</p>
                      {candidate.slogan && <p className="text-sm text-muted-foreground">สโลแกน: {candidate.slogan}</p>}
                      {candidate.policies.length > 0 && (
                        <p className="whitespace-pre-line text-sm text-muted-foreground">นโยบาย: {candidate.policies.join(" · ")}</p>
                      )}
                    </article>
                  ))}
                  {promptCandidates.length === 0 && (
                    <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                      ยังไม่มีผู้สมัครสำหรับตำแหน่งนี้ ข้อมูล Prompt จะแจ้งให้ AI งดสร้างข้อมูลที่ไม่มีอยู่
                    </p>
                  )}
                  <p className="rounded-xl border border-border p-3 text-sm font-medium">
                    {promptCandidates.length + 1}. งดออกเสียง
                  </p>
                </div>
                <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs leading-relaxed">{promptText}</pre>
                <div className="flex flex-wrap justify-between gap-2">
                  <Button variant="outline" onClick={() => setSelectedContest(null)}>
                    <ArrowLeft className="size-4" aria-hidden />
                    เปลี่ยนตำแหน่ง
                  </Button>
                  <Button onClick={() => void copyPrompt()}>
                    <ClipboardCopy className="size-4" aria-hidden />
                    คัดลอก Prompt
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* รายชื่อเพจพรรค */}
        <section className="space-y-3">
          <h2 className="font-semibold">เพจพรรคทั้งหมด ({parties.length})</h2>
          {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลด…</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            {parties.map((p) => (
              <Link
                key={p.id}
                to="/pages/ect/$slug"
                params={{ slug: p.slug }}
                className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] card-motion"
              >
                {p.campaign_images[0] && (
                  <img
                    src={p.campaign_images[0]}
                    alt={`รูปหาเสียงพรรค ${p.name}`}
                    loading="lazy"
                    className="aspect-video w-full object-cover"
                  />
                )}
                <div className="space-y-1 p-4">
                  <h3 className="text-lg font-bold">{p.name}</h3>
                  {p.slogan && <p className="text-sm text-muted-foreground">{p.slogan}</p>}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {p.candidates.slice(0, 3).map((c, i) => (
                      <span key={i} className={`rounded-full px-2.5 py-0.5 text-xs ${ECT_BALLOT_COLOR[c.contest]?.chip ?? "bg-accent text-accent-foreground"}`}>
                        {ECT_CONTEST_LABEL[c.contest]} · {c.name}
                      </span>
                    ))}
                    {p.candidates.length > 3 && (
                      <span className="text-xs text-muted-foreground">+{p.candidates.length - 3}</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {!isLoading && parties.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
              <Sprout className="size-6" aria-hidden />
              ยังไม่มีข้อมูลเพจพรรค
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
