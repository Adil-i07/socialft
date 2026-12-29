import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { PageSkeleton } from "@/components/skeletons";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // ทุก route ใช้ skeleton ระหว่างรอ (แสดงเมื่อรอนานเกิน 200ms กันจอกะพริบ)
    defaultPendingComponent: PageSkeleton,
    defaultPendingMs: 200,
  });

  return router;
};
