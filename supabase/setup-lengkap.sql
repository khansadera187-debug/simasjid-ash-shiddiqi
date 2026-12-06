-- SiMasjid Masjid Ash-Shiddiqi: seluruh skema database dalam satu file.
-- Tempel semuanya di Supabase SQL Editor lalu klik Run (cukup sekali).

-- ===== supabase/migrations/0001_tahap1.sql =====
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

-- ===== supabase/migrations/0002_takjil.sql =====
-- =====================================================================
-- SiMasjid · Modul Ramadhan 1448 H · Tahap 2
-- Donatur & kalender takjil 30 hari
-- Jalankan setelah 0001_tahap1.sql: SQL Editor -> New query -> tempel -> Run
-- =====================================================================

do $$ begin
  create type public.jenis_sumbangan as enum ('makanan', 'uang', 'barang');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.status_sumbangan as enum ('menunggu', 'terkonfirmasi', 'diterima', 'batal');
exception when duplicate_object then null; end $$;

-- ---------- Donatur ----------
create table if not exists public.donatur (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  no_hp text,
  alamat text,
  catatan text,
  created_at timestamptz not null default now()
);

-- ---------- Sumbangan (jadwal takjil per malam, uang, atau barang) ----------
create table if not exists public.sumbangan (
  id uuid primary key default gen_random_uuid(),
  donatur_id uuid references public.donatur (id) on delete set null,
  nama_donatur text not null,             -- disalin agar tetap terbaca bila donatur dihapus
  no_hp text,
  malam_ke int check (malam_ke between 1 and 30),  -- kosong = tidak terikat hari (mis. gula, kurma)
  jenis public.jenis_sumbangan not null default 'makanan',
  isi text,                                -- mis. 'Nasi box + es teh', 'Gula 3 kg'
  porsi int check (porsi >= 0),
  nominal bigint check (nominal >= 0),
  status public.status_sumbangan not null default 'menunggu',
  sumber text not null default 'panitia', -- 'panitia' atau 'daftar-online'
  transaksi_id uuid references public.transaksi (id) on delete set null,
  catatan text,
  created_at timestamptz not null default now()
);
create index if not exists sumbangan_malam_idx on public.sumbangan (malam_ke);

alter table public.donatur enable row level security;
alter table public.sumbangan enable row level security;

drop policy if exists "donatur dibaca pengurus" on public.donatur;
create policy "donatur dibaca pengurus" on public.donatur for select
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "donatur dikelola" on public.donatur;
create policy "donatur dikelola" on public.donatur for all
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara'))
  with check (public.punya_peran('ketua', 'sekretaris', 'bendahara'));

drop policy if exists "sumbangan dibaca pengurus" on public.sumbangan;
create policy "sumbangan dibaca pengurus" on public.sumbangan for select
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "sumbangan dikelola" on public.sumbangan;
create policy "sumbangan dikelola" on public.sumbangan for all
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara'))
  with check (public.punya_peran('ketua', 'sekretaris', 'bendahara'));

-- ---------- Kalender publik (tanpa nomor HP) ----------
create or replace function public.kalender_takjil_publik()
returns table (malam_ke int, jumlah_donatur int, porsi int)
language sql stable security definer set search_path = public as $$
  select malam_ke, count(*)::int, coalesce(sum(porsi), 0)::int
  from public.sumbangan
  where malam_ke is not null and jenis = 'makanan' and status <> 'batal'
  group by malam_ke
$$;
grant execute on function public.kalender_takjil_publik() to anon, authenticated;

-- ---------- Pendaftaran donatur takjil oleh jamaah (tanpa login) ----------
create or replace function public.daftar_donatur_takjil(
  p_nama text, p_no_hp text, p_malam int[], p_isi text, p_porsi int, p_catatan text default null
) returns int language plpgsql security definer set search_path = public as $$
declare
  m int; n int := 0;
