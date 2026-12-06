# SiMasjid · Modul Ramadhan 1448 H

Sistem Informasi Manajemen Masjid Ash-Shiddiqi. Salinan dari template SiMasjid; identitas masjid diatur di `masjid.config.json`.
Modul Ramadhan disusun mengikuti struktur **LPJ Ramadhan 1447 H** supaya LPJ 1448 H bisa dicetak langsung dari aplikasi.

**Teknologi:** Next.js 16 · React 19 · Tailwind CSS 4 · Motion · Supabase (Postgres, Auth, Storage) · Vercel · PWA

## Tahap pengembangan

| Tahap | Isi | Status |
|---|---|---|
| 1 | Login & peran, data panitia, keuangan (infaq harian, pengeluaran, saldo per pos, foto nota, CSV) | ✅ |
| 2 | Donatur & kalender takjil 30 hari, pengingat WhatsApp H-1, halaman publik `/takjil` untuk jamaah mendaftar | ✅ |
| 3 | Zakat fitrah (beras/uang), zakat mal, sedekah, fidyah, mustahik, kupon | ✅ |
| 4 | Jadwal imam, kultum & kajian sore (halaman publik `/jadwal`), agenda, surat bernomor otomatis + cetak ber-kop, notulensi rapat, inventaris, galeri dokumentasi | ✅ |
| 5 | LPJ otomatis (sampul, Bab I–IV, penutup) siap cetak/PDF, sertifikat kepanitiaan | ✅ |

## Peran

| Akses | Ketua | Sekretaris | Bendahara | Divisi Zakat | Jamaah |
|---|:-:|:-:|:-:|:-:|:-:|
| Ringkasan saldo | ✓ | ✓ | ✓ | ✓ | ✓ |
| Buku kas lengkap | ✓ | ✓ | ✓ | ✓ | |
| Catat/ubah transaksi | ✓ | | ✓ | | |
| Kelola panitia | ✓ | ✓ | | | |
| Kelola donatur & takjil | ✓ | ✓ | ✓ | | |
| Lihat data zakat & mustahik | ✓ | ✓ | ✓ | ✓ | |
| Catat zakat, mustahik, penyaluran | ✓ | | | ✓ | |
| Kelola jadwal, surat & rapat | ✓ | ✓ | | | |
| Kelola inventaris | ✓ | ✓ | ✓ | | |
| Unggah dokumentasi | ✓ | ✓ | ✓ | ✓ | |
| Lihat jadwal & agenda (tanpa login) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Daftar jadi donatur takjil (tanpa login) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Atur peran & pengaturan | ✓ | | | | |

Aturan ini dijaga di database dengan Row Level Security (`supabase/migrations/0001_tahap1.sql`), bukan hanya di tampilan.
**Pengguna pertama yang mendaftar otomatis menjadi Ketua**; pendaftar berikutnya menjadi Jamaah sampai Ketua mengubah perannya.

## Mode demo

Aplikasi terhubung ke proyek Supabase yang tertulis di `masjid.config.json`. Set `NEXT_PUBLIC_DEMO=1` untuk **mode demo**: data contoh disimpan di browser dan Anda bisa masuk sebagai peran apa pun. Mode demo menyimulasikan malam ke-12 Ramadhan supaya semua grafik terisi.

```bash
npm install
npm run dev   # buka http://localhost:3000
```

## Membuat salinan untuk masjid lain

Semua identitas masjid ada di satu file: **`masjid.config.json`**.

| Kunci | Isi |
|---|---|
| `nama_masjid`, `nama_singkat`, `alamat`, `kota`, `wilayah` | Identitas, kop surat, kota di tanggal surat, alamat contoh di mode demo |
| `tahun_hijriah`, `tanggal_mulai`, `jumlah_hari` | Tahun Ramadhan dan perkiraan 1 Ramadhan (yyyy-mm-dd) |
| `kode_surat` | Bagian tengah nomor surat, mis. `PAN-RMD/MAT` → `001/PAN-RMD/MAT/II/2027` |
| `ketua_nama`, `sekretaris_nama`, `ketua_takmir` | Nama untuk tanda tangan LPJ, surat, dan sertifikat (boleh kosong) |
| `zakat_beras_kg`, `zakat_uang`, `fidyah_per_hari` | Besaran zakat fitrah & fidyah |
| `tema` | `zamrud` (hijau-emas) atau `biru` (biru-emas) |
| `logo` | Kosongkan untuk logo bulan sabit bawaan, atau isi path gambar di `public/`, mis. `/logo-masjid.png` |
| `supabase_url`, `supabase_publishable_key` | Proyek Supabase milik masjid tersebut. Kosongkan untuk mode demo |

