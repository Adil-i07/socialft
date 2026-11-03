-- =====================================================================
-- Fix remaining Supabase security findings (from the screenshots)
--   - public.follows, public.ect_pages, public.ect_parties,
--     public.page_mentions : SELECT policy with USING (true)
--   - storage.objects : "ect-campaign read" and "Public Access"
--     let anyone LIST files in bucket ect-campaign
-- Idempotent: safe to re-run. Check the NOTICE output after running.
-- =====================================================================

CREATE OR REPLACE FUNCTION pg_temp.first_col(t text, cands text[])
RETURNS text LANGUAGE sql AS $f$
  SELECT column_name::text
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = t AND column_name = ANY (cands)
  ORDER BY array_position(cands, column_name::text)
  LIMIT 1
$f$;

-- ---------------------------------------------------------------------
-- 1) Tables with SELECT USING (true)
-- ---------------------------------------------------------------------
DO $$
DECLARE
  t text;
  r record;
  a text;
  b text;
BEGIN
  FOREACH t IN ARRAY ARRAY['follows','ect_pages','ect_parties','page_mentions'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'Skip: public.% does not exist', t;
      CONTINUE;
    END IF;

    -- Drop every open SELECT policy on the table (name-independent)
    FOR r IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t
        AND cmd = 'SELECT' AND trim(coalesce(qual, 'true')) = 'true'
    LOOP
      RAISE NOTICE 'Dropping open policy "%" on public.%', r.policyname, t;
      EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, t);
    END LOOP;

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ' read restricted', t);

    IF t = 'follows' THEN
      -- Only the two people in a follow relationship can read that row
      a := pg_temp.first_col(t, ARRAY['follower_id','user_id']);
      b := pg_temp.first_col(t, ARRAY['following_id','followee_id','followed_id','target_id']);
      IF a IS NOT NULL AND b IS NOT NULL THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (%I = auth.uid() OR %I = auth.uid())',
          t || ' read restricted', t, a, b);
        RAISE NOTICE 'public.follows: readable by % / % only', a, b;
        CONTINUE;
      END IF;
    END IF;

    -- Fallback: signed-in users only (anonymous visitors no longer see it)
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL)',
      t || ' read restricted', t);
    RAISE NOTICE 'public.%: readable by signed-in users only', t;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- 2) Storage: stop anyone from LISTING files in bucket ect-campaign
--    (public URLs of a public bucket keep working without a SELECT policy)
-- ---------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname, qual
    FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND cmd = 'SELECT'
      AND policyname IN ('ect-campaign read', 'Public Access')
      AND coalesce(qual, '') NOT ILIKE '%auth.uid()%'
  LOOP
    RAISE NOTICE 'Dropping storage policy "%" (qual: %)', r.policyname, r.qual;
    EXECUTE format('DROP POLICY %I ON storage.objects', r.policyname);
  END LOOP;
END $$;

-- Signed-in users can list/read only the files they uploaded themselves
DROP POLICY IF EXISTS "ect-campaign read own" ON storage.objects;
CREATE POLICY "ect-campaign read own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'ect-campaign' AND owner_id = (SELECT auth.uid()::text));
