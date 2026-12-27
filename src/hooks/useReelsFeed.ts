import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";

import { fetchReelsPage, REELS_PAGE_SIZE } from "@/lib/queries";

/** รีลทีละ 5 · ใช้แคชร่วมกันระหว่างหน้าหลักและหน้ารีล (invalidate ["reels"] รีเฟรชได้) */
export function useReelsFeed(enabled = true) {
  const q = useInfiniteQuery({
    queryKey: ["reels", "feed"],
    queryFn: ({ pageParam }) => fetchReelsPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.length === REELS_PAGE_SIZE ? last.at(-1)!.created_at : undefined),
    enabled,
  });
  const reels = useMemo(
    () => [...new Map((q.data?.pages.flat() ?? []).map((r) => [r.id, r])).values()],
    [q.data],
  );
  const loadMore = () => {
    if (q.hasNextPage && !q.isFetchingNextPage && !q.isFetchNextPageError) void q.fetchNextPage();
  };
  return { ...q, reels, loadMore };
}
