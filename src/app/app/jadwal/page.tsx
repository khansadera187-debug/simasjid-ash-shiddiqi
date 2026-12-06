"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useAuth } from "@/components/providers";
import { JudulHalaman, Tombol } from "@/components/ui";
import { JadwalView } from "@/components/jadwal-view";
import { bisa } from "@/lib/types";

export default function HalamanJadwal() {
  const { profil } = useAuth();
  return (
    <div>
      <JudulHalaman judul="Jadwal & Agenda" sub="Imam tarawih, kultum, kajian sore, dan kegiatan"
        aksi={<Link href="/jadwal" target="_blank"><Tombol varian="hantu" aria-label="Halaman publik"><ExternalLink className="size-4" /> <span className="hidden sm:inline">Halaman jamaah</span></Tombol></Link>} />
      <JadwalView kelola={bisa.kelolaSekretariat(profil?.peran)} />
    </div>
  );
}