begin
  if coalesce(length(trim(p_nama)), 0) < 2 or length(p_nama) > 80 then raise exception 'Nama tidak valid'; end if;
  if coalesce(length(regexp_replace(p_no_hp, '\D', '', 'g')), 0) < 9 or length(p_no_hp) > 20 then raise exception 'Nomor HP tidak valid'; end if;
  if p_malam is null or array_length(p_malam, 1) is null or array_length(p_malam, 1) > 5 then raise exception 'Pilih 1 sampai 5 malam'; end if;
  if (select count(*) from public.sumbangan where sumber = 'daftar-online' and created_at > now() - interval '1 hour') > 30 then
    raise exception 'Terlalu banyak pendaftaran, coba lagi nanti';
  end if;
  foreach m in array p_malam loop
    if m between 1 and 30 then
      insert into public.sumbangan (nama_donatur, no_hp, malam_ke, jenis, isi, porsi, status, sumber, catatan)
      values (trim(p_nama), trim(p_no_hp), m, 'makanan', left(p_isi, 120), least(greatest(coalesce(p_porsi, 0), 0), 1000), 'menunggu', 'daftar-online', left(p_catatan, 300));
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
grant execute on function public.daftar_donatur_takjil(text, text, int[], text, int, text) to anon, authenticated;

-- ===== supabase/migrations/0003_whatsapp.sql =====
-- =====================================================================
-- SiMasjid · WhatsApp otomatis (Fonnte)
-- Menandai sumbangan yang sudah diingatkan / dikonfirmasi lewat WhatsApp
-- =====================================================================
alter table public.sumbangan add column if not exists diingatkan_at timestamptz;
alter table public.sumbangan add column if not exists dikonfirmasi_wa_at timestamptz;

-- ===== supabase/migrations/0004_zakat.sql =====
-- =====================================================================
-- SiMasjid · Modul Ramadhan 1448 H · Tahap 3
-- Zakat fitrah (beras/uang), zakat mal, fidyah, sedekah, mustahik, penyaluran
-- =====================================================================

-- Besaran zakat (default mengikuti SK BAZNAS RI 2026; sesuaikan dengan SK terbaru)
alter table public.pengaturan add column if not exists zakat_beras_kg numeric(5,2) not null default 2.5;
alter table public.pengaturan add column if not exists zakat_uang int not null default 50000;
alter table public.pengaturan add column if not exists fidyah_per_hari int not null default 65000;

do $$ begin
  create type public.jenis_zakat as enum ('fitrah', 'mal', 'fidyah', 'sedekah');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.asnaf as enum ('fakir', 'miskin', 'amil', 'muallaf', 'riqab', 'gharimin', 'fisabilillah', 'ibnu_sabil');
exception when duplicate_object then null; end $$;

-- ---------- Penerimaan (muzakki) ----------
create table if not exists public.zakat_masuk (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  jenis public.jenis_zakat not null,
  nama text not null,                 -- muzakki / pemberi
  no_hp text,
  alamat text,
  jumlah_jiwa int check (jumlah_jiwa >= 0),   -- fitrah
  hari_fidyah int check (hari_fidyah >= 0),   -- fidyah
  beras_kg numeric(8,2) not null default 0 check (beras_kg >= 0),
  nominal bigint not null default 0 check (nominal >= 0),
  catatan text,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  check (beras_kg > 0 or nominal > 0)
);
create index if not exists zakat_masuk_jenis_idx on public.zakat_masuk (jenis);
create index if not exists zakat_masuk_created_by_idx on public.zakat_masuk (created_by);

-- ---------- Mustahik (penerima) ----------
create sequence if not exists public.kupon_seq;
create table if not exists public.mustahik (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique default ('ZK-' || lpad(nextval('public.kupon_seq')::text, 3, '0')),
  nama text not null,
  alamat text,
  asnaf public.asnaf not null default 'miskin',
  jumlah_jiwa int not null default 1 check (jumlah_jiwa >= 1),
  no_hp text,
  catatan text,
  created_at timestamptz not null default now()
);

