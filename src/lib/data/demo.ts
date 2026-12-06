import type { DataSource } from "./source";
import { hitungKalender, hitungRingkasan, samaNama, type Koleksi } from "./source";
import type { Asnaf, Donatur, JenisZakat, Mustahik, Panitia, Pengaturan, Peran, Profil, Sumbangan, Transaksi, ZakatMasuk, ZakatSalur } from "../types";
import { LABEL_PERAN } from "../types";
import { MASJID, PENGATURAN_AWAL } from "../masjid";
import { hariIniISO, tambahHari } from "../format";

const KEY = "simasjid-demo-v2";
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

interface DB {
  sesi: Peran | null;
  pengaturan: Pengaturan;
  transaksi: Transaksi[];
  panitia: Panitia[];
  pengguna: Profil[];
  donatur: Donatur[];
  sumbangan: Sumbangan[];
  koleksi: Record<string, Record<string, unknown>[]>;
}

// Demo disimulasikan seolah-olah sedang malam ke-12 Ramadhan, supaya semua tampilan terisi.
const MULAI = tambahHari(hariIniISO(), -11);

function seed(): DB {
  const trx: Transaksi[] = [];
  const add = (t: Omit<Transaksi, "id" | "created_at" | "bukti_url" | "malam_ke"> & { malam_ke?: number | null }) =>
    trx.push({ id: uid(), bukti_url: null, malam_ke: null, created_at: `${t.tanggal}T19:30:00.000Z`, ...t });

  // Donatur sebelum Ramadhan (contoh)
  const donatur: [string, number, "takjil" | "kegiatan"][] = [
    ["Hamba Allah", 2_000_000, "takjil"], ["Keluarga Bpk. Ahmad", 1_500_000, "takjil"],
    ["Ibu Siti Aminah", 1_000_000, "takjil"], ["Toko Berkah Jaya", 2_500_000, "takjil"],
    ["Bpk. Rahmat", 750_000, "takjil"], [`Alumni TPA ${MASJID.nama_singkat}`, 1_200_000, "kegiatan"],
    ["Bpk. Hendra", 500_000, "kegiatan"],
  ];
  donatur.forEach(([nama, nominal, pos], i) =>
    add({ tanggal: tambahHari(MULAI, -14 + i * 2), jenis: "masuk", pos, kategori: "Donatur", nama, keterangan: "Donasi via proposal", nominal }));

  // 12 malam pertama: infaq tarawih & takjil + belanja
  for (let m = 1; m <= 12; m++) {
    const tgl = tambahHari(MULAI, m - 1);
    const pola = [1, 0.92, 0.85, 0.8, 0.74, 0.7, 0.66, 0.64, 0.62, 0.6, 0.63, 0.58][m - 1]!;
    add({ tanggal: tgl, jenis: "masuk", pos: "tarawih", kategori: "Infaq", nama: "Kotak infaq tarawih", keterangan: null, nominal: Math.round((260_000 * pola + (m % 3) * 12_000) / 1000) * 1000, malam_ke: m });
    add({ tanggal: tgl, jenis: "masuk", pos: "takjil", kategori: "Infaq", nama: "Kotak infaq takjil", keterangan: null, nominal: Math.round((70_000 * pola + (m % 4) * 5_000) / 1000) * 1000, malam_ke: m });
    add({ tanggal: tgl, jenis: "keluar", pos: "takjil", kategori: "Belanja takjil", nama: "Warung Bu Sri", keterangan: "Nasi box & es teh 80 porsi", nominal: 520_000 + (m % 3) * 25_000, malam_ke: m });
    if (m % 4 === 0) add({ tanggal: tgl, jenis: "masuk", pos: "kegiatan", kategori: "Infaq", nama: "Infaq kajian sore", keterangan: null, nominal: 85_000 + m * 2000 });
  }
  add({ tanggal: tambahHari(MULAI, 2), jenis: "keluar", pos: "kegiatan", kategori: "Honor penceramah", nama: "Ustadz kajian sore", keterangan: "Pekan pertama", nominal: 600_000 });
  add({ tanggal: tambahHari(MULAI, -3), jenis: "keluar", pos: "kegiatan", kategori: "Cetak & banner", nama: "Percetakan Mandiri", keterangan: "Banner & pamflet donasi", nominal: 450_000 });
  add({ tanggal: tambahHari(MULAI, -2), jenis: "keluar", pos: "kegiatan", kategori: "Perlengkapan", nama: "Toko Plastik Makmur", keterangan: "Gelas plastik & ember", nominal: 275_000 });

  const p = (nama: string, jabatan: string, divisi: string, urutan: number, no_hp: string | null = null): Panitia =>
    ({ id: uid(), nama, jabatan, divisi, urutan, no_hp });
  const panitia = [
    p("Bpk. H. Sutrisno", "Penasehat", "Inti", 1), p(MASJID.ketua_nama ?? "Ahmad Fauzan", "Ketua Panitia", "Inti", 2, "0812-0000-0001"),
    p("Ahmad Fauzi", "Sekretaris 1", "Inti", 3), p("Nur Aisyah", "Sekretaris 2", "Inti", 4),
    p("Rina Wulandari", "Bendahara 1", "Inti", 5), p("Dimas Pratama", "Bendahara 2", "Inti", 6),
    p("Fajar Nugroho", "Koordinator", "Takjil & Konsumsi", 10), p("Ibu Lestari", "Anggota", "Takjil & Konsumsi", 11),
    p("Ust. Hanif", "Koordinator", "Peribadatan & Kajian", 20), p("Rizky Maulana", "Anggota", "Peribadatan & Kajian", 21),
    p("Bpk. Joko", "Koordinator", "Zakat, Infaq & Fidyah", 30), p("Andi Saputra", "Koordinator", "Perlengkapan & Dokumentasi", 40),
  ];

  const pengguna: Profil[] = (Object.keys(LABEL_PERAN) as Peran[]).map((peran) => ({
    id: `demo-${peran}`, nama: peran === "ketua" && MASJID.ketua_nama ? MASJID.ketua_nama : `Demo ${LABEL_PERAN[peran]}`, email: `${peran}@demo.simasjid`, peran,
  }));

  return {
    ...seedTakjil(),
    sesi: null,
    pengaturan: { ...PENGATURAN_AWAL, tanggal_mulai: MULAI, ...ZAKAT_DEFAULT },
    koleksi: { ...seedZakat(), ...seedSekretariat() },
    transaksi: trx, panitia, pengguna,
  };
}

