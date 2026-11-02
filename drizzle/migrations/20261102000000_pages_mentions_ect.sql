-- ═══════════════════════════════════════════════════════════════
-- 1) slug ของเพจต้องไม่ซ้ำ (ไม่สนตัวพิมพ์เล็ก/ใหญ่)
--    ถ้า migration นี้ error เพราะมี slug ซ้ำอยู่แล้ว ให้แก้ข้อมูลซ้ำก่อนแล้วค่อยรันใหม่
-- ═══════════════════════════════════════════════════════════════
do $$
begin
  create unique index if not exists pages_slug_unique on public.pages (lower(slug));
exception when unique_violation then
  raise notice 'pages มี slug ซ้ำอยู่ จึงข้ามการสร้าง unique index ไว้ก่อน ให้แก้ข้อมูลซ้ำแล้วรันบรรทัดนี้ใหม่';
end $$;

-- ═══════════════════════════════════════════════════════════════
-- 2) โพสต์ที่ mention เพจ (พิมพ์ @slug ในเนื้อหาโพสต์)
-- ═══════════════════════════════════════════════════════════════
create table if not exists public.page_mentions (
  post_id    uuid not null references public.posts(id) on delete cascade,
  page_id    uuid not null references public.pages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, page_id)
);
create index if not exists page_mentions_page_idx on public.page_mentions (page_id, created_at desc);

alter table public.page_mentions enable row level security;
drop policy if exists "page_mentions readable" on public.page_mentions;
create policy "page_mentions readable" on public.page_mentions for select using (true);
-- ไม่มี policy insert/update/delete: เขียนได้เฉพาะผ่าน trigger (security definer) ด้านล่าง

-- ═══════════════════════════════════════════════════════════════
-- 3) trigger: อ่าน @slug จากโพสต์ -> บันทึก mention -> แจ้งเตือนเจ้าของเพจ
--    สมมติคอลัมน์ของตาราง notifications: user_id, actor_id, type, message, post_id
--    (ถ้าชื่อคอลัมน์ผู้รับของคุณไม่ใช่ user_id ให้แก้ในคำสั่ง insert ด้านล่าง)
-- ═══════════════════════════════════════════════════════════════
create or replace function public.sync_page_mentions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug     text;
  v_page     record;
  v_inserted int;
begin
  -- นับเฉพาะโพสต์สาธารณะ กันรั่วข้อมูลโพสต์ส่วนตัว
  if new.visibility <> 'public' or new.content_html is null then
    return new;
  end if;

  for v_slug in
    select distinct lower(m[1])
    from regexp_matches(new.content_html, '@([^\s<>@&,.!?;:()"''/]+)', 'g') as m
  loop
    select id, owner_id, name into v_page from public.pages where lower(slug) = v_slug;
    if not found then
      continue;
    end if;

    insert into public.page_mentions (post_id, page_id)
    values (new.id, v_page.id)
    on conflict do nothing;
    get diagnostics v_inserted = row_count;

    -- แจ้งเตือนเฉพาะ mention ใหม่ และไม่แจ้งเตือนเมื่อเจ้าของเพจ mention เพจตัวเอง
    if v_inserted > 0 and v_page.owner_id <> new.author_id then
      insert into public.notifications (user_id, actor_id, type, message, post_id)
      values (
        v_page.owner_id,
        new.author_id,
        'page_mention',
        'กล่าวถึงเพจ "' || v_page.name || '" ในโพสต์',
        new.id
      );
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_sync_page_mentions on public.posts;
create trigger trg_sync_page_mentions
  after insert or update of content_html, visibility on public.posts
  for each row execute function public.sync_page_mentions();

-- ═══════════════════════════════════════════════════════════════
-- 4) เพจหาเสียงพรรค ผู้ว่าฯ/สก. นครราชธานี
-- ═══════════════════════════════════════════════════════════════
create table if not exists public.ect_parties (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references public.profiles(id) on delete cascade,
  name            text not null check (char_length(name) between 2 and 100),
  slug            text not null check (char_length(slug) between 2 and 60),
  slogan          text check (slogan is null or char_length(slogan) <= 160),
  -- [{ "title": "...", "detail": "..." }]
  platform        jsonb not null default '[]'::jsonb check (jsonb_typeof(platform) = 'array'),
  -- [{ "name": "...", "contest": "governor" | "pao" }]  governor = ผู้ว่าฯ, pao = สก.
  candidates      jsonb not null default '[]'::jsonb check (jsonb_typeof(candidates) = 'array'),
  campaign_images text[] not null default '{}' check (cardinality(campaign_images) <= 8),
  province        text not null default 'นครราชธานี',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index if not exists ect_parties_slug_unique on public.ect_parties (lower(slug));
create index if not exists ect_parties_owner_idx on public.ect_parties (owner_id);

alter table public.ect_parties enable row level security;

drop policy if exists "ect_parties readable" on public.ect_parties;
create policy "ect_parties readable" on public.ect_parties for select using (true);

drop policy if exists "ect_parties insert own" on public.ect_parties;
create policy "ect_parties insert own" on public.ect_parties
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists "ect_parties update own" on public.ect_parties;
create policy "ect_parties update own" on public.ect_parties
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "ect_parties delete own" on public.ect_parties;
create policy "ect_parties delete own" on public.ect_parties
  for delete to authenticated using (owner_id = auth.uid());

-- ═══════════════════════════════════════════════════════════════
-- 5) Storage: รูปหาเสียง (bucket สาธารณะ, อัปโหลดได้เฉพาะโฟลเดอร์ของตัวเอง)
-- ═══════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public)
values ('ect-campaign', 'ect-campaign', true)
on conflict (id) do nothing;

drop policy if exists "ect-campaign read" on storage.objects;
create policy "ect-campaign read" on storage.objects
  for select using (bucket_id = 'ect-campaign');

drop policy if exists "ect-campaign upload own folder" on storage.objects;
create policy "ect-campaign upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ect-campaign' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "ect-campaign delete own folder" on storage.objects;
create policy "ect-campaign delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'ect-campaign' and (storage.foldername(name))[1] = auth.uid()::text);

-- ให้ PostgREST รู้จักตารางใหม่ทันที (แก้ error: Could not find the table ... in the schema cache)
notify pgrst, 'reload schema';