-- ---------- Penyaluran ----------
create table if not exists public.zakat_salur (
  id uuid primary key default gen_random_uuid(),
  mustahik_id uuid not null references public.mustahik (id) on delete cascade,
  jenis public.jenis_zakat not null,
  beras_kg numeric(8,2) not null default 0 check (beras_kg >= 0),
  nominal bigint not null default 0 check (nominal >= 0),
  diambil_at timestamptz,
  catatan text,
  created_at timestamptz not null default now()
);
create index if not exists zakat_salur_mustahik_idx on public.zakat_salur (mustahik_id);

alter table public.zakat_masuk enable row level security;
alter table public.mustahik enable row level security;
alter table public.zakat_salur enable row level security;

drop policy if exists "zakat dibaca pengurus" on public.zakat_masuk;
create policy "zakat dibaca pengurus" on public.zakat_masuk for select
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "zakat dikelola" on public.zakat_masuk;
create policy "zakat dikelola" on public.zakat_masuk for all
  using (public.punya_peran('ketua', 'zakat')) with check (public.punya_peran('ketua', 'zakat'));

drop policy if exists "mustahik dibaca pengurus" on public.mustahik;
create policy "mustahik dibaca pengurus" on public.mustahik for select
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "mustahik dikelola" on public.mustahik;
create policy "mustahik dikelola" on public.mustahik for all
  using (public.punya_peran('ketua', 'zakat')) with check (public.punya_peran('ketua', 'zakat'));

drop policy if exists "salur dibaca pengurus" on public.zakat_salur;
create policy "salur dibaca pengurus" on public.zakat_salur for select
  using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
drop policy if exists "salur dikelola" on public.zakat_salur;
create policy "salur dikelola" on public.zakat_salur for all
  using (public.punya_peran('ketua', 'zakat')) with check (public.punya_peran('ketua', 'zakat'));

-- Ringkasan zakat untuk transparansi jamaah (tanpa nama)
create or replace function public.ringkasan_zakat_publik()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'muzakki', (select count(*) from public.zakat_masuk),
    'jiwa', (select coalesce(sum(jumlah_jiwa), 0) from public.zakat_masuk where jenis = 'fitrah'),
    'masuk', (select coalesce(json_agg(x), '[]'::json) from (
      select jenis, sum(beras_kg) as beras_kg, sum(nominal) as nominal from public.zakat_masuk group by jenis) x),
    'mustahik', (select count(*) from public.mustahik),
    'tersalur_beras', (select coalesce(sum(beras_kg), 0) from public.zakat_salur where diambil_at is not null),
    'tersalur_uang', (select coalesce(sum(nominal), 0) from public.zakat_salur where diambil_at is not null)
  )
$$;
grant execute on function public.ringkasan_zakat_publik() to anon, authenticated;

-- ===== supabase/migrations/0005_sekretariat.sql =====
-- =====================================================================
-- SiMasjid · Modul Ramadhan 1448 H · Tahap 4
-- Jadwal tarawih & kajian, agenda kegiatan, surat, rapat, inventaris, dokumentasi
-- =====================================================================

alter table public.pengaturan add column if not exists kode_surat text not null default 'PAN-RMD/MAS';
alter table public.pengaturan add column if not exists ketua_nama text;
alter table public.pengaturan add column if not exists sekretaris_nama text;

do $$ begin
  create type public.jenis_jadwal as enum ('tarawih', 'kajian');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.kondisi_barang as enum ('baik', 'rusak_ringan', 'rusak_berat');
exception when duplicate_object then null; end $$;

-- ---------- Jadwal per malam (dibaca publik) ----------
create table if not exists public.jadwal (
  id uuid primary key default gen_random_uuid(),
  malam int not null check (malam between 1 and 30),
  jenis public.jenis_jadwal not null default 'tarawih',
  imam text,            -- tarawih: imam
  penceramah text,      -- tarawih: kultum; kajian: pemateri
  tema text,
  catatan text,
  created_at timestamptz not null default now(),
  unique (malam, jenis)
);

