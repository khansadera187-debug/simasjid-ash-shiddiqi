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
