-- ให้ทุกคนอ่านรูปในความคิดเห็นของโพสต์สาธารณะได้ (ไฟล์ต้องอยู่ในโฟลเดอร์ของผู้คอมเมนต์เอง)
drop policy if exists "media read comment image" on storage.objects;
create policy "media read comment image" on storage.objects for select to anon, authenticated
using (bucket_id = 'media' and exists (
  select 1 from public.comments c join public.posts p on p.id = c.post_id
  where p.visibility = 'public'
    and c.author_id::text = (storage.foldername(name))[1]
    and (position('[img:' || name || ']' in c.content) > 0
      or position('[gif:' || name || ']' in c.content) > 0)));
notify pgrst, 'reload schema';
