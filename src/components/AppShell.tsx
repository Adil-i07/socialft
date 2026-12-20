import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { fetchNotifications } from "@/lib/queries";
import { formatDateTimeFT } from "@/lib/ft-date";
import { supabase } from "@/integrations/supabase/client";
import { SearchBox } from "@/components/SearchBox";
import { FloatingPostButton } from "@/components/FloatingPostButton";
import { UserAvatar } from "@/components/UserAvatar";
import { StatusRow } from "@/components/StatusRow";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { ShortcutTooltip } from "@/components/ShortcutTooltip";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { AccountSwitcher } from "@/components/AccountSwitcher";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSwipeNav } from "@/hooks/useSwipeNav";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Bell, BookOpen, CalendarDays, Clapperboard, FolderKanban, Home, LogIn, LogOut, Megaphone, Menu,
  Search, Settings, User, UserRoundCheck, Users, ChevronLeft, ChevronUp, Heart, MessageCircle,
} from "lucide-react";

// เมนูหลักทั้งหมด (แถบซ้ายบนเดสก์ท็อป และลิ้นชักเมนูบนมือถือ)
const SIDEBAR_NAV = [
  { to: "/", icon: Home, label: "หน้าฟีดหลัก", short: "ฟีด" },
  { to: "/reels", icon: Clapperboard, label: "รีลสั้น", short: "รีล" },
  { to: "/encyclopedia", icon: BookOpen, label: "สารานุกรมเสรี", short: "สารานุกรม" },
  { to: "/calendarft", icon: CalendarDays, label: "ปฏิทิน ฝ.ต.", short: "ปฏิทิน" },
  { to: "/groups", icon: Users, label: "กลุ่ม", short: "กลุ่ม" },
  { to: "/pages", icon: Megaphone, label: "เพจ", short: "เพจ" },
  { to: "/my-communities", icon: FolderKanban, label: "ชุมชนของฉัน", short: "ชุมชน" },
  { to: "/friends", icon: UserRoundCheck, label: "การติดตาม", short: "ติดตาม" },
  { to: "/notifications", icon: Bell, label: "การแจ้งเตือน", short: "แจ้งเตือน" },
] as const;

