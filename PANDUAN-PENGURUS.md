# Panduan menyiapkan SiMasjid untuk Masjid Ash-Shiddiqi

Panduan ini untuk pengurus yang memegang akun database (Supabase). Semua layanan memakai paket **gratis**. Perkiraan waktu: 15 menit.

## 1. Buat database di Supabase

1. Buka [supabase.com](https://supabase.com), klik **Start your project**, lalu daftar (bisa memakai akun GitHub atau email masjid).
2. Klik **New project**:
   - **Name**: `simasjid-ash-shiddiqi`
   - **Database password**: klik *Generate*, lalu simpan di tempat aman
   - **Region**: *Southeast Asia (Singapore)*
   - Klik **Create new project** dan tunggu sekitar 2 menit.
3. Buka menu **SQL Editor → New query**. Tempel seluruh isi file `supabase/setup-lengkap.sql`, lalu klik **Run**. Hasilnya harus "Success".
4. (Opsional) **Authentication → Sign In / Providers → Email**: matikan *Confirm email* agar panitia bisa langsung masuk tanpa konfirmasi email.

## 2. Kirim dua nilai ini ke pengelola aplikasi

Buka **Project Settings → API Keys** (atau tombol **Connect** di atas):

- **Project URL**, contoh `https://abcdefgh.supabase.co`
- **Publishable key**, contoh `sb_publishable_...`

Kedua nilai ini aman untuk dibagikan. Keamanan data dijaga oleh aturan di database.
**Jangan bagikan** *Secret key* atau password database ke siapa pun lewat chat.

## 3. Setelah aplikasi online

1. Di Supabase, **Authentication → URL Configuration**: isi *Site URL* dengan alamat aplikasi (mis. `https://simasjid-ash-shiddiqi.vercel.app`).
2. Buka aplikasi, lalu **daftar akun pertama**. Akun pertama otomatis menjadi **Ketua**.
3. Ketua membuka **Akun → Pengaturan** untuk mengecek nama masjid, alamat, tanggal 1 Ramadhan, kode surat, dan nama penanda tangan.
4. Panitia lain mendaftar sendiri, lalu Ketua mengatur perannya di **Akun → Kelola pengguna**.

## Catatan paket gratis Supabase

Proyek gratis akan **dijeda otomatis bila tidak dibuka selama 7 hari**. Bila itu terjadi, masuk ke Supabase dan klik **Restore project**. Data tidak hilang.
