import { Globe, Link2, MapPin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type ProfileFields = { username: string; location: string; website: string; links: { label: string; url: string }[] };

/** ช่องแก้ชื่อผู้ใช้ สถานที่ เว็บไซต์ และลิงก์ ในโหมดแก้ไขโปรไฟล์ */
export function ProfileFieldsEditor({ value: v, onChange }: { value: ProfileFields; onChange: (v: ProfileFields) => void }) {
  const set = (p: Partial<ProfileFields>) => onChange({ ...v, ...p });
  const setLink = (i: number, p: Partial<ProfileFields["links"][number]>) =>
    set({ links: v.links.map((l, j) => (j === i ? { ...l, ...p } : l)) });
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2"><span aria-hidden className="w-4 text-center text-muted-foreground">@</span>
        <Input aria-label="ชื่อผู้ใช้" value={v.username} maxLength={32} onChange={(e) => set({ username: e.target.value })} /></label>
      <label className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" aria-hidden />
        <Input aria-label="สถานที่" placeholder="สถานที่" value={v.location} maxLength={80} onChange={(e) => set({ location: e.target.value })} /></label>
      <label className="flex items-center gap-2"><Globe className="size-4 text-muted-foreground" aria-hidden />
        <Input aria-label="เว็บไซต์" placeholder="https://..." value={v.website} maxLength={200} onChange={(e) => set({ website: e.target.value })} /></label>
      {v.links.map((l, i) => (
        <div key={i} className="flex items-center gap-2">
          <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row">
            <Input className="sm:w-32" aria-label="ชื่อลิงก์" placeholder="ชื่อลิงก์" value={l.label} maxLength={40} onChange={(e) => setLink(i, { label: e.target.value })} />
            <Input aria-label="ที่อยู่ลิงก์" placeholder="https://..." value={l.url} maxLength={200} onChange={(e) => setLink(i, { url: e.target.value })} />
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="ลบลิงก์" onClick={() => set({ links: v.links.filter((_, j) => j !== i) })}>
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      ))}
      {v.links.length < 8 && (
        <Button type="button" variant="secondary" size="sm" className="gap-1.5 rounded-full" onClick={() => set({ links: [...v.links, { label: "", url: "" }] })}>
          <Plus className="size-4" aria-hidden /> เพิ่มลิงก์
        </Button>
      )}
    </div>
  );
}
