import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { fetchNotifications } from "@/lib/queries";
import { formatDateTimeFT } from "@/lib/ft-date";
import { supabase } from "@/integrations/supabase/client";
import { SearchBox } from "@/components/SearchBox";
import { FloatingPostButton } from "@/components/FloatingPostButton";
import { useSwipeNav } from "@/hooks/useSwipeNav";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  Bell, BookOpen, CalendarDays, Clapperboard, FolderKanban, Home, LogIn, Megaphone, Search,
  Settings, User, UserRoundCheck, Users, Vote, X, ChevronLeft, ChevronRight, Heart, MessageCircle,
} from "lucide-react";

const NAV = [
  { to: "/", icon: Home, label: "หน้าฟีดหลัก" },
  { to: "/encyclopedia", icon: BookOpen, label: "สารานุกรมเสรี" },
  { to: "/calendarft", icon: CalendarDays, label: "ปฏิทิน ฝ.ต." },
  { to: "/my-communities", icon: FolderKanban, label: "ชุมชนของฉัน (กลุ่ม เพจ)" },
  { to: "/friends", icon: UserRoundCheck, label: "การติดตาม" },
] as const;

// เมนูแถบข้างบนเดสก์ท็อป (ครบทุกหน้า)
const SIDEBAR_NAV = [
  { to: "/", icon: Home, label: "หน้าฟีดหลัก" },
  { to: "/reels", icon: Clapperboard, label: "รีลสั้น" },
  { to: "/encyclopedia", icon: BookOpen, label: "สารานุกรมเสรี" },
  { to: "/calendarft", icon: CalendarDays, label: "ปฏิทิน ฝ.ต." },
  { to: "/groups", icon: Users, label: "กลุ่ม" },
  { to: "/pages", icon: Megaphone, label: "เพจ" },
  { to: "/my-communities", icon: FolderKanban, label: "ชุมชนของฉัน" },
  { to: "/friends", icon: UserRoundCheck, label: "การติดตาม" },
  { to: "/notifications", icon: Bell, label: "การแจ้งเตือน" },
  { to: "/settings", icon: Settings, label: "ตั้งค่าบัญชี" },
] as const;

// ไอคอนย่อยที่กางออกจากปุ่ม "ชุมชนของฉัน" บนแถบบน
const COMMUNITY_NAV = [
  { to: "/groups", icon: Users, label: "กลุ่ม", short: "" },
  { to: "/pages", icon: Megaphone, label: "เพจ", short: "" },
  { to: "/my-communities", icon: FolderKanban, label: "ชุมชนของฉัน", short: "" },
  {
    to: "/pages/ect",
    icon: Vote,
    label: "เลือกตั้ง",
    short: "",
  },
] as const;

const labelTabClass = (active: boolean) =>
  `press flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2.5 py-1 transition-colors ${
    active
      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
      : "text-muted-foreground hover:bg-secondary"
  }`;

const tabClass = (active: boolean, compact = false) =>
  `press flex shrink-0 items-center justify-center rounded-lg transition-colors ${
    compact ? "px-2 py-1.5" : "px-3 py-2"
  } ${
    active
      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)] animate-scale-in"
      : "text-muted-foreground hover:bg-secondary"
  }`;

const iconClass = (compact: boolean) => (compact ? "size-4" : "size-5");

