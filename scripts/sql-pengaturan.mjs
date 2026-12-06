// Mencetak SQL untuk mengisi tabel pengaturan dari masjid.config.json.
// Pakai: npm run sql:pengaturan  -> salin hasilnya ke Supabase SQL Editor -> Run.
import { readFileSync } from "node:fs";

const c = JSON.parse(readFileSync(new URL("../masjid.config.json", import.meta.url), "utf8"));
const teks = (v) => (v ? `'${String(v).replaceAll("'", "''")}'` : "null");
const angka = (v) => {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Nilai angka tidak valid: ${v}`);
  return String(v);
};
if (!/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal_mulai)) throw new Error("tanggal_mulai harus berformat yyyy-mm-dd");

console.log(`-- Pengaturan awal untuk ${c.nama_masjid} (dibuat dari masjid.config.json)
update public.pengaturan set
  nama_masjid = ${teks(c.nama_masjid)},
  alamat = ${teks(c.alamat)},
  tahun_hijriah = ${angka(c.tahun_hijriah)},
  tanggal_mulai = '${c.tanggal_mulai}',
  jumlah_hari = ${angka(c.jumlah_hari)},
  zakat_beras_kg = ${angka(c.zakat_beras_kg)},
  zakat_uang = ${angka(c.zakat_uang)},
  fidyah_per_hari = ${angka(c.fidyah_per_hari)},
  kode_surat = ${teks(c.kode_surat)},
  ketua_nama = ${teks(c.ketua_nama)},
  sekretaris_nama = ${teks(c.sekretaris_nama)},
  updated_at = now()
where id = 1;`);
