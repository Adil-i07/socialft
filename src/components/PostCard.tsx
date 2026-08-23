import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RichHtml } from "@/components/RichHtml";
import { MediaView } from "@/components/MediaView";
import { PostMenu } from "@/components/PostMenu";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { fetchComments, type PostRow } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

export function PostCard({ post }: { post: PostRow }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [openComments, setOpenComments] = useState(false);
  const [draft, setDraft] = useState("");

  const liked = !!profile && post.likes.some((l) => l.user_id === profile.id);

  const toggleLike = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("กรุณาเข้าสู่ระบบก่อนกดถูกใจ");
      if (liked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", profile.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from("likes")
          .insert({ post_id: post.id, user_id: profile.id });
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["posts"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", post.id],
    queryFn: () => fetchComments(post.id),
    enabled: openComments,
  });

  const addComment = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("กรุณาเข้าสู่ระบบก่อนแสดงความคิดเห็น");
      const content = draft.trim();
      if (!content) throw new Error("พิมพ์ข้อความก่อนส่ง");
      if (content.length > 1000) throw new Error("ความคิดเห็นยาวเกิน 1000 ตัวอักษร");
      const { error } = await supabase
        .from("comments")
        .insert({ post_id: post.id, author_id: profile.id, content });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setDraft("");
      void qc.invalidateQueries({ queryKey: ["comments", post.id] });
      void qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <article className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
      <header className="flex flex-wrap items-center gap-2">
        <UserAvatar value={post.author?.avatar_url} />
        <div className="min-w-0">
          <div className="font-semibold">
            {post.author?.username ? (
              <Link
                to="/profile/$username"
                params={{ username: post.author.username }}
                className="hover:underline"
              >
                {post.author.username}
              </Link>
            ) : (
              "ผู้ใช้"
            )}
          </div>
          <div className="text-xs text-muted-foreground">
            🕒 {new Date(post.created_at).toLocaleString("th-TH")}
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {post.group && (
            <span className="rounded-full bg-primary/60 px-3 py-1 text-xs font-semibold text-primary-foreground">
              👥 กลุ่ม · {post.group.name}
            </span>
          )}
          {post.page && (
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              📣 เพจ · {post.page.name}
            </span>
          )}
          {post.kind === "encyclopedia" && (
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
              📚 สารานุกรมเสรี
            </span>
          )}
          {profile && <PostMenu post={post} />}
        </div>
      </header>

      {post.title && (
        <h3 className="mt-3 text-xl font-bold">
          {post.kind === "encyclopedia" && post.slug ? (
            <Link
              to="/encyclopedia/$slug"
              params={{ slug: post.slug }}
              className="hover:underline"
            >
              {post.title}
            </Link>
          ) : (
            post.title
          )}
        </h3>
      )}

      <div className="mt-2">
        <RichHtml html={post.content_html} />
      </div>

      <MediaView value={post.media_url} type={post.media_type} />

      {post.embed_html && (
        <div className="mt-3">
          <RichHtml html={post.embed_html} />
        </div>
      )}

      <footer className="mt-4 flex items-center gap-2 border-t border-border pt-3">
        <Button
          variant={liked ? "default" : "secondary"}
          size="sm"
          onClick={() => toggleLike.mutate()}
        >
          <span key={liked ? "on" : "off"} className="animate-pop" aria-hidden>
            {liked ? "💚" : "🤍"}
          </span>{" "}
          {post.likes.length}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setOpenComments((v) => !v)}>
          💬 {post.comments.length}
        </Button>
        <Button
          className="ml-auto"
          variant="secondary"
          size="sm"
          onClick={() => {
            const url =
              post.kind === "encyclopedia" && post.slug
                ? `${window.location.origin}/encyclopedia/${post.slug}`
                : `${window.location.origin}/post/${post.id}`;
            void navigator.clipboard
              .writeText(url)
              .then(() => toast.success("คัดลอกลิงก์โพสต์แล้ว 🔗"))
              .catch(() => toast.error("คัดลอกลิงก์ไม่สำเร็จ"));
          }}
        >
          🔗 แชร์
        </Button>
        <Link to="/post/$id" params={{ id: post.id }}>
          <Button variant="secondary" size="sm">
            🔎 เปิดลิงก์
          </Button>
        </Link>
        {post.kind === "encyclopedia" && post.slug && (
          <Link to="/encyclopedia/$slug" params={{ slug: post.slug }}>
            <Button variant="secondary" size="sm">
              📖 อ่านบทความ
            </Button>
          </Link>
        )}
      </footer>

      {openComments && (
        <div className="mt-3 space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="rounded-2xl bg-muted px-3 py-2 text-sm">
              <span className="font-semibold">🙂 {c.author?.username ?? "ผู้ใช้"}</span>{" "}
              <span className="text-xs text-muted-foreground">
                {new Date(c.created_at).toLocaleString("th-TH")}
              </span>
              <p className="mt-1 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-sm text-muted-foreground">ยังไม่มีความคิดเห็น 🌱</p>
          )}
          <div className="flex gap-2">
            <Input
              value={draft}
              maxLength={1000}
              placeholder="💬 เขียนความคิดเห็น..."
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addComment.mutate();
              }}
            />
            <Button size="sm" onClick={() => addComment.mutate()}>
              ส่ง 📨
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
