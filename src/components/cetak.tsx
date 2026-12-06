"use client";

import type { Pengaturan } from "@/lib/types";
import { useLogo } from "@/lib/hooks";

export function LogoMasjid({ className = "size-16" }: { className?: string }) {
  const logo = useLogo();
  // eslint-disable-next-line @next/next/no-img-element
  if (logo) return <img src={logo} alt="" className={`${className} object-contain`} />;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" style={{ fill: "var(--cetak-tua)" }} />
      <path d="M38 14a18 18 0 1 0 12 30A15 15 0 1 1 38 14z" fill="#fcd34d" />
      <path d="m44 20 1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.6-3.7-2.6-2.6 3.7-.5z" fill="#fcd34d" />
    </svg>
  );
}

export function Kop({ atur }: { atur: Pengaturan }) {
  return (
    <div className="flex items-center gap-4 border-b-[3px] border-double border-slate-900 pb-3">
      <LogoMasjid className="size-16 shrink-0" />
      <div className="flex-1 text-center">
        <p className="text-[13pt] font-bold uppercase tracking-wide">Panitia Ramadhan {atur.tahun_hijriah} H</p>
        <p className="text-[16pt] font-extrabold uppercase leading-tight">{atur.nama_masjid}</p>
        <p className="text-[10pt]">{atur.alamat}</p>
      </div>
      <div className="w-16 shrink-0" />
    </div>
  );
}

export function TandaTangan({ kolom }: { kolom: { jabatan: string; nama: string }[] }) {
  return (
    <div className="mt-12 grid gap-8 text-center" style={{ gridTemplateColumns: `repeat(${kolom.length}, minmax(0, 1fr))` }}>
      {kolom.map((k) => (
        <div key={k.jabatan}><p>{k.jabatan},</p><div className="h-20" /><p className="font-bold underline">{k.nama || "(.........................)"}</p></div>
      ))}
    </div>
  );
}
