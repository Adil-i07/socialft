ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS cover_url text;

CREATE TABLE IF NOT EXISTS public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (requester_id, addressee_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "friendships read own" ON public.friendships FOR SELECT TO authenticated
  USING (requester_id = auth.uid() OR addressee_id = auth.uid());
CREATE POLICY "friendships request" ON public.friendships FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid() AND addressee_id <> auth.uid());
CREATE POLICY "friendships respond" ON public.friendships FOR UPDATE TO authenticated
  USING (addressee_id = auth.uid() OR requester_id = auth.uid());
CREATE POLICY "friendships remove" ON public.friendships FOR DELETE TO authenticated
  USING (addressee_id = auth.uid() OR requester_id = auth.uid());

CREATE OR REPLACE FUNCTION public.notify_friend()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare actor_name text;
begin
  if TG_OP = 'INSERT' then
    select coalesce(display_name, username) into actor_name from profiles where id = new.requester_id;
    insert into notifications (user_id, actor_id, type, message)
    values (new.addressee_id, new.requester_id, 'friend_request', coalesce(actor_name,'Someone') || ' ส่งคำขอเป็นเพื่อนถึงคุณ');
  elsif TG_OP = 'UPDATE' and new.status = 'accepted' and old.status <> 'accepted' then
    select coalesce(display_name, username) into actor_name from profiles where id = new.addressee_id;
    insert into notifications (user_id, actor_id, type, message)
    values (new.requester_id, new.addressee_id, 'friend_accept', coalesce(actor_name,'Someone') || ' ตอบรับคำขอเป็นเพื่อนแล้ว');
  end if;
  return new;
end $$;

DROP TRIGGER IF EXISTS trg_notify_friend ON public.friendships;
CREATE TRIGGER trg_notify_friend AFTER INSERT OR UPDATE ON public.friendships
FOR EACH ROW EXECUTE FUNCTION public.notify_friend();

CREATE OR REPLACE FUNCTION public.notify_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare actor_name text; r record;
begin
  select coalesce(display_name, username) into actor_name from profiles where id = new.sender_id;
  for r in select user_id from conversation_participants where conversation_id = new.conversation_id and user_id <> new.sender_id loop
    insert into notifications (user_id, actor_id, type, message)
    values (r.user_id, new.sender_id, 'message', coalesce(actor_name,'Someone') || ' ส่งข้อความถึงคุณ');
  end loop;
  return new;
end $$;

DROP TRIGGER IF EXISTS trg_notify_message ON public.messages;
CREATE TRIGGER trg_notify_message AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.notify_message();

ALTER PUBLICATION supabase_realtime ADD TABLE public.friendships;