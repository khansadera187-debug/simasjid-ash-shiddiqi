"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ShieldCheck, Smartphone, FileText, Sparkles, HeartHandshake, CalendarDays } from "lucide-react";
import { Logo } from "@/components/logo";
import { AngkaAnimasi, Kartu, Kerangka } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { usePengaturan, useRingkasanPublik } from "@/lib/hooks";
import { POS } from "@/lib/types";
import { rupiah, rupiahRingkas, tanggalHijriah } from "@/lib/format";
import { Kredit } from "@/components/kredit";
import { MASJID } from "@/lib/masjid";

export default function Landing() {
  const { profil } = useAuth();
  const { data: r } = useRingkasanPublik();
  const { data: atur } = usePengaturan();
  const saldo = r ? r.pemasukan - r.pengeluaran : 0;

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo />
          <div className="leading-tight">
            <p className="font-extrabold">SiMasjid</p>
            <p className="text-[11px] text-ink-mute">{atur?.nama_masjid ?? MASJID.nama_masjid}</p>
          </div>
        </div>
        <Link href={profil ? "/app" : "/masuk"} className="glass rounded-2xl px-4 py-2 text-sm font-semibold transition hover:bg-white/10">
          {profil ? "Dashboard" : "Masuk"}
        </Link>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-12 text-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-6">
          <div className="absolute -inset-10 bg-[radial-gradient(circle,rgba(245,197,107,0.35)_0%,transparent_65%)]" />
          <svg viewBox="0 0 120 120" className="relative size-28 sm:size-32">
            <defs>
              <linearGradient id="bulan" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fff4d6" /><stop offset="100%" stopColor="#e9a23b" /></linearGradient>
            </defs>
            <path d="M78 18a44 44 0 1 0 24 66A36 36 0 0 1 78 18Z" fill="url(#bulan)" style={{ filter: "drop-shadow(0 0 18px rgba(245,197,107,0.7))" }} />
            <path d="m92 30 2.4 5.2 5.6.7-4.1 3.9 1 5.6-4.9-2.7-5 2.7 1.1-5.6-4.1-3.9 5.6-.7L92 30Z" fill="#fff4d6" />
          </svg>
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="font-arab text-2xl text-gold">مَرْحَبًا يَا رَمَضَان</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-3 max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
          Ramadhan <span className="text-gradient-gold">{atur?.tahun_hijriah ?? MASJID.tahun_hijriah} H</span><br />lebih tertata & transparan
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-4 max-w-md text-ink-soft">
          Panitia, keuangan, takjil, zakat, sampai LPJ dalam satu aplikasi. {tanggalHijriah()}.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={profil ? "/app" : "/masuk"}
            className="border-glow group flex items-center gap-2 rounded-2xl bg-gradient-to-br from-emerald-300 to-teal-500 px-6 py-3.5 font-bold text-emerald-950 shadow-[0_12px_40px_-8px_rgb(var(--aksen-rgb)/0.9)] transition hover:brightness-110 active:scale-95">
            {profil ? "Buka dashboard" : "Masuk pengurus"} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
          </Link>
          <Link href="/takjil" className="glass flex items-center gap-2 rounded-2xl px-6 py-3.5 font-bold text-amber-100 transition hover:bg-white/10 active:scale-95">
            <HeartHandshake className="size-4 text-gold" /> Jadi donatur takjil
          </Link>
          <Link href="/jadwal" className="glass flex items-center gap-2 rounded-2xl px-6 py-3.5 font-bold text-emerald-100 transition hover:bg-white/10 active:scale-95">
            <CalendarDays className="size-4 text-emerald-300" /> Jadwal imam & kajian
          </Link>
        </motion.div>
      </section>

      <Kartu className="p-5 sm:p-7" delay={0.6}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm text-ink-soft"><Sparkles className="size-4 text-gold" /> Transparansi dana untuk jamaah</p>
            <div className="mt-2 text-4xl font-extrabold tracking-tight">
              {r ? <span className="text-gradient-emerald"><AngkaAnimasi nilai={saldo} format={rupiah} /></span> : <Kerangka className="h-10 w-56" />}
            </div>
            <p className="mt-1 text-xs text-ink-mute">Saldo kas Ramadhan saat ini</p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
            {POS.map((p) => {
              const d = r?.per_pos.find((x) => x.pos === p.id);
              return (
                <div key={p.id}>
                  <p className="flex items-center gap-1.5 text-xs text-ink-mute"><span className="size-1.5 rounded-full" style={{ background: p.warna }} />{p.label}</p>
                  <p className="font-bold tabular-nums">{d ? rupiahRingkas(d.masuk - d.keluar) : "–"}</p>
                </div>
              );
            })}
          </div>
        </div>
      </Kartu>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { ikon: Smartphone, j: "Nyaman di HP", t: "Pasang di layar utama seperti aplikasi." },
          { ikon: ShieldCheck, j: "Akses per peran", t: "Ketua, sekretaris, bendahara, divisi zakat." },
          { ikon: FileText, j: "LPJ otomatis", t: "Laporan akhir tersusun dari data harian." },
        ].map((f, i) => (
          <Kartu key={f.j} className="flex items-start gap-3 p-4" delay={0.7 + i * 0.05} interaktif>
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/12 text-emerald-300"><f.ikon className="size-5" /></div>
            <div><p className="text-sm font-semibold">{f.j}</p><p className="text-xs text-ink-mute">{f.t}</p></div>
          </Kartu>
        ))}
      </div>
      <p className="mt-8 text-center text-[11px] text-ink-mute">{atur?.alamat ?? MASJID.alamat}</p>
      <Kredit className="mt-1.5" />
    </div>
  );
}
