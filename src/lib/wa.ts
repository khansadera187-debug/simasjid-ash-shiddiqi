import { tanggalPanjang, tambahHari } from "./format";
import type { Pengaturan, Sumbangan } from "./types";

export const nomorWA = (hp: string) => { const d = hp.replace(/\D/g, ""); return d.startsWith("0") ? "62" + d.slice(1) : d; };
export const tautanWA = (hp: string, pesan: string) => `https://wa.me/${nomorWA(hp)}?text=${encodeURIComponent(pesan)}`;
export const tanggalMalam = (atur: Pengaturan, malam: number) => tambahHari(atur.tanggal_mulai, malam - 1);

export function pesanPengingat(s: Sumbangan, atur: Pengaturan) {
  const tgl = s.malam_ke ? tanggalPanjang(tanggalMalam(atur, s.malam_ke)) : "";
  return `Assalamu'alaikum ${s.nama_donatur},\n\nMengingatkan dengan hormat, besok ${tgl} (Ramadhan hari ke-${s.malam_ke}) adalah jadwal takjil dari Bapak/Ibu` +
    `${s.isi ? ` berupa ${s.isi}` : ""}${s.porsi ? ` sebanyak ${s.porsi} porsi` : ""}.\n\nMohon diantar ke ${atur.nama_masjid} sebelum pukul 17.00 WIB. ` +
    `Jazakumullahu khairan atas kebaikannya.\n\nPanitia Ramadhan ${atur.tahun_hijriah} H`;
}

export function pesanKonfirmasi(s: Sumbangan, atur: Pengaturan) {
  const tgl = s.malam_ke ? tanggalPanjang(tanggalMalam(atur, s.malam_ke)) : "";
  return `Assalamu'alaikum ${s.nama_donatur},\n\nTerima kasih telah mendaftar sebagai donatur takjil ${atur.nama_masjid}. ` +
    `Kami konfirmasi jadwal Bapak/Ibu pada Ramadhan hari ke-${s.malam_ke} (${tgl})${s.isi ? `, berupa ${s.isi}` : ""}${s.porsi ? ` ${s.porsi} porsi` : ""}.\n\n` +
    `Apakah jadwal tersebut sudah sesuai? Jazakumullahu khairan.\n\nPanitia Ramadhan ${atur.tahun_hijriah} H`;
}
