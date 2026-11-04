-- Tighten permissive RLS policies flagged by the security scan:
-- follows, ect_pages, ect_parties, page_mentions, and the ect-campaign storage list policies.

-- follows: readable only for edges that involve the caller.
DROP POLICY IF EXISTS "follows readable" ON public.follows;
CREATE POLICY "follows readable" ON public.follows
  FOR SELECT TO public
  USING (follower_id = (select auth.uid()) OR followee_id = (select auth.uid()));

-- Follower/following counts for any profile (e.g. public profile pages) via a narrow RPC.
CREATE OR REPLACE FUNCTION public.follow_counts(_profile_id uuid)
RETURNS TABLE (followers bigint, following bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT
    (SELECT count(*) FROM public.follows WHERE followee_id = _profile_id),
    (SELECT count(*) FROM public.follows WHERE follower_id = _profile_id)
$$;
GRANT EXECUTE ON FUNCTION public.follow_counts(uuid) TO anon, authenticated;

-- ect_pages: readable when the owner profile is a claimed account (mirrors public.pages).
DROP POLICY IF EXISTS "ect pages readable" ON public.ect_pages;
CREATE POLICY "ect pages readable" ON public.ect_pages
  FOR SELECT TO public
  USING (EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = ect_pages.owner_id AND pr.claimed));

-- ect_parties: same rule as ect_pages.
DROP POLICY IF EXISTS "ect_parties readable" ON public.ect_parties;
CREATE POLICY "ect_parties readable" ON public.ect_parties
  FOR SELECT TO public
  USING (EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = ect_parties.owner_id AND pr.claimed));

-- page_mentions: only mentions of public posts exist (sync_page_mentions inserts those only).
DROP POLICY IF EXISTS "page_mentions readable" ON public.page_mentions;
CREATE POLICY "page_mentions readable" ON public.page_mentions
  FOR SELECT TO public
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = page_mentions.post_id AND p.visibility = 'public'));

-- ect-campaign bucket: bind file listing to the owner's folder.
-- Public URL access for this public bucket is unaffected; only unscoped API listing is removed.
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "ect-campaign read" ON storage.objects;
CREATE POLICY "ect-campaign read own folder" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'ect-campaign' AND (storage.foldername(name))[1] = (select auth.uid())::text);
