import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  FolderKanban,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  UserRoundCheck,
} from "lucide-react";

import { HoverFlyout } from "@/components/HoverFlyout";
import { ShortcutTooltip } from "@/components/ShortcutTooltip";
import { UserAvatar } from "@/components/UserAvatar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Profile } from "@/hooks/useAuth";
import { COMMUNITY_NAV, MAIN_NAV, isCommunityPath, isNavActive } from "@/lib/nav";
import { fetchFollowingMini, type FollowingMini } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** รายชื่อคนที่ติดตาม (แคช 1 นาที · queryKey ขึ้นต้นด้วย "follows" จึงรีเฟรชเมื่อกดติดตาม/เลิกติดตามที่อื่น) */
function useFollowing(userId?: string) {
  return useQuery({
    queryKey: ["follows", "sidebar", userId],
    queryFn: () => fetchFollowingMini(userId!),
    enabled: !!userId,
    staleTime: 60_000,
  });
}

const displayName = (p: FollowingMini) => p.display_name || p.username;

/* ───────────────────────── แถบซ้ายแบบย่อ (ไอคอน) ───────────────────────── */

const railItem = (active: boolean) =>
  cn(
    "press group flex w-16 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[0.65rem] leading-tight",
    active
      ? "bg-card font-bold text-foreground shadow-[var(--shadow-card)]"
      : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
  );

function FlyoutHeader({ children }: { children: ReactNode }) {
  return <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-muted-foreground">{children}</p>;
}

const flyoutRow = (active: boolean) =>
  cn(
    "press flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm hover:bg-secondary",
    active && "bg-secondary font-semibold",
  );

function PersonRow({ p, onClick, avatar = 28 }: { p: FollowingMini; onClick?: () => void; avatar?: number }) {
  return (
    <Link
      to="/profile/$username"
      params={{ username: p.username }}
      onClick={onClick}
      className={flyoutRow(false)}
    >
      <UserAvatar value={p.avatar_url} size={avatar} />
      <span className="flex min-w-0 items-center gap-1">
        <span className="truncate">{displayName(p)}</span>
        <VerifiedBadge username={p.username} />
      </span>
    </Link>
  );
}

function CollapsedRail({
  pathname,
  profile,
  hasSession,
  accountMenu,
  userMenuOpen,
  onUserMenuOpenChange,
  onToggle,
}: SidebarProps & { onToggle: () => void }) {
  const following = useFollowing(profile?.id);
  const list = following.data ?? [];

  return (
    <>
      <Link
        to="/"
        aria-label="Fā Taek Social"
        className="press mb-1 grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground brush text-xl"
      >
        F
      </Link>
      <ShortcutTooltip label="ขยายแถบเมนู" side="right">
        <button
          type="button"
          aria-label="ขยายแถบเมนู"
          onClick={onToggle}
          className="press mb-1 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-card/70 hover:text-foreground"
        >
          <PanelLeftOpen className="size-5" aria-hidden />
        </button>
      </ShortcutTooltip>

      <nav
        aria-label="เมนูหลัก"
        className="flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {MAIN_NAV.map((item) => (
          <ShortcutTooltip key={item.to} label={item.label} keys={[item.key]} side="right">
            <Link to={item.to} aria-label={item.label} className={railItem(isNavActive(item.to, pathname))}>
              <item.icon className="size-6" aria-hidden />
              <span>{item.short}</span>
            </Link>
          </ShortcutTooltip>
        ))}

        <span className="my-1 h-px w-10 shrink-0 bg-border" aria-hidden />

        {/* ชุมชน: เอาเมาส์ชี้เพื่อดูกลุ่ม / เพจ / กลุ่มและเพจของฉัน */}
        <HoverFlyout
          trigger={
            <Link to="/my-communities" aria-label="ชุมชน" className={railItem(isCommunityPath(pathname))}>
              <FolderKanban className="size-6" aria-hidden />
              <span>ชุมชน</span>
            </Link>
          }
        >
          {(close) => (
            <>
              <FlyoutHeader>ชุมชน</FlyoutHeader>
              {COMMUNITY_NAV.map((c) => (
                <Link key={c.to} to={c.to} onClick={close} className={flyoutRow(pathname.startsWith(c.to))}>
                  <c.icon className="size-4" aria-hidden />
                  <span className="flex-1">{c.label}</span>
                  <kbd className="rounded bg-secondary px-1.5 py-px font-mono text-[0.65rem] text-muted-foreground">{c.key}</kbd>
                </Link>
              ))}
            </>
          )}
        </HoverFlyout>

        {/* การติดตาม: เอาเมาส์ชี้เพื่อดูคนที่ติดตาม */}
        <HoverFlyout
          trigger={
            <Link to="/friends" aria-label="การติดตาม" className={railItem(pathname.startsWith("/friends"))}>
              <UserRoundCheck className="size-6" aria-hidden />
              <span>ติดตาม</span>
            </Link>
          }
        >
          {(close) => (
            <>
              <FlyoutHeader>การติดตาม</FlyoutHeader>
              {!hasSession && <p className="px-2.5 py-2 text-sm text-muted-foreground">เข้าสู่ระบบเพื่อดูคนที่คุณติดตาม</p>}
              {hasSession && following.isLoading && <p className="px-2.5 py-2 text-sm text-muted-foreground">กำลังโหลด…</p>}
              {hasSession && !following.isLoading && list.length === 0 && (
                <p className="px-2.5 py-2 text-sm text-muted-foreground">ยังไม่ได้ติดตามใคร</p>
              )}
              {list.map((p) => (
                <PersonRow key={p.id} p={p} onClick={close} />
              ))}
              <Link to="/friends" onClick={close} className="press mt-1 block rounded-lg px-2.5 py-2 text-center text-sm text-primary-deep hover:bg-secondary">
                ดูทั้งหมด →
              </Link>
            </>
          )}
        </HoverFlyout>
      </nav>

      {/* ล่างสุด: ปุ่มบัญชีของฉัน (คงเดิม) */}
      {hasSession ? (
        <Popover open={userMenuOpen} onOpenChange={onUserMenuOpenChange}>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="บัญชีของฉัน"
              aria-label="บัญชีของฉัน"
              className="press mt-1 shrink-0 rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-border"
            >
              <UserAvatar value={profile?.avatar_url} size={40} status={profile ? (profile.status ?? "available") : undefined} />
            </button>
          </PopoverTrigger>
          <PopoverContent side="right" align="end" className="w-64 rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)]">
            {accountMenu}
          </PopoverContent>
        </Popover>
      ) : (
        <Link to="/auth" title="เข้าสู่ระบบ" aria-label="เข้าสู่ระบบ" className={railItem(false)}>
          <LogIn className="size-6" aria-hidden />
          <span>เข้าสู่ระบบ</span>
        </Link>
      )}
    </>
  );
}

