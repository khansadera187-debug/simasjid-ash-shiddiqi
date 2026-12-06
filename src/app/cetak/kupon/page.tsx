"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { isiQR } from "@/lib/kupon";
import { ArrowLeft, Printer } from "lucide-react";
import { useAuth } from "@/components/providers";
import { useMustahik, usePengaturan, useZakatSalur } from "@/lib/hooks";
import { LABEL_ASNAF, bisa } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { kg } from "@/lib/zakat";
import { MASJID, TEMA } from "@/lib/masjid";

export default function CetakKupon() {
  const { profil, memuat } = useAuth();
  const boleh = bisa.lihatKeuangan(profil?.peran);
  const { data: mustahik } = useMustahik(boleh);
  const { data: salur } = useZakatSalur(boleh);
  const { data: atur } = usePengaturan();
  const [tempat, setTempat] = useState(`Serambi ${MASJID.nama_masjid}`);
  const [waktu, setWaktu] = useState("Malam 29 Ramadhan, ba'da Isya");
  const [hanyaAlokasi, setHanyaAlokasi] = useState(true);

  const daftar = useMemo(() => (mustahik ?? []).map((m) => {
    const al = (salur ?? []).filter((s) => s.mustahik_id === m.id);
    return { m, beras: al.reduce((a, s) => a + s.beras_kg, 0), uang: al.reduce((a, s) => a + s.nominal, 0), ada: al.length > 0 };
  }).filter((x) => !hanyaAlokasi || x.ada), [mustahik, salur, hanyaAlokasi]);

  if (memuat) return null;
  if (!boleh) return <p className="p-10 text-center">Halaman ini khusus pengurus. <Link className="underline" href="/masuk">Masuk</Link></p>;

  return (
    <div className="kertas min-h-screen bg-white text-slate-900">
      <style>{`@media print { .no-print { display:none !important } body { background:#fff } .kupon { break-inside: avoid } @page { size: A4; margin: 10mm } }`}</style>
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b bg-white/95 p-3 backdrop-blur">
        <Link href="/app/zakat" className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-slate-100"><ArrowLeft className="size-4" /> Kembali</Link>
        <label className="flex flex-1 items-center gap-2 text-sm">Tempat <input value={tempat} onChange={(e) => setTempat(e.target.value)} className="min-w-0 flex-1 rounded-lg border px-2 py-1.5" /></label>
        <label className="flex flex-1 items-center gap-2 text-sm">Waktu <input value={waktu} onChange={(e) => setWaktu(e.target.value)} className="min-w-0 flex-1 rounded-lg border px-2 py-1.5" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hanyaAlokasi} onChange={(e) => setHanyaAlokasi(e.target.checked)} /> Hanya yang sudah dialokasi</label>
        <button onClick={() => print()} className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"><Printer className="size-4" /> Cetak {daftar.length} kupon</button>
      </div>
      <div className="mx-auto grid max-w-[190mm] grid-cols-2 gap-3 p-4">
        {daftar.map(({ m, beras, uang }) => (
          <div key={m.id} className="kupon relative overflow-hidden rounded-xl border-2 border-dashed border-emerald-800/60 p-4">
            <div className="flex items-start justify-between gap-2 border-b border-emerald-800/20 pb-2">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-emerald-800">Panitia Zakat {atur?.tahun_hijriah ?? MASJID.tahun_hijriah} H</p>
                <p className="text-sm font-bold leading-tight">{atur?.nama_masjid ?? MASJID.nama_masjid}</p>
              </div>
              <p className="rounded-md bg-emerald-800 px-2 py-1 font-mono text-sm font-bold text-white">{m.kode}</p>
            </div>
            <p className="mt-2 text-center text-xs font-bold tracking-[0.3em] text-emerald-900">KUPON ZAKAT</p>
            <table className="mt-2 w-full text-[12px]"><tbody>
              <tr><td className="w-20 text-slate-500">Nama</td><td className="font-semibold">{m.nama}</td></tr>
              <tr><td className="text-slate-500">Alamat</td><td>{m.alamat || "-"}</td></tr>
              <tr><td className="text-slate-500">Jiwa</td><td>{m.jumlah_jiwa} · {LABEL_ASNAF[m.asnaf]}</td></tr>
              <tr><td className="text-slate-500">Menerima</td><td className="font-bold">{[beras > 0 && `Beras ${kg(beras)}`, uang > 0 && rupiah(uang)].filter(Boolean).join(" + ") || "-"}</td></tr>
            </tbody></table>
            <div className="mt-2 flex items-center gap-3">
              <KodeQR kode={m.kode} />
              <p className="flex-1 rounded-md bg-emerald-50 px-2 py-1.5 text-[11px] leading-snug text-emerald-900">Diambil di {tempat}, {waktu}. Bawa kupon ini dan tunjukkan QR code kepada panitia.</p>
            </div>
          </div>
        ))}
      </div>
      {daftar.length === 0 && <p className="p-10 text-center text-slate-500">Belum ada mustahik{hanyaAlokasi ? " yang dialokasi" : ""}.</p>}
    </div>
  );
}

function KodeQR({ kode }: { kode: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(isiQR(kode), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: TEMA.qr, light: "#ffffff" } }).then(setSvg);
  }, [kode]);
  return <div aria-label={`QR ${kode}`} className="size-[72px] shrink-0 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}
