import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, FileText, Loader2, Megaphone, Search, Sprout, User, Users } from "lucide-react";

import { globalSearch } from "@/lib/queries";

/** กล่องค้นหาแบบรวม — ค้นหาโพสต์ บทความ ผู้ใช้ กลุ่ม และเพจ */
export function SearchBox({
  className = "",
  autoFocus = false,
}: {
  className?: string;
  autoFocus?: boolean;
}) {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 300);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const { data, isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => globalSearch(debounced),
    enabled: debounced.trim().length >= 2,
    staleTime: 1000 * 30,
  });

  const close = () => {
    setOpen(false);
    setTerm("");
  };

  const total =
    (data?.posts.length ?? 0) +
    (data?.articles.length ?? 0) +
    (data?.profiles.length ?? 0) +
    (data?.groups.length ?? 0) +
    (data?.pages.length ?? 0);

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <div className="flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1.5">
        <Search className="size-4 text-muted-foreground" aria-hidden />
        <input
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          autoFocus={autoFocus}
          placeholder="ค้นหาทุกอย่าง…"
          aria-label="ค้นหา"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {open && term.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-card)] animate-fade-in">
          {isFetching && (
            <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> กำลังค้นหา…
            </p>
          )}
          {!isFetching && total === 0 && (
            <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
              <Sprout className="size-4" /> ไม่พบผลลัพธ์
            </p>
          )}

          {!!data?.profiles.length && (
            <Section icon={User} title="ผู้ใช้">
              {data.profiles.map((p) => (
                <Link
                  key={p.id}
                  to="/profile/$username"
                  params={{ username: p.username }}
                  onClick={close}
                  className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
                >
                  @{p.username}
                </Link>
              ))}
            </Section>
          )}

          {!!data?.groups.length && (
            <Section icon={Users} title="กลุ่ม">
              {data.groups.map((g) => (
                <Link
                  key={g.id}
                  to="/groups"
                  onClick={close}
                  className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
                >
                  {g.name}
                </Link>
              ))}
            </Section>
          )}

          {!!data?.pages.length && (
            <Section icon={Megaphone} title="เพจ">
              {data.pages.map((p) => (
                <Link
                  key={p.id}
                  to="/pages"
                  onClick={close}
                  className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
                >
                  {p.name}
                </Link>
              ))}
            </Section>
          )}

          {!!data?.articles.length && (
            <Section icon={BookOpen} title="สารานุกรมเสรี">
              {data.articles.map((a) => (
                <Link
                  key={a.id}
                  to="/encyclopedia/$slug"
                  params={{ slug: a.slug ?? "" }}
                  onClick={close}
                  className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
                >
                  {a.title ?? "บทความ"}
                </Link>
              ))}
            </Section>
          )}

          {!!data?.posts.length && (
            <Section icon={FileText} title="โพสต์">
              {data.posts.map((p) => (
                <Link
                  key={p.id}
                  to="/post/$id"
                  params={{ id: p.id }}
                  onClick={close}
                  className="block rounded-xl px-3 py-2 text-sm hover:bg-secondary"
                >
                  <span className="line-clamp-2">
                    {p.title ?? p.content_html.replace(/<[^>]*>/g, " ").slice(0, 90)}
                  </span>
                </Link>
              ))}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="py-1">
      <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-muted-foreground">
        <Icon className="size-3.5" /> {title}
      </div>
      {children}
    </div>
  );
}
