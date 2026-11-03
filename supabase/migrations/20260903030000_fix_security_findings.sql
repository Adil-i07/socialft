-- =====================================================================
-- Fix Supabase security findings
--   1) Some access rules let everyone through (RLS policy = true)
--   2) Some file storage rules don't tie files to their owner
-- Safe to re-run (idempotent). Read the NOTICE output after running.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) STORAGE: bind write access on bucket 'media' to the owner's folder
--    Upload path must be:  <auth.uid()>/<filename>
-- ---------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  -- Drop weak policies on bucket 'media' (no auth.uid() check and not the
  -- public-media helper). Policies for other buckets are left untouched.
  FOR r IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND (coalesce(qual,'') || ' ' || coalesce(with_check,'')) ILIKE '%media%'
      AND (coalesce(qual,'') || ' ' || coalesce(with_check,'')) NOT ILIKE '%auth.uid()%'
      AND (coalesce(qual,'') || ' ' || coalesce(with_check,'')) NOT ILIKE '%is_public_media%'
  LOOP
    RAISE NOTICE 'Dropping weak storage policy: %', r.policyname;
    EXECUTE format('DROP POLICY %I ON storage.objects', r.policyname);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "media insert own folder" ON storage.objects;
DROP POLICY IF EXISTS "media update own folder" ON storage.objects;
DROP POLICY IF EXISTS "media delete own folder" ON storage.objects;

CREATE POLICY "media insert own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "media update own folder" ON storage.objects
  FOR UPDATE TO authenticated
  USING      (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "media delete own folder" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- 2) PUBLIC TABLES: replace write policies that use `true`
--    with owner-based policies. Owner column is auto-detected.
-- ---------------------------------------------------------------------
DO $$
DECLARE
  r record;
  owner_col text;
  cand text[] := ARRAY['user_id','author_id','owner_id','created_by','sender_id','requester_id'];
  cmds text[];
  c text;
  pname text;
BEGIN
  FOR r IN
    SELECT tablename, policyname, cmd
    FROM pg_policies
    WHERE schemaname = 'public'
      AND NOT (roles = ARRAY['service_role']::name[])
      AND (
           (cmd = 'INSERT' AND trim(coalesce(with_check,'true')) = 'true')
        OR (cmd IN ('UPDATE','DELETE','ALL') AND trim(coalesce(qual,'true')) = 'true')
        OR (cmd = 'UPDATE' AND trim(coalesce(with_check,'true')) = 'true')
      )
  LOOP
    IF r.tablename = 'profiles' THEN
      owner_col := 'id';
    ELSE
      SELECT column_name INTO owner_col
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = r.tablename
        AND column_name = ANY (cand)
      ORDER BY array_position(cand, column_name::text)
      LIMIT 1;
    END IF;

    IF owner_col IS NULL THEN
      RAISE NOTICE 'MANUAL FIX NEEDED: %.% policy "%" (%) - no owner column found',
        'public', r.tablename, r.policyname, r.cmd;
      CONTINUE;
    END IF;

    RAISE NOTICE 'Fixing public.% policy "%" (%) using owner column "%"',
      r.tablename, r.policyname, r.cmd, owner_col;

    EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);

    cmds := CASE WHEN r.cmd = 'ALL' THEN ARRAY['INSERT','UPDATE','DELETE'] ELSE ARRAY[r.cmd] END;
    FOREACH c IN ARRAY cmds LOOP
      pname := r.tablename || ' ' || lower(c) || ' own';
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pname, r.tablename);
      IF c = 'INSERT' THEN
        EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (%I = auth.uid())',
                       pname, r.tablename, owner_col);
      ELSIF c = 'UPDATE' THEN
        EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (%I = auth.uid()) WITH CHECK (%I = auth.uid())',
                       pname, r.tablename, owner_col, owner_col);
      ELSE
        EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (%I = auth.uid())',
                       pname, r.tablename, owner_col);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- 3) SELECT policies that expose private data
-- ---------------------------------------------------------------------
-- notifications: only the recipient can read
DO $$
DECLARE r record;
BEGIN
  IF to_regclass('public.notifications') IS NOT NULL THEN
    FOR r IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'notifications'
        AND cmd IN ('SELECT','ALL') AND trim(coalesce(qual,'true')) = 'true'
        AND cmd = 'SELECT'
    LOOP
      EXECUTE format('DROP POLICY %I ON public.notifications', r.policyname);
    END LOOP;
    DROP POLICY IF EXISTS "notifications read own" ON public.notifications;
    CREATE POLICY "notifications read own" ON public.notifications
      FOR SELECT TO authenticated USING (user_id = auth.uid());
  END IF;
END $$;

-- posts: public posts for everyone, other posts only for the author
DO $$
DECLARE r record; owner_col text;
BEGIN
  IF to_regclass('public.posts') IS NOT NULL
     AND EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema='public' AND table_name='posts' AND column_name='visibility') THEN
    SELECT column_name INTO owner_col
    FROM information_schema.columns
    WHERE table_schema='public' AND table_name='posts'
      AND column_name IN ('user_id','author_id','owner_id','created_by')
    ORDER BY array_position(ARRAY['user_id','author_id','owner_id','created_by'], column_name::text)
    LIMIT 1;

    IF owner_col IS NOT NULL
       AND EXISTS (SELECT 1 FROM pg_policies
                   WHERE schemaname='public' AND tablename='posts'
                     AND cmd = 'SELECT' AND trim(coalesce(qual,'true')) = 'true') THEN
      FOR r IN SELECT policyname FROM pg_policies
               WHERE schemaname='public' AND tablename='posts'
                 AND cmd = 'SELECT' AND trim(coalesce(qual,'true')) = 'true'
      LOOP
        EXECUTE format('DROP POLICY %I ON public.posts', r.policyname);
      END LOOP;
      DROP POLICY IF EXISTS "posts read visible" ON public.posts;
      EXECUTE format(
        'CREATE POLICY "posts read visible" ON public.posts FOR SELECT TO anon, authenticated USING (visibility = ''public'' OR %I = auth.uid())',
        owner_col);
    END IF;
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 4) Issues found in the existing migrations
-- ---------------------------------------------------------------------
-- 4.1 friendships: only the addressee may respond (requester could
--     previously set status='accepted' on their own request)
DROP POLICY IF EXISTS "friendships respond" ON public.friendships;
CREATE POLICY "friendships respond" ON public.friendships
  FOR UPDATE TO authenticated
  USING (addressee_id = auth.uid())
  WITH CHECK (addressee_id = auth.uid());

-- 4.2 RLS policies on messages/conversations call this function as the
--     invoking user; revoking EXECUTE from `authenticated` breaks chat.
GRANT EXECUTE ON FUNCTION public.is_conversation_member(uuid, uuid) TO authenticated;

-- ---------------------------------------------------------------------
-- 5) Report: tables in public without RLS (informational)
-- ---------------------------------------------------------------------
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND NOT rowsecurity LOOP
    RAISE NOTICE 'WARNING: RLS is disabled on public.%', t.tablename;
  END LOOP;
END $$;
