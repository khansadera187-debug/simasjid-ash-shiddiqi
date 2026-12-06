-- Tautan album eksternal (Google Drive / Google Photos) per kegiatan,
-- supaya foto resolusi penuh tidak memenuhi penyimpanan Supabase.
create table if not exists public.album (
  id uuid primary key default gen_random_uuid(),
  kegiatan text not null unique,
  tanggal date not null default current_date,
  tautan text not null check (tautan ~ '^https://[^\s]+$' and length(tautan) <= 500),
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists album_created_by_idx on public.album (created_by);
alter table public.album enable row level security;
create policy "album dibaca pengurus" on public.album for select using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "album ditambah" on public.album for insert with check (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "album diubah" on public.album for update using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "album dihapus" on public.album for delete using (public.punya_peran('ketua', 'sekretaris'));