/* ───────────────────────── ต้นไม้เมนูแบบขยาย (ใช้ทั้งแถบซ้ายที่กางออกและลิ้นชักมือถือ) ───────────────────────── */

type TreeSize = "md" | "lg";

const treeRow = (active: boolean, size: TreeSize) =>
  cn(
    "press flex w-full items-center gap-3 rounded-xl text-left",
    size === "lg" ? "px-3 py-2.5 text-base" : "px-3 py-2 text-sm",
    active
      ? size === "lg"
        ? "bg-primary font-semibold text-primary-foreground"
        : "bg-card font-semibold text-foreground shadow-[var(--shadow-card)]"
      : "text-foreground hover:bg-secondary/80",
  );

/** หมวดที่กางออกได้ พร้อมเส้นนำสายตาด้านซ้ายของรายการย่อย */
function TreeGroup({
  icon: Icon,
  label,
  active,
  size,
  children,
  defaultOpen = true,
}: {
  icon: typeof FolderKanban;
  label: string;
  active: boolean;
  size: TreeSize;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(treeRow(false, size), active && "font-semibold")}
      >
        <Icon className={size === "lg" ? "size-5" : "size-5"} aria-hidden />
        <span className="flex-1">{label}</span>
        <ChevronDown
          className={cn("size-4 text-muted-foreground transition-transform", open ? "" : "-rotate-90")}
          aria-hidden
        />
      </button>
      {open && (
        <div className="ml-[1.35rem] mt-0.5 space-y-0.5 border-l border-border pl-2 animate-fade-in">{children}</div>
      )}
    </div>
  );
}

