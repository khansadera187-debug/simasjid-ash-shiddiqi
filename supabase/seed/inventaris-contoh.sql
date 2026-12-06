-- Opsional: isi awal inventaris (contoh dari LPJ Ramadhan 1447 H Masjid At-Tauhid).
-- Jalankan hanya bila daftar barangnya sesuai dengan masjid Anda; hanya terisi jika tabel masih kosong.
insert into public.inventaris (nama, jumlah, catatan)
select * from (values
  ('Krat kecil', 10, null), ('Krat besar', 1, null), ('Gelas kaca', 300, null), ('Gelas plastik', 50, 'TPA'),
  ('Jumbo besar', 5, null), ('Jumbo kecil', 1, 'TPA'), ('Ember besar', 2, null), ('Ember sedang', 3, null),
  ('Ember kecil', 4, null), ('Alat pel', 3, null), ('Sapu', 3, null), ('Tikar besar', 9, null),
  ('Tikar lipat', 2, null), ('Meja besi', 2, null)
) as v(nama, jumlah, catatan)
where not exists (select 1 from public.inventaris);
