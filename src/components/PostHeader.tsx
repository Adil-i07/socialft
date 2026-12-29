import { SkeletonImage } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone, Users } from "lucide-react";

import { UserAvatar } from "@/components/UserAvatar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/hooks/useAuth";
import { useMediaUrl } from "@/hooks/useMediaUrl";
import { fetchFollowStatus, followProfile, type PostRow } from "@/lib/queries";
import { formatDateTimeFT } from "@/lib/ft-date";
import { supabase } from "@/integrations/supabase/client";

/** ปุ่มข้อความสีเขียว: เข้าร่วม (โพสต์ในกลุ่ม) หรือ ติดตาม (โพสต์อื่น ติดตามคนโพสต์) */
function JoinOrFollow({ post }: { post: PostRow }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const groupId = post.group?.id;
  const me = profile?.id;
  const own = !groupId && me === post.author_id;

  const status = useQuery({
    queryKey: groupId ? ["group-member", me, groupId] : ["follow-status", me, post.author_id],
    enabled: !!me && !own,
    queryFn: async () => {
      if (!groupId) return !!(await fetchFollowStatus(me!, post.author_id));
      const { data, error } = await supabase
        .from("group_members")
        .select("id")
        .eq("group_id", groupId)
        .eq("user_id", me!)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const act = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("กรุณาเข้าสู่ระบบ");
      if (!groupId) return followProfile(me, post.author_id);
      const { error } = await supabase
        .from("group_members")
        .insert({ group_id: groupId, user_id: me });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(groupId ? "เข้าร่วมกลุ่มแล้ว" : "ติดตามแล้ว");
      for (const key of groupId
        ? ["group-member", "groups", "my-communities"]
        : ["follow-status", "follows"]) {
        void qc.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ซ่อนเมื่อเป็นโพสต์ตัวเอง เข้าร่วม/ติดตามอยู่แล้ว หรือยังตรวจสอบไม่เสร็จ
  if (own || (me && status.data !== false)) return null;

  return (
    <button
      type="button"
      disabled={act.isPending}
      onClick={() => act.mutate()}
      className="shrink-0 cursor-pointer text-sm font-bold text-green-600 hover:underline disabled:opacity-50 dark:text-green-400"
    >
      {groupId ? "เข้าร่วม" : "ติดตาม"}
    </button>
  );
}

export function PostHeader({ post }: { post: PostRow }) {
  const community = post.group ?? post.page;
  const image = useMediaUrl(community?.avatar_url);
  const Icon = post.group ? Users : Megaphone;
  const username = post.author?.username;

  const author = username ? (
    <>
      <Link to="/profile/$username" params={{ username }} className="hover:underline">
        {username}
      </Link>
      <VerifiedBadge username={username} className="ml-1 align-[-0.15em]" />
    </>
  ) : (
    "ผู้ใช้"
  );

  const time = (
    <Link to="/post/$id" params={{ id: post.id }} className="hover:underline">
      <time dateTime={post.created_at}>{formatDateTimeFT(post.created_at)}</time>
    </Link>
  );

  const communityName =
    community &&
    (post.group ? (
      <Link to="/groups" className="hover:underline">
        {community.name}
      </Link>
    ) : (
      <Link to="/pages/$slug" params={{ slug: community.slug }} className="hover:underline">
        {community.name}
      </Link>
    ));

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {community ? (
        // รูปเพจ/กลุ่มใหญ่ ซ้อนด้วยรูปคนโพสต์ที่มุมขวาล่าง
        <div className="relative mr-1 shrink-0">
          <span className="grid size-12 place-items-center overflow-hidden rounded-xl bg-secondary">
            {image ? (
              <SkeletonImage src={image} alt="" className="size-full object-cover" />
            ) : (
              <Icon className="size-6" aria-hidden />
            )}
          </span>
          <UserAvatar
            value={post.author?.avatar_url}
            size={28}
            className="absolute -bottom-1.5 -right-1.5 ring-2 ring-card"
          />
        </div>
      ) : (
        <UserAvatar value={post.author?.avatar_url} status={post.author?.status} />
      )}

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold">{communityName ?? author}</span>
          <JoinOrFollow post={post} />
        </div>
        <div className="text-xs text-muted-foreground">
          {community && <span className="font-medium">{author} · </span>}
          {time}
        </div>
      </div>
    </div>
  );
}