export function NavTree({
  pathname,
  profile,
  hasSession,
  size = "md",
  onNavigate,
}: {
  pathname: string;
  profile: Profile | null;
  hasSession: boolean;
  size?: TreeSize;
  onNavigate?: () => void;
}) {
  const following = useFollowing(profile?.id);
  const list = following.data ?? [];
  const shown = list.slice(0, 8);
  const small = size === "md";

  return (
    <nav aria-label="เมนูหลัก" className="space-y-1">
      {MAIN_NAV.map((item) => (
        <Link key={item.to} to={item.to} onClick={onNavigate} className={treeRow(isNavActive(item.to, pathname), size)}>
          <item.icon className="size-5" aria-hidden />
          {item.label}
        </Link>
      ))}

      <span className="my-2 block h-px bg-border" aria-hidden />

      <TreeGroup icon={FolderKanban} label="ชุมชน" active={isCommunityPath(pathname)} size={size}>
        {COMMUNITY_NAV.map((c) => (
          <Link key={c.to} to={c.to} onClick={onNavigate} className={treeRow(pathname.startsWith(c.to), size)}>
            <c.icon className="size-4" aria-hidden />
            {c.label}
          </Link>
        ))}
      </TreeGroup>

      <TreeGroup icon={UserRoundCheck} label="การติดตาม" active={pathname.startsWith("/friends")} size={size}>
        {!hasSession && <p className="px-3 py-2 text-sm text-muted-foreground">เข้าสู่ระบบเพื่อดูคนที่คุณติดตาม</p>}
        {hasSession && following.isLoading && <p className="px-3 py-2 text-sm text-muted-foreground">กำลังโหลด…</p>}
        {hasSession && !following.isLoading && list.length === 0 && (
          <p className="px-3 py-2 text-sm text-muted-foreground">ยังไม่ได้ติดตามใคร</p>
        )}
        {shown.map((p) => (
          <Link
            key={p.id}
            to="/profile/$username"
            params={{ username: p.username }}
            onClick={onNavigate}
            className={treeRow(pathname === `/profile/${p.username}`, size)}
          >
            <UserAvatar value={p.avatar_url} size={small ? 24 : 28} />
            <span className="flex min-w-0 items-center gap-1">
              <span className="truncate">{displayName(p)}</span>
              <VerifiedBadge username={p.username} />
            </span>
          </Link>
        ))}
        {hasSession && list.length > 0 && (
          <Link to="/friends" onClick={onNavigate} className="press block rounded-xl px-3 py-2 text-sm text-primary-deep hover:bg-secondary/80">
            {list.length > shown.length ? `ดูทั้งหมด (${list.length}+)` : "ดูทั้งหมด"} →
          </Link>
        )}
      </TreeGroup>
    </nav>
  );
}

function ExpandedRail({
  pathname,
  profile,
  hasSession,
  accountMenu,
  userMenuOpen,
  onUserMenuOpenChange,
  onToggle,
}: SidebarProps & { onToggle: () => void }) {
  return (
    <>
      <div className="mb-3 flex shrink-0 items-center gap-2 px-1">
        <Link
          to="/"
          aria-label="Fā Taek Social"
          className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground brush text-xl"
        >
          F
        </Link>
        <span className="brush min-w-0 flex-1 truncate text-lg text-primary-deep">Fā Taek</span>
        <ShortcutTooltip label="ย่อแถบเมนู" side="bottom">
          <button
            type="button"
            aria-label="ย่อแถบเมนู"
            onClick={onToggle}
            className="press grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-card/70 hover:text-foreground"
          >
            <PanelLeftClose className="size-5" aria-hidden />
          </button>
        </ShortcutTooltip>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
        <NavTree pathname={pathname} profile={profile} hasSession={hasSession} size="md" />
      </div>

      {/* ล่างสุด: ปุ่มบัญชีของฉัน (อวาตาร์ + ชื่อ + @username) */}
      <div className="mt-2 shrink-0 border-t border-border pt-2">
        {hasSession ? (
          <Popover open={userMenuOpen} onOpenChange={onUserMenuOpenChange}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="บัญชีของฉัน"
                className="press flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-card/70"
              >
                <UserAvatar value={profile?.avatar_url} size={40} status={profile ? (profile.status ?? "available") : undefined} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-sm font-semibold">
                    <span className="truncate">{profile ? profile.display_name || profile.username : "บัญชีของฉัน"}</span>
                    {profile && <VerifiedBadge username={profile.username} />}
                  </span>
                  {profile && <span className="block truncate text-xs text-muted-foreground">@{profile.username}</span>}
                </span>
                <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </PopoverTrigger>
            <PopoverContent side="right" align="end" className="w-64 rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)]">
              {accountMenu}
            </PopoverContent>
          </Popover>
        ) : (
          <Link to="/auth" className={treeRow(false, "md")}>
            <LogIn className="size-5" aria-hidden />
            เข้าสู่ระบบ
          </Link>
        )}
      </div>
    </>
  );
}

/* ───────────────────────── ตัวห่อแถบซ้าย (เดสก์ท็อป) ───────────────────────── */

type SidebarProps = {
  pathname: string;
  profile: Profile | null;
  hasSession: boolean;
  /** เนื้อหาเมนูบัญชี (โปรไฟล์/สถานะ/ตั้งค่า/สลับบัญชี/ออกจากระบบ) จาก AppShell */
  accountMenu: ReactNode;
  userMenuOpen: boolean;
  onUserMenuOpenChange: (open: boolean) => void;
};

export function AppSidebar({
  expanded,
  onToggleExpanded,
  ...rest
}: SidebarProps & { expanded: boolean; onToggleExpanded: () => void }) {
  return (
    <aside
      data-no-swipe
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col py-4 transition-[width] duration-200 md:flex",
        expanded ? "w-60 items-stretch px-3" : "w-20 items-center",
      )}
    >
      {expanded ? (
        <ExpandedRail {...rest} onToggle={onToggleExpanded} />
      ) : (
        <CollapsedRail {...rest} onToggle={onToggleExpanded} />
      )}
    </aside>
  );
}
