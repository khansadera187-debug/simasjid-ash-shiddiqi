import type { Pengaturan, Rapat, Surat } from "./types";
import { tanggalPanjang } from "./format";

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const romawi = (bulan: number) => ROMAWI[bulan - 1] ?? String(bulan);

/** 001/{kode_surat}/II/2027 */
export const kodeSurat = (s: Pick<Surat, "nomor" | "tanggal" | "arah" | "nomor_masuk">, atur: Pengaturan) =>
  s.arah === "masuk"
    ? s.nomor_masuk || `Agenda ${String(s.nomor).padStart(3, "0")}`
    : `${String(s.nomor).padStart(3, "0")}/${atur.kode_surat}/${romawi(Number(s.tanggal.slice(5, 7)))}/${s.tanggal.slice(0, 4)}`;

export interface TemplateSurat { id: string; nama: string; perihal: string; tujuan: string; isi: (a: Pengaturan) => string }

const pembuka = "Assalamu'alaikum Warahmatullahi Wabarakatuh,\n\nPuji syukur kehadirat Allah SWT atas limpahan rahmat dan karunia-Nya. Shalawat serta salam semoga tercurah kepada Nabi Muhammad SAW.";
const penutup = "Demikian surat ini kami sampaikan. Atas perhatian dan kehadiran Bapak/Ibu/Saudara, kami ucapkan jazakumullahu khairan katsiran.\n\nWassalamu'alaikum Warahmatullahi Wabarakatuh.";
const acara = "Hari/Tanggal : [hari, tanggal]\nWaktu        : [waktu]\nTempat       : [tempat]";

export const TEMPLATE_SURAT: TemplateSurat[] = [
  { id: "bentuk", nama: "Undangan pembentukan panitia", perihal: "Undangan Pembentukan Panitia Ramadhan", tujuan: "Bapak/Ibu Jamaah",
    isi: (a) => `${pembuka}\n\nDalam rangka menyambut bulan suci Ramadhan ${a.tahun_hijriah} H, kami mengundang Bapak/Ibu/Saudara untuk hadir dalam musyawarah pembentukan panitia yang insya Allah akan dilaksanakan pada:\n\n${acara}\nAcara        : Pembentukan Panitia Ramadhan ${a.tahun_hijriah} H\n\n${penutup}` },
  { id: "rapat", nama: "Undangan rapat panitia", perihal: "Undangan Rapat Panitia", tujuan: "Seluruh Panitia Ramadhan",
    isi: (a) => `${pembuka}\n\nSehubungan dengan persiapan kegiatan Ramadhan ${a.tahun_hijriah} H di ${a.nama_masjid}, kami mengundang Bapak/Ibu/Saudara panitia untuk hadir dalam rapat yang insya Allah akan dilaksanakan pada:\n\n${acara}\nAgenda       : [agenda rapat]\n\nMengingat pentingnya acara tersebut, kami mohon kehadiran tepat waktu.\n\n${penutup}` },
  { id: "donatur", nama: "Permohonan donatur takjil", perihal: "Permohonan Donatur Takjil Ramadhan", tujuan: "Bapak/Ibu Donatur",
    isi: (a) => `${pembuka}\n\nDalam rangka menyemarakkan bulan suci Ramadhan ${a.tahun_hijriah} H, ${a.nama_masjid} menyediakan takjil berbuka puasa bagi jamaah setiap hari selama bulan Ramadhan. Untuk itu kami mengharapkan partisipasi Bapak/Ibu menjadi donatur takjil, baik berupa makanan, uang, maupun barang.\n\nRasulullah SAW bersabda: "Barang siapa memberi makan orang yang berpuasa, maka baginya pahala seperti orang yang berpuasa tersebut tanpa mengurangi pahalanya sedikit pun." (HR. Tirmidzi)\n\nPendaftaran dapat dilakukan melalui panitia atau secara online di halaman takjil SiMasjid.\n\n${penutup}` },
  { id: "pemateri", nama: "Undangan pemateri kajian", perihal: "Permohonan Pemateri Kajian Sore Menjelang Berbuka", tujuan: "Ustadz [nama]",
    isi: (a) => `${pembuka}\n\nDalam rangka mengisi kegiatan bulan Ramadhan ${a.tahun_hijriah} H, kami memohon kesediaan Ustadz untuk menjadi pemateri kajian sore menjelang berbuka di ${a.nama_masjid} yang insya Allah akan dilaksanakan pada:\n\n${acara}\nTema         : [tema kajian]\n\n${penutup}` },
  { id: "kerjabakti", nama: "Undangan kerja bakti", perihal: "Undangan Kerja Bakti Menyambut Ramadhan", tujuan: "Bapak/Ibu Warga",
    isi: (a) => `${pembuka}\n\nMenyambut datangnya bulan suci Ramadhan ${a.tahun_hijriah} H, kami mengajak Bapak/Ibu/Saudara untuk bergotong royong membersihkan ${a.nama_masjid} dan lingkungannya pada:\n\n${acara}\n\nDimohon membawa peralatan kebersihan masing-masing.\n\n${penutup}` },
  { id: "khataman", nama: "Undangan khataman", perihal: "Undangan Khataman Tadarusan", tujuan: "Bapak/Ibu/Remaja Jamaah",
    isi: (a) => `${pembuka}\n\nAlhamdulillah, tadarus Al-Qur'an selama Ramadhan ${a.tahun_hijriah} H akan segera khatam. Kami mengundang Bapak/Ibu/Saudara untuk hadir dalam acara khataman tadarusan pada:\n\n${acara}\n\n${penutup}` },
  { id: "takbir", nama: "Undangan takbir keliling", perihal: "Undangan Takbir Keliling Malam Takbiran", tujuan: "Bapak/Ibu/Remaja/Anak-anak",
    isi: (a) => `${pembuka}\n\nDalam rangka menyambut Hari Raya Idul Fitri 1 Syawal ${a.tahun_hijriah} H, kami mengundang Bapak/Ibu/Saudara beserta putra-putri untuk mengikuti takbir keliling yang insya Allah akan dilaksanakan pada:\n\n${acara}\n\n${penutup}` },
  { id: "kosong", nama: "Surat kosong", perihal: "", tujuan: "", isi: () => `${pembuka}\n\n\n\n${penutup}` },
];

export const isiUndanganRapat = (r: Pick<Rapat, "tanggal" | "waktu" | "tempat" | "agenda">, a: Pengaturan) =>
  TEMPLATE_SURAT[1].isi(a).replace("[hari, tanggal]", tanggalPanjang(r.tanggal)).replace("[waktu]", r.waktu || "[waktu]").replace("[tempat]", r.tempat || "[tempat]").replace("[agenda rapat]", r.agenda);