export function AppShell({
  children,
  showFloatingPostButton = true,
}: {
  children: ReactNode;
  showFloatingPostButton?: boolean;
}) {
  const { session, profile } = useAuth();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);

  // แถบบน: เลื่อนดูได้เมื่อปุ่มไม่พอ (ไอคอนเล็กลง) พร้อมขอบจาง + ลูกศรบอกทิศทาง
  const navRef = useRef<HTMLElement>(null);
  const [navOverflow, setNavOverflow] = useState(false);
  const [navEdge, setNavEdge] = useState({ left: false, right: false });
  const updateNav = () => {
    const el = navRef.current;
    if (!el) return;
    // กันกระพริบ: คำนวณจากขนาดไอคอนใหญ่ (โหมดปกติ) เสมอ
    // ไม่งั้นพอย่อไอคอนแล้วเนื้อหาพอดี มันจะขยายกลับแล้วย่อซ้ำไปมา
    const isCompact = el.dataset["compact"] === "1";
    const natural = el.scrollWidth + (isCompact ? 12 * el.children.length : 0);
    setNavOverflow(natural > el.clientWidth + 4);
    setNavEdge({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  };

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    updateNav();
    const ro = new ResizeObserver(updateNav);
    ro.observe(el);
    window.addEventListener("resize", updateNav);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateNav);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [communityOpen, pathname]);

  // เลื่อนแท็บที่กำลังใช้อยู่ให้เข้ามากลางแถบเมื่อแถบเลื่อนได้
  useEffect(() => {
    const el = navRef.current;
    if (!el || !navOverflow || communityOpen) return;
    el.querySelector('[data-active="true"]')
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [pathname, navOverflow, communityOpen]);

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

  const isActive = (to: string) => {
    if (to === "/") return pathname === "/" || pathname.startsWith("/reels");
    // กลุ่มและเพจรวมอยู่ใน "ชุมชนของฉัน"
    if (to === "/my-communities") {
      return (
        pathname.startsWith("/my-communities") ||
        pathname.startsWith("/groups") ||
        pathname.startsWith("/pages")
      );
    }
    return pathname.startsWith(to);
  };

  const isReelsPage = pathname.startsWith("/reels");

  // เมื่อปุ่มในแถบบนไม่พอ ให้ไอคอนเล็กลงและเลื่อนดูได้
  const compact = navOverflow && !communityOpen;

  // ฟังก์ชันสลับระหว่างหน้าฟีดหลักและหน้ารีลสั้น
  const handleFeedToggle = () => {
    if (isReelsPage) {
      void navigate({ to: "/" });
    } else {
      void navigate({ to: "/" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* ขอบบนโค้งสุดด้วย rounded-full · data-no-swipe = ปัดในแถบบนจะไม่ปัดเปลี่ยนหน้า */}
      <header data-no-swipe className="sticky top-0 z-40 px-2 pt-2 md:px-4 md:pt-3">
        <div
          className={`mx-auto flex max-w-6xl items-center gap-1 rounded-full border border-white/60 bg-white/40 px-3 shadow-[0_8px_32px_oklch(0.35_0.06_130_/_0.08)] backdrop-blur-xl ${
            communityOpen && !searchOpen ? "min-h-16 py-1" : "h-12 md:h-14"
          }`}
        >
          {searchOpen ? (
            <>
              <button
                type="button"
                aria-label="ย้อนกลับ"
                title="ย้อนกลับ"
                onClick={() => setSearchOpen(false)}
                className="press flex shrink-0 animate-scale-in items-center justify-center rounded-lg bg-secondary px-4 py-2.5 hover:bg-secondary/70"
              >
                <ChevronLeft className="size-7" strokeWidth={2.5} />
              </button>
              <SearchBox className="min-w-0 w-full max-w-sm animate-scale-in" autoFocus />
            </>
          ) : (
            <>
              {/* ปุ่มสลับกลับจากหน้าชุมชน */}
              {communityOpen ? (
                <button
                  type="button"
                  aria-label="กลับ ซ่อนกลุ่มและเพจ"
                  title="กลับ"
                  onClick={() => setCommunityOpen(false)}
                  className="press flex shrink-0 animate-scale-in items-center justify-center rounded-lg bg-secondary px-3 py-2 hover:bg-secondary/70"
                >
                  <ChevronLeft className="size-6" strokeWidth={2.5} aria-hidden />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="ค้นหา"
                  title="ค้นหา"
                  onClick={() => setSearchOpen(true)}
                  className="press shrink-0 rounded-lg border border-border bg-secondary/60 px-3 py-2 hover:bg-secondary"
                >
                  <Search className="size-5" />
                </button>
              )}

              <div className="relative min-w-0 flex-1">
                <nav
                  ref={navRef}
                  onScroll={updateNav}
                  data-compact={compact ? "1" : undefined}
                  aria-label="เมนูหลัก"
                  className={`flex min-w-0 w-full overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                    communityOpen
                      ? "items-center justify-around gap-2 px-2"
                      : navOverflow
                        ? "items-center justify-start gap-0.5"
                        : "items-center justify-evenly gap-0.5"
                  }`}
                >
                {communityOpen ? (
                  <>
                    {COMMUNITY_NAV.map((item) => {
                      const active =
                        item.to === "/pages"
                          ? pathname.startsWith("/pages") && !pathname.startsWith("/pages/ect")
                          : pathname.startsWith(item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          aria-label={item.label}
                          title={item.label}
                          className={`${labelTabClass(active)} animate-scale-in`}
                        >
                          <item.icon className="size-5" aria-hidden />
                          <span className="max-w-[6.5rem] text-center text-[0.6rem] leading-[1.15]">
                            {item.short}
                          </span>
                        </Link>
                      );
                    })}
                  </>
                ) : (
                  <>
                    {NAV.map((item) => {
                      if (item.to === "/") {
                        // สลับไอคอนระหว่าง Home และ Clapperboard เมื่ออยู่ในหน้ารีลสั้น
                        const IconComponent = isReelsPage ? Clapperboard : Home;
                        const labelText = isReelsPage ? "รีลสั้น (กดเพื่อกลับหน้าฟีดหลัก)" : "หน้าฟีดหลัก";

                        return (
                          <button
                            key={item.to}
                            type="button"
                            aria-label={labelText}
                            title={labelText}
                            onClick={handleFeedToggle}
                            data-active={isActive(item.to) ? "true" : undefined}
                            className={tabClass(isActive(item.to), compact)}
                          >
                            <IconComponent className={iconClass(compact)} aria-hidden />
                          </button>
                        );
                      }

                      if (item.to === "/my-communities") {
                        return (
                          <button
                            key={item.to}
                            type="button"
                            aria-label={item.label}
                            aria-expanded={false}
                            title={item.label}
                            onClick={() => setCommunityOpen(true)}
                            data-active={isActive(item.to) ? "true" : undefined}
                            className={tabClass(isActive(item.to), compact)}
                          >
                            <item.icon className={iconClass(compact)} aria-hidden />
                          </button>
                        );
                      }

                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          aria-label={item.label}
                          title={item.label}
                          data-active={isActive(item.to) ? "true" : undefined}
                          className={tabClass(isActive(item.to), compact)}
                        >
                          <item.icon className={iconClass(compact)} aria-hidden />
                        </Link>
                      );
                    })}
                    {profile?.username && (
                      <Link
                        to="/profile/$username"
                        params={{ username: profile.username }}
                        aria-label="โปรไฟล์ของฉัน"
                        title="โปรไฟล์ของฉัน"
                        data-active={pathname.startsWith("/profile") ? "true" : undefined}
                        className={tabClass(pathname.startsWith("/profile"), compact)}
                      >
                        <User className={iconClass(compact)} aria-hidden />
                      </Link>
                    )}
                  </>
                )}
                </nav>

                {/* ขอบจาง + ลูกศรบอกว่าปัดซ้าย/ขวาเพื่อดูปุ่มต่อได้ */}
                {navOverflow && !communityOpen && (
                  <>
                    <div
                      aria-hidden
                      className={`pointer-events-none absolute inset-y-0 left-0 flex w-7 items-center justify-start rounded-l-full bg-gradient-to-r from-white/80 to-transparent pl-0.5 transition-opacity duration-200 ${
                        navEdge.left ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <ChevronLeft className="size-3.5 text-muted-foreground" />
                    </div>
                    <div
                      aria-hidden
                      className={`pointer-events-none absolute inset-y-0 right-0 flex w-7 items-center justify-end rounded-r-full bg-gradient-to-l from-white/80 to-transparent pr-0.5 transition-opacity duration-200 ${
                        navEdge.right ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <ChevronRight className="size-3.5 text-muted-foreground" />
                    </div>
                  </>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="การแจ้งเตือน"
                      className="press relative rounded-lg px-3 py-2 text-muted-foreground hover:bg-secondary/80"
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
                  <PopoverContent align="end" className="w-80 rounded-xl border border-white/60 bg-white/85 p-0 shadow-xl backdrop-blur-xl">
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
                            {formatDateTimeFT(n.created_at)}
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

                {session ? (
                  <Link
                    to="/settings"
                    aria-label="ตั้งค่าบัญชี"
                    title="ตั้งค่าบัญชี"
                    className={tabClass(pathname.startsWith("/settings"))}
                  >
                    <Settings className="size-5" aria-hidden />
                  </Link>
                ) : (
                  <Link to="/auth" aria-label="เข้าสู่ระบบ" title="เข้าสู่ระบบ">
                    <Button size="sm" className="rounded-lg">
                      <LogIn className="size-4" /><span className="sr-only">เข้าสู่ระบบ</span>
                    </Button>
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="stagger-children sticky top-24 space-y-1 rounded-xl border border-sidebar-border bg-sidebar p-2 shadow-[var(--shadow-card)]">
            {SIDEBAR_NAV.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`press group flex items-center gap-3 rounded-lg px-3 py-2 text-[1.05rem] ${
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
                className={`press group flex items-center gap-3 rounded-lg px-3 py-2 text-[1.05rem] ${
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

      {showFloatingPostButton && <FloatingPostButton />}
    </div>
  );
}
