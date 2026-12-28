-- แจ้งเตือนการกระทำที่ยังขาด: ตอบกลับความคิดเห็น, บันทึกโพสต์, เข้าร่วมกลุ่ม, โพสต์ใหม่
-- การแจ้งเตือนล้มเหลวจะไม่ทำให้การกระทำหลัก (คอมเมนต์/โพสต์/ฯลฯ) ล้มเหลวตาม

create or replace function public.notify_reply()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_parent uuid; v_owner uuid; v_name text;
begin
  select author_id into v_parent from comments where id = new.parent_id;
  select author_id into v_owner from posts where id = new.post_id;
  -- เจ้าของโพสต์ได้แจ้งเตือนคอมเมนต์อยู่แล้ว ไม่ส่งซ้ำ
  if v_parent is null or v_parent = new.author_id or v_parent = v_owner then return new; end if;
  select coalesce(display_name, username) into v_name from profiles where id = new.author_id;
  insert into notifications (user_id, actor_id, type, message, post_id)
  values (v_parent, new.author_id, 'reply', coalesce(v_name, 'ผู้ใช้') || ' ตอบกลับความคิดเห็นของคุณ', new.post_id);
  return new;
exception when others then
  raise warning 'notify_reply: %', sqlerrm;
  return new;
end $$;

create or replace function public.notify_save()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_name text;
begin
  select author_id into v_owner from posts where id = new.post_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  if exists (select 1 from notifications where user_id = v_owner and actor_id = new.user_id
             and type = 'save' and post_id = new.post_id and not is_read) then return new; end if;
  select coalesce(display_name, username) into v_name from profiles where id = new.user_id;
  insert into notifications (user_id, actor_id, type, message, post_id)
  values (v_owner, new.user_id, 'save', coalesce(v_name, 'ผู้ใช้') || ' บันทึกโพสต์ของคุณ', new.post_id);
  return new;
exception when others then
  raise warning 'notify_save: %', sqlerrm;
  return new;
end $$;

create or replace function public.notify_group_join()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_group text; v_name text; v_message text;
begin
  select owner_id, name into v_owner, v_group from groups where id = new.group_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  select coalesce(display_name, username) into v_name from profiles where id = new.user_id;
  v_message := coalesce(v_name, 'ผู้ใช้') || ' เข้าร่วมกลุ่ม "' || v_group || '"';
  if exists (select 1 from notifications where user_id = v_owner and message = v_message and not is_read)
    then return new; end if;
  insert into notifications (user_id, actor_id, type, message)
  values (v_owner, new.user_id, 'group_join', v_message);
  return new;
exception when others then
  raise warning 'notify_group_join: %', sqlerrm;
  return new;
end $$;

create or replace function public.notify_new_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text; v_group text;
begin
  if new.visibility <> 'public' then return new; end if;
  select coalesce(display_name, username) into v_name from profiles where id = new.author_id;
  if new.group_id is not null then
    select name into v_group from groups where id = new.group_id;
  end if;
  -- ผู้ติดตาม + สมาชิก/เจ้าของกลุ่ม คนละหนึ่งรายการ
  insert into notifications (user_id, actor_id, type, message, post_id)
  select r.user_id, new.author_id, 'new_post',
    coalesce(v_name, 'ผู้ใช้') ||
      case
        when r.in_group then ' โพสต์ในกลุ่ม "' || v_group || '"'
        when new.kind = 'reel' then ' ลงรีลใหม่'
        when new.kind = 'encyclopedia' then ' เขียนบทความใหม่'
        else ' โพสต์ใหม่'
      end,
    new.id
  from (
    select t.user_id, bool_or(t.in_group) as in_group
    from (
      select follower_id as user_id, false as in_group from follows where followee_id = new.author_id
      union all
      select user_id, true from group_members where group_id = new.group_id
      union all
      select owner_id, true from groups where id = new.group_id
    ) t
    where t.user_id <> new.author_id
    group by t.user_id
  ) r;
  return new;
exception when others then
  raise warning 'notify_new_post: %', sqlerrm;
  return new;
end $$;

revoke all on function public.notify_reply(), public.notify_save(),
  public.notify_group_join(), public.notify_new_post() from public, anon, authenticated;

drop trigger if exists trg_notify_reply on public.comments;
create trigger trg_notify_reply after insert on public.comments
  for each row when (new.parent_id is not null) execute function public.notify_reply();

drop trigger if exists trg_notify_save on public.post_saves;
create trigger trg_notify_save after insert on public.post_saves
  for each row execute function public.notify_save();

drop trigger if exists trg_notify_group_join on public.group_members;
create trigger trg_notify_group_join after insert on public.group_members
  for each row execute function public.notify_group_join();

drop trigger if exists trg_notify_new_post on public.posts;
create trigger trg_notify_new_post after insert on public.posts
  for each row execute function public.notify_new_post();

-- จำเป็นสำหรับการแจ้งเตือนแบบเรียลไทม์บนเบราว์เซอร์
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                     and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
