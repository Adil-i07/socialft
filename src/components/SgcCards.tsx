import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { MEDIA_BUCKET, uploadMedia } from "@/lib/media";
import { CATEGORIES, db, fetchCards, must, openCategories, type Card, type Category } from "@/lib/sgc";

const field = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

/** ฟอร์มลงรูปใหม่ หรือแก้ไขเมื่อส่ง card มา */
export function CardForm({ albumId, card, onDone }: { albumId: string; card?: Card; onDone?: () => void }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(card?.title ?? "");
  const [description, setDescription] = useState(card?.description ?? "");
  const [category, setCategory] = useState<Category>(card?.category ?? "newyear");
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!profile) return;
    if (!title.trim() || !description.trim()) return void toast.error("กรอกชื่อรูปและคำอธิบายก่อน");
    if (!card && !file) return void toast.error("เลือกรูปก่อน");
    if (file && !file.type.startsWith("image/")) return void toast.error("รองรับเฉพาะไฟล์ภาพ");
    setBusy(true);
    try {
      const image_path = file ? (await uploadMedia(file, profile.id)).path : card!.image_path;
      const row = { title: title.trim(), description: description.trim(), category, image_path };
      await must(card
        ? db.from("sgc_cards").update(row).eq("id", card.id).select("id")
        : db.from("sgc_cards").insert({ ...row, album_id: albumId, author_id: profile.id }).select("id"));
      if (card && file) await db.storage.from(MEDIA_BUCKET).remove([card.image_path]);
      await qc.invalidateQueries({ queryKey: ["sgc-cards"] });
      toast.success(card ? "บันทึกแล้ว" : "ลง ส.ค.ส. แล้ว");
      if (!card) {
        form.reset();
        setFile(null); setTitle(""); setDescription("");
      }
      onDone?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-2 rounded-2xl border border-border p-3">
      <label className="block text-sm font-semibold">
        {card ? "เปลี่ยนรูป (ไม่บังคับ)" : "รูป ส.ค.ส."}
        <input type="file" accept="image/*" className={field} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <Input aria-label="ชื่อรูป" placeholder="ชื่อรูป" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Textarea aria-label="คำอธิบาย" placeholder="คำอธิบาย" maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
      <select aria-label="หมวด ส.ค.ส." className={field} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
        {openCategories().map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
      </select>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{busy ? "กำลังบันทึก..." : card ? "บันทึก" : "ลง ส.ค.ส."}</Button>
        {card && <Button type="button" variant="ghost" onClick={onDone}>ยกเลิก</Button>}
      </div>
    </form>
  );
}

function CardItem({ card }: { card: Card }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const url = useMediaUrl(card.image_path);
  const [editing, setEditing] = useState(false);
  const mine = profile?.id === card.author_id;
  const canDelete = mine || profile?.id === card.album.owner_id || profile?.id === card.album.person_id;

  const remove = async () => {
    if (!window.confirm(`ลบ "${card.title}" ?`)) return;
    try {
      await must(db.from("sgc_cards").delete().eq("id", card.id).select("id"));
      if (mine) await db.storage.from(MEDIA_BUCKET).remove([card.image_path]);
      await qc.invalidateQueries({ queryKey: ["sgc-cards"] });
      toast.success("ลบแล้ว");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ลบไม่สำเร็จ");
    }
  };

  if (editing) return <CardForm albumId={card.album_id} card={card} onDone={() => setEditing(false)} />;
  return (
    <article className="overflow-hidden rounded-2xl border border-border">
      {url && (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={card.title} loading="lazy" className="max-h-96 w-full bg-secondary object-contain" />
        </a>
      )}
      <div className="space-y-1 p-3">
        <h3 className="font-bold">{card.title}</h3>
        <p className="whitespace-pre-wrap break-words text-sm">{card.description}</p>
        <p className="text-xs text-muted-foreground">
          หมวด{CATEGORIES[card.category]} จาก{" "}
          <Link to="/profile/$username" params={{ username: card.author.username }} className="underline">{card.author.username}</Link>
          {" "}ในอัลบั้ม {card.album.title}
        </p>
        {mine && <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>แก้ไข</Button>}
        {canDelete && <Button size="sm" variant="ghost" onClick={remove}>ลบ</Button>}
      </div>
    </article>
  );
}

export function CardGrid({ albumId, personId }: { albumId?: string; personId?: string }) {
  const [filter, setFilter] = useState<Category | "all">("all");
  const q = useQuery({ queryKey: ["sgc-cards", albumId, personId], queryFn: () => fetchCards(albumId ? { albumId } : personId ? { personId } : {}) });
  if (q.isLoading) return <p className="text-sm text-muted-foreground">กำลังโหลด...</p>;
  if (q.isError) return <Button variant="secondary" onClick={() => q.refetch()}>โหลดไม่สำเร็จ ลองอีกครั้ง</Button>;
  const cards = (q.data ?? []).filter((c) => filter === "all" || c.category === filter);
  return (
    <div className="space-y-3">
      <select aria-label="กรองตามหมวด" className={field} value={filter} onChange={(e) => setFilter(e.target.value as Category | "all")}>
        <option value="all">ทุกหมวด</option>
        {openCategories().map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
      </select>
      {!cards.length && <p className="text-sm text-muted-foreground">ยังไม่มี ส.ค.ส.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) => <CardItem key={c.id} card={c} />)}
      </div>
    </div>
  );
}
