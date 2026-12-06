import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { DataSource } from "./source";
import type { Donatur, KalenderPublik, Panitia, Pengaturan, Profil, RingkasanPublik, Sumbangan, Transaksi } from "../types";
import { samaNama, type Koleksi } from "./source";

import { SUPABASE_KEY, SUPABASE_URL } from "./env";

let client: SupabaseClient | null = null;
const sb = () => {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY);
  return client;
};

function cek<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R["data"]> {
  if (res.error) throw new Error(terjemahkan(res.error.message));
  return res.data as NonNullable<R["data"]>;
}

function terjemahkan(msg: string) {
  if (/Invalid login credentials/i.test(msg)) return "Email atau kata sandi salah.";
  if (/Email not confirmed/i.test(msg)) return "Email belum dikonfirmasi. Cek kotak masuk email Anda.";
  if (/User already registered/i.test(msg)) return "Email ini sudah terdaftar.";
  if (/row-level security/i.test(msg)) return "Peran Anda tidak memiliki izin untuk tindakan ini.";
  if (/Password should be/i.test(msg)) return "Kata sandi minimal 6 karakter.";
  return msg;
}

export const supabaseSource: DataSource = {
  mode: "supabase",
  async profilSaya() {
    const { data } = await sb().auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const res = await sb().from("profiles").select("id,nama,email,peran").eq("id", user.id).maybeSingle();
    if (res.error) throw new Error(terjemahkan(res.error.message));
    return (res.data as Profil | null) ?? null;
  },
  async masuk(email, password) {
    cek(await sb().auth.signInWithPassword({ email, password }));
  },
  async daftar(nama, email, password) {
    const data = cek(await sb().auth.signUp({ email, password, options: { data: { nama }, emailRedirectTo: `${location.origin}/masuk` } }));
    return { perluKonfirmasi: !data.session };
  },
  async masukDemo() { throw new Error("Mode demo tidak tersedia saat Supabase aktif."); },
  async keluar() { await sb().auth.signOut(); },
  onAuthChange(cb) {
    const { data } = sb().auth.onAuthStateChange((event) => { if (event !== "TOKEN_REFRESHED") cb(); });
    return () => data.subscription.unsubscribe();
  },

  async pengaturan() {
    // "*" supaya database yang belum menjalankan migrasi 0009 (tanpa kolom logo_url) tetap terbaca.
    const r = cek(await sb().from("pengaturan").select("*").eq("id", 1).single()) as Pengaturan & { id?: number; updated_at?: string };
    delete r.id;
    delete r.updated_at;
    return r;
  },
  async simpanPengaturan(p) {
    const baris: Record<string, unknown> = { ...p, updated_at: new Date().toISOString() };
    if (baris.logo_url === undefined) delete baris.logo_url;
    cek(await sb().from("pengaturan").update(baris).eq("id", 1));
  },
  async unggahLogo(berkas) {
    const ext = berkas.type === "image/png" ? "png" : berkas.type === "image/webp" ? "webp" : "jpg";
    const path = `logo-${Date.now()}.${ext}`;
    cek(await sb().storage.from("logo").upload(path, berkas, { contentType: berkas.type || "image/png", upsert: false }));
    return sb().storage.from("logo").getPublicUrl(path).data.publicUrl;
  },
  async ringkasanPublik() {
    return cek(await sb().rpc("ringkasan_publik")) as RingkasanPublik;
  },

  async daftarTransaksi() {
    const res = await sb().from("transaksi").select("*").order("tanggal", { ascending: false }).order("created_at", { ascending: false }).limit(5000);
    return (cek(res) as Transaksi[]).map((t) => ({ ...t, nominal: Number(t.nominal) }));
  },
  async simpanTransaksi(input, id, bukti) {
    let bukti_url = input.bukti_url ?? null;
    if (bukti) {
      const ext = bukti.name.split(".").pop() || "jpg";
      const path = `${input.tanggal}/${crypto.randomUUID()}.${ext}`;
      cek(await sb().storage.from("nota").upload(path, bukti, { contentType: bukti.type }));
      bukti_url = sb().storage.from("nota").getPublicUrl(path).data.publicUrl;
    }
    const row = { ...input, bukti_url };
    if (id) cek(await sb().from("transaksi").update(row).eq("id", id));
    else cek(await sb().from("transaksi").insert(row));
  },
  async hapusTransaksi(id) { cek(await sb().from("transaksi").delete().eq("id", id)); },

  async daftarPanitia() {
    return cek(await sb().from("panitia").select("*").order("urutan").order("created_at")) as Panitia[];
  },
  async simpanPanitia(input, id) {
    if (id) cek(await sb().from("panitia").update(input).eq("id", id));
    else cek(await sb().from("panitia").insert(input));
  },
  async hapusPanitia(id) { cek(await sb().from("panitia").delete().eq("id", id)); },

  async daftarDonatur() {
    return cek(await sb().from("donatur").select("id,nama,no_hp,alamat,catatan").order("nama")) as Donatur[];
  },
  async simpanDonatur(input, id) {
    if (id) cek(await sb().from("donatur").update(input).eq("id", id));
    else cek(await sb().from("donatur").insert(input));
  },
  async hapusDonatur(id) { cek(await sb().from("donatur").delete().eq("id", id)); },
  async daftarSumbangan() {
    const res = await sb().from("sumbangan").select("*").order("malam_ke", { nullsFirst: false }).order("created_at");
    return (cek(res) as Sumbangan[]).map((s) => ({ ...s, nominal: s.nominal === null ? null : Number(s.nominal) }));
  },
  async simpanSumbangan(input, id, catatKas) {
    // Cari / buat donatur agar tidak perlu input dua kali
    const semua = cek(await sb().from("donatur").select("id,nama,no_hp")) as Pick<Donatur, "id" | "nama" | "no_hp">[];
    let donatur = semua.find((d) => samaNama(d.nama, input.nama_donatur));
    if (!donatur) {
      donatur = cek(await sb().from("donatur").insert({ nama: input.nama_donatur.trim(), no_hp: input.no_hp }).select("id,nama,no_hp").single()) as typeof semua[number];
    } else if (input.no_hp && !donatur.no_hp) {
      cek(await sb().from("donatur").update({ no_hp: input.no_hp }).eq("id", donatur.id));
    }
    let transaksi_id: string | null = null;
    if (id) {
      const lama = cek(await sb().from("sumbangan").select("transaksi_id").eq("id", id).single()) as { transaksi_id: string | null };
      transaksi_id = lama.transaksi_id;
    }
    if (catatKas && !transaksi_id && input.jenis === "uang" && input.status === "diterima" && input.nominal) {
      const t = cek(await sb().from("transaksi").insert({
        tanggal: new Date().toISOString().slice(0, 10), jenis: "masuk", pos: "takjil", kategori: "Donatur",
        nama: input.nama_donatur, keterangan: "Dari modul donatur takjil", nominal: input.nominal, malam_ke: input.malam_ke,
      }).select("id").single()) as { id: string };
      transaksi_id = t.id;
    }
    const row = { ...input, donatur_id: donatur.id, transaksi_id };
    if (id) cek(await sb().from("sumbangan").update(row).eq("id", id));
    else cek(await sb().from("sumbangan").insert(row));
  },
  async hapusSumbangan(id) { cek(await sb().from("sumbangan").delete().eq("id", id)); },
  async kalenderPublik() {
    return cek(await sb().rpc("kalender_takjil_publik")) as KalenderPublik[];
  },
  async daftarTakjilOnline(p) {
    return cek(await sb().rpc("daftar_donatur_takjil", {
      p_nama: p.nama, p_no_hp: p.no_hp, p_malam: p.malam, p_isi: p.isi, p_porsi: p.porsi, p_catatan: p.catatan ?? null,
    })) as number;
  },

  koleksi<T extends { id: string }>(nama: string): Koleksi<T> {
    const angka = (r: Record<string, unknown>) => {
      for (const k of ["nominal", "beras_kg"]) if (k in r && r[k] !== null) r[k] = Number(r[k]);
      return r as unknown as T;
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const t = () => sb().from(nama) as any;
    return {
      async daftar() {
        const res = await sb().from(nama).select("*").order("created_at", { ascending: false }).limit(5000);
        return (cek(res) as Record<string, unknown>[]).map(angka);
      },
      async simpan(input, id) {
        if (id) cek(await t().update(input).eq("id", id));
        else cek(await t().insert(input));
      },
      async tambahBanyak(rows) { if (rows.length) cek(await t().insert(rows)); },
      async ubahBanyak(ids, perubahan) { if (ids.length) cek(await t().update(perubahan).in("id", ids)); },
      async hapus(id) { cek(await t().delete().eq("id", id)); },
      async hapusBanyak(ids) { if (ids.length) cek(await t().delete().in("id", ids)); },
    };
  },

  async unggahFoto(berkas, nama) {
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}-${nama.replace(/[^a-z0-9.]+/gi, "-").slice(-40)}`;
    cek(await sb().storage.from("dokumentasi").upload(path, berkas, { contentType: berkas.type || "image/jpeg" }));
    return { path, url: sb().storage.from("dokumentasi").getPublicUrl(path).data.publicUrl };
  },
  async hapusFoto(path) {
    cek(await sb().storage.from("dokumentasi").remove([path]));
  },

  async daftarPengguna() {
    return cek(await sb().from("profiles").select("id,nama,email,peran").order("created_at")) as Profil[];
  },
  async ubahPeran(id, peran) { cek(await sb().from("profiles").update({ peran }).eq("id", id)); },
};

/** Token akses pengguna saat ini, untuk memanggil API server (mis. kirim WhatsApp). */
export async function aksesToken() {
  const { data } = await sb().auth.getSession();
  return data.session?.access_token ?? null;
}
