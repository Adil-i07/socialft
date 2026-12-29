import { SkeletonImage } from "@/components/ui/skeleton";
import { CardGridSkeleton } from "@/components/skeletons";
import { useState } from "react";
import { Link, createFileRoute, redirect } from "@tanstack/react-router";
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
  ECT_GOVERNOR_RUNOFF_CANDIDATES,
  getEctPhase,
  buildEctVotingPrompt,
  type EctContest,
} from "@/lib/ect";
import { fetchEctParties } from "@/lib/queries";

export const Route = createFileRoute("/pages/ect/")({
  // ปิดหน้าเลือกตั้ง: การเลือกตั้งจบแล้ว จึงส่งกลับหน้าเพจ
  // (ลบบรรทัด beforeLoad นี้ถ้าต้องการเปิดหน้ากลับมา โค้ดหน้าเดิมยังอยู่ครบ)
  beforeLoad: () => {
    throw redirect({ to: "/pages" });
  },
  head: () => ({
    meta: [
      { title: "เลือกตั้งทั่วไป ประเทศฝาแตก — Fā Taek Social" },
      {
        name: "description",
        content: "ประกาศจัดการเลือกตั้งผู้ว่าฯ ใหม่ของประเทศฝาแตก พร้อมสรุปผลคะแนนเบื้องต้นของ สก. สส. และนายกรัฐมนตรี",
      },
      { property: "og:title", content: "เลือกตั้งทั่วไป ประเทศฝาแตก — Fā Taek Social" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: EctPage,
});

function EctPage() {
  const [promptOpen, setPromptOpen] = useState(false);
  const selectedContest: EctContest = "governor";
  const { data: parties = [], isLoading } = useQuery({ queryKey: ["ect-parties"], queryFn: fetchEctParties });
  const promptText = selectedContest ? buildEctVotingPrompt(selectedContest, parties) : "";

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

        {/* ประกาศผลและการเลือกตั้งใหม่ */}
        <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <CalendarDays className="size-5" aria-hidden />
              ประกาศคณะกรรมการการเลือกตั้ง{ECT_COUNTRY}
            </h2>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              เลือกตั้งผู้ว่าฯ ใหม่
            </span>
          </div>

          <div className="space-y-4 text-sm leading-relaxed">
            <div>
              <p className="font-semibold">เรื่อง การจัดการเลือกตั้งผู้ว่าฯ</p>
              <p className="mt-2">
                ตามที่มีการลงคะแนนเลือกตั้งผู้ว่าฯ และผลคะแนนปรากฏว่าผู้สมัครหมายเลข 2 และหมายเลข 3 ได้คะแนนเท่ากัน จำนวน 2 คะแนน
                จึงยังไม่สามารถสรุปผู้ชนะการเลือกตั้งได้
              </p>
              <p className="mt-2">คณะกรรมการการเลือกตั้งจึงประกาศให้มีการเลือกตั้งผู้ว่าฯ ใหม่ โดยจะเปิดให้ลงคะแนนเฉพาะผู้สมัคร 2 ราย ดังนี้</p>
              <ol className="mt-2 list-inside list-decimal space-y-1 font-medium">
                {ECT_GOVERNOR_RUNOFF_CANDIDATES.map((name) => <li key={name}>{name}</li>)}
              </ol>
            </div>
            <div>
              <p className="font-semibold">ผลคะแนนประเภทอื่น (เบื้องต้น)</p>
              <ul className="mt-2 list-inside list-disc space-y-1">
                <li>สก. ออส เข้าปู ได้ 4 คะแนน</li>
                <li>สส. เจ๋ง แสงเงินอร่าม ได้ 3 คะแนน</li>
                <li>นายกรัฐมนตรี สปาเรวาคา อาโวคาดี้ ได้ 4 คะแนน</li>
              </ul>
            </div>
            <p className="border-l-2 border-primary pl-3 text-muted-foreground">
              ทั้งนี้ ผลคะแนนดังกล่าวเป็นผลการนับคะแนน ณ เวลาที่ประกาศ และยังไม่ถือเป็นผลการเลือกตั้งอย่างเป็นทางการขั้นสุดท้าย
            </p>
            <p>จึงประกาศให้ทราบโดยทั่วกัน<br />คณะกรรมการการเลือกตั้ง{ECT_COUNTRY}</p>
          </div>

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
          <Button className="gap-1.5" onClick={() => setPromptOpen(true)}>
            <ClipboardCopy className="size-4" aria-hidden />
            Prompt ผู้ว่าฯ
          </Button>
        </div>

        <Dialog
          open={promptOpen}
          onOpenChange={setPromptOpen}
        >
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Prompt · {ECT_CONTEST_LABEL[selectedContest]}</DialogTitle>
              <DialogDescription>ตัวเลือกลงคะแนนใหม่มีผู้สมัคร 2 รายและงดออกเสียง</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                {ECT_GOVERNOR_RUNOFF_CANDIDATES.map((name, index) => (
                  <p key={name} className="rounded-xl border border-border p-3 font-medium">{index + 1}. {name}</p>
                ))}
                <p className="rounded-xl border border-border p-3 font-medium">3. งดออกเสียง</p>
              </div>
              <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs leading-relaxed">{promptText}</pre>
              <div className="flex justify-end">
                <Button onClick={() => void copyPrompt()}>
                  <ClipboardCopy className="size-4" aria-hidden />
                  คัดลอก Prompt
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* รายชื่อเพจพรรค */}
        <section className="space-y-3">
          <h2 className="font-semibold">เพจพรรคทั้งหมด ({parties.length})</h2>
          {isLoading && <CardGridSkeleton />}
          <div className="grid gap-4 sm:grid-cols-2">
            {parties.map((p) => (
              <Link
                key={p.id}
                to="/pages/ect/$slug"
                params={{ slug: p.slug }}
                className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] card-motion"
              >
                {p.campaign_images[0] && (
                  <SkeletonImage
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
