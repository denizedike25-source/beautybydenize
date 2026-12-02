-- Beauty by Denize — krātuve Instagram fonu failiem (foto un video, ko Denize pievieno admin panelī)
-- Palaid Supabase → SQL Editor. Drošs atkārtotai palaišanai.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ig-media', 'ig-media', true, 52428800, array['image/*', 'video/*'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ig-media lasa" on storage.objects;
create policy "ig-media lasa" on storage.objects for select
  using (bucket_id = 'ig-media');

drop policy if exists "ig-media admin pievieno" on storage.objects;
create policy "ig-media admin pievieno" on storage.objects for insert to authenticated
  with check (bucket_id = 'ig-media' and public.is_admin());

drop policy if exists "ig-media admin maina" on storage.objects;
create policy "ig-media admin maina" on storage.objects for update to authenticated
  using (bucket_id = 'ig-media' and public.is_admin()) with check (bucket_id = 'ig-media' and public.is_admin());

drop policy if exists "ig-media admin dzēš" on storage.objects;
create policy "ig-media admin dzēš" on storage.objects for delete to authenticated
  using (bucket_id = 'ig-media' and public.is_admin());
