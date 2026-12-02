-- Beauty by Denize — krātuve vietnes bilžu/video maiņai (admin panelis → „Vietnes bildes”)
-- un atļauja Instagram krātuvē glabāt noņemto fonu sarakstu. Drošs atkārtotai palaišanai.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 52428800, array['image/*', 'video/*', 'application/json'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

update storage.buckets set allowed_mime_types = array['image/*', 'video/*', 'application/json'] where id = 'ig-media';

drop policy if exists "site-media lasa" on storage.objects;
create policy "site-media lasa" on storage.objects for select
  using (bucket_id = 'site-media');

drop policy if exists "site-media admin pievieno" on storage.objects;
create policy "site-media admin pievieno" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "site-media admin maina" on storage.objects;
create policy "site-media admin maina" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.is_admin()) with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "site-media admin dzēš" on storage.objects;
create policy "site-media admin dzēš" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.is_admin());
