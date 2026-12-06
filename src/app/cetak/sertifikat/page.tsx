"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { useAuth } from "@/components/providers";
import { LogoMasjid } from "@/components/cetak";
import { usePanitia, usePengaturan } from "@/lib/hooks";
import { bisa } from "@/lib/types";
import { hariIniISO, tanggalPanjang } from "@/lib/format";
import { pengurusInti } from "@/lib/lpj";
import { MASJID } from "@/lib/masjid";

export default function CetakSertifikat() {
  const { profil, memuat } = useAuth();
  const { data: panitia } = usePanitia();
  const { data: atur } = usePengaturan();
  const [nomor, setNomor] = useState("");
  const [takmir, setTakmir] = useState(MASJID.ketua_takmir);
  const [tanggal, setTanggal] = useState(hariIniISO());
  const [pilih, setPilih] = useState<Set<string> | null>(null);
  if (memuat) return null;
  if (!bisa.cetakLpj(profil?.peran)) return <p className="p-10 text-center">Khusus Ketua, Sekretaris, atau Bendahara. <Link className="underline" href="/app">Kembali</Link></p>;
  if (!panitia || !atur) return <p className="p-10 text-center text-slate-500">Memuat…</p>;
  const urut = [...panitia].sort((a, b) => a.urutan - b.urutan);
  const dipilih = pilih ?? new Set(urut.map((p) => p.id));
  const inti = pengurusInti(panitia, atur);

  return (
    <div className="min-h-screen bg-slate-200 text-slate-900 print:bg-white">
      <style>{`@media print { .no-print { display:none !important } .serti { box-shadow:none !important; margin:0 !important; break-after: page } .serti:last-child { break-after: auto } } @page { size: A4 landscape; margin: 0 }`}</style>
      <div className="no-print sticky top-0 z-10 space-y-2 border-b bg-white/95 p-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/app/lpj" className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-slate-100"><ArrowLeft className="size-4" /> Kembali</Link>
          <label className="flex items-center gap-2 text-sm">Nomor <input value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder={`011/${atur.kode_surat}/IV/${atur.tanggal_mulai.slice(0, 4)}`} className="w-56 rounded-lg border px-2 py-1.5" /></label>
          <label className="flex items-center gap-2 text-sm">Ketua takmir <input value={takmir} onChange={(e) => setTakmir(e.target.value)} className="w-44 rounded-lg border px-2 py-1.5" /></label>
          <label className="flex items-center gap-2 text-sm">Tanggal <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="rounded-lg border px-2 py-1.5" /></label>
          <button onClick={() => print()} className="ml-auto flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"><Printer className="size-4" /> Cetak {dipilih.size} sertifikat</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {urut.map((p) => (
            <label key={p.id} className={`flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${dipilih.has(p.id) ? "border-emerald-600 bg-emerald-50" : "text-slate-400"}`}>
              <input type="checkbox" className="hidden" checked={dipilih.has(p.id)} onChange={() => { const s = new Set(dipilih); if (s.has(p.id)) s.delete(p.id); else s.add(p.id); setPilih(s); }} />{p.nama}
            </label>
          ))}
        </div>
      </div>
      {urut.length === 0 && <p className="p-10 text-center text-slate-500">Data panitia belum diisi.</p>}
      {urut.filter((p) => dipilih.has(p.id)).map((p) => (
        <div key={p.id} className="serti relative mx-auto my-6 flex h-[210mm] w-[297mm] max-w-full flex-col items-center justify-center overflow-hidden bg-white p-[14mm] text-center font-serif shadow-xl">
          <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-emerald-50" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 size-80 rounded-full bg-amber-50" />
          <div className="absolute inset-[8mm] rounded-sm border-[3px] border-emerald-800" />
          <div className="absolute inset-[11mm] rounded-sm border border-amber-500" />
          <div className="relative flex flex-col items-center">
            <LogoMasjid className="size-20" />
            <p className="mt-3 text-[12pt] font-bold uppercase tracking-[0.3em] text-emerald-800">{atur.nama_masjid}</p>
            <h1 className="mt-4 text-[40pt] font-extrabold tracking-[0.15em] text-emerald-900">SERTIFIKAT</h1>
            {nomor && <p className="text-[11pt] text-slate-600">Nomor: {nomor}</p>}
            <p className="mt-6 text-[13pt]">Diberikan kepada:</p>
            <p className="mt-2 border-b-2 border-amber-500 px-10 pb-1 text-[30pt] font-bold italic text-slate-900">{p.nama}</p>
            <p className="mt-5 max-w-[200mm] text-[13pt] leading-relaxed">
              atas pengabdian dan partisipasinya sebagai <b>{p.jabatan}</b>{p.divisi && !p.jabatan.toLowerCase().includes(p.divisi.toLowerCase()) ? <> ({p.divisi})</> : null} dalam Kepanitiaan Kegiatan Ramadhan {atur.tahun_hijriah} H {atur.nama_masjid}. Semoga Allah SWT membalas dengan pahala yang berlipat ganda.
            </p>
            <p className="mt-6 text-[11pt]">{MASJID.kota}, {tanggalPanjang(tanggal).replace(/^[^,]+, /, "")}</p>
            <div className="mt-2 grid w-[200mm] grid-cols-2 gap-16 text-[11pt]">
              <div><p>Ketua Takmir,</p><div className="h-16" /><p className="font-bold underline">{takmir || "(.........................)"}</p></div>
              <div><p>Ketua Panitia,</p><div className="h-16" /><p className="font-bold underline">{inti.ketua || "(.........................)"}</p></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
