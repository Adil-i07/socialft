import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Save, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { deleteCommunity, updateCommunity } from "@/lib/queries";

/** แก้ไข/ลบ กลุ่มหรือเพจ (เฉพาะเจ้าของ) */
export function CommunityEditor({
  table,
  id,
  name,
  description,
  category,
  onSaved,
}: {
  table: "groups" | "pages";
  id: string;
  name: string;
  description: string | null;
  category?: string | null;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(name);
  const [d, setD] = useState(description ?? "");
  const [c, setC] = useState(category ?? "");
  const [busy, setBusy] = useState(false);

  const label = table === "groups" ? "กลุ่ม" : "เพจ";

  const save = async () => {
    if (n.trim().length < 2) {
      toast.error(`ตั้งชื่อ${label}อย่างน้อย 2 ตัวอักษร`);
      return;
    }
    setBusy(true);
    try {
      await updateCommunity(table, id, {
        name: n.trim().slice(0, 100),
        description: d.trim().slice(0, 500) || null,
        ...(table === "pages" ? { category: c.trim().slice(0, 60) || null } : {}),
      });
      toast.success("บันทึกแล้ว");
      setOpen(false);
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`ลบ${label} "${name}" ถาวรหรือไม่?`)) return;
    setBusy(true);
    try {
      await deleteCommunity(table, id);
      toast.success(`ลบ${label}แล้ว`);
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ลบไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? <X className="size-4" /> : <Pencil className="size-4" />}
          {open ? "ปิดการแก้ไข" : "แก้ไข"}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void remove()}>
          <Trash2 className="size-4" /> ลบ
        </Button>
      </div>

      {open && (
        <div className="mt-2 space-y-2 rounded-2xl border border-border p-3">
          <Input value={n} maxLength={100} onChange={(e) => setN(e.target.value)} placeholder="ชื่อ" />
          {table === "pages" && (
            <Input
              value={c}
              maxLength={60}
              onChange={(e) => setC(e.target.value)}
              placeholder="หมวดหมู่"
            />
          )}
          <Textarea
            value={d}
            maxLength={500}
            onChange={(e) => setD(e.target.value)}
            placeholder="คำอธิบาย"
          />
          <div className="flex justify-end">
            <Button size="sm" disabled={busy} onClick={() => void save()}>
              <Save className="size-4" /> บันทึก
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