const ZAKAT_DEFAULT = {
  zakat_beras_kg: MASJID.zakat_beras_kg, zakat_uang: MASJID.zakat_uang, fidyah_per_hari: MASJID.fidyah_per_hari, kode_surat: MASJID.kode_surat,
  ketua_nama: MASJID.ketua_nama ?? "Ketua Panitia", sekretaris_nama: MASJID.sekretaris_nama ?? "Sekretaris Panitia",
};

function seedZakat(): Record<string, Record<string, unknown>[]> {
  const now = new Date().toISOString();
  const tgl = (d: number) => tambahHari(MULAI, d);
  const masuk: ZakatMasuk[] = [];
  const m = (jenis: JenisZakat, nama: string, x: Partial<ZakatMasuk>) => masuk.push({
    id: uid(), tanggal: tgl(25), jenis, nama, no_hp: null, alamat: MASJID.wilayah, jumlah_jiwa: null, hari_fidyah: null,
    beras_kg: 0, nominal: 0, catatan: null, created_at: now, ...x });
  const keluarga = ["Bpk. Ahmad", "Ibu Siti", "Bpk. Rahmat", "Bpk. Joko", "Ibu Lestari", "Bpk. Hendra", "Ibu Nur", "Bpk. Sudar", "Bpk. Slamet", "Ibu Wati",
    "Bpk. Bambang", "Ibu Rina", "Bpk. Agus", "Ibu Yuni", "Bpk. Dimas", "Bpk. Fajar", "Ibu Ani", "Bpk. Hasan"];
  keluarga.forEach((n, i) => {
    const jiwa = 2 + (i % 4);
    if (i % 3 === 2) m("fitrah", `Kel. ${n}`, { jumlah_jiwa: jiwa, nominal: jiwa * 50_000, tanggal: tgl(24 + (i % 5)) });
    else m("fitrah", `Kel. ${n}`, { jumlah_jiwa: jiwa, beras_kg: jiwa * 2.5, tanggal: tgl(24 + (i % 5)) });
  });
  m("mal", "Hamba Allah", { nominal: 1_500_000 });
  m("mal", "Bpk. H. Sutrisno", { nominal: 500_000 });
  m("fidyah", "Ibu Martha", { hari_fidyah: 5, nominal: 325_000 });
  m("sedekah", "Hamba Allah", { nominal: 150_000 });

  const mustahik: Mustahik[] = [];
  const asnaf: Asnaf[] = ["fakir", "miskin", "miskin", "miskin", "fakir", "miskin", "gharimin", "ibnu_sabil", "miskin", "fakir", "miskin", "amil"];
  ["Mbah Karto", "Ibu Sumi", "Bpk. Paijo", "Ibu Tini", "Mbah Darmi", "Bpk. Sarno", "Bpk. Udin", "Sdr. Rizal", "Ibu Painem", "Mbah Wongso", "Ibu Ngatini", "Amil Panitia"]
    .forEach((n, i) => mustahik.push({ id: uid(), kode: `ZK-${String(i + 1).padStart(3, "0")}`, nama: n, alamat: `RT 0${(i % 5) + 1} ${MASJID.wilayah}`,
      asnaf: asnaf[i]!, jumlah_jiwa: 1 + (i % 4), no_hp: null, catatan: null, created_at: now }));
  const salur: ZakatSalur[] = mustahik.slice(0, 6).map((x, i) => ({ id: uid(), mustahik_id: x.id, jenis: "fitrah", beras_kg: x.jumlah_jiwa * 5, nominal: 0,
    diambil_at: i < 3 ? now : null, catatan: null, created_at: now }));
  return { zakat_masuk: masuk as never, mustahik: mustahik as never, zakat_salur: salur as never };
}

