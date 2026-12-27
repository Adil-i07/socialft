-- แจ้งเตือนเจ้าของบทความ เมื่อคนอื่นแก้ไขสารานุกรมเสรีของเขา
create or replace function public.notify_article_edit()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_title text;
begin
  select author_id, title into v_owner, v_title from public.posts where id = new.post_id;
  if auth.uid() is null or v_owner is null or v_owner = auth.uid() then return new; end if;
  insert into public.notifications (user_id, actor_id, type, message, post_id)
  values (v_owner, auth.uid(), 'article_edit',
          'มีคนแก้ไขบทความ "' || coalesce(v_title, 'ไม่มีชื่อ') || '" ของคุณ', new.post_id);
  return new;
end $$;
revoke all on function public.notify_article_edit() from public;

drop trigger if exists trg_notify_article_edit on public.article_revisions;
create trigger trg_notify_article_edit after insert on public.article_revisions
  for each row execute function public.notify_article_edit();
