import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CalendarDays,
  Check,
  Globe,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Send,
  Share2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ProfileFieldsEditor, type ProfileFields } from "@/components/ProfileFieldsEditor";
import { ProfilePosts, ProfileReels, useProfileIndex } from "@/components/ProfileContent";
import { CardGrid } from "@/components/SgcCards";
import { RouteErrorState } from "@/components/RouteErrorState";
import { MOBILE_CLEARANCE, ProfileSkeleton } from "@/components/skeletons";
import { CoverBanner, UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchFollowCounts,
  fetchFollowStatus,
  fetchProfileByUsername,
  followProfile,
  unfollowProfile,
} from "@/lib/queries";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatDateFT } from "@/lib/ft-date";
import { getStatus } from "@/lib/status";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Textarea } from "@/components/ui/textarea";
import { uploadMedia } from "@/lib/media";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `โปรไฟล์ ${params.username} — Fā Taek Social` },
      { name: "description", content: `ดูโปรไฟล์ ผู้ติดตาม และโพสต์ทั้งหมดของ ${params.username} บน Fā Taek Social` },
      { property: "og:title", content: `โปรไฟล์ ${params.username} — Fā Taek Social` },
      { property: "og:description", content: `โพสต์และประวัติของ ${params.username}` },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { edit?: boolean } => (s["edit"] ? { edit: true } : {}),
  component: ProfilePage,
});

type SocialLink = { label?: string; url?: string };

