import { supabase } from "@/integrations/supabase/client";

export type PostRow = {
  id: string;
  author_id: string;
  kind: string;
  title: string | null;
  slug: string | null;
  content_html: string;
  media_url: string | null;
  media_type: string | null;
  embed_html: string | null;
  page_id: string | null;
  group_id: string | null;
  visibility: string;
  created_at: string;
  author: { id: string; username: string; avatar_url: string | null } | null;
  page: { id: string; name: string; slug: string } | null;
  group: { id: string; name: string; slug: string } | null;
  likes: { user_id: string }[];
  comments: { id: string }[];
};

const POST_SELECT =
  "*, author:profiles!posts_author_id_fkey(id,username,avatar_url), page:pages(id,name,slug), group:groups(id,name,slug), likes(user_id), comments(id)";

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
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || `entry-${Date.now()}`
  );
}

/* ───────────── โปรไฟล์ ───────────── */

export async function fetchProfileByUsername(username: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id,username,display_name,avatar_url,cover_url,bio,website,location,social_links,roles,created_at",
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
      "id,username,display_name,avatar_url,cover_url,bio,website,location,social_links,roles,created_at",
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
  articles: PostRow[];
  profiles: MiniProfile[];
  groups: { id: string; name: string; slug: string; avatar_url: string | null }[];
  pages: { id: string; name: string; slug: string; avatar_url: string | null }[];
};

export async function globalSearch(term: string): Promise<SearchResults> {
  const q = term.trim();
  const empty: SearchResults = { posts: [], articles: [], profiles: [], groups: [], pages: [] };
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
    posts: all.filter((p) => p.kind !== "encyclopedia"),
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
  patch: { name?: string; description?: string | null; category?: string | null },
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

export async function fetchReels() {
  const { data, error } = await supabase
    .from("posts")
    .select(REEL_SELECT)
    .eq("kind", "reel")
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  const rows = (data ?? []) as unknown as ReelRow[];
  const saves = await fetchMySaves(rows.map((r) => r.id));
  return rows.map((r) => ({ ...r, saves: saves.get(r.id) ?? [] }));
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
