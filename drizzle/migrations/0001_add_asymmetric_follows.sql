CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  followee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT follows_distinct_users CHECK (follower_id <> followee_id),
  CONSTRAINT follows_unique_pair UNIQUE (follower_id, followee_id)
);

GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT SELECT ON public.follows TO anon;
GRANT ALL ON public.follows TO service_role;

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "follows readable"
ON public.follows
FOR SELECT
TO public
USING (true);

CREATE POLICY "follow self"
ON public.follows
FOR INSERT
TO authenticated
WITH CHECK (follower_id = auth.uid() AND followee_id <> auth.uid());

CREATE POLICY "unfollow self"
ON public.follows
FOR DELETE
TO authenticated
USING (follower_id = auth.uid());

CREATE INDEX follows_follower_created_idx ON public.follows (follower_id, created_at DESC);
CREATE INDEX follows_followee_created_idx ON public.follows (followee_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.notify_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE actor_name text;
BEGIN
  SELECT coalesce(display_name, username) INTO actor_name
  FROM public.profiles
  WHERE id = NEW.follower_id;

  INSERT INTO public.notifications (user_id, actor_id, type, message)
  VALUES (
    NEW.followee_id,
    NEW.follower_id,
    'follow',
    coalesce(actor_name, 'ผู้ใช้') || ' เริ่มติดตามคุณ'
  );
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_follow() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notify_follow() TO service_role;

CREATE TRIGGER trg_notify_follow
AFTER INSERT ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.notify_follow();

INSERT INTO public.follows (follower_id, followee_id)
SELECT requester_id, addressee_id
FROM public.friendships
WHERE status = 'accepted'
ON CONFLICT (follower_id, followee_id) DO NOTHING;

INSERT INTO public.follows (follower_id, followee_id)
SELECT addressee_id, requester_id
FROM public.friendships
WHERE status = 'accepted'
ON CONFLICT (follower_id, followee_id) DO NOTHING;

COMMENT ON TABLE public.friendships IS 'DEPRECATED: replaced by public.follows; retained for historical compatibility.';