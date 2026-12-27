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
import { UserAvatar } from "@/components/UserAvatar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { type PostRow } from "@/lib/queries";
import { formatDateTimeFT } from "@/lib/ft-date";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Clock, Heart, Link2, MessageCircle, Megaphone, Search, Share2, Users } from "lucide-react";

export function PostCard({ post, defaultOpenComments = false }: {
  defaultOpenComments?: boolean; post: PostRow }) {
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

  return (
    <article className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
      <header className="flex flex-wrap items-center gap-2">
        <UserAvatar value={post.author?.avatar_url} status={post.author?.status} />
        <div className="min-w-0">
          <div className="font-semibold">
            {post.author?.username ? (
              <>
                <Link
                  to="/profile/$username"
                  params={{ username: post.author.username }}
                  className="hover:underline"
                >
                  {post.author.username}
                </Link>
                <VerifiedBadge username={post.author.username} className="ml-1 align-[-0.15em]" />
              </>
            ) : (
              "ผู้ใช้"
            )}
          </div>
          <div className="text-xs text-muted-foreground">
            <Clock className="mr-1 inline size-3" />
            <time dateTime={post.created_at}>{formatDateTimeFT(post.created_at)}</time>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {post.group && (
            <span className="rounded-md bg-primary/60 px-3 py-1 text-xs font-semibold text-primary-foreground">
              <Users className="mr-1 inline size-3" /> กลุ่ม · {post.group.name}
            </span>
          )}
          {post.page && (
            <span className="rounded-md bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <Megaphone className="mr-1 inline size-3" /> เพจ · {post.page.name}
            </span>
          )}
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

      <ImageZoom disabled={post.kind === "reel"}>
      <div className="mt-2">
        <RichHtml html={post.content_html} />
      </div>

      <MediaView value={post.media_url} type={post.media_type} />
      <MediaExtra post={post} />

      {post.embed_html && (
        <div className="mt-3">
          <RichHtml html={post.embed_html} />
        </div>
      )}
      </ImageZoom>

      <footer className="mt-4 flex items-center gap-2 border-t border-border pt-3">
        <Button
          variant={liked ? "default" : "secondary"}
          size="sm"
          onClick={() => toggleLike.mutate()}
        >
          <Heart key={liked ? "on" : "off"} className="size-4 animate-pop" fill={liked ? "currentColor" : "none"} aria-hidden />
          <span className="sr-only">ถูกใจ</span>
          {post.likes.length}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setOpenComments((v) => !v)}>
          <MessageCircle className="size-4" /><span className="sr-only">ความคิดเห็น</span>{post.comments.length}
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
              .then(() => toast.success("คัดลอกลิงก์โพสต์แล้ว"))
              .catch(() => toast.error("คัดลอกลิงก์ไม่สำเร็จ"));
          }}
        >
          <Share2 className="size-4" /><span className="sr-only">แชร์</span>
        </Button>
        <Link to="/post/$id" params={{ id: post.id }}>
          <Button variant="secondary" size="sm">
            <Search className="size-4" /><span className="sr-only">เปิดโพสต์</span>
          </Button>
        </Link>
        {post.kind === "encyclopedia" && post.slug && (
          <Link to="/encyclopedia/$slug" params={{ slug: post.slug }}>
            <Button variant="secondary" size="sm">
              <BookOpen className="size-4" /><span className="sr-only">อ่านบทความ</span>
            </Button>
          </Link>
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
