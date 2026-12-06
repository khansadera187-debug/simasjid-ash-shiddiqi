export type Peran = "ketua" | "sekretaris" | "bendahara" | "zakat" | "jamaah";
export type Pos = "takjil" | "kegiatan" | "tarawih" | "umum";
export type Jenis = "masuk" | "keluar";

export interface Profil {
  id: string;
  nama: string;
  email: string | null;
  peran: Peran;
}

export interface Pengaturan {
  nama_masjid: string;
  alamat: string;
  tahun_hijriah: number;
  tanggal_mulai: string; // yyyy-mm-dd
  jumlah_hari: number;
  zakat_beras_kg: number;
  zakat_uang: number;
  fidyah_per_hari: number;
  kode_surat: string;
  ketua_nama: string | null;
  sekretaris_nama: string | null;
  /** URL logo yang diunggah Ketua; kosong = logo dari masjid.config.json atau bulan sabit bawaan. */
  logo_url?: string | null;
}

export interface Panitia {
  id: string;
  nama: string;
  jabatan: string;
  divisi: string;
  no_hp: string | null;
  urutan: number;
}

export interface Transaksi {
  id: string;
  tanggal: string; // yyyy-mm-dd
  jenis: Jenis;
  pos: Pos;
  kategori: string;
  nama: string | null;
  keterangan: string | null;
  nominal: number;
  malam_ke: number | null;
  bukti_url: string | null;
  created_at: string;
}

export type TransaksiInput = Omit<Transaksi, "id" | "created_at" | "bukti_url"> & {
  bukti_url?: string | null;
};
export type PanitiaInput = Omit<Panitia, "id">;

export interface RingkasanPublik {
  pemasukan: number;
  pengeluaran: number;
  per_pos: { pos: Pos; masuk: number; keluar: number }[];
  diperbarui: string | null;
}

export const LABEL_PERAN: Record<Peran, string> = {
  ketua: "Ketua",
  sekretaris: "Sekretaris",
  bendahara: "Bendahara",
  zakat: "Divisi Zakat",
  jamaah: "Jamaah",
};

export const POS: { id: Pos; label: string; warna: string; deskripsi: string }[] = [
  { id: "takjil", label: "Takjil", warna: "#10b981", deskripsi: "Donatur & infaq takjil, belanja buka puasa" },
  { id: "kegiatan", label: "Kegiatan", warna: "#d97706", deskripsi: "Kajian, khataman, takbiran, operasional" },
  { id: "tarawih", label: "Tarawih", warna: "#3b82f6", deskripsi: "Kotak infaq shalat tarawih per malam" },
  { id: "umum", label: "Umum", warna: "#94a3b8", deskripsi: "Dana lain di luar tiga pos utama" },
];
export const posInfo = (p: Pos) => POS.find((x) => x.id === p)!;

export const KATEGORI_MASUK = ["Infaq", "Donatur", "Lainnya"];
export const KATEGORI_KELUAR = ["Belanja takjil", "Konsumsi", "Honor penceramah", "Perlengkapan", "Cetak & banner", "Operasional", "Lainnya"];

/** Hak akses per peran (dicerminkan juga oleh RLS di database). */
export const bisa = {
  lihatKeuangan: (p?: Peran) => !!p && p !== "jamaah",
  kelolaKeuangan: (p?: Peran) => p === "ketua" || p === "bendahara",
  kelolaPanitia: (p?: Peran) => p === "ketua" || p === "sekretaris",
  kelolaPengguna: (p?: Peran) => p === "ketua",
  kelolaTakjil: (p?: Peran) => p === "ketua" || p === "bendahara" || p === "sekretaris",
  kelolaZakat: (p?: Peran) => p === "ketua" || p === "zakat",
  kelolaSekretariat: (p?: Peran) => p === "ketua" || p === "sekretaris",
  kelolaInventaris: (p?: Peran) => p === "ketua" || p === "sekretaris" || p === "bendahara",
  unggahDokumentasi: (p?: Peran) => !!p && p !== "jamaah",
  cetakLpj: (p?: Peran) => p === "ketua" || p === "sekretaris" || p === "bendahara",
};

/* ---------- Tahap 2: Donatur & Takjil ---------- */
export type JenisSumbangan = "makanan" | "uang" | "barang";
export type StatusSumbangan = "menunggu" | "terkonfirmasi" | "diterima" | "batal";

export interface Donatur {
  id: string;
  nama: string;
  no_hp: string | null;
  alamat: string | null;
  catatan: string | null;
}

export interface Sumbangan {
  id: string;
  donatur_id: string | null;
  nama_donatur: string;
  no_hp: string | null;
  malam_ke: number | null;
  jenis: JenisSumbangan;
  isi: string | null;
  porsi: number | null;
  nominal: number | null;
  status: StatusSumbangan;
  sumber: "panitia" | "daftar-online";
  transaksi_id: string | null;
  catatan: string | null;
  created_at: string;
  diingatkan_at?: string | null;
  dikonfirmasi_wa_at?: string | null;
}
export type SumbanganInput = Omit<Sumbangan, "id" | "created_at" | "donatur_id" | "transaksi_id" | "sumber" | "diingatkan_at" | "dikonfirmasi_wa_at">;

