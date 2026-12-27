alter table public.posts add column if not exists media_extra jsonb not null default '[]';
alter table public.posts drop constraint if exists posts_media_extra_max;
alter table public.posts add constraint posts_media_extra_max
  check (jsonb_typeof(media_extra) = 'array' and jsonb_array_length(media_extra) <= 9);

-- อ่านไฟล์แนบเพิ่มได้เฉพาะโพสต์สาธารณะ และไฟล์ต้องอยู่ในโฟลเดอร์ของผู้โพสต์เอง
drop policy if exists "media read post extras" on storage.objects;
create policy "media read post extras" on storage.objects for select to anon, authenticated
using (bucket_id = 'media' and exists (select 1 from public.posts p
  where p.visibility = 'public' and p.author_id::text = (storage.foldername(name))[1]
    and p.media_extra @> jsonb_build_array(jsonb_build_object('path', name))));
notify pgrst, 'reload schema';
