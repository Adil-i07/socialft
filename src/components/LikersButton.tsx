import { ListSkeleton } from "@/components/skeletons";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ThumbsUp } from "lucide-react";

import { UserAvatar } from "@/components/UserAvatar";
import { AdaptiveDialog } from "@/components/ui/adaptive-dialog";
import { supabase } from "@/integrations/supabase/client";

/** วงกลมไลก์ด้านขวา กดเพื่อดูรายชื่อคนที่ถูกใจโพสต์ */
export function LikersButton({ userIds }: { userIds: string[] }) {
  const [open, setOpen] = useState(false);
  const { data, isPending, isError } = useQuery({
    queryKey: ["likers", userIds],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", userIds);
      if (error) throw error;
      return data;
    },
  });

  return (
    <>
      <button
        type="button"
        className="ml-auto grid size-7 cursor-pointer place-items-center rounded-full bg-primary-deep text-white"
        aria-label="ดูคนที่ถูกใจโพสต์นี้"
        onClick={() => setOpen(true)}
      >
        <ThumbsUp className="size-4" fill="currentColor" aria-hidden />
      </button>
      <AdaptiveDialog open={open} onOpenChange={setOpen} title={`ถูกใจ ${userIds.length} คน`}>
        {isPending && <ListSkeleton count={4} />}
        {isError && <p className="text-sm text-destructive">โหลดรายชื่อไม่สำเร็จ ลองเปิดใหม่อีกครั้ง</p>}
        <ul className="max-h-[60vh] space-y-3 overflow-y-auto">
          {data?.map((user) => (
            <li key={user.id}>
              <Link
                to="/profile/$username"
                params={{ username: user.username }}
                className="flex items-center gap-3 hover:underline"
                onClick={() => setOpen(false)}
              >
                <UserAvatar value={user.avatar_url} />
                <span className="font-semibold">{user.display_name || user.username}</span>
              </Link>
            </li>
          ))}
        </ul>
      </AdaptiveDialog>
    </>
  );
}