function seedTakjil() {
  const nama = ["Keluarga Bpk. Ahmad", "Ibu Siti Aminah", "Toko Berkah Jaya", "Bpk. Rahmat", "Ibu Lestari", "Keluarga Bpk. Joko",
    "Ibu Martha", "Bpk. Hendra", "Ibu Nur", "Keluarga Bpk. Sudar", `RT 05 ${MASJID.wilayah}`, "Ibu Wati", "Bpk. Slamet", "Hamba Allah"];
  const donatur: Donatur[] = nama.map((n, i) => ({ id: uid(), nama: n, no_hp: `0812-3456-${String(1000 + i * 7)}`, alamat: MASJID.wilayah, catatan: null }));
  const menu = ["Nasi box + es teh", "Nasi kucing & gorengan", "Soto ayam", "Bakso + kurma", "Nasi rames", "Kolak & nasi bungkus", "Mie goreng + teh"];
  const sumbangan: Sumbangan[] = [];
  const add = (x: Partial<Sumbangan> & Pick<Sumbangan, "nama_donatur" | "jenis">) => sumbangan.push({
    id: uid(), donatur_id: donatur.find((d) => d.nama === x.nama_donatur)?.id ?? null, no_hp: donatur.find((d) => d.nama === x.nama_donatur)?.no_hp ?? null,
    malam_ke: null, isi: null, porsi: null, nominal: null, status: "terkonfirmasi", sumber: "panitia", transaksi_id: null, catatan: null,
    created_at: new Date().toISOString(), ...x,
  });
  // Malam 1-22 terisi, beberapa malam dua donatur, sisanya masih kosong
  for (let m = 1; m <= 22; m++) {
    if (m === 17 || m === 20) continue;
    const d = donatur[(m * 5) % donatur.length]!;
    add({ nama_donatur: d.nama, jenis: "makanan", malam_ke: m, isi: menu[m % menu.length]!, porsi: m % 3 === 0 ? 40 : 80, status: m <= 12 ? "diterima" : m <= 18 ? "terkonfirmasi" : "menunggu" });
    if (m % 3 === 0) add({ nama_donatur: donatur[(m * 3 + 1) % donatur.length]!.nama, jenis: "makanan", malam_ke: m, isi: "Gorengan & teh manis", porsi: 40, status: m <= 12 ? "diterima" : "terkonfirmasi" });
  }
  add({ nama_donatur: "Ibu Wati", no_hp: "0857-1111-2222", jenis: "makanan", malam_ke: 25, isi: "Nasi box", porsi: 50, status: "menunggu", sumber: "daftar-online" });
  add({ nama_donatur: "Ibu Martha", jenis: "barang", isi: "Gula 3 kg & teh 4 bungkus", status: "diterima" });
  add({ nama_donatur: "Keluarga Bpk. Sudar", jenis: "barang", isi: "Kurma 1 kardus (10 kg)", status: "diterima" });
  add({ nama_donatur: "Toko Berkah Jaya", jenis: "uang", nominal: 2_500_000, status: "diterima" });
  return { donatur, sumbangan };
}

