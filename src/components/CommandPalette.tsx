import { Fragment, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarDays,
  Clapperboard,
  FileText,
  Loader2,
  LogIn,
  Megaphone,
  Search,
  Settings,
  Sprout,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { AccountSwitcher } from "@/components/AccountSwitcher";
import { StatusRow } from "@/components/StatusRow";
import { UserAvatar } from "@/components/UserAvatar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { shortcutTokens, usePlatform, type ShortcutId } from "@/hooks/useKeyboardShortcuts";
import { COMMUNITY_NAV, MAIN_NAV } from "@/lib/nav";
import { globalSearch } from "@/lib/queries";
import { htmlToText } from "@/lib/sanitize";
import { cn } from "@/lib/utils";

type SectionId = "go" | "posts" | "reels" | "articles" | "calendar" | "groups" | "pages" | "people" | "footer";

type Item = {
  id: string;
  section: SectionId;
  label: string;
  sub?: string | undefined;
  icon: LucideIcon;
  /** รูปโปรไฟล์/โลโก้ (ถ้ามีจะแสดงแทนไอคอน) */
  avatar?: string | null;
  username?: string;
  keys?: string[];
  run: () => void;
};

/** ลำดับและชื่อหมวดที่ใช้ค้นหา (ครบ 7 หมวด + ทางลัดตอนยังไม่พิมพ์) */
const SECTIONS: Record<Exclude<SectionId, "footer">, { title: string; icon: LucideIcon }> = {
  go: { title: "ไปยังหน้า", icon: Search },
  posts: { title: "โพสต์", icon: FileText },
  reels: { title: "รีล", icon: Clapperboard },
  articles: { title: "สารานุกรมเสรี", icon: BookOpen },
  calendar: { title: "ปฏิทิน", icon: CalendarDays },
  groups: { title: "กลุ่ม", icon: Users },
  pages: { title: "เพจ", icon: Megaphone },
  people: { title: "ผู้คน", icon: User },
};

const CALENDAR_KEYWORDS = ["ปฏิทิน", "ฝ.ต", "ฝต", "calendar", "วันสำคัญ", "ข้างขึ้น", "ข้างแรม", "ศักราช", "บันทึก"];
const PER_SECTION = 5;

const Kbd = ({ children }: { children: string }) => (
  <kbd className="min-w-5 rounded border border-border bg-secondary px-1 py-px text-center font-mono text-[0.65rem] text-secondary-foreground">
    {children}
  </kbd>
);

/**
 * Command Palette: ค้นหา 7 หมวด + ทางลัดตั้งค่าติดล่างเสมอ
 * - เดสก์ท็อป: กลางจอ · มือถือ: ติดขอบบน (top-3) กันคีย์บอร์ดบังผลลัพธ์
 * - ไม่พึ่ง cmdk / ui/command (ไม่ต้องมีแพ็กเกจเพิ่ม) · ลูกศรขึ้น/ลง เลือก · Enter เปิด · Esc ปิด
 */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { profile, session } = useAuth();
  const navigate = useNavigate();
  const { isMac } = usePlatform();

  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(term.trim()), 250);
    return () => window.clearTimeout(t);
  }, [term]);

  // ปิดแล้วล้างคำค้น
  useEffect(() => {
    if (!open) {
      setTerm("");
      setDebounced("");
      setActive(0);
    }
  }, [open]);

  // มือถือ: ปิดแป้นพิมพ์แล้วปิดกล่องค้นหาด้วย
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv || !window.matchMedia("(pointer: coarse)").matches) return;
    let base = vv.height;
    let shown = false;
    const onResize = () => {
      base = Math.max(base, vv.height);
      if (vv.height < base - 150) shown = true;
      else if (shown && vv.height > base - 60) {
        shown = false;
        // ถ้าโฟกัสย้ายไปปุ่มอื่น (เช่น เมนูสถานะ) ไม่ต้องปิด
        if (document.activeElement?.tagName !== "BUTTON") onOpenChange(false);
      }
    };
    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, [open, onOpenChange]);

  const searching = debounced.length >= 2;
  // queryKey เดียวกับ SearchBox เดิม ["search", คำค้น] จึงใช้แคชร่วมกันได้
  const { data, isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => globalSearch(debounced),
    enabled: open && searching,
    staleTime: 30_000,
  });

  const results = useMemo<Item[]>(() => {
    const items: Item[] = [];
    const q = term.trim().toLowerCase();
    const calendarItem: Item = {
      id: "calendar",
      section: "calendar",
      label: "ปฏิทินศักราชฝาแตก (ฝ.ต.)",
      sub: "ข้างขึ้น/ข้างแรม วันสำคัญ และบันทึกรายวัน",
      icon: CalendarDays,
      run: () => void navigate({ to: "/calendarft" }),
    };

    if (!q) {
      // ยังไม่พิมพ์: ทางลัดไปยังหน้าหลัก (แสดงเลขคีย์ลัด 1–9)
      for (const n of MAIN_NAV) {
        items.push({
          id: `go-${n.to}`, section: "go", label: n.label, icon: n.icon, keys: [n.key],
          run: () => void navigate({ to: n.to }),
        });
      }
      for (const c of COMMUNITY_NAV) {
        items.push({
          id: `go-${c.to}`, section: "go", label: c.label, icon: c.icon, keys: [c.key],
          run: () => void navigate({ to: c.to }),
        });
      }
      return items;
    }

    if (!searching) return items; // พิมพ์ได้ 1 ตัวอักษร: รอให้ครบ 2 ตัว

    if (data) {
      for (const p of data.posts.slice(0, PER_SECTION))
        items.push({
          id: `post-${p.id}`, section: "posts", icon: FileText,
          label: p.title ?? (htmlToText(p.content_html).slice(0, 90) || "โพสต์"),
          sub: p.author?.username ? `โดย @${p.author.username}` : undefined,
          run: () => void navigate({ to: "/post/$id", params: { id: p.id } }),
        });
      for (const r of data.reels.slice(0, PER_SECTION))
        items.push({
          id: `reel-${r.id}`, section: "reels", icon: Clapperboard,
          label: r.title ?? (htmlToText(r.content_html).slice(0, 90) || "รีล"),
          sub: r.author?.username ? `โดย @${r.author.username}` : undefined,
          run: () => void navigate({ to: "/reels", search: { r: r.id } }),
        });
      for (const a of data.articles.slice(0, PER_SECTION)) {
        const slug = a.slug;
        if (!slug) continue;
        items.push({
          id: `art-${a.id}`, section: "articles", icon: BookOpen, label: a.title ?? "บทความ",
          run: () => void navigate({ to: "/encyclopedia/$slug", params: { slug } }),
        });
      }
    }
    // ปฏิทิน: ค้นตามคำสำคัญของปฏิทิน (เนื้อหาบันทึกในปฏิทินต้องรู้โครงตาราง calendarft_notes)
    if (CALENDAR_KEYWORDS.some((k) => k.toLowerCase().includes(q) || q.includes(k.toLowerCase()))) {
      items.push(calendarItem);
    }
    if (data) {
      for (const g of data.groups.slice(0, PER_SECTION))
        items.push({
          id: `grp-${g.id}`, section: "groups", icon: Users, label: g.name, avatar: g.avatar_url,
          run: () => void navigate({ to: "/groups" }),
        });
      for (const p of data.pages.slice(0, PER_SECTION))
        items.push({
          id: `pg-${p.id}`, section: "pages", icon: Megaphone, label: p.name, avatar: p.avatar_url,
          run: () => void navigate({ to: "/pages/$slug", params: { slug: p.slug } }),
        });
      for (const u of data.profiles.slice(0, PER_SECTION))
        items.push({
          id: `usr-${u.id}`, section: "people", icon: User, label: `@${u.username}`, avatar: u.avatar_url,
          username: u.username,
          run: () => void navigate({ to: "/profile/$username", params: { username: u.username } }),
        });
    }
    return items;
  }, [term, searching, data, navigate]);

  // ทางลัดตั้งค่า (ติดล่างเสมอ)
  const footer = useMemo<Item[]>(() => {
    const keysOf = (id: ShortcutId) => [...shortcutTokens(id, isMac)];
    if (!profile) {
      return session
        ? []
        : [{ id: "f-login", section: "footer", label: "เข้าสู่ระบบ", icon: LogIn, run: () => void navigate({ to: "/auth" }) } as Item];
    }
    return [
      {
        id: "f-profile", section: "footer", label: "โปรไฟล์ของฉัน", icon: User, keys: keysOf("profile"),
        run: () => void navigate({ to: "/profile/$username", params: { username: profile.username } }),
      },
      {
        id: "f-settings", section: "footer", label: "ตั้งค่าบัญชี", icon: Settings, keys: keysOf("settings"),
        run: () => void navigate({ to: "/settings" }),
      },
    ];
  }, [profile, session, isMac, navigate]);

  const all = useMemo(() => [...results, ...footer], [results, footer]);

  // รายการเปลี่ยน -> กลับไปรายการแรก
  useEffect(() => setActive(0), [results.length, debounced]);
  useEffect(() => {
    document.getElementById(`cp-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const select = (item: Item | undefined) => {
    if (!item) return;
    onOpenChange(false);
    item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (all.length) setActive((i) => (i + 1) % all.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (all.length) setActive((i) => (i - 1 + all.length) % all.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(all[active]);
    }
  };

  const row = (item: Item, index: number) => {
    const isActive = index === active;
    return (
      <button
        key={item.id}
        id={`cp-opt-${index}`}
        type="button"
        role="option"
        aria-selected={isActive}
        onMouseMove={() => setActive(index)}
        onClick={() => select(item)}
        className={cn(
          "group flex w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm sm:gap-3 sm:py-2",
          isActive ? "bg-secondary" : "hover:bg-secondary/60",
        )}
      >
        {item.avatar !== undefined ? (
          <UserAvatar value={item.avatar} size={28} />
        ) : (
          <item.icon className="size-4 shrink-0 text-muted-foreground sm:size-5" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <span className="truncate">{item.label}</span>
            {item.username && <VerifiedBadge username={item.username} />}
          </span>
          {item.sub && <span className="block truncate text-xs text-muted-foreground">{item.sub}</span>}
        </span>
        {item.keys && (
          <span className="flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100">
            {item.keys.map((k, i) => (
              <Kbd key={`${k}-${i}`}>{k}</Kbd>
            ))}
          </span>
        )}
      </button>
    );
  };

  const hasQuery = term.trim().length > 0;
  const loading = searching && isFetching && !data;
  const empty = searching && !isFetching && results.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          // มือถือ: ติดขอบบน · เดสก์ท็อป: กลางจอ
          "flex max-h-[calc(50dvh-0.75rem)] flex-col sm:max-h-none top-3 left-3 right-3 w-auto max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-2xl border-border bg-card p-0",
          "sm:top-1/2 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2",
          "[&>button]:hidden",
        )}
      >
        <DialogTitle className="sr-only">ค้นหา</DialogTitle>
        <DialogDescription className="sr-only">
          ค้นหาโพสต์ รีล สารานุกรมเสรี ปฏิทิน กลุ่ม เพจ และผู้คน
        </DialogDescription>

        <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 sm:px-4 sm:py-3">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="ค้นหาโพสต์ รีล ผู้คน กลุ่ม เพจ…"
            aria-label="ค้นหา"
            role="combobox"
            aria-expanded
            aria-controls="cp-list"
            aria-activedescendant={all.length ? `cp-opt-${active}` : undefined}
            className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {isFetching && searching && <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />}
          <button type="button" aria-label="ปิดการค้นหา" onClick={() => onOpenChange(false)} className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary sm:hidden">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div id="cp-list" role="listbox" aria-label="ผลการค้นหา" className="min-h-0 flex-1 overflow-y-auto overscroll-contain sm:overflow-visible">
          <div className={cn("p-1.5 sm:max-h-[min(50dvh,24rem)] sm:min-h-16 sm:overflow-y-auto", !hasQuery && "grid grid-cols-2 sm:block")}>
            {hasQuery && !searching && <p className="p-3 text-sm text-muted-foreground">พิมพ์อย่างน้อย 2 ตัวอักษร</p>}
            {loading && (
              <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> กำลังค้นหา…
              </p>
            )}
            {empty && (
              <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
                <Sprout className="size-4" aria-hidden /> ไม่พบผลลัพธ์ สำหรับ “{debounced}”
              </p>
            )}

            {results.map((item, i) => {
              const prev = results[i - 1];
              const heading =
                !prev || prev.section !== item.section ? SECTIONS[item.section as Exclude<SectionId, "footer">] : null;
              return (
                <Fragment key={item.id}>
                  {heading && (
                    <p className="col-span-2 flex items-center gap-1.5 px-2.5 pb-1 pt-1 sm:pt-2 text-xs font-semibold text-muted-foreground">
                      <heading.icon className="size-3.5" aria-hidden /> {heading.title}
                    </p>
                  )}
                  {row(item, i)}
                </Fragment>
              );
            })}
          </div>

          {/* ตั้งค่า / ทางลัดสำคัญ: ติดล่างและมองเห็นเสมอ */}
          <div className="grid grid-cols-2 border-t border-border bg-secondary/30 p-1.5 sm:block [&>:nth-child(n+4)]:col-span-2">
            <p className="col-span-2 hidden items-center gap-1.5 px-2.5 pb-1 pt-1 sm:flex text-xs font-semibold text-muted-foreground">
              <Settings className="size-3.5" aria-hidden /> ตั้งค่า / ทางลัดสำคัญ
            </p>
            {footer.map((item, i) => row(item, results.length + i))}
            {profile && (
              <>
                <StatusRow />
                <AccountSwitcher onDone={() => onOpenChange(false)} />
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
