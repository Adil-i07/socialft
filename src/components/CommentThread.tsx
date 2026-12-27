import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { CornerDownRight, Send, Trash2 } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { GifImage, GifPicker, splitGif } from "@/components/CommentGif";
import { RichHtml } from "@/components/RichHtml";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { fetchComments, type CommentRow } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTimeFT } from "@/lib/ft-date";
import { renderMarkup } from "@/lib/ftmark";

type Props = {
  postId: string;
  /** เรียกหลังจากเพิ่ม/ลบความคิดเห็นสำเร็จ (เช่นเพื่อรีเฟรชจำนวนคอมเมนต์) */
  onChanged?: () => void;
  enabled?: boolean;
  className?: string;
};

export function CommentThread({ postId, onChanged, enabled = true, className }: Props) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  const [gif, setGif] = useState<string | null>(null);
  const [replyGif, setReplyGif] = useState<string | null>(null);
  const withGif = (text: string, g: string | null) => [text.trim(), g && `[gif:${g}]`].filter(Boolean).join("\n");

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", postId],
    queryFn: () => fetchComments(postId),
    enabled,
  });

  const { roots, childrenOf } = useMemo(() => {
    const childrenOf = new Map<string, CommentRow[]>();
    const roots: CommentRow[] = [];
    const ids = new Set(comments.map((c) => c.id));
    for (const c of comments) {
      if (c.parent_id && ids.has(c.parent_id)) {
        const list = childrenOf.get(c.parent_id) ?? [];
        list.push(c);
        childrenOf.set(c.parent_id, list);
      } else {
        roots.push(c);
      }
    }
    return { roots, childrenOf };
  }, [comments]);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["comments", postId] });
    onChanged?.();
  };

  const add = useMutation({
    mutationFn: async ({ content, parentId }: { content: string; parentId: string | null }) => {
      if (!profile) throw new Error("กรุณาเข้าสู่ระบบก่อนแสดงความคิดเห็น");
      const text = content.trim();
      if (!text) throw new Error("พิมพ์ข้อความก่อนส่ง");
      if (text.length > 1000) throw new Error("ความคิดเห็นยาวเกิน 1000 ตัวอักษร");
      const { error } = await supabase.from("comments").insert({
        post_id: postId,
        author_id: profile.id,
        content: text,
        parent_id: parentId,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_d, vars) => {
      if (vars.parentId) {
        setReplyDraft("");
        setReplyGif(null);
        setReplyTo(null);
      } else {
        setDraft("");
        setGif(null);
      }
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("ลบความคิดเห็นแล้ว");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const renderItem = (c: CommentRow, depth: number): ReactNode => (
    <div key={c.id} className={depth > 0 ? "ml-6 border-l-2 border-border pl-3" : ""}>
      <div className="rounded-2xl bg-muted px-3 py-2 text-sm animate-fade-in">
        <div className="flex items-center gap-2">
          <UserAvatar value={c.author?.avatar_url} size={24} />
          <span className="inline-flex items-center gap-1 font-semibold">
            {c.author?.username ?? "ผู้ใช้"}
            <VerifiedBadge username={c.author?.username} />
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDateTimeFT(c.created_at)}
          </span>
        </div>
        {splitGif(c.content).text && (
          <RichHtml className="mt-1 break-words [&_p]:!my-0" html={renderMarkup(splitGif(c.content).text, "ft")} />
        )}
        {splitGif(c.content).gif && <GifImage value={splitGif(c.content).gif!} />}
        <div className="mt-1 flex items-center gap-3 text-xs">
          <button
            type="button"
            className="press flex items-center gap-1 font-semibold text-primary-deep hover:underline"
            onClick={() => {
              setReplyTo(replyTo?.id === c.id ? null : c);
              setReplyDraft("");
              setReplyGif(null);
            }}
          >
            <CornerDownRight className="size-3.5" /> ตอบกลับ
          </button>
          {profile?.id === c.author_id && (
            <button
              type="button"
              className="press flex items-center gap-1 text-muted-foreground hover:underline"
              onClick={() => remove.mutate(c.id)}
            >
              <Trash2 className="size-3.5" /> ลบ
            </button>
          )}
        </div>
      </div>

      {replyTo?.id === c.id && (
        <div className="mt-2 ml-6 flex gap-2 animate-fade-in">
          <Input
            autoFocus
            value={replyDraft}
            maxLength={1000}
            placeholder={`ตอบกลับ ${c.author?.username ?? "ผู้ใช้"}...`}
            onChange={(e) => setReplyDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter")
                add.mutate({ content: withGif(replyDraft, replyGif), parentId: c.parent_id ?? c.id });
            }}
          />
          <GifPicker userId={profile?.id} value={replyGif} onChange={setReplyGif} />
          <Button
            size="sm"
            onClick={() => add.mutate({ content: withGif(replyDraft, replyGif), parentId: c.parent_id ?? c.id })}
          >
            <Send className="size-4" /> ส่ง
          </Button>
        </div>
      )}

      {replyTo?.id === c.id && replyGif && <div className="ml-6"><GifImage value={replyGif} /></div>}

      <div className="mt-2 space-y-2">
        {(childrenOf.get(c.id) ?? []).map((child) => renderItem(child, depth + 1))}
      </div>
    </div>
  );

  return (
    <div className={className}>
      <div className="space-y-2">
        {roots.length === 0 && (
          <p className="text-sm text-muted-foreground">ยังไม่มีความคิดเห็น</p>
        )}
        {roots.map((c) => renderItem(c, 0))}
      </div>

      {gif && <GifImage value={gif} />}
      <div className="mt-3 flex gap-2">
        <Input
          value={draft}
          maxLength={1000}
          placeholder="เขียนความคิดเห็น..."
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add.mutate({ content: withGif(draft, gif), parentId: null });
          }}
        />
        <GifPicker userId={profile?.id} value={gif} onChange={setGif} />
        <Button size="sm" onClick={() => add.mutate({ content: withGif(draft, gif), parentId: null })}>
          <Send className="size-4" /> ส่ง
        </Button>
      </div>
    </div>
  );
}
