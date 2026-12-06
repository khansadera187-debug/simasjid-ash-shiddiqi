// Identitas masjid untuk satu salinan SiMasjid. Ubah nilainya di masjid.config.json (bukan di sini).
// Nilai di database (Akun → Pengaturan) tetap menjadi acuan utama; file ini dipakai sebagai nilai awal,
// cadangan saat data belum termuat, isi mode demo, dan teks statis (judul halaman, manifest, kota surat).
import cfg from "../../masjid.config.json";
import type { Pengaturan } from "./types";

export const MASJID = {
  ...cfg,
  logo: cfg.logo || null,
  ketua_nama: cfg.ketua_nama || null,
  sekretaris_nama: cfg.sekretaris_nama || null,
} as const;

/** Pengaturan awal sesuai config (dipakai mode demo). */
export const PENGATURAN_AWAL: Pengaturan = {
  nama_masjid: MASJID.nama_masjid,
  alamat: MASJID.alamat,
  tahun_hijriah: MASJID.tahun_hijriah,
  tanggal_mulai: MASJID.tanggal_mulai,
  jumlah_hari: MASJID.jumlah_hari,
  zakat_beras_kg: MASJID.zakat_beras_kg,
  zakat_uang: MASJID.zakat_uang,
  fidyah_per_hari: MASJID.fidyah_per_hari,
  kode_surat: MASJID.kode_surat,
  ketua_nama: MASJID.ketua_nama,
  sekretaris_nama: MASJID.sekretaris_nama,
};

/** Warna yang dipakai di luar CSS (manifest PWA, bilah status HP, QR kupon). Pasangannya ada di globals.css. */
const DAFTAR_TEMA = {
  zamrud: { latar: "#061411", qr: "#064e3b" },
  biru: { latar: "#050c1c", qr: "#1e3a8a" },
} as const;
export type NamaTema = keyof typeof DAFTAR_TEMA;
export const NAMA_TEMA: NamaTema = cfg.tema in DAFTAR_TEMA ? (cfg.tema as NamaTema) : "zamrud";
export const TEMA = DAFTAR_TEMA[NAMA_TEMA];

/** "Ramadhan 1448 H" */
export const JUDUL_RAMADHAN = `Ramadhan ${MASJID.tahun_hijriah} H`;

/** Pembuat aplikasi SiMasjid (sama untuk semua salinan masjid). */
export const PEMBUAT = { nama: "Senoaji Wibowo", email: "seno@poltekkes-bsi.ac.id" } as const;
