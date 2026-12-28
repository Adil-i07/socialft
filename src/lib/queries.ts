import { supabase } from "@/integrations/supabase/client";

export type PostRow = {
  id: string;
  author_id: string;
  kind: string;
  title: string | null;
  slug: string | null;
  content_html: string;
  /** ข้อความต้นฉบับ (ภาษา FT/.md) ของโพสต์ใหม่; โพสต์เก่าเป็น null */
  content_src?: string | null;
  content_mode?: string | null;
  media_url: string | null;
  media_type: string | null;
  embed_html: string | null;
  page_id: string | null;
  ect_party_id: string | null;
  group_id: string | null;
  visibility: string;
  created_at: string;
  author: { id: string; username: string; avatar_url: string | null; status?: string | null } | null;
  page: { id: string; name: string; slug: string; avatar_url: string | null } | null;
  ect_party: { id: string; name: string; slug: string } | null;
  group: { id: string; name: string; slug: string; avatar_url: string | null } | null;
  likes: { user_id: string }[];
  comments: { id: string }[];
};

const POST_SELECT =
  "*, author:profiles!posts_author_id_fkey(id,username,avatar_url,status), page:pages!posts_page_id_fkey(id,name,slug,avatar_url), ect_party:ect_parties(id,name,slug), group:groups(id,name,slug,avatar_url), likes(user_id), comments(id)";

