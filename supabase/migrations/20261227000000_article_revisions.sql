alter table public.posts
  add column if not exists rev int not null default 1,
  add column if not exists edited_at timestamptz,
  add column if not exists edited_by uuid references public.profiles(id) on delete set null;

create table if not exists public.article_revisions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  rev int not null,
  title text not null,
  content_html text not null,
  editor_id uuid references public.profiles(id) on delete set null,
  summary text,
  created_at timestamptz not null default now(),
  unique (post_id, rev)
);
alter table public.article_revisions enable row level security;
create policy "revisions read public" on public.article_revisions for select
  using (exists (select 1 from public.posts p where p.id = post_id and p.visibility = 'public'));

-- แก้ทับกันได้ แต่ต้องอิงฉบับล่าสุด (optimistic lock) และเก็บประวัติในธุรกรรมเดียว
create or replace function public.edit_article(_id uuid, _base_rev int, _title text, _html text, _summary text)
returns int language plpgsql security definer set search_path = public as $$
declare p public.posts;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  select * into p from posts where id = _id and kind = 'encyclopedia' and visibility = 'public' for update;
  if not found then raise exception 'not_found'; end if;
  if p.rev <> _base_rev then raise exception 'rev_conflict'; end if;
  if coalesce(trim(_title), '') = '' or length(_html) > 500000 then raise exception 'invalid_input'; end if;
  insert into article_revisions (post_id, rev, title, content_html, editor_id, summary, created_at)
  values (p.id, p.rev, coalesce(p.title, ''), p.content_html, coalesce(p.edited_by, p.author_id), null, coalesce(p.edited_at, p.created_at))
  on conflict (post_id, rev) do nothing;
  update posts set title = trim(_title), content_html = _html, rev = p.rev + 1, edited_at = now(), edited_by = auth.uid() where id = _id;
  insert into article_revisions (post_id, rev, title, content_html, editor_id, summary)
  values (_id, p.rev + 1, trim(_title), _html, auth.uid(), left(_summary, 200));
  return p.rev + 1;
end $$;
revoke all on function public.edit_article(uuid, int, text, text, text) from public, anon;
grant execute on function public.edit_article(uuid, int, text, text, text) to authenticated;
