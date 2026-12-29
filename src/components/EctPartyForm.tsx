import { SkeletonImage } from "@/components/ui/skeleton";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Plus, Trash2, Vote } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ECT_BALLOT_COLOR, ECT_CONTESTS, ECT_CONTEST_LABEL, ECT_COUNTRY } from "@/lib/ect";
import {
  ECT_LIMITS,
  createEctParty,
  errorMessage,
  isUniqueViolation,
  normalizeSlug,
  updateEctParty,
  uploadCampaignImage,
  validateEctInput,
  type EctCandidate,
  type EctPartyInput,
  type EctPartyRow,
  type EctPolicy,
} from "@/lib/queries";

type Props = {
  userId: string;
  initial?: EctPartyRow;
  onSaved: (row: EctPartyRow) => void;
  onCancel?: () => void;
};

const selectClass =
  "h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function EctPartyForm({ userId, initial, onSaved, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [slogan, setSlogan] = useState(initial?.slogan ?? "");
  const [policies, setPolicies] = useState<EctPolicy[]>(
    initial?.platform?.length ? initial.platform : [{ title: "", detail: "" }],
  );
  const [candidates, setCandidates] = useState<EctCandidate[]>(
    initial?.candidates?.length ? initial.candidates : [{ name: "", contest: "governor" }],
  );
  const [images, setImages] = useState<string[]>(initial?.campaign_images ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onNameChange = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(normalizeSlug(v));
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = ECT_LIMITS.images - images.length;
    if (room <= 0) {
      toast.error(`แนบรูปได้สูงสุด ${ECT_LIMITS.images} รูป`);
      return;
    }
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, room)) {
        urls.push(await uploadCampaignImage(userId, f));
      }
      setImages((prev) => [...prev, ...urls]);
    } catch (e) {
      toast.error(errorMessage(e, "อัปโหลดรูปไม่สำเร็จ"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async () => {
    const input: EctPartyInput = {
      name,
      slug: normalizeSlug(slug || name),
      slogan,
      platform: policies,
      candidates,
      campaign_images: images,
    };
    const err = validateEctInput(input);
    if (err) {
      toast.error(err);
      return;
    }
    setSaving(true);
    try {
      const row = initial ? await updateEctParty(initial.id, input) : await createEctParty(userId, input);
      toast.success(initial ? "บันทึกเพจพรรคแล้ว" : "สร้างเพจพรรคแล้ว");
      onSaved(row);
    } catch (e) {
      toast.error(isUniqueViolation(e) ? "slug นี้ถูกใช้แล้ว กรุณาเปลี่ยน" : errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const setPolicy = (i: number, patch: Partial<EctPolicy>) =>
    setPolicies((list) => list.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  const setCandidate = (i: number, patch: Partial<EctCandidate>) =>
    setCandidates((list) => list.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  return (
    <div className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
      <h2 className="flex items-center gap-1.5 text-lg font-semibold">
        <Vote className="size-5" aria-hidden />
        {initial ? "แก้ไขเพจพรรค" : "สร้างเพจพรรค"} · เลือกตั้ง {ECT_COUNTRY}
      </h2>

      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          placeholder="ชื่อพรรค"
          value={name}
          maxLength={100}
          onChange={(e) => onNameChange(e.target.value)}
        />
        <Input
          placeholder="slug (ลิงก์ของเพจ)"
          value={slug}
          maxLength={60}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(normalizeSlug(e.target.value));
          }}
        />
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">
        ลิงก์เพจ: /pages/ect/{normalizeSlug(slug || name) || "slug-ของคุณ"}
      </p>

      <Input
        placeholder="สโลแกน / คำขวัญหาเสียง"
        value={slogan}
        maxLength={160}
        onChange={(e) => setSlogan(e.target.value)}
      />

      {/* ผู้สมัคร */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">ผู้สมัคร</h3>
        {candidates.map((c, i) => (
          <div key={i} className="flex gap-2">
            <select
              aria-label="ตำแหน่งที่สมัคร"
              className={selectClass}
              value={c.contest}
              onChange={(e) => setCandidate(i, { contest: e.target.value as EctCandidate["contest"] })}
            >
              {ECT_CONTESTS.map((k) => (
                <option key={k} value={k}>
                  สมัคร {ECT_CONTEST_LABEL[k]} (บัตร{ECT_BALLOT_COLOR[k].name})
                </option>
              ))}
            </select>
            <Input
              placeholder="ชื่อ-นามสกุลผู้สมัคร"
              value={c.name}
              maxLength={100}
              onChange={(e) => setCandidate(i, { name: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="ลบผู้สมัคร"
              disabled={candidates.length === 1}
              onClick={() => setCandidates((l) => l.filter((_, idx) => idx !== i))}
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </div>
        ))}
        {candidates.length < ECT_LIMITS.candidates && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setCandidates((l) => [...l, { name: "", contest: "governor" }])}
          >
            <Plus className="size-4" aria-hidden />
            เพิ่มผู้สมัคร
          </Button>
        )}
      </section>

      {/* นโยบาย */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">นโยบาย</h3>
        {policies.map((p, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-border p-3">
            <div className="flex gap-2">
              <Input
                placeholder={`นโยบายข้อที่ ${i + 1}`}
                value={p.title}
                maxLength={120}
                onChange={(e) => setPolicy(i, { title: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="ลบนโยบาย"
                disabled={policies.length === 1}
                onClick={() => setPolicies((l) => l.filter((_, idx) => idx !== i))}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
            <Textarea
              placeholder="รายละเอียดนโยบาย"
              value={p.detail}
              maxLength={1000}
              onChange={(e) => setPolicy(i, { detail: e.target.value })}
            />
          </div>
        ))}
        {policies.length < ECT_LIMITS.policies && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setPolicies((l) => [...l, { title: "", detail: "" }])}
          >
            <Plus className="size-4" aria-hidden />
            เพิ่มนโยบาย
          </Button>
        )}
      </section>

      {/* รูปหาเสียง */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">
          รูปหาเสียง ({images.length}/{ECT_LIMITS.images})
        </h3>
        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {images.map((url) => (
              <div key={url} className="relative overflow-hidden rounded-2xl border border-border">
                <SkeletonImage src={url} alt="รูปหาเสียง" loading="lazy" className="aspect-square w-full object-cover" />
                <button
                  type="button"
                  aria-label="ลบรูป"
                  className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow"
                  onClick={() => setImages((l) => l.filter((u) => u !== url))}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => void onFiles(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={uploading || images.length >= ECT_LIMITS.images}
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus className="size-4" aria-hidden />
          {uploading ? "กำลังอัปโหลด…" : "แนบรูปหาเสียง"}
        </Button>
        <p className="text-xs text-muted-foreground">ไฟล์รูปไม่เกิน 5 MB ต่อรูป</p>
      </section>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            ยกเลิก
          </Button>
        )}
        <Button type="button" disabled={saving || uploading} onClick={() => void submit()}>
          {saving ? "กำลังบันทึก…" : initial ? "บันทึก" : "สร้างเพจพรรค"}
        </Button>
      </div>
    </div>
  );
}
