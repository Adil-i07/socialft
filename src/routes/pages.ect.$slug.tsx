import { SkeletonImage } from "@/components/ui/skeleton";
import { CommunityPageSkeleton } from "@/components/skeletons";
import { useState } from "react";
import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Pencil, ScrollText, Sprout, Trash2, Users, Vote } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { EctPartyForm } from "@/components/EctPartyForm";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ECT_BALLOT_COLOR, ECT_CONTESTS, ECT_CONTEST_LABEL, ECT_COUNTRY } from "@/lib/ect";
import { deleteEctParty, errorMessage, fetchEctPartyBySlug } from "@/lib/queries";

export const Route = createFileRoute("/pages/ect/$slug")({
  // ปิดหน้าเลือกตั้ง: การเลือกตั้งจบแล้ว จึงส่งกลับหน้าเพจ
  // (ลบบรรทัด beforeLoad นี้ถ้าต้องการเปิดหน้ากลับมา โค้ดหน้าเดิมยังอยู่ครบ)
  beforeLoad: () => {
    throw redirect({ to: "/pages" });
  },
  head: () => ({
    meta: [
      { title: "เพจหาเสียงพรรค — Fā Taek Social" },
      { name: "description", content: "นโยบาย รูปหาเสียง และรายชื่อผู้สมัคร ระดับประเทศ ประเทศฝาแตก" },
    ],
  }),
  component: EctPartyPage,
});

function EctPartyPage() {
  const { slug } = Route.useParams();
  const { profile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);

  const { data: party, isLoading } = useQuery({
    queryKey: ["ect-party", slug],
    queryFn: () => fetchEctPartyBySlug(slug),
  });
  const isOwner = !!profile && !!party && profile.id === party.owner_id;

  const remove = async () => {
    if (!party) return;
    if (!window.confirm(`ลบเพจพรรค “${party.name}” ถาวร?`)) return;
    try {
      await deleteEctParty(party.id);
      toast.success("ลบเพจพรรคแล้ว");
      void qc.invalidateQueries({ queryKey: ["ect-parties"] });
      void navigate({ to: "/pages/ect" });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <CommunityPageSkeleton />
      </AppShell>
    );
  }

  if (!party) {
    return (
      <AppShell>
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <Sprout className="size-6" aria-hidden />
          ไม่พบเพจพรรค “{slug}”
          <Button asChild variant="outline" size="sm">
            <Link to="/pages/ect">กลับไปหน้าเลือกตั้ง</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const [hero, ...gallery] = party.campaign_images;

  if (editing && profile) {
    return (
      <AppShell>
        <EctPartyForm
          userId={profile.id}
          initial={party}
          onCancel={() => setEditing(false)}
          onSaved={(row) => {
            setEditing(false);
            void qc.invalidateQueries({ queryKey: ["ect-parties"] });
            void qc.invalidateQueries({ queryKey: ["ect-party"] });
            if (row.slug !== slug) {
              void navigate({ to: "/pages/ect/$slug", params: { slug: row.slug }, replace: true });
            }
          }}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-5">
        <Link to="/pages/ect" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          เลือกตั้ง {ECT_COUNTRY}
        </Link>

        <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
          {hero && (
            <SkeletonImage
              src={hero}
              alt={`รูปหาเสียงพรรค ${party.name}`}
              className="aspect-video w-full object-cover"
            />
          )}
          <div className="space-y-2 p-5">
            <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
              <Vote className="size-7" aria-hidden />
              {party.name}
            </h1>
            {party.slogan && <p className="text-lg font-medium">{party.slogan}</p>}
            <p className="text-xs text-muted-foreground">
              ลงสมัครเลือกตั้ง {ECT_COUNTRY} · /pages/ect/{party.slug}
            </p>
            {isOwner && (
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" aria-hidden />
                  แก้ไข
                </Button>
                <Button variant="ghost" size="sm" className="gap-1.5 text-destructive" onClick={() => void remove()}>
                  <Trash2 className="size-4" aria-hidden />
                  ลบเพจ
                </Button>
              </div>
            )}
          </div>
        </header>

        {/* ผู้สมัคร */}
        <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <Users className="size-5" aria-hidden />
            ผู้สมัครของพรรค
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {ECT_CONTESTS.map((contest) => {
              const list = party.candidates.filter((c) => c.contest === contest);
              return (
                <div key={contest} className={`rounded-2xl border-2 p-3 ${ECT_BALLOT_COLOR[contest].border}`}>
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`inline-block size-3 rounded-full ${ECT_BALLOT_COLOR[contest].dot}`} aria-hidden />
                    สมัคร {ECT_CONTEST_LABEL[contest]}
                    <span className="text-xs font-normal text-muted-foreground">บัตร{ECT_BALLOT_COLOR[contest].name}</span>
                  </p>
                  {list.length ? (
                    <ul className="mt-1 list-inside list-disc text-sm">
                      {list.map((c, i) => (
                        <li key={i}>{c.name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">—</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* นโยบาย */}
        <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <ScrollText className="size-5" aria-hidden />
            นโยบาย
          </h2>
          {party.platform.length ? (
            <ol className="space-y-3">
              {party.platform.map((p, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{p.title}</p>
                    {p.detail && <p className="whitespace-pre-line text-sm text-muted-foreground">{p.detail}</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">ยังไม่ได้ระบุนโยบาย</p>
          )}
        </section>

        {/* แกลเลอรีรูปหาเสียง */}
        {gallery.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-semibold">รูปหาเสียง</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {gallery.map((url) => (
                <SkeletonImage
                  key={url}
                  src={url}
                  alt={`รูปหาเสียงพรรค ${party.name}`}
                  loading="lazy"
                  className="aspect-square w-full rounded-2xl border border-border object-cover"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
