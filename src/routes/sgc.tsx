import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { CardForm, CardGrid } from "@/components/SgcCards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { searchProfiles, type MiniProfile } from "@/lib/queries";
import { ALBUM_SELECT, db, must, type Album, type PostMode } from "@/lib/sgc";

export const Route = createFileRoute("/sgc")({
  head: () => ({ meta: [{ title: "ส.ค.ส. — Fā Taek Social" }] }),
  validateSearch: (s: Record<string, unknown>): { album?: string } =>
    typeof s["album"] === "string" ? { album: s["album"] } : {},
  component: SgcPage,
});

const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ");

function UserSearch({ label, onPick }: { label: string; onPick: (p: MiniProfile) => void }) {
  const [term, setTerm] = useState("");
  const { data = [] } = useQuery({
    queryKey: ["sgc-users", term],
    queryFn: () => searchProfiles(term, "00000000-0000-0000-0000-000000000000"),
    enabled: !!term.trim(),
  });
  return (
    <div className="space-y-1">
      <Input aria-label={label} placeholder={label} value={term} onChange={(e) => setTerm(e.target.value)} />
      <div className="flex flex-wrap gap-1">
        {data.map((p) => (
          <Button key={p.id} type="button" size="sm" variant="secondary" onClick={() => { onPick(p); setTerm(""); }}>
            {p.username}
          </Button>
        ))}
      </div>
    </div>
  );
}

function SgcPage() {
  const { profile, loading } = useAuth();
  const { album: albumId } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [person, setPerson] = useState<MiniProfile | null>(null);

  const albums = useQuery({
    queryKey: ["sgc-albums"],
    queryFn: async () => {
      const { data, error } = await db.from("sgc_albums").select(ALBUM_SELECT).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data as Album[];
    },
  }).data ?? [];
  const album = albums.find((a) => a.id === albumId);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !title.trim()) return void toast.error("ตั้งชื่ออัลบั้มก่อน");
    try {
      const rows = (await must(
        db.from("sgc_albums").insert({ title: title.trim(), owner_id: profile.id, person_id: person?.id ?? profile.id }).select("id"),
      )) as { id: string }[];
      await qc.invalidateQueries({ queryKey: ["sgc-albums"] });
      setTitle(""); setPerson(null);
      void navigate({ to: "/sgc", search: { album: rows[0]!.id } });
    } catch (err) { fail(err); }
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl space-y-4 p-4 pb-28">
        <h1 className="text-2xl font-bold">ส.ค.ส.</h1>
        {album ? (
          <>
            <Link to="/sgc" search={{}} className="text-sm underline">กลับไปอัลบั้มทั้งหมด</Link>
            <h2 className="text-xl font-bold">
              {album.title} ของ{" "}
              <Link to="/profile/$username" params={{ username: album.person.username }} className="underline">{album.person.username}</Link>
            </h2>
            <AlbumTools key={album.id} album={album} />
            <CardGrid albumId={album.id} />
          </>
        ) : (
          <>
            {profile ? (
              <form onSubmit={create} className="space-y-2 rounded-2xl border border-border p-3">
                <h2 className="font-bold">สร้างอัลบั้มก่อนลงรูป</h2>
                <Input aria-label="ชื่ออัลบั้ม" placeholder="ชื่ออัลบั้ม" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
                <p className="text-sm">อัลบั้มของ: <b>{person?.username ?? `${profile.username} (ฉัน)`}</b></p>
                <UserSearch label="ค้นหาชื่อผู้ใช้ หากเป็นอัลบั้มของคนอื่น" onPick={setPerson} />
                <Button type="submit">สร้างอัลบั้ม</Button>
              </form>
            ) : (
              !loading && <Link to="/auth" className="underline">เข้าสู่ระบบเพื่อสร้างอัลบั้มและลง ส.ค.ส.</Link>
            )}
            <ul className="space-y-2">
              {albums.map((a) => (
                <li key={a.id}>
                  <Link to="/sgc" search={{ album: a.id }} className="block rounded-xl border border-border p-3 hover:bg-secondary">
                    <b>{a.title}</b>
                    <span className="block text-sm text-muted-foreground">อัลบั้มของ {a.person.username}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </AppShell>
  );
}

/** ตั้งค่าอัลบั้ม (เจ้าของ) และฟอร์มลงรูป (ผู้มีสิทธิ์) */
function AlbumTools({ album }: { album: Album }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState(album.title);
  const owner = profile?.id === album.owner_id;

  const members = useQuery({
    queryKey: ["sgc-members", album.id],
    queryFn: async () => {
      const { data, error } = await db.from("sgc_album_members")
        .select("user_id, user:profiles!sgc_album_members_user_id_fkey(username)").eq("album_id", album.id);
      if (error) throw new Error(error.message);
      return data as { user_id: string; user: { username: string } }[];
    },
  }).data ?? [];

  const canPost = !!profile && (owner || album.post_mode === "everyone" ||
    (album.post_mode === "selected" && members.some((m) => m.user_id === profile.id)));

  const run = async (q: Parameters<typeof must>[0]) => {
    try {
      await must(q);
      await qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith("sgc-") });
      return true;
    } catch (err) { fail(err); return false; }
  };
  const update = (patch: { title?: string; post_mode?: PostMode }) =>
    run(db.from("sgc_albums").update(patch).eq("id", album.id).select("id"));
  const remove = async () => {
    if (!window.confirm("ลบอัลบั้มนี้และ ส.ค.ส. ทั้งหมดในอัลบั้ม?")) return;
    if (await run(db.from("sgc_albums").delete().eq("id", album.id).select("id"))) void navigate({ to: "/sgc", search: {} });
  };

  return (
    <>
      {owner && (
        <details className="rounded-2xl border border-border p-3">
          <summary className="cursor-pointer font-semibold">ตั้งค่าอัลบั้ม</summary>
          <div className="mt-3 space-y-2">
            <div className="flex gap-2">
              <Input aria-label="ชื่ออัลบั้ม" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
              <Button variant="secondary" disabled={!title.trim()} onClick={() => update({ title: title.trim() })}>เปลี่ยนชื่อ</Button>
            </div>
            <label className="block text-sm">
              ใครลงรูปได้
              <select className="w-full rounded-md border border-input bg-background p-2" value={album.post_mode}
                onChange={(e) => update({ post_mode: e.target.value as PostMode })}>
                <option value="me">เฉพาะฉัน</option>
                <option value="selected">ฉันและคนที่เลือก</option>
                <option value="everyone">สมาชิกทุกคน</option>
              </select>
            </label>
            {album.post_mode === "selected" && (
              <>
                <UserSearch label="ค้นหาคนที่จะให้ลงรูป"
                  onPick={(p) => run(db.from("sgc_album_members").upsert({ album_id: album.id, user_id: p.id }).select())} />
                {members.map((m) => (
                  <Button key={m.user_id} size="sm" variant="secondary" className="mr-1"
                    onClick={() => run(db.from("sgc_album_members").delete().eq("album_id", album.id).eq("user_id", m.user_id).select())}>
                    เอา {m.user.username} ออก
                  </Button>
                ))}
              </>
            )}
          </div>
        </details>
      )}
      {(owner || profile?.id === album.person_id) && <Button variant="ghost" onClick={remove}>ลบอัลบั้ม</Button>}
      {canPost ? <CardForm albumId={album.id} /> : <p className="text-sm text-muted-foreground">คุณยังไม่มีสิทธิ์ลงรูปในอัลบั้มนี้</p>}
    </>
  );
}
