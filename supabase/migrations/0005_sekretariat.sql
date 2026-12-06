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
