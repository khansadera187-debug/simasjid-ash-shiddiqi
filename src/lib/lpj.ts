import type { Panitia, Pengaturan, Pos, Sumbangan, Transaksi } from "./types";

export interface Keuangan {
  perPos: Record<Pos, { masuk: number; keluar: number }>;
  masuk: number; keluar: number;
  infaq: Record<Pos, number>;
  infaqTarawihPerMalam: { malam: number; tanggal: string; nominal: number }[];
  donaturUang: Record<Pos, Transaksi[]>;
  keluarPerPos: Record<Pos, Transaksi[]>;
  masukLain: Transaksi[];
}

const kosongPos = <T,>(f: () => T) => ({ takjil: f(), kegiatan: f(), tarawih: f(), umum: f() }) as Record<Pos, T>;
const urutTgl = (a: Transaksi, b: Transaksi) => a.tanggal.localeCompare(b.tanggal) || a.created_at.localeCompare(b.created_at);

export function hitungKeuangan(trx: Transaksi[], atur: Pengaturan): Keuangan {
  const k: Keuangan = {
    perPos: kosongPos(() => ({ masuk: 0, keluar: 0 })), masuk: 0, keluar: 0, infaq: kosongPos(() => 0),
    infaqTarawihPerMalam: [], donaturUang: kosongPos(() => [] as Transaksi[]), keluarPerPos: kosongPos(() => [] as Transaksi[]), masukLain: [],
  };
  const perMalam = new Map<number, number>();
  const mulai = new Date(`${atur.tanggal_mulai}T00:00:00`);
  for (const t of [...trx].sort(urutTgl)) {
    k.perPos[t.pos][t.jenis] += t.nominal;
    if (t.jenis === "keluar") { k.keluar += t.nominal; k.keluarPerPos[t.pos].push(t); continue; }
    k.masuk += t.nominal;
    if (t.kategori === "Infaq") {
      k.infaq[t.pos] += t.nominal;
      if (t.pos === "tarawih") {
        const malam = t.malam_ke ?? Math.round((new Date(`${t.tanggal}T00:00:00`).getTime() - mulai.getTime()) / 864e5) + 2;
        perMalam.set(malam, (perMalam.get(malam) ?? 0) + t.nominal);
      }
    } else if (t.kategori === "Donatur") k.donaturUang[t.pos].push(t);
    else k.masukLain.push(t);
  }
  k.infaqTarawihPerMalam = [...perMalam].sort((a, b) => a[0] - b[0]).map(([malam, nominal]) => {
    const d = new Date(mulai); d.setDate(d.getDate() + malam - 2);
    return { malam, nominal, tanggal: d.toISOString().slice(0, 10) };
  });
  return k;
}

export const sumbanganAktif = (s: Sumbangan[]) => s.filter((x) => x.status !== "batal");

/** Cari pengurus inti dari daftar panitia (berdasarkan jabatan), dengan cadangan dari pengaturan. */
export function pengurusInti(panitia: Panitia[], atur: Pengaturan) {
  const cari = (re: RegExp) => [...panitia].sort((a, b) => a.urutan - b.urutan).find((p) => re.test(p.jabatan))?.nama;
  return {
    ketua: atur.ketua_nama || cari(/^ketua(?!.*divisi)/i) || "",
    sekretaris: atur.sekretaris_nama || cari(/sekretaris/i) || "",
    bendahara: cari(/bendahara/i) || "",
  };
}

export const PENGANTAR = (a: Pengaturan) => `Puji syukur ke hadirat Allah SWT atas segala rahmat, taufik, dan hidayah-Nya, sehingga laporan kegiatan Ramadhan ${a.tahun_hijriah} H ${a.nama_masjid} ini dapat disusun dengan baik. Shalawat serta salam semoga senantiasa tercurah kepada Nabi Muhammad SAW, beserta keluarga, sahabat, dan seluruh umatnya hingga akhir zaman.

Laporan ini disusun sebagai bentuk pertanggungjawaban atas seluruh rangkaian kegiatan yang telah dilaksanakan selama bulan suci Ramadhan ${a.tahun_hijriah} H di ${a.nama_masjid}. Kegiatan tersebut meliputi berbagai program ibadah, sosial, dan edukatif yang bertujuan untuk meningkatkan keimanan dan ketakwaan jamaah, serta mempererat ukhuwah Islamiyah di lingkungan masyarakat.

Kami menyadari bahwa keberhasilan pelaksanaan kegiatan ini tidak terlepas dari dukungan berbagai pihak. Oleh karena itu, kami mengucapkan terima kasih yang sebesar-besarnya kepada seluruh panitia, pengurus masjid, donatur, serta seluruh jamaah yang telah berpartisipasi dan memberikan kontribusi, baik secara moril maupun materil.

Kami juga menyadari bahwa dalam penyusunan laporan ini masih terdapat kekurangan. Oleh karena itu, kami sangat mengharapkan saran dan kritik yang membangun demi perbaikan di masa yang akan datang. Akhir kata, semoga laporan ini dapat memberikan manfaat dan menjadi bahan evaluasi untuk pelaksanaan kegiatan Ramadhan berikutnya agar lebih baik lagi.`;

export const PENUTUP = () => `Kami menyampaikan rasa syukur dan terima kasih yang sebesar-besarnya kepada seluruh panitia, pengurus masjid, donatur, serta jamaah sekalian yang telah berpartisipasi aktif dalam menyukseskan seluruh rangkaian kegiatan Ramadhan tahun ini.

Berbagai kegiatan telah kita laksanakan, mulai dari shalat tarawih berjamaah, tadarus Al-Qur'an, kajian keislaman, hingga kegiatan sosial seperti pembagian takjil dan zakat. Semua ini tidak akan berjalan dengan baik tanpa kerja sama, keikhlasan, dan semangat kebersamaan dari kita semua.

Tentunya dalam pelaksanaan kegiatan ini masih terdapat kekurangan. Untuk itu, kami selaku panitia memohon maaf yang sebesar-besarnya atas segala kekhilafan dan kekurangan selama menjalankan amanah ini. Semoga segala amal ibadah kita selama bulan Ramadhan diterima oleh Allah SWT dan menjadi bekal bagi kita di kehidupan yang akan datang.

Akhir kata, mari kita jaga semangat ibadah yang telah kita bangun selama bulan Ramadhan ini agar tetap istiqamah di bulan-bulan berikutnya. Semoga kita semua dipertemukan kembali dengan Ramadhan di tahun yang akan datang dalam keadaan sehat dan penuh keimanan.`;
