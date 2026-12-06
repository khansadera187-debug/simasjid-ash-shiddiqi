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
