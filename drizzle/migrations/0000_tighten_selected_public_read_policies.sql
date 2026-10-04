DROP POLICY IF EXISTS "likes readable" ON public.likes;
CREATE POLICY "likes readable"
ON public.likes
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.posts
    WHERE posts.id = likes.post_id
      AND posts.visibility = 'public'
  )
);

DROP POLICY IF EXISTS "pages readable" ON public.pages;
CREATE POLICY "pages readable"
ON public.pages
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = pages.owner_id
      AND profiles.claimed = true
  )
);

DROP POLICY IF EXISTS "profiles readable" ON public.profiles;
CREATE POLICY "profiles readable"
ON public.profiles
FOR SELECT
TO public
USING (
  claimed = true
  OR id = auth.uid()
);

DROP POLICY IF EXISTS "groups readable" ON public.groups;
CREATE POLICY "groups readable"
ON public.groups
FOR SELECT
TO public
USING (
  privacy = 'public'
  OR owner_id = auth.uid()
);

DROP POLICY IF EXISTS "comments readable" ON public.comments;
CREATE POLICY "comments readable"
ON public.comments
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.posts
    WHERE posts.id = comments.post_id
      AND posts.visibility = 'public'
  )
);

DROP POLICY IF EXISTS "members readable" ON public.group_members;
CREATE POLICY "members readable"
ON public.group_members
FOR SELECT
TO public
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.groups
    WHERE groups.id = group_members.group_id
      AND groups.privacy = 'public'
  )
);