const listeners = new Set<() => void>();
let cache: DB | null = null;
const load = (): DB => {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as DB) : seed();
    if (!cache.sumbangan) Object.assign(cache, seedTakjil());
    if (!cache.koleksi) cache.koleksi = seedZakat();
    if (!cache.koleksi.jadwal) Object.assign(cache.koleksi, seedSekretariat());
    cache.koleksi.album ??= [];
    cache.pengaturan = { ...ZAKAT_DEFAULT, ...cache.pengaturan };
  } catch {
    cache = seed();
  }
  return cache;
};
const save = (db: DB) => { cache = db; localStorage.setItem(KEY, JSON.stringify(db)); };
const tunda = () => new Promise((r) => setTimeout(r, 180));
const sorted = (t: Transaksi[]) => [...t].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.created_at.localeCompare(a.created_at));

export const demoSource: DataSource = {
  mode: "demo",
  async profilSaya() {
    const db = load();
    return db.sesi ? db.pengguna.find((u) => u.peran === db.sesi) ?? null : null;
  },
  async masuk() { throw new Error("Mode demo: pilih salah satu peran demo di bawah."); },
  async daftar() { throw new Error("Mode demo: pendaftaran aktif setelah Supabase dihubungkan."); },
  async masukDemo(peran) { const db = load(); db.sesi = peran; save(db); listeners.forEach((f) => f()); },
  async keluar() { const db = load(); db.sesi = null; save(db); listeners.forEach((f) => f()); },
  onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },

  async pengaturan() { return load().pengaturan; },
  async simpanPengaturan(p) { const db = load(); db.pengaturan = p; save(db); },
  async unggahLogo(berkas) {
    return new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(berkas); });
  },
  async ringkasanPublik() { await tunda(); return hitungRingkasan(load().transaksi); },

  async daftarTransaksi() { await tunda(); return sorted(load().transaksi); },
  async simpanTransaksi(input, id, bukti) {
    await tunda();
    const db = load();
    let bukti_url = input.bukti_url ?? null;
    if (bukti) bukti_url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(bukti); });
    if (id) db.transaksi = db.transaksi.map((t) => (t.id === id ? { ...t, ...input, bukti_url } : t));
    else db.transaksi.push({ ...input, bukti_url, id: uid(), created_at: new Date().toISOString() });
    save(db);
  },
  async hapusTransaksi(id) { const db = load(); db.transaksi = db.transaksi.filter((t) => t.id !== id); save(db); },

  async daftarPanitia() { await tunda(); return [...load().panitia].sort((a, b) => a.urutan - b.urutan); },
  async simpanPanitia(input, id) {
    const db = load();
    if (id) db.panitia = db.panitia.map((p) => (p.id === id ? { ...p, ...input } : p));
    else db.panitia.push({ ...input, id: uid() });
    save(db);
  },
  async hapusPanitia(id) { const db = load(); db.panitia = db.panitia.filter((p) => p.id !== id); save(db); },

  async daftarDonatur() { await tunda(); return [...load().donatur].sort((a, b) => a.nama.localeCompare(b.nama)); },
  async simpanDonatur(input, id) {
    const db = load();
    if (id) db.donatur = db.donatur.map((d) => (d.id === id ? { ...d, ...input } : d));
    else db.donatur.push({ ...input, id: uid() });
    save(db);
  },
  async hapusDonatur(id) {
    const db = load();
    db.donatur = db.donatur.filter((d) => d.id !== id);
    db.sumbangan = db.sumbangan.map((s) => (s.donatur_id === id ? { ...s, donatur_id: null } : s));
    save(db);
  },
  async daftarSumbangan() { await tunda(); return [...load().sumbangan]; },
  async simpanSumbangan(input, id, catatKas) {
    await tunda();
    const db = load();
    let donatur = db.donatur.find((d) => samaNama(d.nama, input.nama_donatur));
    if (!donatur) { donatur = { id: uid(), nama: input.nama_donatur.trim(), no_hp: input.no_hp, alamat: null, catatan: null }; db.donatur.push(donatur); }
    else if (input.no_hp && !donatur.no_hp) donatur.no_hp = input.no_hp;
    const lama = id ? db.sumbangan.find((s) => s.id === id) : undefined;
    let transaksi_id = lama?.transaksi_id ?? null;
    if (catatKas && !transaksi_id && input.jenis === "uang" && input.status === "diterima" && input.nominal) {
      transaksi_id = uid();
      db.transaksi.push({ id: transaksi_id, tanggal: new Date().toISOString().slice(0, 10), jenis: "masuk", pos: "takjil", kategori: "Donatur",
        nama: input.nama_donatur, keterangan: "Dari modul donatur takjil", nominal: input.nominal, malam_ke: input.malam_ke, bukti_url: null, created_at: new Date().toISOString() });
    }
    const baris = { ...input, donatur_id: donatur.id, transaksi_id };
    if (lama) db.sumbangan = db.sumbangan.map((s) => (s.id === id ? { ...s, ...baris } : s));
    else db.sumbangan.push({ ...baris, id: uid(), sumber: "panitia", created_at: new Date().toISOString() });
    save(db);
  },
  async hapusSumbangan(id) { const db = load(); db.sumbangan = db.sumbangan.filter((s) => s.id !== id); save(db); },
  async kalenderPublik() { await tunda(); return hitungKalender(load().sumbangan); },
  async daftarTakjilOnline(p) {
    await tunda();
    const db = load();
    p.malam.forEach((m) => db.sumbangan.push({ id: uid(), donatur_id: null, nama_donatur: p.nama.trim(), no_hp: p.no_hp, malam_ke: m, jenis: "makanan", isi: p.isi, porsi: p.porsi,
      nominal: null, status: "menunggu", sumber: "daftar-online", transaksi_id: null, catatan: p.catatan ?? null, created_at: new Date().toISOString() }));
    save(db);
    return p.malam.length;
  },

  koleksi<T extends { id: string }>(nama: string): Koleksi<T> {
    const ambil = () => { const db = load(); db.koleksi[nama] ??= []; return db; };
    const kodeBaru = (rows: Record<string, unknown>[]) => {
      const maks = rows.reduce((a, r) => Math.max(a, Number(String(r.kode ?? "").replace(/\D/g, "")) || 0), 0);
      return `ZK-${String(maks + 1).padStart(3, "0")}`;
    };
    const baru = (db: DB, input: Record<string, unknown>) => ({
      ...(nama === "mustahik" ? { kode: kodeBaru(db.koleksi[nama]!) } : {}),
      ...(nama === "surat" && !input.nomor ? { nomor: db.koleksi[nama]!.filter((r) => r.tahun === input.tahun && r.arah === input.arah).reduce((a, r) => Math.max(a, Number(r.nomor)), 0) + 1 } : {}),
      ...input, id: uid(), created_at: new Date().toISOString(),
    });
    return {
      async daftar() { await tunda(); return [...ambil().koleksi[nama]!].reverse() as unknown as T[]; },
      async simpan(input, id) {
        const db = ambil();
        if (id) db.koleksi[nama] = db.koleksi[nama]!.map((r) => (r.id === id ? { ...r, ...input } : r));
        else db.koleksi[nama]!.push(baru(db, input as Record<string, unknown>));
        save(db);
      },
      async tambahBanyak(rows) { const db = ambil(); rows.forEach((r) => db.koleksi[nama]!.push(baru(db, r as Record<string, unknown>))); save(db); },
      async ubahBanyak(ids, p) { const db = ambil(); db.koleksi[nama] = db.koleksi[nama]!.map((r) => (ids.includes(r.id as string) ? { ...r, ...p } : r)); save(db); },
      async hapus(id) {
        const db = ambil(); db.koleksi[nama] = db.koleksi[nama]!.filter((r) => r.id !== id);
        if (nama === "mustahik") db.koleksi.zakat_salur = (db.koleksi.zakat_salur ?? []).filter((r) => r.mustahik_id !== id);
        save(db);
      },
      async hapusBanyak(ids) { const db = ambil(); db.koleksi[nama] = db.koleksi[nama]!.filter((r) => !ids.includes(r.id as string)); save(db); },
    };
  },

  async unggahFoto(berkas) {
    const url = await new Promise<string>((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = gagal; r.readAsDataURL(berkas); });
    return { url, path: "" };
  },
  async hapusFoto() {},

  async daftarPengguna() { return load().pengguna; },
  async ubahPeran(id, peran) {
    const db = load();
    db.pengguna = db.pengguna.map((u) => (u.id === id ? { ...u, peran } : u));
    save(db);
  },
};

