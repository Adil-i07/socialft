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
  author: { id: string; username: string; avatar_url: string | null } | null;
};

export async function fetchComments(postId: string) {
  const { data, error } = await supabase
    .from("comments")
    .select("id,content,created_at,author_id, author:profiles!comments_author_id_fkey(id,username,avatar_url)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as CommentRow[];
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
