CREATE OR REPLACE FUNCTION public.is_public_media(_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _path IS NOT NULL AND length(_path) > 0 AND (
       EXISTS (
         SELECT 1
         FROM public.posts p
         WHERE p.visibility = 'public'
           AND p.author_id::text = (storage.foldername(_path))[1]
           AND p.media_url IS NOT NULL
           AND (p.media_url = _path OR right(p.media_url, length(_path) + 1) = '/' || _path)
       )
    OR EXISTS (
         SELECT 1
         FROM public.profiles pr
         WHERE pr.id::text = (storage.foldername(_path))[1]
           AND (
             (pr.avatar_url IS NOT NULL AND (pr.avatar_url = _path OR right(pr.avatar_url, length(_path) + 1) = '/' || _path))
             OR (pr.cover_url IS NOT NULL AND (pr.cover_url = _path OR right(pr.cover_url, length(_path) + 1) = '/' || _path))
           )
       )
    OR EXISTS (
         SELECT 1
         FROM public.pages pg
         WHERE pg.owner_id::text = (storage.foldername(_path))[1]
           AND (
             (pg.avatar_url IS NOT NULL AND (pg.avatar_url = _path OR right(pg.avatar_url, length(_path) + 1) = '/' || _path))
             OR (pg.cover_url IS NOT NULL AND (pg.cover_url = _path OR right(pg.cover_url, length(_path) + 1) = '/' || _path))
           )
       )
    OR EXISTS (
         SELECT 1
         FROM public.groups g
         WHERE g.owner_id::text = (storage.foldername(_path))[1]
           AND (
             (g.avatar_url IS NOT NULL AND (g.avatar_url = _path OR right(g.avatar_url, length(_path) + 1) = '/' || _path))
             OR (g.cover_url IS NOT NULL AND (g.cover_url = _path OR right(g.cover_url, length(_path) + 1) = '/' || _path))
           )
       )
  )
$$;