export const resetDemo = () => { localStorage.removeItem(KEY); cache = null; };

/* ---------- Tahap 4: contoh jadwal, surat, rapat, inventaris, dokumentasi ---------- */
function seedSekretariat(): Record<string, Record<string, unknown>[]> {
  const now = new Date().toISOString();
  const row = (x: Record<string, unknown>): Record<string, unknown> => ({ id: uid(), created_at: now, ...x });
  const imam = ["Ust. Ahmad Fauzi", "Ust. Ridwan", "Ust. Hanif", "Ust. Zainal", "Ust. Mahfud"];
  const kultum = ["Bpk. Sugeng", "Ust. Ridwan", "Bpk. Darmaji", "Ust. Hanif", "Bpk. Slamet", "Ust. Ahmad Fauzi"];
  const tema = ["Keutamaan Ramadhan", "Adab berpuasa", "Tadabbur Al-Qur'an", "Zakat penyuci harta", "Lailatul Qadar", "Sabar dan syukur", "Birrul walidain", "Menjaga lisan", "Sedekah di bulan mulia", "Istiqamah setelah Ramadhan"];
  const jadwal = Array.from({ length: 30 }, (_, i) => row({ malam: i + 1, jenis: "tarawih", imam: imam[i % 5], penceramah: kultum[i % 6], tema: null, catatan: null }));
  for (let i = 0; i < 10; i++) jadwal.push(row({ malam: i * 3 + 2, jenis: "kajian", imam: null, penceramah: kultum[(i + 2) % 6], tema: tema[i], catatan: "16.30 menjelang berbuka" }));
  const tgl = (d: number) => tambahHari(MULAI, d);
  const agenda = [
    row({ judul: "Kerja bakti menyambut Ramadhan", tanggal: tgl(-3), waktu: "07.00", tempat: MASJID.nama_masjid, keterangan: "Membersihkan masjid dan halaman" }),
    row({ judul: "Doa bersama untuk leluhur pendiri masjid", tanggal: tgl(-1), waktu: "Ba'da Isya", tempat: MASJID.nama_masjid, keterangan: null }),
    row({ judul: "Buka bersama dewasa & TPA", tanggal: tgl(16), waktu: "17.00", tempat: "Serambi masjid", keterangan: null }),
    row({ judul: "Khataman tadarusan bapak, ibu & remaja", tanggal: tgl(26), waktu: "Ba'da Tarawih", tempat: MASJID.nama_masjid, keterangan: null }),
    row({ judul: "Takbir keliling malam takbiran", tanggal: tgl(29), waktu: "19.30", tempat: "Start dari masjid", keterangan: "Pawai dan pentas seni anak" }),
  ];
  const th = MASJID.tahun_hijriah;
  const surat = [
    [`Undangan Pembentukan Panitia Ramadhan ${th} H`, `Bapak/Ibu Jamaah ${MASJID.nama_masjid}`, -50],
    ["Surat Permohonan Donatur Takjil Ramadhan", "Bapak/Ibu Donatur", -40],
    ["Undangan Pemateri Kajian Sore Menjelang Berbuka", "Para Ustadz Pemateri", -35],
    ["Undangan Rapat Panitia", "Seluruh Panitia Ramadhan", -28],
    ["Undangan Kerja Bakti Gotong Royong Menyambut Ramadhan", "Bapak/Ibu Warga", -6],
    ["Undangan Doa Bersama Untuk Leluhur Pendiri Masjid", "Bapak/Ibu Jamaah", -4],
  ].map(([perihal, tujuan, d], i) => row({ tahun: th, nomor: i + 1, arah: "keluar", tanggal: tgl(d as number), perihal, tujuan, isi: null, nomor_masuk: null }));
  const rapat = [
    row({ tanggal: tgl(-50), waktu: "19.30", tempat: MASJID.nama_masjid, agenda: `Pembentukan panitia Ramadhan ${MASJID.tahun_hijriah} H`, peserta: "Takmir, tokoh masyarakat, remaja", jumlah_hadir: 24, notulen: "1. Pembukaan oleh takmir\n2. Evaluasi Ramadhan 1447 H\n3. Pemilihan ketua panitia", keputusan: "Terbentuk susunan panitia; rapat lanjutan dua minggu lagi" }),
    row({ tanggal: tgl(-28), waktu: "19.30", tempat: MASJID.nama_masjid, agenda: "Pembagian tugas & proposal donatur", peserta: "Seluruh panitia", jumlah_hadir: 18, notulen: "1. Pembahasan kalender takjil\n2. Penyebaran proposal\n3. Jadwal imam tarawih", keputusan: "Proposal disebar mulai pekan depan; target 80 porsi takjil per hari" }),
    row({ tanggal: tgl(-8), waktu: "20.00", tempat: MASJID.nama_masjid, agenda: "Persiapan akhir menjelang Ramadhan", peserta: "Seluruh panitia", jumlah_hadir: 20, notulen: "1. Kesiapan perlengkapan\n2. Final jadwal penceramah", keputusan: "Kerja bakti H-3; banner dipasang H-5" }),
  ];
  const inv: [string, number, string | null][] = [["Krat kecil", 10, null], ["Krat besar", 1, null], ["Gelas kaca", 300, null], ["Gelas plastik", 50, "TPA"], ["Jumbo besar", 5, null], ["Jumbo kecil", 1, "TPA"], ["Ember besar", 2, null], ["Ember sedang", 3, null], ["Ember kecil", 4, null], ["Alat pel", 3, null], ["Sapu", 3, null], ["Tikar besar", 9, null], ["Tikar lipat", 2, null], ["Meja besi", 2, null]];
  const inventaris = inv.map(([nama, jumlah, catatan], i) => row({ nama, jumlah, satuan: "buah", kondisi: i === 2 ? "rusak_ringan" : "baik", lokasi: i < 4 ? "Dapur masjid" : "Gudang", catatan }));
  const foto = (h1: number, h2: number, t: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h1},55%,35%)"/><stop offset="1" stop-color="hsl(${h2},60%,18%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="320" cy="70" r="34" fill="rgba(255,255,255,.18)"/><path d="M0 230 L120 150 L200 210 L280 140 L400 230 V300 H0Z" fill="rgba(0,0,0,.25)"/><text x="24" y="276" font-family="sans-serif" font-size="22" fill="rgba(255,255,255,.85)">${t.replace(/&/g, "&amp;")}</text></svg>`)}`;
  const dok = [
    ["Pembentukan panitia", -50, 160, 200, 3], ["Kerja bakti", -3, 40, 20, 4], ["Kajian sore menjelang berbuka", 4, 200, 230, 3], ["Buka bersama dewasa & TPA", 8, 30, 350, 4], ["Pelaksanaan shalat tarawih", 1, 150, 180, 2],
  ] as const;
  const dokumentasi = dok.flatMap(([k, d, h1, h2, n]) => Array.from({ length: n }, (_, i) => row({ kegiatan: k, tanggal: tgl(d), url: foto(h1 + i * 12, h2, `${k} ${i + 1}`), path: null, keterangan: null })));
  const album = [row({ kegiatan: "Buka bersama dewasa & TPA", tanggal: tgl(8), tautan: "https://drive.google.com/drive/folders/contoh-album-bukber" })];
  return { jadwal, agenda, surat, rapat, inventaris, dokumentasi, album };
}
