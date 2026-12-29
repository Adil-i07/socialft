import { Skeleton, SkeletonImage } from "@/components/ui/skeleton";
import { useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Pencil, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ImageUploadField";
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { supabase } from "@/integrations/supabase/client";

type Table = "pages" | "groups";

/** แสดงรูปปก + โลโก้ของเพจ/กลุ่ม และให้เจ้าของอัปโหลดรูปได้ */
export function CommunityMedia({
  table,
  id,
  avatarUrl,
  coverUrl,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  emoji: _emoji,
  isOwner,
  userId,
  onSaved,
}: {
  table: Table;
  id: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  emoji?: string;
  isOwner: boolean;
  userId?: string | undefined;
  onSaved: () => void;
}) {
  const cover = useMediaUrl(coverUrl);
  const avatar = useMediaUrl(avatarUrl);
  const [editing, setEditing] = useState(false);

  const save = async (patch: { avatar_url?: string | null; cover_url?: string | null }) => {
    const { error } = await supabase.from(table).update(patch).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("บันทึกรูปแล้ว");
    onSaved();
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <div className="h-28 w-full overflow-hidden rounded-2xl border border-border bg-secondary">
          {cover ? (
            <SkeletonImage src={cover} alt="" className="h-full w-full object-cover" />
          ) : cover === undefined ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground" aria-hidden>
              <ImageIcon className="size-8" />
            </div>
          )}
        </div>
        <div className="absolute -bottom-5 left-4 flex size-14 items-center justify-center overflow-hidden rounded-full border-2 border-card bg-card shadow">
          {avatar ? (
            <SkeletonImage src={avatar} alt="" className="h-full w-full object-cover" />
          ) : avatar === undefined ? (
            <Skeleton className="h-full w-full rounded-full" />
          ) : (
            <ImageIcon className="size-6 text-muted-foreground" aria-hidden />
          )}
        </div>
      </div>
      <div className="h-4" />

      {isOwner && userId && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)}>
            {editing ? <X className="size-4" /> : <Pencil className="size-4" />}
            {editing ? "ปิดการแก้ไขรูป" : "เปลี่ยนรูปปก/โลโก้"}
          </Button>
          {editing && (
            <div className="mt-2 space-y-3 rounded-2xl border border-border p-3">
              <ImageUploadField
                label="รูปปก"
                value={coverUrl}
                userId={userId}
                preview="cover"
                onChange={(path) => void save({ cover_url: path })}
              />
              <ImageUploadField
                label="โลโก้"
                value={avatarUrl}
                userId={userId}
                preview="avatar"
                onChange={(path) => void save({ avatar_url: path })}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
