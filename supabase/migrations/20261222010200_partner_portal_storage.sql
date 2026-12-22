-- File storage for the partner portal.
--   partner-media : public photos (profile + portfolio) shown in the directory
--   partner-files : private documents (insurance, licences) and cleaning photos
-- Every file sits under a folder named after the uploader's user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('partner-media', 'partner-media', true, 8388608, array['image/jpeg','image/png','image/webp']),
  ('partner-files', 'partner-files', false, 15728640,
     array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Partner media: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'partner-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Partner media: owner removes" on storage.objects for delete to authenticated
  using (bucket_id = 'partner-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Partner media: anyone views" on storage.objects for select to anon, authenticated
  using (bucket_id = 'partner-media');

create policy "Partner files: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'partner-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Partner files: owner or staff view" on storage.objects for select to authenticated
  using (bucket_id = 'partner-files'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff(auth.uid())));
create policy "Partner files: owner removes" on storage.objects for delete to authenticated
  using (bucket_id = 'partner-files' and (storage.foldername(name))[1] = auth.uid()::text);