-- ---------- Agenda kegiatan (dibaca publik) ----------
create table if not exists public.agenda (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  tanggal date not null,
  waktu text,
  tempat text,
  keterangan text,
  created_at timestamptz not null default now()
);

-- ---------- Surat (penomoran otomatis per tahun Hijriah) ----------
create table if not exists public.surat (
  id uuid primary key default gen_random_uuid(),
  tahun int not null,
  nomor int not null,
  arah text not null default 'keluar' check (arah in ('keluar', 'masuk')),
  tanggal date not null default current_date,
  perihal text not null,
  tujuan text,
  isi text,
  nomor_masuk text,     -- nomor dari pengirim, untuk surat masuk
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  unique (tahun, arah, nomor)
);
create index if not exists surat_created_by_idx on public.surat (created_by);

create or replace function public.nomor_surat_otomatis()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.nomor is null or new.nomor = 0 then
    perform pg_advisory_xact_lock(hashtext('surat:' || new.tahun || ':' || new.arah));
    select coalesce(max(nomor), 0) + 1 into new.nomor from public.surat where tahun = new.tahun and arah = new.arah;
  end if;
  return new;
end $$;
drop trigger if exists surat_nomor on public.surat;
create trigger surat_nomor before insert on public.surat for each row execute function public.nomor_surat_otomatis();
revoke execute on function public.nomor_surat_otomatis() from public, anon, authenticated;

-- ---------- Rapat & notulensi ----------
create table if not exists public.rapat (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null,
  waktu text,
  tempat text,
  agenda text not null,
  peserta text,
  jumlah_hadir int,
  notulen text,
  keputusan text,
  created_at timestamptz not null default now()
);

-- ---------- Inventaris ----------
create table if not exists public.inventaris (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  jumlah int not null default 1 check (jumlah >= 0),
  satuan text not null default 'buah',
  kondisi public.kondisi_barang not null default 'baik',
  lokasi text,
  catatan text,
  created_at timestamptz not null default now()
);

