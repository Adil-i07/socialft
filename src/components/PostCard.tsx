import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { CommentThread } from "@/components/CommentThread";
import { RichHtml } from "@/components/RichHtml";
import { ImageZoom } from "@/components/ImageZoom";
import { MediaExtra } from "@/components/MediaExtra";
import { MediaView } from "@/components/MediaView";
import { PostMenu } from "@/components/PostMenu";
import { ExpandableHtml } from "@/components/ExpandableHtml";
import { PostHeader } from "@/components/PostHeader";
import { useAuth } from "@/hooks/useAuth";
import { type PostRow } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Forward, MessageCircle, ThumbsUp } from "lucide-react";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const action = "flex cursor-pointer items-center gap-2 hover:text-foreground";

export function PostCard({
  post,
  defaultOpenComments = false,
}: {
  defaultOpenComments?: boolean;
  post: PostRow;
}) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [openComments, setOpenComments] = useState(defaultOpenComments);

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

  const share = () => {
    const url =
      post.kind === "encyclopedia" && post.slug
        ? `${window.location.origin}/encyclopedia/${post.slug}`
        : `${window.location.origin}/post/${post.id}`;
    void navigator.clipboard
      .writeText(url)
      .then(() => toast.success("คัดลอกลิงก์โพสต์แล้ว"))
      .catch(() => toast.error("คัดลอกลิงก์ไม่สำเร็จ"));
  };

  return (
    <article className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
      <header className="flex items-center gap-2">
        <PostHeader post={post} />

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {post.kind === "encyclopedia" && (
            <span className="rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
              <BookOpen className="mr-1 inline size-3" /> สารานุกรมเสรี
            </span>
          )}
          {profile && <PostMenu post={post} />}
        </div>
      </header>

      {post.title && (
        <h3 className="mt-3 text-xl font-bold">
          {post.kind === "encyclopedia" && post.slug ? (
            <Link to="/encyclopedia/$slug" params={{ slug: post.slug }} className="hover:underline">
              {post.title}
            </Link>
          ) : (
            post.title
          )}
        </h3>
      )}

      <ImageZoom disabled={post.kind === "reel"}>
        <div className="mt-2">
          <ExpandableHtml key={post.content_html} html={post.content_html} />
        </div>

        <MediaView value={post.media_url} type={post.media_type} />
        <MediaExtra post={post} />

        {post.embed_html && (
          <div className="mt-3">
            <RichHtml html={post.embed_html} />
          </div>
        )}
      </ImageZoom>

      <footer className="mt-4 flex items-center gap-6 border-t border-border pt-3 text-sm font-semibold text-muted-foreground">
        <button
          type="button"
          className={`${action} ${liked ? "text-blue-600 dark:text-blue-400" : ""}`}
          aria-pressed={liked}
          onClick={() => toggleLike.mutate()}
        >
          <ThumbsUp
            key={liked ? "on" : "off"}
            className="size-5 animate-pop"
            fill={liked ? "currentColor" : "none"}
            aria-hidden
          />
          <span className="sr-only">ถูกใจ</span>
          {compact.format(post.likes.length)}
        </button>
        <button
          type="button"
          className={action}
          aria-expanded={openComments}
          onClick={() => setOpenComments((v) => !v)}
        >
          <MessageCircle className="size-5 -scale-x-100" aria-hidden />
          <span className="sr-only">ความคิดเห็น</span>
          {compact.format(post.comments.length)}
        </button>
        <button type="button" className={action} onClick={share}>
          <Forward className="size-5" aria-hidden />
          <span className="sr-only">แชร์</span>
        </button>
        {post.likes.length > 0 && (
          <span
            className="ml-auto grid size-5 place-items-center rounded-full bg-blue-600 text-white"
            aria-hidden
          >
            <ThumbsUp className="size-3" fill="currentColor" />
          </span>
        )}
      </footer>

      {openComments && (
        <CommentThread
          className="mt-3"
          postId={post.id}
          onChanged={() => void qc.invalidateQueries({ queryKey: ["posts"] })}
        />
      )}
    </article>
  );
}