function ProfilePage() {
  const { username } = Route.useParams();
  const { profile: me, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  // โหมดแก้ไขในหน้าโปรไฟล์ (เห็นผลจริงทันที)
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [bioDraft, setBioDraft] = useState("");
  const [fields, setFields] = useState<ProfileFields>({ username: "", location: "", website: "", links: [] });
  const { edit: wantsEdit } = Route.useSearch();
  const navigate = useNavigate();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  // ล้าง object URL เมื่อเปลี่ยนรูปหรือออกจากหน้า
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);
  useEffect(() => () => { if (coverPreview) URL.revokeObjectURL(coverPreview); }, [coverPreview]);
  // เปิดโปรไฟล์ของคนอื่น/เปลี่ยนหน้า -> ออกจากโหมดแก้ไข
  useEffect(() => { setEditing(false); }, [username]);

  const { data: user, isLoading, isError, fetchStatus, refetch } = useQuery({
    queryKey: ["profile", username],
    queryFn: () => fetchProfileByUsername(username),
  });
  const postIndex = useProfileIndex(user?.id);
  const posts = postIndex.data ?? [];
  const { data: followCounts } = useQuery({
    queryKey: ["follow-counts", user?.id],
    queryFn: () => fetchFollowCounts(user!.id),
    enabled: !!user?.id,
  });
  const { data: followId } = useQuery({
    queryKey: ["follow-status", me?.id, user?.id],
    queryFn: () => fetchFollowStatus(me!.id, user!.id),
    enabled: !!me && !!user && me.id !== user.id,
  });

  const links: SocialLink[] = Array.isArray(user?.social_links) ? (user!.social_links as SocialLink[]) : [];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/profile/${username}`);
      toast.success("คัดลอกลิงก์แล้ว");
    } catch {
      toast.error("คัดลอกไม่สำเร็จ");
    }
  };

  // แชร์โปรไฟล์: ใช้ Web Share API ถ้ามี (มือถือ) ไม่งั้นคัดลอกลิงก์แทน
  const shareProfile = async () => {
    const url = `${window.location.origin}/profile/${username}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: user?.display_name || username, url });
        return;
      } catch {
        // ผู้ใช้ยกเลิกการแชร์ -> ตกไปคัดลอกลิงก์
      }
    }
    void copyLink();
  };

  const inviteFriends = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      toast.success("คัดลอกลิงก์เชิญเพื่อนแล้ว");
    } catch {
      toast.error("คัดลอกไม่สำเร็จ");
    }
  };

  const toggleFollow = async () => {
    if (!me || !user) {
      toast.error("กรุณาเข้าสู่ระบบก่อน");
      return;
    }
    setBusy(true);
    try {
      if (followId) await unfollowProfile(me.id, user.id);
      else await followProfile(me.id, user.id);
      await qc.invalidateQueries({ queryKey: ["follow-status"] });
      await qc.invalidateQueries({ queryKey: ["follows"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    if (!user) return;
    setNameDraft(user.display_name ?? "");
    setBioDraft(user.bio ?? "");
    setFields({
      username: user.username,
      location: user.location ?? "",
      website: user.website ?? "",
      links: (Array.isArray(user.social_links) ? (user.social_links as SocialLink[]) : []).map((l) => ({ label: l.label ?? "", url: l.url ?? "" })),
    });
    setAvatarFile(null);
    setCoverFile(null);
    setAvatarPreview(null);
    setCoverPreview(null);
    setEditing(true);
  };

  // มาจากหน้าตั้งค่า (?edit=true) -> เปิดโหมดแก้ไขทันที
  useEffect(() => {
    if (!wantsEdit || !user || me?.id !== user.id) return;
    startEdit();
    void navigate({ to: "/profile/$username", params: { username }, search: {}, replace: true });
  }, [wantsEdit, user?.id, me?.id]);

  const cancelEdit = () => {
    setEditing(false);
    setAvatarFile(null);
    setCoverFile(null);
    setAvatarPreview(null);
    setCoverPreview(null);
  };

  const pickImage = (file: File | null, kind: "avatar" | "cover") => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("เลือกไฟล์ภาพเท่านั้น");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("ไฟล์ภาพใหญ่เกิน 10 MB");
      return;
    }
    const url = URL.createObjectURL(file);
    if (kind === "avatar") {
      setAvatarFile(file);
      setAvatarPreview(url);
    } else {
      setCoverFile(file);
      setCoverPreview(url);
    }
  };

  const saveEdit = async () => {
    if (!me || !user || me.id !== user.id) return;
    const uname = fields.username.trim();
    if (uname !== user.username && !/^[\p{L}\p{N}._-]{3,32}$/u.test(uname)) {
      toast.error("ชื่อผู้ใช้ต้องมี 3–32 ตัวอักษร (ตัวอักษร ตัวเลข . _ - เท่านั้น)");
      return;
    }
    const links = fields.links.map((l) => ({ label: l.label.trim() || "ลิงก์", url: l.url.trim() })).filter((l) => l.url);
    const urls = [fields.website.trim(), ...links.map((l) => l.url)].filter(Boolean);
    if (urls.some((u) => !/^https?:\/\//i.test(u))) {
      toast.error("เว็บไซต์และลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://");
      return;
    }
    setSaving(true);
    try {
      const patch: { display_name: string | null; bio: string | null; username: string; location: string | null; website: string | null; social_links: { label: string; url: string }[]; avatar_url?: string; cover_url?: string } = {
        username: uname,
        location: fields.location.trim() || null,
        website: fields.website.trim() || null,
        social_links: links,
        display_name: nameDraft.trim().slice(0, 60) || null,
        bio: bioDraft.trim().slice(0, 1000) || null,
      };
      if (avatarFile) {
        const up = await uploadMedia(avatarFile, me.id);
        if (up.type !== "image") throw new Error("รูปโปรไฟล์ต้องเป็นไฟล์ภาพ");
        patch.avatar_url = up.path;
      }
      if (coverFile) {
        const up = await uploadMedia(coverFile, me.id);
        if (up.type !== "image") throw new Error("รูปปกต้องเป็นไฟล์ภาพ");
        patch.cover_url = up.path;
      }
      const { error } = await supabase.from("profiles").update(patch).eq("id", me.id);
      if (error) throw new Error(error.code === "23505" ? "ชื่อผู้ใช้นี้ถูกใช้แล้ว" : error.message);
      await refreshProfile();
      await qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["posts"] });
      toast.success("บันทึกโปรไฟล์แล้ว");
      cancelEdit();
      if (uname !== username) void navigate({ to: "/profile/$username", params: { username: uname }, replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <ProfileSkeleton />
      </AppShell>
    );
  }
  if (!user) {
    const failed = isError || fetchStatus === "paused";
    return (
      <AppShell>
        <div className={MOBILE_CLEARANCE}>
          {failed ? (
            <RouteErrorState title="โหลดโปรไฟล์ไม่สำเร็จ" onRetry={() => refetch()} />
          ) : (
            <RouteErrorState variant="empty" title={`ไม่พบ “${username}”`} />
          )}
        </div>
      </AppShell>
    );
  }

  const isMe = me?.id === user.id;
  const editMode = editing && isMe;
  const followers = followCounts?.followers ?? 0;
  const following = followCounts?.following ?? 0;
  const postsOnly = posts.filter((p) => p.kind !== "reel");
  const reelsOnly = posts.filter((p) => p.kind === "reel");

  return (
    <AppShell>
      <div className={`space-y-6 ${MOBILE_CLEARANCE}`}>
        <section className="grid gap-6 lg:grid-cols-2">
          {/* มือถือ: ปกอยู่บน / เดสก์ท็อป: ปกอยู่ฝั่งขวา */}
          <div className="relative lg:order-2">
            {editMode && coverPreview ? (
              <div className="h-44 overflow-hidden rounded-3xl bg-muted sm:h-56 lg:h-[340px]">
                <img src={coverPreview} alt="" className="size-full object-cover" />
              </div>
            ) : (
              <CoverBanner
                value={user.cover_url}
                className="h-44 rounded-3xl border-0 bg-muted sm:h-56 lg:h-[340px]"
              />
            )}
            {editMode && (
              <>
                <input
                  ref={coverInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    pickImage(e.target.files?.[0] ?? null, "cover");
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => coverInput.current?.click()}
                  className="press absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-foreground/60 px-3 py-1.5 text-xs font-semibold text-background backdrop-blur"
                >
                  <Camera className="size-4" aria-hidden /> เปลี่ยนรูปปก
                </button>
              </>
            )}
          </div>

          <div className="relative -mt-12 space-y-4 lg:order-1 lg:mt-0">
            <div className="flex items-end justify-between px-1">
              <div className="relative">
                {editMode && avatarPreview ? (
                  <span className="inline-grid size-24 overflow-hidden rounded-full border-4 border-background bg-secondary shadow-[var(--shadow-card)]">
                    <img src={avatarPreview} alt="" className="size-full object-cover" />
                  </span>
                ) : (
                  <UserAvatar
                    value={user.avatar_url}
                    size={96}
                    status={user.status}
                    className="border-4 border-background shadow-[var(--shadow-card)]"
                  />
                )}
                {editMode && (
                  <>
                    <input
                      ref={avatarInput}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        pickImage(e.target.files?.[0] ?? null, "avatar");
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      aria-label="เปลี่ยนรูปโปรไฟล์"
                      title="เปลี่ยนรูปโปรไฟล์"
                      onClick={() => avatarInput.current?.click()}
                      className="press absolute inset-0 grid place-items-center rounded-full bg-foreground/35 text-background"
                    >
                      <Camera className="size-6" aria-hidden />
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="คัดลอกลิงก์"
                  title="คัดลอกลิงก์"
                  onClick={() => void copyLink()}
                >
                  <Link2 className="size-5" />
                </Button>
                {isMe && !editMode && (
                  <button
                    type="button"
                    aria-label="แก้ไขโปรไฟล์"
                    title="แก้ไขโปรไฟล์"
                    onClick={startEdit}
                    className="press grid size-10 place-items-center rounded-full hover:bg-secondary"
                  >
                    <Pencil className="size-5" />
                  </button>
                )}
                {editMode && (
                  <>
                    <Button variant="secondary" size="sm" className="gap-1.5 rounded-full" disabled={saving} onClick={cancelEdit}>
                      <X className="size-4" aria-hidden /> ยกเลิก
                    </Button>
                    <Button size="sm" className="gap-1.5 rounded-full" disabled={saving} onClick={() => void saveEdit()}>
                      {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                      บันทึก
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1 px-1">
              {editMode ? (
                <input
                  value={nameDraft}
                  maxLength={60}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder={user.username}
                  aria-label="ชื่อที่แสดง"
                  className="w-full rounded-lg border border-dashed border-primary-deep/50 bg-transparent px-2 py-1 text-3xl font-bold outline-none focus:border-primary-deep"
                />
              ) : (
                <h1 className="flex items-center gap-1.5 text-3xl font-bold">
                  <span className="truncate">{user.display_name || user.username}</span>
                  <VerifiedBadge username={user.username} />
                </h1>
              )}
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>@{user.username}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-foreground">
                  <span className={`size-2 rounded-full ${getStatus(user.status).dot}`} aria-hidden />
                  {getStatus(user.status).label}
                </span>
                <span aria-hidden>·</span>
                <span><b className="text-foreground">{followers}</b> ผู้ติดตาม</span>
              </p>
            </div>

            <div className="space-y-2 px-1 text-sm">
              {editMode ? (
                <div className="space-y-1">
                  <Textarea
                    value={bioDraft}
                    rows={4}
                    maxLength={1000}
                    onChange={(e) => setBioDraft(e.target.value)}
                    placeholder="เล่าเกี่ยวกับตัวคุณ..."
                    aria-label="ประวัติส่วนตัว"
                    className="border-dashed text-sm"
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span />
                    <span>{bioDraft.length}/1000</span>
                  </div>
                </div>
              ) : (
                user.bio && <p className="whitespace-pre-wrap text-muted-foreground">{user.bio}</p>
              )}
              {editMode && <ProfileFieldsEditor value={fields} onChange={setFields} />}
            {!editMode && user.location && (
                <p className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" />{user.location}</p>
              )}
              {!editMode && user.website && (
                <a
                  href={user.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-2 text-primary-deep hover:underline"
                >
                  <Globe className="size-4" />{user.website}
                </a>
              )}
              {!editMode && links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {links.map((l, i) => (
                    <a
                      key={i}
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold hover:bg-accent"
                    >
                      <Link2 className="size-3" />{l.label || l.url}
                    </a>
                  ))}
                </div>
              )}
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" />{formatDateFT(user.created_at)}
              </p>
            </div>

            {/* กล่องสถิติ */}
            <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-3 text-center lg:max-w-md">
              <div>
                <div className="text-xl font-bold">{posts.length}</div>
                <div className="text-xs text-muted-foreground">โพสต์</div>
              </div>
              <div>
                <div className="text-xl font-bold">{followers}</div>
                <div className="text-xs text-muted-foreground">ผู้ติดตาม</div>
              </div>
              <div>
                <div className="text-xl font-bold">{following}</div>
                <div className="text-xs text-muted-foreground">กำลังติดตาม</div>
              </div>
            </div>

            {/* ปุ่มหลัก */}
            <div className="grid grid-cols-2 gap-3 lg:max-w-md">
              <Button
                className="h-12 gap-2 rounded-full bg-foreground text-background hover:bg-foreground/90"
                onClick={() => void shareProfile()}
              >
                <Share2 className="size-4" />แชร์โปรไฟล์
              </Button>
              {isMe ? (
                <Button variant="secondary" className="h-12 gap-2 rounded-full" onClick={() => void inviteFriends()}>
                  <Send className="size-4" />ชวนเพื่อน
                </Button>
              ) : (
                <Button
                  variant={followId ? "secondary" : "default"}
                  className="h-12 gap-2 rounded-full"
                  disabled={busy}
                  onClick={() => void toggleFollow()}
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : followId ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
                  {followId ? "กำลังติดตาม" : "ติดตาม"}
                </Button>
              )}
            </div>
          </div>
        </section>

        <Tabs defaultValue="posts">
          <TabsList
            aria-label="เลือกแสดง"
            className="h-auto w-full justify-start gap-6 rounded-none border-b border-border bg-transparent p-0"
          >
            <TabsTrigger
              value="posts"
              className="rounded-none border-b-2 border-transparent px-1 pb-3 text-base shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-bold data-[state=active]:shadow-none"
            >
              โพสต์ {postsOnly.length}
            </TabsTrigger>
            <TabsTrigger
              value="reels"
              className="rounded-none border-b-2 border-transparent px-1 pb-3 text-base shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-bold data-[state=active]:shadow-none"
            >
              รีล {reelsOnly.length}
            </TabsTrigger>
            <TabsTrigger
              value="sgc"
              className="rounded-none border-b-2 border-transparent px-1 pb-3 text-base shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-bold data-[state=active]:shadow-none"
            >
              ส.ค.ส.
            </TabsTrigger>
          </TabsList>
          <TabsContent value="posts" className="pt-4">
            {postIndex.data ? (
              <ProfilePosts key={user.id} index={postsOnly} />
            ) : postIndex.isError ? (
              <RouteErrorState title="โหลดข้อมูลไม่สำเร็จ" onRetry={() => postIndex.refetch()} />
            ) : (
              <ProfileSkeleton />
            )}
          </TabsContent>
          <TabsContent value="reels" className="pt-4">
            {postIndex.data ? (
              <ProfileReels key={user.id} index={reelsOnly} />
            ) : postIndex.isError ? (
              <RouteErrorState title="โหลดข้อมูลไม่สำเร็จ" onRetry={() => postIndex.refetch()} />
            ) : (
              <ProfileSkeleton />
            )}
          </TabsContent>
          <TabsContent value="sgc" className="pt-4">
            <CardGrid key={user.id} personId={user.id} />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