-- ---------- Dokumentasi ----------
create table if not exists public.dokumentasi (
  id uuid primary key default gen_random_uuid(),
  kegiatan text not null,
  tanggal date not null default current_date,
  url text not null,
  path text,
  keterangan text,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists dokumentasi_created_by_idx on public.dokumentasi (created_by);

alter table public.jadwal enable row level security;
alter table public.agenda enable row level security;
alter table public.surat enable row level security;
alter table public.rapat enable row level security;
alter table public.inventaris enable row level security;
alter table public.dokumentasi enable row level security;

-- Jadwal & agenda: dibaca semua orang, dikelola ketua & sekretaris
create policy "jadwal dibaca publik" on public.jadwal for select using (true);
create policy "jadwal ditambah" on public.jadwal for insert with check (public.punya_peran('ketua', 'sekretaris'));
create policy "jadwal diubah" on public.jadwal for update using (public.punya_peran('ketua', 'sekretaris'));
create policy "jadwal dihapus" on public.jadwal for delete using (public.punya_peran('ketua', 'sekretaris'));
create policy "agenda dibaca publik" on public.agenda for select using (true);
create policy "agenda ditambah" on public.agenda for insert with check (public.punya_peran('ketua', 'sekretaris'));
create policy "agenda diubah" on public.agenda for update using (public.punya_peran('ketua', 'sekretaris'));
create policy "agenda dihapus" on public.agenda for delete using (public.punya_peran('ketua', 'sekretaris'));

-- Surat & rapat: dibaca pengurus, dikelola ketua & sekretaris
create policy "surat dibaca pengurus" on public.surat for select using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "surat ditambah" on public.surat for insert with check (public.punya_peran('ketua', 'sekretaris'));
create policy "surat diubah" on public.surat for update using (public.punya_peran('ketua', 'sekretaris'));
create policy "surat dihapus" on public.surat for delete using (public.punya_peran('ketua', 'sekretaris'));
create policy "rapat dibaca pengurus" on public.rapat for select using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "rapat ditambah" on public.rapat for insert with check (public.punya_peran('ketua', 'sekretaris'));
create policy "rapat diubah" on public.rapat for update using (public.punya_peran('ketua', 'sekretaris'));
create policy "rapat dihapus" on public.rapat for delete using (public.punya_peran('ketua', 'sekretaris'));

-- Inventaris: dibaca pengurus, dikelola ketua, sekretaris, bendahara
create policy "inventaris dibaca pengurus" on public.inventaris for select using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "inventaris ditambah" on public.inventaris for insert with check (public.punya_peran('ketua', 'sekretaris', 'bendahara'));
create policy "inventaris diubah" on public.inventaris for update using (public.punya_peran('ketua', 'sekretaris', 'bendahara'));
create policy "inventaris dihapus" on public.inventaris for delete using (public.punya_peran('ketua', 'sekretaris', 'bendahara'));

-- Dokumentasi: semua pengurus boleh unggah; hapus oleh pengunggah atau ketua/sekretaris
create policy "dokumentasi dibaca pengurus" on public.dokumentasi for select using (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "dokumentasi ditambah" on public.dokumentasi for insert with check (public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "dokumentasi diubah" on public.dokumentasi for update using (created_by = (select auth.uid()) or public.punya_peran('ketua', 'sekretaris'));
create policy "dokumentasi dihapus" on public.dokumentasi for delete using (created_by = (select auth.uid()) or public.punya_peran('ketua', 'sekretaris'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dokumentasi', 'dokumentasi', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "dokumentasi diunggah pengurus" on storage.objects for insert to authenticated
  with check (bucket_id = 'dokumentasi' and public.punya_peran('ketua', 'sekretaris', 'bendahara', 'zakat'));
create policy "dokumentasi berkas dihapus" on storage.objects for delete to authenticated
  using (bucket_id = 'dokumentasi' and (owner = (select auth.uid()) or public.punya_peran('ketua', 'sekretaris')));

-- Contoh isi awal inventaris ada di supabase/seed/inventaris-contoh.sql (opsional).

-- ===== supabase/migrations/0006_album.sql =====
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

-- ===== supabase/migrations/0007_surat_tautan.sql =====
-- Link scan PDF surat (disimpan di Google Drive panitia)
alter table public.surat add column if not exists tautan text check (tautan is null or (tautan ~ '^https://[^\s]+$' and length(tautan) <= 500));

-- ===== supabase/migrations/0008_hak_akses_api.sql =====
-- SiMasjid · Hak akses Data API
-- Proyek Supabase baru tidak lagi otomatis memberi akses tabel di schema public ke peran API.
-- Tanpa ini, aplikasi mendapat "permission denied" walau login berhasil.
-- Keamanan data tetap dijaga oleh Row Level Security di setiap tabel.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- ===== supabase/migrations/0009_logo.sql =====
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

-- ===== Pengaturan awal =====
-- Pengaturan awal untuk Masjid Ash-Shiddiqi (dibuat dari masjid.config.json)
update public.pengaturan set
  nama_masjid = 'Masjid Ash-Shiddiqi',
  alamat = 'Alamat Masjid Ash-Shiddiqi (belum diisi)',
  tahun_hijriah = 1448,
  tanggal_mulai = '2027-02-08',
  jumlah_hari = 30,
  zakat_beras_kg = 2.5,
  zakat_uang = 50000,
  fidyah_per_hari = 65000,
  kode_surat = 'PAN-RMD/MAS',
  ketua_nama = null,
  sekretaris_nama = null,
  updated_at = now()
where id = 1;
