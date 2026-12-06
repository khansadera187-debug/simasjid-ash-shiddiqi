"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Award, CheckCircle2, Circle, FileText, Printer } from "lucide-react";
import { useAuth } from "@/components/providers";
import { JudulHalaman, Kartu, Kosong, Tombol, cx } from "@/components/ui";
import {
  useAgenda, useDokumentasi, useInventaris, useJadwal, useMustahik, usePanitia, usePengaturan,
  useRapat, useSumbangan, useSurat, useTransaksi, useZakatMasuk,
} from "@/lib/hooks";
import { bisa } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { MASJID } from "@/lib/masjid";

export default function HalamanLpj() {
  const { profil } = useAuth();
  const boleh = bisa.cetakLpj(profil?.peran);
  const atur = usePengaturan().data;
  const trx = useTransaksi(boleh).data, panitia = usePanitia().data, sumbangan = useSumbangan(boleh).data;
  const masuk = useZakatMasuk(boleh).data, mustahik = useMustahik(boleh).data;
  const jadwal = useJadwal().data, agenda = useAgenda().data, surat = useSurat(boleh).data, rapat = useRapat(boleh).data;
  const inventaris = useInventaris(boleh).data, foto = useDokumentasi(boleh).data;

  if (!boleh) return <Kartu><Kosong ikon={<FileText className="size-7" />} judul="Khusus Ketua, Sekretaris & Bendahara" teks="LPJ disusun oleh pengurus inti." /></Kartu>;
  const n = (x?: unknown[]) => x?.length ?? 0;
  const masukTotal = trx?.filter((t) => t.jenis === "masuk").reduce((a, t) => a + t.nominal, 0) ?? 0;
  const keluarTotal = trx?.filter((t) => t.jenis === "keluar").reduce((a, t) => a + t.nominal, 0) ?? 0;
  const ketua = !!atur?.ketua_nama, sekre = !!atur?.sekretaris_nama;

  const bab = [
    { judul: "Bab I · Ketua", isi: [
      { label: "Susunan panitia", ok: n(panitia) > 0, ket: `${n(panitia)} orang`, href: "/app/panitia" },
      { label: "Nama ketua & sekretaris untuk tanda tangan", ok: ketua && sekre, ket: ketua && sekre ? "Lengkap" : "Isi di Akun → Pengaturan", href: "/app/akun" },
    ] },
    { judul: "Bab II · Sekretaris", isi: [
      { label: "Rapat & notulensi", ok: n(rapat) > 0, ket: `${n(rapat)} rapat`, href: "/app/surat" },
      { label: "Surat bernomor", ok: n(surat) > 0, ket: `${n(surat)} surat`, href: "/app/surat" },
      { label: "Agenda kegiatan", ok: n(agenda) > 0, ket: `${n(agenda)} agenda`, href: "/app/jadwal" },
    ] },
    { judul: "Bab III · Bendahara", isi: [
      { label: "Transaksi keuangan", ok: n(trx) > 0, ket: `${n(trx)} transaksi · saldo ${rupiah(masukTotal - keluarTotal)}`, href: "/app/keuangan" },
      { label: "Donatur takjil", ok: n(sumbangan) > 0, ket: `${n(sumbangan)} sumbangan`, href: "/app/takjil" },
    ] },
    { judul: "Bab IV · Divisi", isi: [
      { label: "Jadwal imam & kajian", ok: n(jadwal) > 0, ket: `${n(jadwal)} jadwal`, href: "/app/jadwal" },
      { label: "Zakat & mustahik", ok: n(masuk) > 0, ket: `${n(masuk)} muzakki · ${n(mustahik)} mustahik`, href: "/app/zakat" },
      { label: "Perlengkapan", ok: n(inventaris) > 0, ket: `${n(inventaris)} barang`, href: "/app/inventaris" },
      { label: "Dokumentasi", ok: n(foto) > 0, ket: `${n(foto)} foto`, href: "/app/dokumentasi" },
    ] },
  ];
  const semua = bab.flatMap((b) => b.isi), lengkap = semua.filter((x) => x.ok).length;

  return (
    <div>
      <JudulHalaman judul="LPJ & Sertifikat" sub={`Laporan pertanggungjawaban Ramadhan ${atur?.tahun_hijriah ?? MASJID.tahun_hijriah} H tersusun otomatis dari semua data`} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Kartu className="border-glow flex flex-col gap-3 p-5">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-300"><FileText className="size-6" /></div>
            <div><p className="font-bold">Dokumen LPJ</p><p className="text-xs text-ink-mute">Sampul, kata pengantar, Bab I–IV, penutup · A4</p></div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" initial={{ width: 0 }} animate={{ width: `${(lengkap / semua.length) * 100}%` }} transition={{ duration: 0.9 }} />
          </div>
          <p className="text-xs text-ink-soft">{lengkap} dari {semua.length} bagian sudah ada datanya</p>
          <Link href="/cetak/lpj" target="_blank"><Tombol className="w-full py-3"><Printer className="size-4" /> Buka &amp; cetak LPJ (PDF)</Tombol></Link>
        </Kartu>
        <Kartu className="flex flex-col gap-3 p-5" delay={0.05}>
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-2xl bg-amber-300/15 text-gold"><Award className="size-6" /></div>
            <div><p className="font-bold">Sertifikat kepanitiaan</p><p className="text-xs text-ink-mute">A4 mendatar, satu lembar per panitia</p></div>
          </div>
          <p className="flex-1 text-xs text-ink-soft">{n(panitia)} panitia akan mendapat sertifikat. Nomor surat dan nama ketua takmir bisa diisi sebelum dicetak.</p>
          <Link href="/cetak/sertifikat" target="_blank"><Tombol varian="emas" className="w-full py-3"><Award className="size-4" /> Cetak sertifikat</Tombol></Link>
        </Kartu>
      </div>

      <p className="mb-3 mt-6 px-1 text-sm font-semibold">Kelengkapan data</p>
      <div className="grid gap-3 lg:grid-cols-2">
        {bab.map((b, i) => (
          <Kartu key={b.judul} className="p-4" delay={0.08 + i * 0.04}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-mute">{b.judul}</p>
            <div className="space-y-1">
              {b.isi.map((x) => (
                <Link key={x.label} href={x.href} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.05]">
                  {x.ok ? <CheckCircle2 className="size-4 shrink-0 text-emerald-300" /> : <Circle className="size-4 shrink-0 text-ink-mute" />}
                  <span className="flex-1 text-sm">{x.label}</span>
                  <span className={cx("text-[11px]", x.ok ? "text-ink-mute" : "text-amber-200")}>{x.ket}</span>
                </Link>
              ))}
            </div>
          </Kartu>
        ))}
      </div>
      <p className="mt-4 px-1 text-xs text-ink-mute">Desain proposal, sebaran proposal, banner, jobdesk, dan piket harian tidak tercatat di aplikasi. Lampirkan secara terpisah bila diperlukan.</p>
    </div>
  );
}
