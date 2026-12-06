-- =====================================================================
-- SiMasjid · Modul Ramadhan 1448 H · Tahap 1
-- Login & peran, data panitia, keuangan (infaq & pengeluaran)
-- Jalankan sekali di Supabase: SQL Editor -> New query -> tempel -> Run
-- =====================================================================

-- ---------- Peran pengguna ----------
do $$ begin
  create type public.peran as enum ('ketua', 'sekretaris', 'bendahara', 'zakat', 'jamaah');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pos_dana as enum ('takjil', 'kegiatan', 'tarawih', 'umum');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.jenis_transaksi as enum ('masuk', 'keluar');
exception when duplicate_object then null; end $$;

-- ---------- Pengaturan (satu baris) ----------
create table if not exists public.pengaturan (
  id int primary key default 1 check (id = 1),
  nama_masjid text not null default 'Masjid Ash-Shiddiqi',
  alamat text not null default '',
  tahun_hijriah int not null default 1448,
  -- Perkiraan 1 Ramadhan 1448 H. Sesuaikan setelah sidang isbat.
  tanggal_mulai date not null default '2027-02-08',
  jumlah_hari int not null default 30,
  updated_at timestamptz not null default now()
);
insert into public.pengaturan (id) values (1) on conflict do nothing;

-- ---------- Profil pengguna ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null default '',
  email text,
  peran public.peran not null default 'jamaah',
  created_at timestamptz not null default now()
);

-- Pengguna pertama yang mendaftar otomatis menjadi Ketua.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nama, email, peran)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nama', split_part(new.email, '@', 1)),
    new.email,
    case when exists (select 1 from public.profiles) then 'jamaah'::public.peran else 'ketua'::public.peran end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper peran untuk RLS
create or replace function public.peran_saya()
returns public.peran language sql stable security definer set search_path = public as $$
  select peran from public.profiles where id = auth.uid()
$$;

create or replace function public.punya_peran(variadic daftar public.peran[])
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select peran from public.profiles where id = auth.uid()) = any (daftar), false)
$$;

-- ---------- Panitia ----------
create table if not exists public.panitia (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  jabatan text not null,
  divisi text not null default 'Inti',
  no_hp text,
  urutan int not null default 100,
  created_at timestamptz not null default now()
);

-- ---------- Transaksi keuangan ----------
create table if not exists public.transaksi (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  jenis public.jenis_transaksi not null,
  pos public.pos_dana not null,
  kategori text not null,            -- mis. 'Infaq', 'Donatur', 'Belanja takjil'
  nama text,                         -- nama donatur / toko
  keterangan text,
  nominal bigint not null check (nominal > 0),
  malam_ke int check (malam_ke between 1 and 30),
  bukti_url text,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists transaksi_tanggal_idx on public.transaksi (tanggal desc);

-- ---------- Row Level Security ----------
alter table public.pengaturan enable row level security;
alter table public.profiles enable row level security;
alter table public.panitia enable row level security;
alter table public.transaksi enable row level security;

drop policy if exists "pengaturan dibaca semua" on public.pengaturan;
create policy "pengaturan dibaca semua" on public.pengaturan for select using (true);
drop policy if exists "pengaturan diubah ketua" on public.pengaturan;
create policy "pengaturan diubah ketua" on public.pengaturan for update using (public.punya_peran('ketua'));

drop policy if exists "profil sendiri atau pengurus" on public.profiles;
create policy "profil sendiri atau pengurus" on public.profiles for select
  using (id = auth.uid() or public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "profil diubah ketua" on public.profiles;
create policy "profil diubah ketua" on public.profiles for update using (public.punya_peran('ketua'));

drop policy if exists "panitia dibaca pengguna" on public.panitia;
create policy "panitia dibaca pengguna" on public.panitia for select using (auth.uid() is not null);
drop policy if exists "panitia dikelola" on public.panitia;
create policy "panitia dikelola" on public.panitia for all
  using (public.punya_peran('ketua', 'sekretaris'))
  with check (public.punya_peran('ketua', 'sekretaris'));

drop policy if exists "transaksi dibaca pengurus" on public.transaksi;
create policy "transaksi dibaca pengurus" on public.transaksi for select
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "transaksi dikelola bendahara" on public.transaksi;
create policy "transaksi dikelola bendahara" on public.transaksi for all
  using (public.punya_peran('ketua', 'bendahara'))
  with check (public.punya_peran('ketua', 'bendahara'));

-- Ketua tidak bisa menurunkan perannya sendiri (supaya selalu ada ketua).
create or replace function public.jaga_peran_ketua()
returns trigger language plpgsql as $$
begin
  if old.id = auth.uid() and old.peran = 'ketua' and new.peran <> 'ketua' then
    raise exception 'Ketua tidak dapat mengubah perannya sendiri';
  end if;
  return new;
end $$;
drop trigger if exists jaga_peran_ketua on public.profiles;
create trigger jaga_peran_ketua before update on public.profiles
  for each row execute function public.jaga_peran_ketua();

-- ---------- Ringkasan publik untuk transparansi jamaah ----------
create or replace function public.ringkasan_publik()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'pemasukan', coalesce(sum(nominal) filter (where jenis = 'masuk'), 0),
    'pengeluaran', coalesce(sum(nominal) filter (where jenis = 'keluar'), 0),
    'per_pos', coalesce((
      select json_agg(json_build_object('pos', pos, 'masuk', masuk, 'keluar', keluar))
      from (
        select pos,
          coalesce(sum(nominal) filter (where jenis = 'masuk'), 0) as masuk,
          coalesce(sum(nominal) filter (where jenis = 'keluar'), 0) as keluar
        from public.transaksi group by pos
      ) p
    ), '[]'::json),
    'diperbarui', max(created_at)
  ) from public.transaksi
$$;
grant execute on function public.ringkasan_publik() to anon, authenticated;

-- ---------- Penyimpanan foto nota ----------
insert into storage.buckets (id, name, public)
values ('nota', 'nota', true)
on conflict (id) do nothing;

drop policy if exists "nota diunggah bendahara" on storage.objects;
create policy "nota diunggah bendahara" on storage.objects for insert to authenticated
  with check (bucket_id = 'nota' and public.punya_peran('ketua', 'bendahara'));
drop policy if exists "nota dihapus bendahara" on storage.objects;
create policy "nota dihapus bendahara" on storage.objects for delete to authenticated
  using (bucket_id = 'nota' and public.punya_peran('ketua', 'bendahara'));
