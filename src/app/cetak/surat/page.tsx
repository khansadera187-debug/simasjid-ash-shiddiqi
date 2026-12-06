"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { useAuth } from "@/components/providers";
import { usePengaturan, useRapat, useSurat } from "@/lib/hooks";
import { bisa } from "@/lib/types";
import { Kop, TandaTangan } from "@/components/cetak";
import { tanggalPanjang } from "@/lib/format";
import { kodeSurat } from "@/lib/surat";
import { MASJID } from "@/lib/masjid";

export default function Halaman() {
  return <Suspense><CetakSurat /></Suspense>;
}

function CetakSurat() {
  const q = useSearchParams();
  const { profil, memuat } = useAuth();
  const boleh = bisa.lihatKeuangan(profil?.peran);
  const { data: surat } = useSurat(boleh);
  const { data: rapat } = useRapat(boleh);
  const { data: atur } = usePengaturan();
  if (memuat) return null;
  if (!boleh) return <p className="p-10 text-center">Halaman ini khusus pengurus. <Link className="underline" href="/masuk">Masuk</Link></p>;
  if (!surat || !rapat || !atur) return <p className="p-10 text-center text-slate-500">Memuat…</p>;
  const s = surat.find((x) => x.id === q.get("id"));
  const r = rapat.find((x) => x.id === q.get("rapat"));
  if (!s && !r) return <p className="p-10 text-center">Dokumen tidak ditemukan.</p>;

  return (
    <div className="min-h-screen bg-slate-200 text-slate-900 print:bg-white">
      <style>{`@media print { .no-print { display:none !important } @page { size: A4; margin: 0 } }`}</style>
      <div className="no-print sticky top-0 z-10 flex items-center gap-3 border-b bg-white/95 p-3 backdrop-blur">
        <Link href="/app/surat" className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-slate-100"><ArrowLeft className="size-4" /> Kembali</Link>
        <p className="flex-1 truncate text-sm text-slate-500">{s ? s.perihal : `Notulensi: ${r!.agenda}`}</p>
        <button onClick={() => print()} className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"><Printer className="size-4" /> Cetak / PDF</button>
      </div>
      <div className="mx-auto my-6 min-h-[297mm] w-[210mm] max-w-full bg-white px-[20mm] py-[15mm] font-serif text-[12pt] leading-relaxed shadow-xl print:my-0 print:shadow-none">
        <Kop atur={atur} />
        {s && (
          <>
            <div className="mt-6 flex justify-between gap-6">
              <table className="text-[12pt]"><tbody>
                <tr><td className="pr-3 align-top">Nomor</td><td className="pr-2 align-top">:</td><td>{kodeSurat(s, atur)}</td></tr>
                <tr><td className="pr-3 align-top">Lampiran</td><td className="pr-2 align-top">:</td><td>-</td></tr>
                <tr><td className="pr-3 align-top">Perihal</td><td className="pr-2 align-top">:</td><td className="font-bold">{s.perihal}</td></tr>
              </tbody></table>
              <p className="shrink-0">{MASJID.kota}, {tanggalPanjang(s.tanggal).replace(/^[^,]+, /, "")}</p>
            </div>
            <p className="mt-6">Kepada Yth.<br /><span className="font-bold">{s.tujuan || "…"}</span><br />di Tempat</p>
            <div className="mt-6 whitespace-pre-wrap text-justify">{s.isi}</div>
            <TandaTangan kolom={[{ jabatan: "Sekretaris", nama: atur.sekretaris_nama ?? "" }, { jabatan: "Ketua Panitia", nama: atur.ketua_nama ?? "" }]} />
          </>
        )}
        {r && (
          <>
            <h1 className="mt-6 text-center text-[14pt] font-bold underline">NOTULENSI RAPAT</h1>
            <table className="mt-5 w-full"><tbody>
              {[["Hari/Tanggal", tanggalPanjang(r.tanggal)], ["Waktu", r.waktu], ["Tempat", r.tempat], ["Agenda", r.agenda], ["Peserta", r.peserta], ["Jumlah hadir", r.jumlah_hadir != null ? `${r.jumlah_hadir} orang` : null]].map(([k, v]) => (
                <tr key={k}><td className="w-36 py-0.5 align-top">{k}</td><td className="w-4 align-top">:</td><td>{v || "-"}</td></tr>
              ))}
            </tbody></table>
            <p className="mt-6 font-bold">Hasil pembahasan</p>
            <div className="mt-1 whitespace-pre-wrap">{r.notulen || "-"}</div>
            <p className="mt-5 font-bold">Keputusan / tindak lanjut</p>
            <div className="mt-1 whitespace-pre-wrap">{r.keputusan || "-"}</div>
            <TandaTangan kolom={[{ jabatan: "Notulis", nama: atur.sekretaris_nama ?? "" }, { jabatan: "Ketua Panitia", nama: atur.ketua_nama ?? "" }]} />
          </>
        )}
      </div>
    </div>
  );
}