export function AppShell({
  children,
  showFloatingPostButton = true,
  headerBack,
  headerAction,
  headerEnd,
  immersive = false,
}: {
  children: ReactNode;
  showFloatingPostButton?: boolean;
  /** มือถือ: ใส่ฟังก์ชันนี้แล้วปุ่ม < จะมาแทนปุ่มเมนู (ขีด 3 ขีด) ที่แถบบน */
  headerBack?: () => void;
  /** มือถือ: ปุ่มที่จะมาแทนปุ่มค้นหาและแจ้งเตือนที่แถบบน (เช่น ปุ่มโพสต์ทรงแคปซูล) */
  headerAction?: ReactNode;
  /** ปุ่มที่มาแทนปุ่มแจ้งเตือนที่แถบบน (มือถือแสดงปุ่มนี้ / เดสก์ท็อปซ่อนกระดิ่ง) */
  headerEnd?: ReactNode;
  /** เนื้อหาเต็มพื้นที่ ทับแถบบน ไม่มีขอบ (ใช้กับหน้ารีล) */
  immersive?: boolean;
}) {
  const { session, profile, signOut } = useAuth();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [drawerUserOpen, setDrawerUserOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);

  // ปิดลิ้นชักเมนูและช่องค้นหาเมื่อเปลี่ยนหน้า
  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
    setDrawerUserOpen(false);
    setSearchOpen(false);
    setSearchDialogOpen(false);
  }, [pathname]);

  // เปิดการค้นหา: เดสก์ท็อป = หน้าต่างค้นหา · มือถือ = ช่องค้นหาเต็มแถบ
  const openSearch = () => {
    if (window.matchMedia("(min-width: 768px)").matches) setSearchDialogOpen(true);
    else setSearchOpen(true);
  };

  // คีย์ลัด: / ค้นหา · ? สรุปคีย์ลัด · Esc ปิด/ย้อนกลับ · 1–9 ไปตามเมนูซ้าย · Ctrl/⇧⌘ + O U P
  useKeyboardShortcuts({
    navRoutes: SIDEBAR_NAV.map((n) => n.to as string),
    onToggleHelp: () => setHelpOpen((v) => !v),
    onFocusSearch: openSearch,
    // ช่องค้นหามือถือเปิดอยู่ -> Esc ปิดช่องนี้ก่อน (ไม่ย้อนหน้า)
    onEscape: () => {
      if (!searchOpen) return false;
      setSearchOpen(false);
      return true;
    },
  });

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
    if (to === "/") return pathname === "/";
    // กลุ่มและเพจรวมอยู่ใน "ชุมชนของฉัน" สำหรับแถบล่างบนมือถือ
    return pathname.startsWith(to);
  };
  const communityActive =
    pathname.startsWith("/my-communities") || pathname.startsWith("/groups") || pathname.startsWith("/pages");
  const feedActive = pathname === "/" || pathname.startsWith("/reels");
  const profileActive = pathname.startsWith("/profile");

  const closeMenus = () => {
    setMenuOpen(false);
    setUserMenuOpen(false);
    setDrawerUserOpen(false);
  };

  const handleSignOut = async () => {
    closeMenus();
    await signOut();
    void navigate({ to: "/auth" });
  };

  const railItem = (active: boolean) =>
    `press group flex w-16 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[0.65rem] leading-tight ${
      active
        ? "bg-card font-bold text-foreground shadow-[var(--shadow-card)]"
        : "text-muted-foreground hover:bg-card/70 hover:text-foreground"
    }`;

  const bottomItem = (active: boolean) =>
    `press flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 text-xs ${
      active ? "bg-card font-bold text-foreground shadow-[var(--shadow-card)]" : "text-muted-foreground"
    }`;

  const drawerItem = (active: boolean) =>
    `press flex items-center gap-3 rounded-xl px-3 py-2.5 text-base ${
      active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"
    }`;

  // เมนูผู้ใช้: ดูโปรไฟล์ / เปลี่ยนสถานะ / ตั้งค่าบัญชี / ออกจากระบบ (ใช้ร่วมกันทั้งเดสก์ท็อปและมือถือ)
  const userMenuBody = (
    <>
      {profile && (
        <Link
          to="/profile/$username"
          params={{ username: profile.username }}
          onClick={closeMenus}
          className="press flex items-center gap-3 rounded-lg p-2 hover:bg-secondary"
        >
          <UserAvatar value={profile.avatar_url} size={40} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 font-semibold">
              <span className="truncate">{profile.display_name || profile.username}</span>
              <VerifiedBadge username={profile.username} />
            </span>
            <span className="block truncate text-xs text-muted-foreground">@{profile.username}</span>
          </span>
        </Link>
      )}
      <div className="my-1 border-t border-border" />
      <StatusRow />
      <div className="my-1 border-t border-border" />
      <Link
        to="/settings"
        onClick={closeMenus}
        className="press flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-secondary"
      >
        <Settings className="size-4" aria-hidden />
        ตั้งค่าบัญชี
      </Link>
      <AccountSwitcher onDone={closeMenus} />
      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="press flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-destructive hover:bg-secondary"
      >
        <LogOut className="size-4" aria-hidden />
        ออกจากระบบ
      </button>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* แถบไอคอนซ้าย (เดสก์ท็อป) */}
      <aside
        data-no-swipe
        className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col items-center gap-2 py-4 md:flex"
      >
        <Link to="/" aria-label="Fā Taek Social" title="Fā Taek Social" className="press mb-2 grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground brush text-xl">
          F
        </Link>
        <nav aria-label="เมนูหลัก" className="flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SIDEBAR_NAV.map((item, index) => {
            const active =
              item.to === "/"
                ? feedActive
                : item.to === "/my-communities"
                  ? pathname.startsWith("/my-communities")
                  : isActive(item.to);
            return (
              <ShortcutTooltip key={item.to} label={item.label} keys={[String(index + 1)]} side="right">
                <Link to={item.to} aria-label={item.label} className={railItem(active)}>
                  <item.icon className="size-6" aria-hidden />
                  <span>{item.short}</span>
                </Link>
              </ShortcutTooltip>
            );
          })}
          {profile?.username && (
            <ShortcutTooltip label="โปรไฟล์ของฉัน" shortcut="profile" side="right">
              <Link
                to="/profile/$username"
                params={{ username: profile.username }}
                aria-label="โปรไฟล์ของฉัน"
                className={railItem(profileActive)}
              >
                <User className="size-6" aria-hidden />
                <span>โปรไฟล์</span>
              </Link>
            </ShortcutTooltip>
          )}
        </nav>
        {session ? (
          <Popover open={userMenuOpen} onOpenChange={setUserMenuOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                title="บัญชีของฉัน"
                aria-label="บัญชีของฉัน"
                className="press mt-1 rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-border"
              >
                <UserAvatar value={profile?.avatar_url} size={40} status={profile ? (profile.status ?? "available") : undefined} />
              </button>
            </PopoverTrigger>
            <PopoverContent side="right" align="end" className="w-64 rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)]">
              {userMenuBody}
            </PopoverContent>
          </Popover>
        ) : (
          <Link to="/auth" title="เข้าสู่ระบบ" aria-label="เข้าสู่ระบบ" className={railItem(false)}>
            <LogIn className="size-6" aria-hidden />
            <span>เข้าสู่ระบบ</span>
          </Link>
        )}
      </aside>

      {/* พื้นที่เนื้อหา: บนเดสก์ท็อปเป็นแผงสีขาวโค้งมน */}
      <div className="md:pb-3 md:pl-20 md:pr-3 md:pt-3">
        <div className={`min-h-screen bg-card md:min-h-[calc(100dvh-1.5rem)] md:rounded-3xl md:shadow-[var(--shadow-card)] ${immersive ? "md:overflow-hidden" : ""}`}>
          {/* data-no-swipe = ปัดในแถบบนจะไม่ปัดเปลี่ยนหน้า */}
          <header
            data-no-swipe
            className="pointer-events-none sticky top-0 z-30 flex h-14 items-center gap-2 px-3 md:px-6"
          >
            {/* ช่องค้นหา (มือถือ): ปิดโดยกดพื้นที่ว่างด้านล่าง */}
            {searchOpen && (
              <div className="pointer-events-auto flex w-full items-center md:hidden">
                <SearchBox className="min-w-0 w-full animate-scale-in" autoFocus />
              </div>
            )}

            <div className={`${searchOpen ? "hidden md:flex" : "flex"} w-full items-center gap-2`}>
              {headerBack ? (
                <button
                  type="button"
                  aria-label="ย้อนกลับ"
                  title="ย้อนกลับ"
                  onClick={headerBack}
                  className="pointer-events-auto press grid size-10 shrink-0 place-items-center rounded-full bg-card/80 shadow-[var(--shadow-card)] backdrop-blur-md md:hidden"
                >
                  <ChevronLeft className="size-6" strokeWidth={2.5} />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="เปิดเมนู"
                  title="เปิดเมนู"
                  onClick={() => setMenuOpen(true)}
                  className="pointer-events-auto press grid size-10 shrink-0 place-items-center rounded-full bg-card/80 shadow-[var(--shadow-card)] backdrop-blur-md md:hidden"
                >
                  <Menu className="size-5" />
                </button>
              )}

              <div className="flex-1" />

              <ShortcutTooltip label="ค้นหา" shortcut="search" side="bottom">
                <button
                  type="button"
                  aria-label="ค้นหา"
                  onClick={openSearch}
                  className={`pointer-events-auto press ${headerAction ? "hidden md:grid" : "grid"} size-10 shrink-0 place-items-center rounded-full bg-card/80 text-muted-foreground shadow-[var(--shadow-card)] backdrop-blur-md hover:bg-secondary`}
                >
                  <Search className="size-5" />
                </button>
              </ShortcutTooltip>

              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="การแจ้งเตือน"
                    className={`pointer-events-auto press relative ${headerEnd ? "hidden" : headerAction ? "hidden md:grid" : "grid"} size-10 shrink-0 place-items-center rounded-full bg-card/80 text-muted-foreground shadow-[var(--shadow-card)] backdrop-blur-md hover:bg-secondary`}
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

              {headerAction && <div className="pointer-events-auto md:hidden">{headerAction}</div>}
              {headerEnd && <div className="pointer-events-auto md:hidden">{headerEnd}</div>}
            </div>
          </header>

          <main
            key={pathname}
            className={immersive ? "min-w-0 animate-fade-in" : "mx-auto min-w-0 max-w-5xl animate-slide-up px-4 pb-28 pt-4 md:px-6 md:pb-10"}
          >
            {children}
          </main>
        </div>
      </div>

      {/* มือถือ: ขณะค้นหา กดพื้นที่ว่างเพื่อปิด */}
      {searchOpen && (
        <button
          type="button"
          aria-label="ปิดการค้นหา"
          onClick={() => setSearchOpen(false)}
          className="animate-fade-in fixed inset-0 z-20 cursor-default bg-foreground/20 md:hidden"
        />
      )}

      {/* ลิ้นชักเมนูด้านซ้าย (มือถือ) */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" data-no-swipe className="flex w-[85%] max-w-sm flex-col gap-0 overflow-y-auto rounded-r-3xl p-5">
          <SheetTitle className="brush text-2xl text-primary-deep">Fā Taek Social</SheetTitle>
          <SheetDescription className="sr-only">เมนูนำทางหลัก</SheetDescription>


          <nav aria-label="เมนูหลัก" className="mt-4 flex-1 space-y-1 overflow-y-auto">
            {SIDEBAR_NAV.map((item) => {
              const active = item.to === "/" ? pathname === "/" : isActive(item.to);
              return (
                <Link key={item.to} to={item.to} className={drawerItem(active)}>
                  <item.icon className="size-5" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* ชิดล่าง: ปุ่มบัญชี (อวาตาร์ ชื่อ @username) กดแล้วเปิดเมนูเหมือนบนเดสก์ท็อป */}
          <div className="mt-3 border-t border-border pt-3 pb-[env(safe-area-inset-bottom)]">
            {profile ? (
              <Popover open={drawerUserOpen} onOpenChange={setDrawerUserOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="บัญชีของฉัน"
                    className="press flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-secondary"
                  >
                    <UserAvatar value={profile.avatar_url} size={44} status={profile.status ?? "available"} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 font-semibold">
                        <span className="truncate">{profile.display_name || profile.username}</span>
                        <VerifiedBadge username={profile.username} />
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">@{profile.username}</span>
                    </span>
                    <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  align="start"
                  className="w-[min(18rem,calc(100vw-3rem))] rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)]"
                >
                  {userMenuBody}
                </PopoverContent>
              </Popover>
            ) : (
              !session && (
                <Link to="/auth">
                  <Button className="w-full gap-2 rounded-full"><LogIn className="size-4" />เข้าสู่ระบบ</Button>
                </Link>
              )
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* แถบนำทางล่างลอย (มือถือ) */}
      <nav
        data-no-swipe
        aria-label="เมนูล่าง"
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-3 gap-1 rounded-full border border-border bg-white/80 p-1.5 shadow-[var(--shadow-lift)] backdrop-blur-xl md:hidden"
      >
        <Link to="/" className={bottomItem(feedActive)} aria-label="หน้าฟีดหลัก">
          <Home className="size-5" aria-hidden />
          ฟีด
        </Link>
        <Link to="/my-communities" className={bottomItem(communityActive)} aria-label="ชุมชนของฉัน">
          <FolderKanban className="size-5" aria-hidden />
          ชุมชน
        </Link>
        {profile?.username ? (
          <Link
            to="/profile/$username"
            params={{ username: profile.username }}
            className={bottomItem(profileActive)}
            aria-label="โปรไฟล์ของฉัน"
          >
            <User className="size-5" aria-hidden />
            โปรไฟล์
          </Link>
        ) : (
          <Link to="/auth" className={bottomItem(false)} aria-label="เข้าสู่ระบบ">
            <LogIn className="size-5" aria-hidden />
            เข้าสู่ระบบ
          </Link>
        )}
      </nav>

      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />

      {/* ค้นหา (เดสก์ท็อป): กดไอคอนแว่นขยายหรือคีย์ลัด / */}
      <Dialog open={searchDialogOpen} onOpenChange={setSearchDialogOpen}>
        <DialogContent className="top-[16%] translate-y-0 gap-3 rounded-2xl p-4 sm:max-w-xl">
          <DialogTitle className="sr-only">ค้นหา</DialogTitle>
          <DialogDescription className="sr-only">ค้นหาโพสต์ ผู้ใช้ กลุ่ม และเพจ</DialogDescription>
          <div className="pr-8">
            <SearchBox className="w-full" autoFocus />
          </div>
        </DialogContent>
      </Dialog>

      {showFloatingPostButton && <FloatingPostButton />}
    </div>
  );
}
