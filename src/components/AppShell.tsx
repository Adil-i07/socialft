import { useState, useEffect, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { fetchNotifications, fetchPostById, fetchArticleBySlug } from "@/lib/queries";
import { resolveMediaUrl } from "@/lib/media";
import { supabase } from "@/integrations/supabase/client";
import { SearchBox } from "@/components/SearchBox";
import { FloatingPostButton } from "@/components/FloatingPostButton";
import { useSwipeNav } from "@/hooks/useSwipeNav";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import logoAsset from "@/assets/fa-taek-logo.png.asset.json";
import {
  Bell, BookOpen, Clapperboard, FolderKanban, Home, LogIn, LogOut,
  Megaphone, Search, Settings, User, UserRoundCheck, Users, X,
  Heart, MessageCircle,
} from "lucide-react";

const NAV = [
  { to: "/", icon: Home, label: "หน้าฟีดหลัก" },
  { to: "/reels", icon: Clapperboard, label: "รีลสั้น" },
  { to: "/encyclopedia", icon: BookOpen, label: "สารานุกรมเสรี" },
  { to: "/groups", icon: Users, label: "กลุ่ม" },
  { to: "/pages", icon: Megaphone, label: "เพจ" },
  { to: "/my-communities", icon: FolderKanban, label: "ชุมชนของฉัน" },
  { to: "/friends", icon: UserRoundCheck, label: "การติดตาม" },
  { to: "/notifications", icon: Bell, label: "การแจ้งเตือน" },
  { to: "/settings", icon: Settings, label: "ตั้งค่าบัญชี" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { session, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useRealtime(profile?.id);
  useSwipeNav();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
    enabled: !!session,
  });
  const unread = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    const ids = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (!ids.length) return;
    await supabase.from("notifications").update({ is_read: true }).in("id", ids);
    void qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  const handleSignOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await signOut();
    toast.success("ออกจากระบบแล้ว");
    void navigate({ to: "/auth", replace: true });
  };

  // --- Header image logic -------------------------------------------------
  // Show the post/article media (if it's an image) in the header when viewing
  // /post/:id or /encyclopedia/:slug. Otherwise show the default emoji.
  const [headerImageUrl, setHeaderImageUrl] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const postMatch = pathname.match(/^\/post\/([^/]+)$/);
  const encMatch = pathname.match(/^\/encyclopedia\/([^/]+)$/);
  const postId = postMatch?.[1] ?? null;
  const slug = encMatch?.[1] ?? null;

  const { data: headerPost } = useQuery({
    queryKey: postId ? ["headerPost", "post", postId] : ["headerPost", "post", null],
    queryFn: () => fetchPostById(postId!),
    enabled: !!postId,
    staleTime: 1000 * 60 * 5,
  });

  const { data: headerArticle } = useQuery({
    queryKey: slug ? ["headerPost", "encyclopedia", slug] : ["headerPost", "encyclopedia", null],
    queryFn: () => fetchArticleBySlug(slug!),
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    let alive = true;
    const mediaUrl = headerPost?.media_url ?? headerArticle?.media_url ?? null;
    const mediaType = headerPost?.media_type ?? headerArticle?.media_type ?? null;

    if (!mediaUrl) {
      setHeaderImageUrl(null);
      return;
    }

    // Only use image media for the header
    if (mediaType && mediaType !== "image" && !/\.(jpe?g|png|webp|gif|svg)(\?|$)/i.test(mediaUrl)) {
      setHeaderImageUrl(null);
      return;
    }

    void resolveMediaUrl(mediaUrl)
      .then((u) => {
        if (alive) setHeaderImageUrl(u);
      })
      .catch(() => {
        if (alive) setHeaderImageUrl(null);
      });

    return () => {
      alive = false;
    };
  }, [headerPost, headerArticle]);

  // ------------------------------------------------------------------------

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 px-2 pt-2 md:px-4 md:pt-3">
        <div className="mx-auto flex h-12 md:h-16 max-w-6xl items-center gap-2 rounded-full border border-white/60 bg-white/40 px-3 shadow-[0_8px_32px_oklch(0.35_0.06_130_/_0.08)] backdrop-blur-xl">
          {!searchOpen && (
            <Link to="/" className="press flex shrink-0 items-center gap-2 animate-fade-in">
              {headerImageUrl ? (
                <img
                  src={headerImageUrl}
                  alt="Fā Taek Social"
                  className="h-8 w-8 rounded-full object-cover animate-scale-in md:h-9 md:w-9"
                />
              ) : <img src={logoAsset.url} alt="" className="size-9 rounded-xl object-cover" />}
              <span className="brush hidden text-lg text-primary-deep sm:inline md:text-xl">Fā Taek</span>
            </Link>
          )}

          <div className="flex min-w-0 flex-1 justify-center">
            {searchOpen ? (
              <SearchBox className="min-w-0 w-full max-w-md animate-scale-in" autoFocus />
            ) : (
              <button
                type="button"
                aria-label="ค้นหา"
                title="ค้นหา"
                onClick={() => setSearchOpen(true)}
                className="press animate-scale-in rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-lg hover:bg-secondary hover:shadow-[var(--shadow-card)] md:text-xl"
              >
                <Search className="size-5" />
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {searchOpen ? (
              <button
                type="button"
                aria-label="ปิดการค้นหา"
                title="ปิดการค้นหา"
                onClick={() => setSearchOpen(false)}
                className="press animate-scale-in rounded-full px-2 py-1 text-lg hover:bg-secondary md:text-xl"
              >
                  <X className="size-5" />
              </button>
            ) : (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="การแจ้งเตือน"
                  className="press relative rounded-full px-2 py-1 text-lg hover:bg-secondary/80 md:text-xl"
                >
                  <Bell className="size-5" />
                  {unread > 0 && (
                    <span
                      key={unread}
                      className="animate-pop absolute -right-0.5 -top-0.5 rounded-full bg-destructive px-1.5 text-[0.65rem] font-bold text-destructive-foreground"
                    >
                      {unread}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 rounded-3xl border border-white/60 bg-white/85 p-0 shadow-xl backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-border px-3 py-2">
                  <span className="flex items-center gap-2 font-semibold"><Bell className="size-4" /> การแจ้งเตือน</span>
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    className="text-xs text-primary-deep hover:underline"
                  >
                    อ่านทั้งหมด
                  </button>
                </div>
                <div className="stagger-children max-h-80 overflow-y-auto">
                  {!session && (
                    <p className="p-4 text-sm text-muted-foreground">
                      เข้าสู่ระบบเพื่อดูการแจ้งเตือน
                    </p>
                  )}
                  {session && notifications.length === 0 && (
                    <p className="p-4 text-sm text-muted-foreground">ยังไม่มีการแจ้งเตือน</p>
                  )}
                  {notifications.slice(0, 12).map((n) => (
                    <div
                      key={n.id}
                      className={`border-b border-border/60 px-3 py-2 text-sm transition-colors hover:bg-secondary ${
                        n.is_read ? "" : "bg-secondary/60"
                      }`}
                    >
                      <span className="mr-1" aria-hidden>
                        {n.type === "like" ? <Heart className="size-4" /> : n.type === "comment" ? <MessageCircle className="size-4" /> : <Bell className="size-4" />}
                      </span>
                      {n.message}
                      <div className="text-xs text-muted-foreground">
                        {new Date(n.created_at).toLocaleString("th-TH")}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border p-2">
                  <Link to="/notifications" className="block text-center text-sm text-primary-deep hover:underline">
                    ดูทั้งหมด →
                  </Link>
                </div>
              </PopoverContent>
            </Popover>
            )}

            {searchOpen ? null : session ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-sm lg:inline">
                  {profile?.username ?? "ผู้ใช้"}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="ออกจากระบบ"
                  title="ออกจากระบบ"
                  onClick={() => void handleSignOut()}
                  className="rounded-full"
                >
                  <LogOut className="size-4" /><span className="sr-only">ออกจากระบบ</span>
                </Button>
              </div>
            ) : (
              <Link to="/auth" aria-label="เข้าสู่ระบบ" title="เข้าสู่ระบบ">
                <Button size="sm" className="rounded-full">
                  <LogIn className="size-4" /><span className="sr-only">เข้าสู่ระบบ</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        <nav aria-label="เมนูหลัก" className="mx-auto mt-2 max-w-6xl md:hidden">
          <div className="flex gap-1 overflow-x-auto rounded-full border border-white/60 bg-white/40 p-1 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV.filter((i) => i.to !== "/notifications").map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-label={item.label}
                  title={item.label}
                  className={`press flex min-w-12 flex-1 items-center justify-center rounded-full px-3 py-2 transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                      : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  <item.icon className="size-5" aria-hidden />
                </Link>
              );
            })}
            {profile?.username && (
              <Link
                to="/profile/$username"
                params={{ username: profile.username }}
                aria-label="โปรไฟล์ของฉัน"
                title="โปรไฟล์ของฉัน"
                className={`press flex min-w-12 flex-1 items-center justify-center rounded-full px-3 py-2 transition-colors ${
                  pathname.startsWith("/profile")
                    ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                    : "text-muted-foreground hover:bg-secondary"
                }`}
              >
                <User className="size-5" aria-hidden />
              </Link>
            )}
          </div>
        </nav>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="stagger-children sticky top-24 space-y-1 rounded-2xl border border-sidebar-border bg-sidebar p-2 shadow-[var(--shadow-card)]">
            {NAV.map((item) => {
              const active =
                item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`press group flex items-center gap-3 rounded-xl px-3 py-2 text-[1.05rem] ${
                    active
                      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                      : "hover:bg-sidebar-accent hover:translate-x-0.5 text-sidebar-foreground"
                  }`}
                >
                  <item.icon className="size-5 transition-transform duration-200 group-hover:scale-110" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
            {profile?.username && (
              <Link
                to="/profile/$username"
                params={{ username: profile.username }}
                className={`press group flex items-center gap-3 rounded-xl px-3 py-2 text-[1.05rem] ${
                  pathname.startsWith("/profile")
                    ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                    : "hover:bg-sidebar-accent hover:translate-x-0.5 text-sidebar-foreground"
                }`}
              >
                <User className="size-5 transition-transform duration-200 group-hover:scale-110" aria-hidden />
                โปรไฟล์ของฉัน
              </Link>
            )}
          </nav>
        </aside>

        <main key={pathname} className="min-w-0 flex-1 animate-slide-up">
          {children}
        </main>
      </div>

      <FloatingPostButton />
    </div>
  );
}
