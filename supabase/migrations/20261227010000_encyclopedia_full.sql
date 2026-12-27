alter table public.posts add column if not exists category text,
  add column if not exists infobox jsonb not null default '[]',
  add column if not exists is_book boolean not null default false,
  add column if not exists pdf_path text;
alter table public.article_revisions add column if not exists pdf_path text;

create or replace function public.save_article_meta(_id uuid, _base_rev int, _category text, _infobox jsonb, _is_book boolean, _pdf text)
returns int language plpgsql security definer set search_path = public as $$
declare p public.posts;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  select * into p from posts where id = _id and kind = 'encyclopedia' and visibility = 'public' for update;
  if not found then raise exception 'not_found'; end if;
  if p.rev <> _base_rev then raise exception 'rev_conflict'; end if;
  -- ไฟล์ใหม่ต้องอยู่ในโฟลเดอร์ของผู้อัปโหลดเอง
  if _pdf is distinct from p.pdf_path and split_part(coalesce(_pdf,''),'/',1) <> auth.uid()::text then raise exception 'invalid_input'; end if;
  update posts set category = _category, infobox = coalesce(_infobox,'[]'), is_book = _is_book, pdf_path = _pdf,
    rev = p.rev + 1, edited_at = now(), edited_by = auth.uid() where id = _id;
  insert into article_revisions (post_id, rev, title, content_html, editor_id, summary, pdf_path)
  values (_id, p.rev + 1, coalesce(p.title,''), p.content_html, auth.uid(),
    case when _pdf is distinct from p.pdf_path then 'อัปเดตไฟล์ PDF' else 'แก้ข้อมูลบทความ' end,
    case when _pdf is distinct from p.pdf_path then _pdf end);
  return p.rev + 1;
end $$;

create or replace function public.create_pdf_article(_title text, _category text, _pdf text)
returns text language plpgsql security definer set search_path = public as $$
declare new_id uuid; new_slug text := 'pdf-' || substr(gen_random_uuid()::text, 1, 8);
begin
  if auth.uid() is null or split_part(_pdf,'/',1) <> auth.uid()::text then raise exception 'not_allowed'; end if;
  insert into posts (author_id, kind, title, content_html, slug, visibility, category, pdf_path)
  values (auth.uid(), 'encyclopedia', trim(_title), '<p></p>', new_slug, 'public', _category, _pdf)
  returning id, slug into new_id, new_slug;
  insert into article_revisions (post_id, rev, title, content_html, editor_id, summary, pdf_path)
  values (new_id, 1, trim(_title), '<p></p>', auth.uid(), 'อัปโหลด PDF', _pdf);
  return new_slug;
end $$;

revoke all on function public.save_article_meta(uuid,int,text,jsonb,boolean,text), public.create_pdf_article(text,text,text) from public, anon;
grant execute on function public.save_article_meta(uuid,int,text,jsonb,boolean,text), public.create_pdf_article(text,text,text) to authenticated;

-- อ่าน PDF ได้เฉพาะไฟล์ที่บันทึกผ่านฟังก์ชันด้านบนในบทความสาธารณะ
drop policy if exists "media read article pdf" on storage.objects;
create policy "media read article pdf" on storage.objects for select to anon, authenticated
using (bucket_id = 'media' and exists (select 1 from public.article_revisions r join public.posts p on p.id = r.post_id
  where r.pdf_path = name and p.visibility = 'public'));
update storage.buckets set allowed_mime_types = array_append(allowed_mime_types, 'application/pdf')
where id = 'media' and allowed_mime_types is not null and not ('application/pdf' = any(allowed_mime_types));
notify pgrst, 'reload schema';
