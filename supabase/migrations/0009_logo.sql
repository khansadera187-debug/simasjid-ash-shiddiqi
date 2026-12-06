-- SiMasjid · Logo masjid yang bisa diganti Ketua dari Akun → Pengaturan
alter table public.pengaturan add column if not exists logo_url text
  check (logo_url is null or (logo_url ~ '^https://[^\s]+$' and length(logo_url) <= 500));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logo', 'logo', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "logo diunggah ketua" on storage.objects;
create policy "logo diunggah ketua" on storage.objects for insert to authenticated
  with check (bucket_id = 'logo' and public.punya_peran('ketua'));
drop policy if exists "logo dihapus ketua" on storage.objects;
create policy "logo dihapus ketua" on storage.objects for delete to authenticated
  using (bucket_id = 'logo' and public.punya_peran('ketua'));
