"use client";
import useSWR from "swr";
import { data } from "./data";
import { MASJID } from "./masjid";
import type { Album, Agenda, Dokumentasi, Inventaris, Jadwal, Mustahik, Rapat, Surat, ZakatMasuk, ZakatSalur } from "./types";

export const usePengaturan = () => useSWR("pengaturan", () => data.pengaturan());
/** Logo aktif: unggahan Ketua → masjid.config.json → null (bulan sabit bawaan). */
export const useLogo = (): string | null => usePengaturan().data?.logo_url || MASJID.logo || null;
export const useTransaksi = (aktif = true) => useSWR(aktif ? "transaksi" : null, () => data.daftarTransaksi());
export const usePanitia = () => useSWR("panitia", () => data.daftarPanitia());
export const usePengguna = (aktif = true) => useSWR(aktif ? "pengguna" : null, () => data.daftarPengguna());
export const useRingkasanPublik = () => useSWR("ringkasan-publik", () => data.ringkasanPublik());
export const useDonatur = (aktif = true) => useSWR(aktif ? "donatur" : null, () => data.daftarDonatur());
export const useSumbangan = (aktif = true) => useSWR(aktif ? "sumbangan" : null, () => data.daftarSumbangan());
export const useKalenderPublik = () => useSWR("kalender-publik", () => data.kalenderPublik());
export const useZakatMasuk = (aktif = true) => useSWR(aktif ? "zakat_masuk" : null, () => data.koleksi<ZakatMasuk>("zakat_masuk").daftar());
export const useMustahik = (aktif = true) => useSWR(aktif ? "mustahik" : null, () => data.koleksi<Mustahik>("mustahik").daftar());
export const useZakatSalur = (aktif = true) => useSWR(aktif ? "zakat_salur" : null, () => data.koleksi<ZakatSalur>("zakat_salur").daftar());
export const useJadwal = () => useSWR("jadwal", () => data.koleksi<Jadwal>("jadwal").daftar());
export const useAgenda = () => useSWR("agenda", () => data.koleksi<Agenda>("agenda").daftar());
export const useSurat = (aktif = true) => useSWR(aktif ? "surat" : null, () => data.koleksi<Surat>("surat").daftar());
export const useRapat = (aktif = true) => useSWR(aktif ? "rapat" : null, () => data.koleksi<Rapat>("rapat").daftar());
export const useInventaris = (aktif = true) => useSWR(aktif ? "inventaris" : null, () => data.koleksi<Inventaris>("inventaris").daftar());
export const useDokumentasi = (aktif = true) => useSWR(aktif ? "dokumentasi" : null, () => data.koleksi<Dokumentasi>("dokumentasi").daftar());
export const useAlbum = (aktif = true) => useSWR(aktif ? "album" : null, () => data.koleksi<Album>("album").daftar());
