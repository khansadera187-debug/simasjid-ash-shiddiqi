import type {
  Donatur, KalenderPublik, PendaftaranTakjil, Sumbangan, SumbanganInput,
  Panitia, PanitiaInput, Pengaturan, Peran, Profil, RingkasanPublik, Transaksi, TransaksiInput,
} from "../types";

/**
 * Satu antarmuka data untuk dua mode:
 *  - "supabase": data asli di Supabase (dipakai bila env NEXT_PUBLIC_SUPABASE_* terisi)
 *  - "demo": data contoh di localStorage browser, untuk mencoba tampilan tanpa database
 */
export interface DataSource {
  mode: "demo" | "supabase";
  profilSaya(): Promise<Profil | null>;
  masuk(email: string, password: string): Promise<void>;
  daftar(nama: string, email: string, password: string): Promise<{ perluKonfirmasi: boolean }>;
  masukDemo(peran: Peran): Promise<void>;
  keluar(): Promise<void>;
  onAuthChange(cb: () => void): () => void;

  pengaturan(): Promise<Pengaturan>;
  simpanPengaturan(p: Pengaturan): Promise<void>;
  /** Unggah gambar logo, kembalikan URL publiknya. */
  unggahLogo(berkas: Blob): Promise<string>;
  ringkasanPublik(): Promise<RingkasanPublik>;

  daftarTransaksi(): Promise<Transaksi[]>;
  simpanTransaksi(input: TransaksiInput, id?: string, bukti?: File | null): Promise<void>;
  hapusTransaksi(id: string): Promise<void>;

  daftarPanitia(): Promise<Panitia[]>;
  simpanPanitia(input: PanitiaInput, id?: string): Promise<void>;
  hapusPanitia(id: string): Promise<void>;

  daftarDonatur(): Promise<Donatur[]>;
  simpanDonatur(input: Omit<Donatur, "id">, id?: string): Promise<void>;
  hapusDonatur(id: string): Promise<void>;
  daftarSumbangan(): Promise<Sumbangan[]>;
  /** catatKas: bila sumbangan uang sudah diterima, buat transaksi di buku kas (pos takjil). */
  simpanSumbangan(input: SumbanganInput, id?: string, catatKas?: boolean): Promise<void>;
  hapusSumbangan(id: string): Promise<void>;
  kalenderPublik(): Promise<KalenderPublik[]>;
  daftarTakjilOnline(p: PendaftaranTakjil): Promise<number>;

  /** Koleksi generik untuk modul zakat. */
  koleksi<T extends { id: string }>(nama: NamaKoleksi): Koleksi<T>;
  /** Unggah foto (sudah dikompres) ke bucket dokumentasi. */
  unggahFoto(berkas: Blob, nama: string): Promise<{ url: string; path: string }>;
  hapusFoto(path: string): Promise<void>;

  daftarPengguna(): Promise<Profil[]>;
  ubahPeran(id: string, peran: Peran): Promise<void>;
}

export function hitungRingkasan(trx: Transaksi[]): RingkasanPublik {
  const per = new Map<string, { masuk: number; keluar: number }>();
  let pemasukan = 0, pengeluaran = 0, terakhir: string | null = null;
  for (const t of trx) {
    const p = per.get(t.pos) ?? { masuk: 0, keluar: 0 };
    p[t.jenis] += t.nominal;
    per.set(t.pos, p);
    if (t.jenis === "masuk") pemasukan += t.nominal; else pengeluaran += t.nominal;
    if (!terakhir || t.created_at > terakhir) terakhir = t.created_at;
  }
  return {
    pemasukan, pengeluaran, diperbarui: terakhir,
    per_pos: [...per].map(([pos, v]) => ({ pos: pos as Transaksi["pos"], ...v })),
  };
}

export function hitungKalender(list: Sumbangan[]): KalenderPublik[] {
  const m = new Map<number, KalenderPublik>();
  for (const s of list) {
    if (!s.malam_ke || s.jenis !== "makanan" || s.status === "batal") continue;
    const k = m.get(s.malam_ke) ?? { malam_ke: s.malam_ke, jumlah_donatur: 0, porsi: 0 };
    k.jumlah_donatur++; k.porsi += s.porsi ?? 0;
    m.set(s.malam_ke, k);
  }
  return [...m.values()];
}

export const samaNama = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");

export type NamaKoleksi = "zakat_masuk" | "mustahik" | "zakat_salur" | "jadwal" | "agenda" | "surat" | "rapat" | "inventaris" | "dokumentasi" | "album";
export interface Koleksi<T extends { id: string }> {
  daftar(): Promise<T[]>;
  simpan(input: Partial<Omit<T, "id">>, id?: string): Promise<void>;
  tambahBanyak(rows: Partial<Omit<T, "id">>[]): Promise<void>;
  ubahBanyak(ids: string[], perubahan: Partial<Omit<T, "id">>): Promise<void>;
  hapus(id: string): Promise<void>;
  hapusBanyak(ids: string[]): Promise<void>;
}