export async function fetchPosts(kind: "post" | "encyclopedia" = "post") {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("kind", kind)
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

/** โพสต์จากบัญชีที่ผู้ใช้ติดตามเท่านั้น */
export async function fetchFollowingPosts(userId: string, kind: "post" | "encyclopedia" = "post") {
  const { data: followRows, error: followError } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", userId);
  if (followError) throw followError;
  const ids = (followRows ?? []).map((r) => r.followee_id);
  if (!ids.length) return [] as PostRow[];
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("kind", kind)
    .eq("visibility", "public")
    .in("author_id", ids)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

/** จำนวนโพสต์ที่โหลดต่อครั้งในฟีด */
export const FEED_PAGE_SIZE = 5;

/** โหลดโพสต์ทีละหน้า ใช้ created_at ของโพสต์สุดท้ายเป็น cursor (before) กันโพสต์ซ้ำเวลามีโพสต์ใหม่เข้ามา */
export async function fetchPostsPage(before?: string, kind: "post" | "encyclopedia" = "post") {
  let q = supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("kind", kind)
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(FEED_PAGE_SIZE);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

/** โพสต์จากบัญชีที่ติดตาม ทีละหน้า */
export async function fetchFollowingPostsPage(
  userId: string,
  before?: string,
  kind: "post" | "encyclopedia" = "post",
) {
  const { data: followRows, error: followError } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", userId);
  if (followError) throw followError;
  const ids = (followRows ?? []).map((r) => r.followee_id);
  if (!ids.length) return [] as PostRow[];
  let q = supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("kind", kind)
    .eq("visibility", "public")
    .in("author_id", ids)
    .order("created_at", { ascending: false })
    .limit(FEED_PAGE_SIZE);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

export async function fetchArticleBySlug(slug: string) {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("kind", "encyclopedia")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as unknown as PostRow | null;
}

export type CommentRow = {
  id: string;
  content: string;
  created_at: string;
  author_id: string;
  parent_id: string | null;
  author: { id: string; username: string; avatar_url: string | null } | null;
};

export async function fetchComments(postId: string) {
  const { data, error } = await supabase
    .from("comments")
    .select(
      "id,content,created_at,author_id,parent_id, author:profiles!comments_author_id_fkey(id,username,avatar_url)",
    )
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as CommentRow[];
}

/* ───────────── ลิงก์ LINE จากโปรไฟล์ ───────────── */

export type SocialLink = { label?: string; url?: string };

/** ดึงลิงก์ LINE จาก social_links ของโปรไฟล์ (รองรับ line.me / liff / line:// / @id) */
export function lineLinkFrom(socialLinks: unknown): string | null {
  const links: SocialLink[] = Array.isArray(socialLinks) ? (socialLinks as SocialLink[]) : [];
  for (const l of links) {
    const url = (l?.url ?? "").trim();
    const label = (l?.label ?? "").toLowerCase();
    if (!url && !label) continue;
    const isLine =
      label.includes("line") ||
      label.includes("ไลน์") ||
      /^line:\/\//i.test(url) ||
      url.includes("line.me");
    if (!isLine) continue;
    if (!url) continue;
    if (/^https?:\/\//i.test(url) || /^line:\/\//i.test(url)) return url;
    // เป็น LINE ID เช่น @fataek
    return `https://line.me/R/ti/p/${encodeURIComponent(url)}`;
  }
  return null;
}

export async function fetchGroups() {
  const { data, error } = await supabase
    .from("groups")
    .select("*, members:group_members(user_id)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPages() {
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export type NotificationRow = {
  id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
  post_id: string | null;
  actor: { id: string; username: string; avatar_url: string | null } | null;
};

export async function fetchNotifications() {
  const { data, error } = await supabase
    .from("notifications")
    .select("id,type,message,is_read,created_at,post_id, actor:profiles!notifications_actor_id_fkey(id,username,avatar_url)")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as unknown as NotificationRow[];
}

export function slugify(input: string) {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || `entry-${Date.now()}`
  );
}

/* ───────────── โปรไฟล์ ───────────── */

export async function fetchProfileByUsername(username: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id,username,display_name,avatar_url,cover_url,bio,website,location,social_links,roles,status,created_at",
    )
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ใหม่: ดึงโปรไฟล์โดย id (ใช้ในหน้าเพื่อน/โปรไฟล์เพื่ออ่าน social_links)
export async function fetchProfileById(id: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id,username,display_name,avatar_url,cover_url,bio,website,location,social_links,roles,status,created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchPostsByAuthor(authorId: string) {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("author_id", authorId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

/* ───────────── ข้อความ / แชท ───────────── */

export type MiniProfile = { id: string; username: string; avatar_url: string | null };

export type ConversationRow = {
  id: string;
  last_message_at: string;
  last_read_at: string;
  others: MiniProfile[];
  lastMessage: string | null;
  unread: boolean;
};

export async function fetchConversations(userId: string): Promise<ConversationRow[]> {
  const { data: mine, error } = await supabase
    .from("conversation_participants")
    .select("conversation_id,last_read_at, conversation:conversations(id,last_message_at)")
    .eq("user_id", userId);
  if (error) throw error;

  const rows = (mine ?? []) as unknown as {
    conversation_id: string;
    last_read_at: string;
    conversation: { id: string; last_message_at: string } | null;
  }[];
  const ids = rows.map((r) => r.conversation_id);
  if (ids.length === 0) return [];

  const [{ data: parts }, { data: msgs }] = await Promise.all([
    supabase
      .from("conversation_participants")
      .select("conversation_id,user_id, profile:profiles!conversation_participants_user_id_fkey(id,username,avatar_url)")
      .in("conversation_id", ids),
    supabase
      .from("messages")
      .select("conversation_id,content,created_at")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false }),
  ]);

  const partsByConv = new Map<string, MiniProfile[]>();
  for (const p of (parts ?? []) as unknown as {
    conversation_id: string;
    user_id: string;
    profile: MiniProfile | null;
  }[]) {
    if (p.user_id === userId || !p.profile) continue;
    const list = partsByConv.get(p.conversation_id) ?? [];
    list.push(p.profile);
    partsByConv.set(p.conversation_id, list);
  }

  const lastByConv = new Map<string, { content: string; created_at: string }>();
  for (const m of (msgs ?? []) as { conversation_id: string; content: string; created_at: string }[]) {
    if (!lastByConv.has(m.conversation_id)) lastByConv.set(m.conversation_id, m);
  }

  return rows
    .map((r) => {
      const last = lastByConv.get(r.conversation_id) ?? null;
      const lastAt = r.conversation?.last_message_at ?? last?.created_at ?? r.last_read_at;
      return {
        id: r.conversation_id,
        last_message_at: lastAt,
        last_read_at: r.last_read_at,
        others: partsByConv.get(r.conversation_id) ?? [],
        lastMessage: last?.content ?? null,
        unread: !!last && new Date(last.created_at) > new Date(r.last_read_at),
      };
    })
    .sort((a, b) => +new Date(b.last_message_at) - +new Date(a.last_message_at));
}

export type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export async function fetchMessages(conversationId: string) {
  const { data, error } = await supabase
    .from("messages")
    .select("id,conversation_id,sender_id,content,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) throw error;
  return (data ?? []) as MessageRow[];
}

/** หาห้องสนทนาแบบตัวต่อตัว ถ้ายังไม่มีก็สร้างใหม่ */
export async function getOrCreateConversation(meId: string, otherId: string) {
  const { data: mine } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("user_id", meId);
  const ids = (mine ?? []).map((r) => r.conversation_id);
  if (ids.length) {
    const { data: shared } = await supabase
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", otherId)
      .in("conversation_id", ids);
    if (shared && shared.length) return shared[0]!.conversation_id;
  }

  const { data: conv, error } = await supabase
    .from("conversations")
    .insert({ created_by: meId })
    .select("id")
    .single();
  if (error) throw error;
  const { error: pErr } = await supabase.from("conversation_participants").insert([
    { conversation_id: conv.id, user_id: meId },
    { conversation_id: conv.id, user_id: otherId },
  ]);
  if (pErr) throw pErr;
  return conv.id;
}

export async function searchProfiles(term: string, excludeId: string) {
  const q = term.trim();
  if (!q) return [] as MiniProfile[];
  const { data, error } = await supabase
    .from("profiles")
    .select("id,username,avatar_url")
    .ilike("username", `%${q}%`)
    .neq("id", excludeId)
    .limit(10);
  if (error) throw error;
  return (data ?? []) as MiniProfile[];
}

/* ───────────── โพสต์เดี่ยว (ลิงก์แชร์) ───────────── */

export async function fetchPostById(id: string) {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as unknown as PostRow | null;
}

/* ───────────── ระบบติดตาม ───────────── */

export type FollowRow = {
  id: string;
  follower_id: string;
  followee_id: string;
  created_at: string;
  follower: MiniProfile | null;
  followee: MiniProfile | null;
};

export async function fetchFollows(userId: string) {
  const { data, error } = await supabase
    .from("follows")
    .select(
      "id,follower_id,followee_id,created_at, follower:profiles!follows_follower_id_fkey(id,username,avatar_url), followee:profiles!follows_followee_id_fkey(id,username,avatar_url)",
    )
    .or(`follower_id.eq.${userId},followee_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as FollowRow[];
}

/** จำนวนผู้ติดตาม/กำลังติดตามของโปรไฟล์ใดๆ (ผ่าน RPC เพื่อไม่ต้องอ่านตาราง follows ของคนอื่น) */
export async function fetchFollowCounts(userId: string) {
  const { data, error } = await supabase
    .rpc("follow_counts", { _profile_id: userId })
    .single();
  if (error) throw error;
  return data as unknown as { followers: number; following: number };
}

export async function fetchFollowStatus(followerId: string, followeeId: string) {
  const { data, error } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_id", followerId)
    .eq("followee_id", followeeId)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

export async function followProfile(followerId: string, followeeId: string) {
  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: followerId, followee_id: followeeId });
  if (error) throw error;
}

export async function unfollowProfile(followerId: string, followeeId: string) {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("followee_id", followeeId);
  if (error) throw error;
}

/** @deprecated Compatibility layer while the remaining social screens move to follows. */
export type FriendshipRow = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  created_at: string;
  requester: (MiniProfile & { social_links?: unknown }) | null;
  addressee: (MiniProfile & { social_links?: unknown }) | null;
};

/** @deprecated Use fetchFollows. */
export async function fetchFriendships(userId: string) {
  const { data, error } = await supabase
    .from("friendships")
    .select(
      "id,requester_id,addressee_id,status,created_at, requester:profiles!friendships_requester_id_fkey(id,username,avatar_url,social_links), addressee:profiles!friendships_addressee_id_fkey(id,username,avatar_url,social_links)",
    )
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as FriendshipRow[];
}

/** @deprecated Use followProfile. */
export async function sendFriendRequest(meId: string, otherId: string) {
  return followProfile(meId, otherId);
}

/** @deprecated Friend requests are no longer created. */
export async function respondFriendRequest(id: string, status: "accepted" | "declined") {
  const { error } = await supabase
    .from("friendships")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

/** @deprecated Legacy friendships remain available until their screen is replaced. */
export async function removeFriendship(id: string) {
  const { error } = await supabase.from("friendships").delete().eq("id", id);
  if (error) throw error;
}

/* ───────────── ค้นหาทุกอย่าง ───────────── */

export type SearchResults = {
  posts: PostRow[];
  reels: PostRow[];
  articles: PostRow[];
  profiles: MiniProfile[];
  groups: { id: string; name: string; slug: string; avatar_url: string | null }[];
  pages: { id: string; name: string; slug: string; avatar_url: string | null }[];
};

export async function globalSearch(term: string): Promise<SearchResults> {
  const q = term.trim();
  const empty: SearchResults = { posts: [], reels: [], articles: [], profiles: [], groups: [], pages: [] };
  if (q.length < 2) return empty;
  const like = `%${q}%`;

  const [postsRes, profilesRes, groupsRes, pagesRes] = await Promise.all([
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("visibility", "public")
      .or(`content_html.ilike.${like},title.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("profiles")
      .select("id,username,display_name,avatar_url")
      .or(`username.ilike.${like},display_name.ilike.${like}`)
      .limit(10),
    supabase.from("groups").select("id,name,slug,avatar_url").ilike("name", like).limit(10),
    supabase.from("pages").select("id,name,slug,avatar_url").ilike("name", like).limit(10),
  ]);

  const all = ((postsRes.data ?? []) as unknown as PostRow[]);
  return {
    posts: all.filter((p) => p.kind !== "encyclopedia" && p.kind !== "reel"),
    reels: all.filter((p) => p.kind === "reel"),
    articles: all.filter((p) => p.kind === "encyclopedia"),
    profiles: (profilesRes.data ?? []) as unknown as MiniProfile[],
    groups: (groupsRes.data ?? []) as SearchResults["groups"],
    pages: (pagesRes.data ?? []) as SearchResults["pages"],
  };
}

/* ───────────── แก้ไข/ลบ กลุ่มและเพจ ───────────── */

export async function updateCommunity(
  table: "groups" | "pages",
  id: string,
  patch: { name?: string; slug?: string; description?: string | null; category?: string | null },
) {
  const { error } = await supabase.from(table).update(patch as never).eq("id", id);
  if (error) throw error;
}

export async function deleteCommunity(table: "groups" | "pages", id: string) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
}

/* ───────────── แดชบอร์ดกลุ่ม/เพจของฉัน ───────────── */

export type MyCommunity = {
  kind: "group" | "page";
  id: string;
  name: string;
  slug: string;
  description: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  role: "owner" | "member";
  posts: { id: string; title: string | null; content_html: string; created_at: string }[];
};

export async function fetchMyCommunities(userId: string): Promise<MyCommunity[]> {
  const [ownedGroups, memberships, ownedPages] = await Promise.all([
    supabase.from("groups").select("*").eq("owner_id", userId),
    supabase.from("group_members").select("group_id, group:groups(*)").eq("user_id", userId),
    supabase.from("pages").select("*").eq("owner_id", userId),
  ]);
  if (ownedGroups.error) throw ownedGroups.error;
  if (memberships.error) throw memberships.error;
  if (ownedPages.error) throw ownedPages.error;

  const map = new Map<string, MyCommunity>();
  const push = (kind: "group" | "page", row: Record<string, unknown>, role: "owner" | "member") => {
    if (!row) return;
    const id = row["id"] as string;
    const key = `${kind}:${id}`;
    if (map.has(key)) return;
    map.set(key, {
      kind,
      id,
      name: (row["name"] as string) ?? "",
      slug: (row["slug"] as string) ?? "",
      description: (row["description"] as string | null) ?? null,
      avatar_url: (row["avatar_url"] as string | null) ?? null,
      cover_url: (row["cover_url"] as string | null) ?? null,
      role,
      posts: [],
    });
  };

  (ownedGroups.data ?? []).forEach((g) => push("group", g as never, "owner"));
  (memberships.data ?? []).forEach((m) => {
    const g = (m as unknown as { group: Record<string, unknown> | null }).group;
    if (g) push("group", g, "member");
  });
  (ownedPages.data ?? []).forEach((p) => push("page", p as never, "owner"));

  const list = [...map.values()];
  const groupIds = list.filter((c) => c.kind === "group").map((c) => c.id);
  const pageIds = list.filter((c) => c.kind === "page").map((c) => c.id);

  const [gPosts, pPosts] = await Promise.all([
    groupIds.length
      ? supabase
          .from("posts")
          .select("id,title,content_html,created_at,group_id")
          .in("group_id", groupIds)
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
    pageIds.length
      ? supabase
          .from("posts")
          .select("id,title,content_html,created_at,page_id")
          .in("page_id", pageIds)
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (gPosts.error) throw gPosts.error;
  if (pPosts.error) throw pPosts.error;

  for (const row of (gPosts.data ?? []) as never[]) {
    const r = row as unknown as { group_id: string } & MyCommunity["posts"][number];
    map.get(`group:${r.group_id}`)?.posts.push(r);
  }
  for (const row of (pPosts.data ?? []) as never[]) {
    const r = row as unknown as { page_id: string } & MyCommunity["posts"][number];
    map.get(`page:${r.page_id}`)?.posts.push(r);
  }

  return list;
}

/* ───────────── รีล (วิดีโอสั้น) ───────────── */

export type ReelRow = PostRow & { saves: { user_id: string }[] };

const REEL_SELECT = POST_SELECT;

/** ดึงรายการโพสต์ที่ผู้ใช้ปัจจุบันบันทึกไว้ (ต้องล็อกอิน) */
async function fetchMySaves(postIds: string[]) {
  if (postIds.length === 0) return new Map<string, { user_id: string }[]>();
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return new Map<string, { user_id: string }[]>();
  const { data } = await supabase
    .from("post_saves")
    .select("post_id,user_id")
    .eq("user_id", uid)
    .in("post_id", postIds);
  const map = new Map<string, { user_id: string }[]>();
  for (const row of data ?? []) map.set(row.post_id, [{ user_id: row.user_id }]);
  return map;
}

export const REELS_PAGE_SIZE = 5;

async function withSaves(rows: ReelRow[]) {
  const saves = await fetchMySaves(rows.map((r) => r.id));
  return rows.map((r) => ({ ...r, saves: saves.get(r.id) ?? [] }));
}

const publicReels = () =>
  supabase.from("posts").select(REEL_SELECT).eq("kind", "reel").eq("visibility", "public");

export async function fetchReelsPage(before?: string) {
  let q = publicReels().order("created_at", { ascending: false }).limit(REELS_PAGE_SIZE);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  if (error) throw error;
  return withSaves((data ?? []) as unknown as ReelRow[]);
}

export type FollowingMini = { id: string; username: string; display_name: string | null; avatar_url: string | null };

export async function fetchFollowingMini(userId: string): Promise<FollowingMini[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("followee:profiles!follows_followee_id_fkey(id,username,display_name,avatar_url)")
    .eq("follower_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return ((data ?? []) as unknown as { followee: FollowingMini | null }[]).flatMap((r) => (r.followee ? [r.followee] : []));
}

/** รีลที่ผู้ใช้ปัจจุบันบันทึกไว้ (ใหม่สุดก่อน) */
export async function fetchSavedReels(): Promise<ReelRow[]> {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return [];
  const { data: saveRows, error: saveError } = await supabase
    .from("post_saves")
    .select("post_id,created_at")
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(100);
  if (saveError) throw saveError;
  const ids = (saveRows ?? []).map((r) => r.post_id);
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("posts")
    .select(REEL_SELECT)
    .in("id", ids)
    .eq("kind", "reel");
  if (error) throw error;
  const order = new Map(ids.map((id, i) => [id, i] as const));
  const rows = (data ?? []) as unknown as ReelRow[];
  rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return rows.map((r) => ({ ...r, saves: [{ user_id: uid }] }));
}

export async function fetchReelById(id: string) {
  const { data, error } = await supabase
    .from("posts")
    .select(REEL_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as ReelRow;
  const saves = await fetchMySaves([row.id]);
  return { ...row, saves: saves.get(row.id) ?? [] };
}

/* ═════════════ เพจ: slug ที่เจ้าของตั้งเอง + โพสต์ที่ mention ═════════════ */

/** slug ที่ห้ามใช้ เพราะชนกับ route ตายตัว เช่น /pages/ect */
export const RESERVED_PAGE_SLUGS = ["ect", "new", "edit", "create"] as const;

/** แปลงข้อความให้เป็น slug (รองรับภาษาไทยรวมสระ/วรรณยุกต์) */
export function normalizeSlug(input: string, max = 60) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max);
}

/** คืนข้อความ error ถ้า slug ใช้ไม่ได้ ไม่งั้นคืน null */
export function validatePageSlug(slug: string): string | null {
  if (slug.length < 2) return "slug ต้องมีอย่างน้อย 2 ตัวอักษร";
  if ((RESERVED_PAGE_SLUGS as readonly string[]).includes(slug)) {
    return `slug "${slug}" ถูกสงวนไว้ กรุณาใช้คำอื่น`;
  }
  return null;
}

export function errorMessage(e: unknown, fallback = "เกิดข้อผิดพลาด") {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return fallback;
}

export function isUniqueViolation(e: unknown) {
  return !!e && typeof e === "object" && (e as { code?: string }).code === "23505";
}

export type PageRow = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  category: string | null;
  description: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  created_at: string;
};

export async function fetchPageBySlug(slug: string) {
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", slug.trim().toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as unknown as PageRow | null;
}

/**
 * ตารางใหม่ (page_mentions, ect_parties) ยังไม่อยู่ใน generated types
 * หลังรัน migration แล้วให้ `supabase gen types` แล้วลบ cast นี้ออกได้
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as unknown as { from: (table: string) => any };

/** โพสต์สาธารณะที่ mention เพจนี้ (พิมพ์ @slug ในเนื้อหาโพสต์) */
export async function fetchPostsMentioningPage(pageId: string) {
  const { data: mentions, error: mErr } = await db
    .from("page_mentions")
    .select("post_id")
    .eq("page_id", pageId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (mErr) throw mErr;
  const ids = ((mentions ?? []) as { post_id: string }[]).map((m) => m.post_id);
  if (!ids.length) return [] as PostRow[];

  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .in("id", ids)
    .eq("visibility", "public")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

/** จำนวนโพสต์ต่อหนึ่งครั้งที่โหลดในหน้าเพจ */
export const PAGE_POSTS_PAGE_SIZE = 5;

/** โพสต์สาธารณะที่มี page_id ตรงกับเพจนี้ โหลดทีละชุดด้วย offset */
export async function fetchPostsByPageId(
  pageId: string,
  offset = 0,
  limit = PAGE_POSTS_PAGE_SIZE,
) {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("page_id", pageId)
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}

/** ตัด HTML เป็นข้อความสั้น ๆ สำหรับแสดงตัวอย่างโพสต์ */
export function htmlToExcerpt(html: string, max = 240) {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/* ═════════════ เพจหาเสียงพรรค (ECT) ระดับประเทศ ประเทศฝาแตก ═════════════ */

export type EctContest = "governor" | "pao" | "mp" | "pm";
export type EctCandidate = { name: string; contest: EctContest };
export type EctPolicy = { title: string; detail: string };

export type EctPartyRow = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  slogan: string | null;
  platform: EctPolicy[];
  candidates: EctCandidate[];
  campaign_images: string[];
  province: string;
  created_at: string;
  updated_at: string;
};

export type EctPartyInput = {
  name: string;
  slug: string;
  slogan: string;
  platform: EctPolicy[];
  candidates: EctCandidate[];
  campaign_images: string[];
};

export const ECT_LIMITS = { policies: 10, candidates: 10, images: 8, imageBytes: 5 * 1024 * 1024 } as const;

function cleanEctInput(input: EctPartyInput) {
  return {
    name: input.name.trim().slice(0, 100),
    slug: normalizeSlug(input.slug || input.name),
    slogan: input.slogan.trim().slice(0, 160) || null,
    platform: input.platform
      .map((p) => ({ title: p.title.trim().slice(0, 120), detail: p.detail.trim().slice(0, 1000) }))
      .filter((p) => p.title)
      .slice(0, ECT_LIMITS.policies),
    candidates: input.candidates
      .map((c) => ({
        name: c.name.trim().slice(0, 100),
        contest: (["governor", "pao", "mp", "pm"] as const).includes(c.contest) ? c.contest : ("governor" as const),
      }))
      .filter((c) => c.name)
      .slice(0, ECT_LIMITS.candidates),
    campaign_images: input.campaign_images.slice(0, ECT_LIMITS.images),
  };
}

export function validateEctInput(input: EctPartyInput): string | null {
  const c = cleanEctInput(input);
  if (c.name.length < 2) return "ตั้งชื่อพรรคอย่างน้อย 2 ตัวอักษร";
  const slugErr = validatePageSlug(c.slug);
  if (slugErr) return slugErr;
  if (!c.candidates.length) return "ระบุผู้สมัครอย่างน้อย 1 คน";
  return null;
}

export async function fetchEctParties() {
  const { data, error } = await db
    .from("ect_parties")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as EctPartyRow[];
}

export async function fetchEctPartyBySlug(slug: string) {
  const { data, error } = await db
    .from("ect_parties")
    .select("*")
    .eq("slug", slug.trim().toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as EctPartyRow | null;
}

export async function createEctParty(userId: string, input: EctPartyInput) {
  const { data, error } = await db
    .from("ect_parties")
    .insert({ owner_id: userId, province: "ประเทศฝาแตก", ...cleanEctInput(input) })
    .select("*")
    .single();
  if (error) throw error;
  return data as EctPartyRow;
}

export async function updateEctParty(id: string, input: EctPartyInput) {
  const { data, error } = await db
    .from("ect_parties")
    .update({ ...cleanEctInput(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as EctPartyRow;
}

export async function deleteEctParty(id: string) {
  const { error } = await db.from("ect_parties").delete().eq("id", id);
  if (error) throw error;
}

/** อัปโหลดรูปหาเสียงไปที่ bucket `ect-campaign` (โฟลเดอร์ = user id) แล้วคืน public URL */
export async function uploadCampaignImage(userId: string, file: File) {
  if (!file.type.startsWith("image/")) throw new Error("อัปโหลดได้เฉพาะไฟล์รูปภาพ");
  if (file.size > ECT_LIMITS.imageBytes) throw new Error("รูปต้องมีขนาดไม่เกิน 5 MB");
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("ect-campaign")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from("ect-campaign").getPublicUrl(path).data.publicUrl;
}

/** เพจพรรคของฉัน ใช้เป็นตัวเลือก "โพสต์ในนามเพจพรรค" ตอนเขียนโพสต์ */
export async function fetchMyEctParties(userId: string) {
  const { data, error } = await db
    .from("ect_parties")
    .select("id,name,slug")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as { id: string; name: string; slug: string }[];
}

/** โพสต์สาธารณะที่โพสต์ในนามเพจพรรคนี้ */
export async function fetchPostsByEctParty(partyId: string) {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("ect_party_id", partyId)
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as unknown as PostRow[];
}
