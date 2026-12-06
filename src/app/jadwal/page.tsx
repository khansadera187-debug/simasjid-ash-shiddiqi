"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Moon } from "lucide-react";
import { Logo } from "@/components/logo";
import { JadwalView } from "@/components/jadwal-view";
import { usePengaturan } from "@/lib/hooks";
import { MASJID } from "@/lib/masjid";

export default function JadwalPublik() {
  const { data: atur } = usePengaturan();
  return (
    <div className="mx-auto max-w-5xl px-5 pb-12 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-1 text-sm text-ink-mute hover:text-ink"><ArrowLeft className="size-4" /> Beranda</Link>
        <Logo className="size-9" />
      </div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 mt-8 text-center">
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-emerald-300/15 text-emerald-300 ring-1 ring-emerald-300/30 shadow-[0_0_40px_-8px_rgb(var(--aksen-rgb)/0.7)]"><Moon className="size-8" /></div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Jadwal Ramadhan {atur?.tahun_hijriah ?? MASJID.tahun_hijriah} H</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">Imam tarawih, kultum, kajian sore, dan agenda kegiatan {atur?.nama_masjid ?? MASJID.nama_masjid}.</p>
      </motion.div>
      <JadwalView kelola={false} />
    </div>
  );
}