Langkah membuat salinan:

1. Di GitHub, buka repo ini → **Use this template → Create a new repository** (repo ini ditandai sebagai template).
2. Ubah `masjid.config.json`, lalu jalankan `npm run ikon` untuk membuat ikon aplikasi sesuai tema.
3. Buat proyek Supabase baru, jalankan semua file `supabase/migrations` berurutan, lalu jalankan hasil `npm run sql:pengaturan` di SQL Editor supaya pengaturan awal terisi dari config.
   `supabase/seed/inventaris-contoh.sql` opsional.
4. Deploy repo baru ke Vercel seperti di bawah.

Nilai di **Akun → Pengaturan** (database) tetap bisa diubah Ketua kapan saja dan menjadi acuan utama; config hanya nilai awal dan teks statis.

## Menghubungkan Supabase (sekali saja)

1. Buat akun dan proyek baru di [supabase.com](https://supabase.com) (paket gratis, region **Southeast Asia (Singapore)**).
2. Buka **SQL Editor → New query**, tempel isi `supabase/migrations/0001_tahap1.sql`, lalu **Run**. Ulangi untuk `0002_takjil.sql` (dan file berikutnya, berurutan).
3. Buka **Project Settings → API** (atau tombol **Connect**), salin **Project URL** dan **Publishable key** (atau *anon key* di proyek lama).
4. Untuk lokal: salin `.env.example` menjadi `.env.local` dan isi kedua nilai tersebut.
5. Opsional: **Authentication → Sign In / Providers → Email**, matikan *Confirm email* bila panitia tidak perlu konfirmasi email.

## Deploy ke Vercel

1. Masuk ke [vercel.com](https://vercel.com) dengan akun GitHub → **Add New → Project** → pilih repo `simasjid` → **Import**.
2. Di **Environment Variables**, tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (lewati bila ingin mode demo dulu).
3. Klik **Deploy**. Setiap push ke `main` akan memperbarui situs otomatis.
4. Di Supabase **Authentication → URL Configuration**, isi *Site URL* dengan alamat Vercel Anda (mis. `https://simasjid.vercel.app`).

## WhatsApp otomatis gratis (Fonnte)

Tanpa pengaturan ini, tombol WhatsApp membuka aplikasi WhatsApp di HP dengan pesan siap kirim (gratis, manual).
Agar pesan terkirim langsung dari aplikasi dan pengingat H-1 terkirim otomatis setiap pagi:

1. Daftar di [fonnte.com](https://fonnte.com), paket **Free**. **Sebaiknya pakai nomor WhatsApp khusus masjid, bukan nomor pribadi.**
2. Menu **Device → Add device**, lalu **Connect** dan scan QR dari WhatsApp di HP masjid (Perangkat tertaut).
3. Salin **Token** perangkat.
4. Di Vercel → Project → **Settings → Environment Variables**, tambahkan:
   - `FONNTE_TOKEN` = token dari langkah 3
   - `CRON_SECRET` = kata acak yang panjang (mis. hasil `openssl rand -hex 16`)
   - `SUPABASE_SECRET_KEY` = Supabase → Project Settings → API Keys → **Secret key** (rahasia, jangan dibagikan)
5. Jalankan `supabase/migrations/0003_whatsapp.sql` di SQL Editor, lalu **Redeploy** di Vercel.

Pengingat H-1 dikirim oleh Vercel Cron (`vercel.json`) setiap hari antara pukul 08.00–08.59 WIB ke donatur yang bertugas besok dan belum diingatkan.

Catatan paket Free Fonnte: pesan diberi tanda "sent via fonnte", koneksi perangkat kadang terputus (cek dashboard Fonnte bila pesan tidak terkirim), dan
Fonnte memakai koneksi WhatsApp tidak resmi, sehingga ada risiko nomor diblokir WhatsApp bila dipakai untuk pesan massal. Aplikasi memberi jeda acak antarpesan untuk mengurangi risiko ini.

## Struktur

```
src/app/            halaman (/, /masuk, /app, /app/keuangan, /app/panitia, /app/modul, /app/akun)
src/components/     shell (sidebar & navigasi bawah), komponen kaca, grafik, form transaksi
src/lib/data/       lapisan data: supabase.ts (asli) & demo.ts (localStorage), satu antarmuka
supabase/migrations skema database + RLS
```

Catatan: foto nota disimpan di bucket publik `nota` (siapa pun yang memegang tautannya bisa melihat). Ganti ke bucket privat bila diperlukan.
