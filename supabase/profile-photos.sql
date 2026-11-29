-- Run once in Supabase SQL editor. Private, owner-only photos.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('profile-photos','profile-photos',false,262144,array['image/jpeg']) on conflict (id) do nothing;
create policy "merk avatar read own" on storage.objects for select to authenticated using (bucket_id='profile-photos' and name=(select auth.uid())::text||'/avatar.jpg');
create policy "merk avatar insert own" on storage.objects for insert to authenticated with check (bucket_id='profile-photos' and name=(select auth.uid())::text||'/avatar.jpg');
create policy "merk avatar update own" on storage.objects for update to authenticated using (bucket_id='profile-photos' and name=(select auth.uid())::text||'/avatar.jpg') with check (bucket_id='profile-photos' and name=(select auth.uid())::text||'/avatar.jpg');
create policy "merk avatar delete own" on storage.objects for delete to authenticated using (bucket_id='profile-photos' and name=(select auth.uid())::text||'/avatar.jpg');
commit;
