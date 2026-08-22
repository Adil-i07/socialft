-- ══════════ Fā Taek Social — core schema ══════════
create table if not exists public.profiles (
  id uuid primary key,
  email text not null unique,
  username text not null,
  avatar_url text,
  cover_url text,
  bio text,
  website text,
  roles text not null default 'citizen',
  claimed boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to anon;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles readable" on public.profiles for select using (true);
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  name text not null,
  slug text not null unique,
  category text,
  description text,
  avatar_url text,
  cover_url text,
  website text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.pages to authenticated;
grant select on public.pages to anon;
grant all on public.pages to service_role;
alter table public.pages enable row level security;
create policy "pages readable" on public.pages for select using (true);
create policy "pages insert own" on public.pages for insert to authenticated with check (owner_id = auth.uid());
create policy "pages update own" on public.pages for update to authenticated using (owner_id = auth.uid());
create policy "pages delete own" on public.pages for delete to authenticated using (owner_id = auth.uid());

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  name text not null,
  slug text not null unique,
  description text,
  avatar_url text,
  privacy text not null default 'public',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.groups to authenticated;
grant select on public.groups to anon;
grant all on public.groups to service_role;
alter table public.groups enable row level security;
create policy "groups readable" on public.groups for select using (true);
create policy "groups insert own" on public.groups for insert to authenticated with check (owner_id = auth.uid());
create policy "groups update own" on public.groups for update to authenticated using (owner_id = auth.uid());
create policy "groups delete own" on public.groups for delete to authenticated using (owner_id = auth.uid());

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on update cascade on delete cascade,
  user_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);
grant select, insert, delete on public.group_members to authenticated;
grant select on public.group_members to anon;
grant all on public.group_members to service_role;
alter table public.group_members enable row level security;
create policy "members readable" on public.group_members for select using (true);
create policy "join self" on public.group_members for insert to authenticated with check (user_id = auth.uid());
create policy "leave self" on public.group_members for delete to authenticated using (user_id = auth.uid());

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  kind text not null default 'post',
  title text,
  slug text unique,
  content_html text not null default '',
  media_url text,
  media_type text,
  embed_html text,
  page_id uuid references public.pages(id) on update cascade on delete set null,
  group_id uuid references public.groups(id) on update cascade on delete set null,
  visibility text not null default 'public',
  comments_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_kind_idx on public.posts (kind);
grant select, insert, update, delete on public.posts to authenticated;
grant select on public.posts to anon;
grant all on public.posts to service_role;
alter table public.posts enable row level security;
create policy "posts readable" on public.posts for select using (visibility = 'public');
create policy "posts insert own" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "posts update own" on public.posts for update to authenticated using (author_id = auth.uid());
create policy "posts delete own" on public.posts for delete to authenticated using (author_id = auth.uid());

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on update cascade on delete cascade,
  author_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.comments to authenticated;
grant select on public.comments to anon;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create policy "comments readable" on public.comments for select using (true);
create policy "comments insert own" on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy "comments delete own" on public.comments for delete to authenticated using (author_id = auth.uid());

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on update cascade on delete cascade,
  user_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
grant select, insert, delete on public.likes to authenticated;
grant select on public.likes to anon;
grant all on public.likes to service_role;
alter table public.likes enable row level security;
create policy "likes readable" on public.likes for select using (true);
create policy "likes insert own" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes delete own" on public.likes for delete to authenticated using (user_id = auth.uid());

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  actor_id uuid references public.profiles(id) on update cascade on delete set null,
  type text not null,
  post_id uuid references public.posts(id) on update cascade on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notif_user_idx on public.notifications (user_id, created_at desc);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "own notifications update" on public.notifications for update to authenticated using (user_id = auth.uid());
create policy "own notifications delete" on public.notifications for delete to authenticated using (user_id = auth.uid());

-- ── profile bootstrap / legacy account recovery by email ──
create or replace function public.ensure_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  em text;
  legacy public.profiles;
  me public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  em := lower(coalesce(auth.jwt() ->> 'email', ''));
  select * into me from profiles where id = auth.uid();
  if me.id is not null then
    return me;
  end if;
  select * into legacy from profiles
    where lower(email) = em and claimed = false limit 1;
  if legacy.id is not null then
    update profiles set id = auth.uid(), claimed = true where id = legacy.id;
  else
    insert into profiles (id, email, username, claimed)
    values (auth.uid(), em, split_part(em, '@', 1), true)
    on conflict (email) do update set id = auth.uid(), claimed = true;
  end if;
  select * into me from profiles where id = auth.uid();
  return me;
end;
$$;
grant execute on function public.ensure_profile() to authenticated;

-- ── realtime notifications on like / comment ──
create or replace function public.notify_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; actor_name text;
begin
  select author_id into owner from posts where id = new.post_id;
  if owner is null or owner = new.user_id then return new; end if;
  select username into actor_name from profiles where id = new.user_id;
  insert into notifications (user_id, actor_id, type, post_id, message)
  values (owner, new.user_id, 'like', new.post_id, coalesce(actor_name,'Someone') || ' ถูกใจโพสต์ของคุณ');
  return new;
end $$;

create or replace function public.notify_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; actor_name text;
begin
  select author_id into owner from posts where id = new.post_id;
  if owner is null or owner = new.author_id then return new; end if;
  select username into actor_name from profiles where id = new.author_id;
  insert into notifications (user_id, actor_id, type, post_id, message)
  values (owner, new.author_id, 'comment', new.post_id, coalesce(actor_name,'Someone') || ' แสดงความคิดเห็นบนโพสต์ของคุณ');
  return new;
end $$;

drop trigger if exists trg_notify_like on public.likes;
create trigger trg_notify_like after insert on public.likes
for each row execute function public.notify_like();
drop trigger if exists trg_notify_comment on public.comments;
create trigger trg_notify_comment after insert on public.comments
for each row execute function public.notify_comment();

alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.likes;