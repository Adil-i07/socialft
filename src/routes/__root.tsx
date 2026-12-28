import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import designSystemCss from "../design-system.css?url";
import { AuthProvider } from "@/hooks/useAuth";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { Toaster } from "@/components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { DefaultRouteError } from "@/components/RouteErrorState";
import { PageSkeleton } from "@/components/skeletons";
import { OutageScreen, isOutageActive } from "@/components/OutageScreen";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent(props: ErrorComponentProps) {
  const { error } = props;
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return <DefaultRouteError {...props} />;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Fā Taek Social — ชุมชนออนไลน์โทนเขียว-ครีม" },
      { name: "description", content: "Fā Taek Social ชุมชนออนไลน์สำหรับโพสต์ แชร์ และเก็บความรู้ลงสารานุกรม" },
      { name: "author", content: "Fā Taek Social" },
      { property: "og:title", content: "Fā Taek Social" },
      { property: "og:description", content: "ชุมชนออนไลน์โทนเขียว-ครีม พร้อมสารานุกรมเสรี" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: designSystemCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
  pendingComponent: PageSkeleton,
});

function RootShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Remove Lovable badge element if it exists
    const lovableBadge = document.getElementById("lovable-badge");
    if (lovableBadge) {
      lovableBadge.remove();
    }
  }, []);

  return (
    <html lang="th">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  if (isOutageActive()) return <OutageScreen />;


  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <NotificationPrompt />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