/** Pesan WhatsApp yang dikirim lewat gateway. jenis menentukan kolom penanda yang diisi. */
export interface PesanWA { target: string; message: string; sumbangan_id?: string; jenis?: "pengingat" | "konfirmasi" }

export interface KalenderPublik { malam_ke: number; jumlah_donatur: number; porsi: number }

export interface PendaftaranTakjil { nama: string; no_hp: string; malam: number[]; isi: string; porsi: number; catatan?: string }

export const STATUS_SUMBANGAN: Record<StatusSumbangan, { label: string; warna: string }> = {
  menunggu: { label: "Menunggu konfirmasi", warna: "#f5c56b" },
  terkonfirmasi: { label: "Terkonfirmasi", warna: "#34d399" },
  diterima: { label: "Sudah diterima", warna: "#60a5fa" },
  batal: { label: "Batal", warna: "#94a3b8" },
};
export const LABEL_JENIS: Record<JenisSumbangan, string> = { makanan: "Makanan takjil", uang: "Uang", barang: "Barang (gula, teh, kurma…)" };

/** Target porsi takjil per malam (bisa diubah di sini). */
export const TARGET_PORSI = 80;

/* ---------- Tahap 3: Zakat, Infaq & Fidyah ---------- */
export type JenisZakat = "fitrah" | "mal" | "fidyah" | "sedekah";
export type Asnaf = "fakir" | "miskin" | "amil" | "muallaf" | "riqab" | "gharimin" | "fisabilillah" | "ibnu_sabil";

export interface ZakatMasuk {
  id: string;
  tanggal: string;
  jenis: JenisZakat;
  nama: string;
  no_hp: string | null;
  alamat: string | null;
  jumlah_jiwa: number | null;
  hari_fidyah: number | null;
  beras_kg: number;
  nominal: number;
  catatan: string | null;
  created_at: string;
}

export interface Mustahik {
  id: string;
  kode: string;
  nama: string;
  alamat: string | null;
  asnaf: Asnaf;
  jumlah_jiwa: number;
  no_hp: string | null;
  catatan: string | null;
  created_at: string;
}

export interface ZakatSalur {
  id: string;
  mustahik_id: string;
  jenis: JenisZakat;
  beras_kg: number;
  nominal: number;
  diambil_at: string | null;
  catatan: string | null;
  created_at: string;
}

export const JENIS_ZAKAT: { id: JenisZakat; label: string; warna: string }[] = [
  { id: "fitrah", label: "Zakat Fitrah", warna: "#10b981" },
  { id: "mal", label: "Zakat Mal", warna: "#d97706" },
  { id: "fidyah", label: "Fidyah", warna: "#3b82f6" },
  { id: "sedekah", label: "Sedekah", warna: "#94a3b8" },
];
export const jenisZakatInfo = (j: JenisZakat) => JENIS_ZAKAT.find((x) => x.id === j)!;

export const LABEL_ASNAF: Record<Asnaf, string> = {
  fakir: "Fakir", miskin: "Miskin", amil: "Amil", muallaf: "Muallaf", riqab: "Riqab",
  gharimin: "Gharimin", fisabilillah: "Fisabilillah", ibnu_sabil: "Ibnu Sabil",
};

/* ---------- Tahap 4: Kegiatan & Sekretariat ---------- */
export type JenisJadwal = "tarawih" | "kajian";
export interface Jadwal { id: string; malam: number; jenis: JenisJadwal; imam: string | null; penceramah: string | null; tema: string | null; catatan: string | null; created_at: string }
export interface Agenda { id: string; judul: string; tanggal: string; waktu: string | null; tempat: string | null; keterangan: string | null; created_at: string }
export interface Surat { id: string; tahun: number; nomor: number; arah: "keluar" | "masuk"; tanggal: string; perihal: string; tujuan: string | null; isi: string | null; nomor_masuk: string | null; tautan?: string | null; created_at: string }
export interface Rapat { id: string; tanggal: string; waktu: string | null; tempat: string | null; agenda: string; peserta: string | null; jumlah_hadir: number | null; notulen: string | null; keputusan: string | null; created_at: string }
export type Kondisi = "baik" | "rusak_ringan" | "rusak_berat";
export interface Inventaris { id: string; nama: string; jumlah: number; satuan: string; kondisi: Kondisi; lokasi: string | null; catatan: string | null; created_at: string }
export interface Dokumentasi { id: string; kegiatan: string; tanggal: string; url: string; path: string | null; keterangan: string | null; created_at: string }
export const LABEL_KONDISI: Record<Kondisi, { label: string; warna: string }> = {
  baik: { label: "Baik", warna: "#10b981" },
  rusak_ringan: { label: "Rusak ringan", warna: "#d97706" },
  rusak_berat: { label: "Rusak berat", warna: "#e11d48" },
};
export interface Album { id: string; kegiatan: string; tanggal: string; tautan: string; created_at: string }
