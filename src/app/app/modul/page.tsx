"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Wallet, Users, ShieldCheck, Soup, HandCoins, CalendarDays, Mail, Package, Images, FileText, CheckCircle2, Clock } from "lucide-react";
import { JudulHalaman, cx } from "@/components/ui";
import { MASJID } from "@/lib/masjid";

const TAHAP = [
  { no: 1, judul: "Fondasi & Keuangan", status: "aktif", modul: [
    { ikon: ShieldCheck, nama: "Login & peran", ket: "Ketua, Sekretaris, Bendahara, Divisi Zakat, Jamaah", href: "/app/akun" },
    { ikon: Users, nama: "Data panitia", ket: "Susunan, divisi, kontak WhatsApp", href: "/app/panitia" },
    { ikon: Wallet, nama: "Keuangan", ket: "Infaq harian, pengeluaran, saldo per pos, foto nota", href: "/app/keuangan" },
  ] },
  { no: 2, judul: "Donatur & Takjil", status: "aktif", modul: [
    { ikon: Soup, nama: "Kalender takjil 30 hari", ket: "15 hari awal / akhir, porsi per hari, pengingat WhatsApp H-1", href: "/app/takjil" },
    { ikon: Users, nama: "Donatur & daftar online", ket: "Data donatur uang, makanan, barang; jamaah daftar sendiri", href: "/app/takjil" },
  ] },
  { no: 3, judul: "Zakat, Infaq & Fidyah", status: "aktif", modul: [
    { ikon: HandCoins, nama: "Zakat fitrah, mal, sedekah, fidyah", ket: "Beras & uang, muzakki, bukti terima WhatsApp", href: "/app/zakat" },
    { ikon: Users, nama: "Mustahik & kupon zakat", ket: "8 asnaf, bagi rata per jiwa, cetak & tukar kupon", href: "/app/zakat" },
  ] },
  { no: 4, judul: "Kegiatan & Sekretariat", status: "aktif", modul: [
    { ikon: CalendarDays, nama: "Jadwal tarawih & kajian", ket: "Imam, kultum, kajian sore, agenda; halaman publik jamaah", href: "/app/jadwal" },
    { ikon: Mail, nama: "Surat & rapat", ket: "Penomoran otomatis, template undangan, cetak ber-kop, notulensi", href: "/app/surat" },
    { ikon: Package, nama: "Inventaris", ket: "Krat, gelas, tikar, ember, dan lainnya", href: "/app/inventaris" },
    { ikon: Images, nama: "Dokumentasi", ket: "Galeri foto per kegiatan", href: "/app/dokumentasi" },
  ] },
  { no: 5, judul: "LPJ Otomatis", status: "aktif", modul: [
    { ikon: FileText, nama: "Cetak LPJ ke PDF", ket: `Bab I–IV seperti LPJ ${MASJID.tahun_hijriah - 1} H, plus sertifikat panitia`, href: "/app/lpj" },
  ] },
];

export default function Modul() {
  return (
    <div>
      <JudulHalaman judul="Modul Ramadhan" sub={`Peta pengembangan SiMasjid ${MASJID.tahun_hijriah} H, mengikuti struktur LPJ ${MASJID.tahun_hijriah - 1} H`} />
      <div className="relative space-y-4 pl-6">
        <div className="absolute bottom-4 left-[11px] top-4 w-px bg-gradient-to-b from-emerald-300/60 via-white/10 to-transparent" />
        {TAHAP.map((t, i) => (
          <motion.section key={t.no} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }} className="relative">
            <span className={cx("absolute -left-6 top-5 grid size-6 place-items-center rounded-full text-[10px] font-bold ring-4 ring-surface",
              t.status === "aktif" ? "bg-emerald-300 text-emerald-950 shadow-[0_0_16px_rgb(var(--aksen-rgb)/0.9)]" : "bg-white/10 text-ink-mute")}>{t.no}</span>
            <div className={cx("glass rounded-3xl p-4 sm:p-5", t.status === "aktif" && "border-glow")}>
              <div className="mb-3 flex items-center justify-between">
                <p className="font-bold">Tahap {t.no} · {t.judul}</p>
                <span className={cx("flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold", t.status === "aktif" ? "bg-emerald-400/15 text-emerald-200" : "bg-white/5 text-ink-mute")}>
                  {t.status === "aktif" ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}{t.status === "aktif" ? "Aktif" : "Segera"}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {t.modul.map((m) => {
                  const isi = (
                    <div className={cx("flex h-full items-start gap-3 rounded-2xl bg-white/[0.03] p-3 transition", "href" in m && "hover:bg-white/[0.07]")}>
                      <div className={cx("grid size-9 shrink-0 place-items-center rounded-xl", t.status === "aktif" ? "bg-emerald-400/15 text-emerald-300" : "bg-white/5 text-ink-mute")}><m.ikon className="size-4" /></div>
                      <div><p className="text-sm font-semibold">{m.nama}</p><p className="text-xs text-ink-mute">{m.ket}</p></div>
                    </div>
                  );
                  return "href" in m && m.href ? <Link key={m.nama} href={m.href}>{isi}</Link> : <div key={m.nama}>{isi}</div>;
                })}
              </div>
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
