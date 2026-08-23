-- 1) ซ่อนคอลัมน์ email ของ profiles จาก anon/authenticated
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, username, avatar_url, cover_url, bio, website, roles, claimed, created_at, display_name, location, social_links)
  ON public.profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- 2) ไฟล์สื่อสาธารณะ = ไฟล์ที่ถูกอ้างอิงในเนื้อหาสาธารณะเท่านั้น
CREATE OR REPLACE FUNCTION public.is_public_media(_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.posts p WHERE p.visibility = 'public' AND p.media_url = _path)
      OR EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.avatar_url = _path OR pr.cover_url = _path)
      OR EXISTS (SELECT 1 FROM public.pages pg WHERE pg.avatar_url = _path OR pg.cover_url = _path)
      OR EXISTS (SELECT 1 FROM public.groups g WHERE g.avatar_url = _path OR g.cover_url = _path)
$$;

DROP POLICY IF EXISTS "media read public" ON storage.objects;
DROP POLICY IF EXISTS "media read for members" ON storage.objects;

CREATE POLICY "media read public content"
ON storage.objects FOR SELECT TO anon
USING (bucket_id = 'media' AND public.is_public_media(name));

CREATE POLICY "media read own or public"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_public_media(name))
);

-- 3) ปิดการเรียกใช้ฟังก์ชันภายในโดยตรงจากฝั่งผู้ใช้
REVOKE ALL ON FUNCTION public.is_conversation_member(uuid, uuid) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_comment() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_like() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_friend() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_message() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_conversation() FROM public, anon, authenticated;