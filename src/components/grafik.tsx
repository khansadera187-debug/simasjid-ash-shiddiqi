"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { rupiah, rupiahRingkas } from "@/lib/format";

/**
 * Grafik area satu seri: infaq per malam Ramadhan.
 * Garis 2px, crosshair + tooltip saat disentuh/hover, tabel aksesibel tersembunyi.
 */
export function GrafikMalam({ nilai, hariIni, warna = "var(--aksen)" }: { nilai: number[]; hariIni?: number | null; warna?: string }) {
  const W = 640, H = 200, PX = 8, PT = 16, PB = 26;
  const ref = useRef<SVGSVGElement>(null);
  const [aktif, setAktif] = useState<number | null>(null);
  const n = nilai.length;
  const maks = Math.max(1, ...nilai) * 1.15;
  const x = (i: number) => PX + (i * (W - PX * 2)) / Math.max(1, n - 1);
  const y = (v: number) => PT + (1 - v / maks) * (H - PT - PB);

  // Hanya malam yang sudah berjalan yang digambar sebagai garis
  const batas = useMemo(() => {
    let last = -1;
    nilai.forEach((v, i) => { if (v > 0) last = i; });
    return Math.max(last, hariIni ? Math.min(hariIni, n) - 1 : -1);
  }, [nilai, hariIni, n]);

  const titik = nilai.slice(0, batas + 1).map((v, i) => [x(i), y(v)] as const);
  const garis = titik.length ? halus(titik) : "";
  const area = titik.length ? `${garis} L ${titik.at(-1)![0]} ${H - PB} L ${titik[0]![0]} ${H - PB} Z` : "";

  const gerak = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    const rel = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((rel - PX) / (W - PX * 2)) * (n - 1));
    setAktif(batas < 0 ? null : Math.max(0, Math.min(batas, i)));
  };

  const garisBantu = [0.5, 1].map((f) => maks / 1.15 * f);

  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="h-48 w-full touch-pan-y select-none sm:h-56" preserveAspectRatio="none"
        onPointerMove={(e) => gerak(e.clientX)} onPointerDown={(e) => gerak(e.clientX)} onPointerLeave={() => setAktif(null)}
        role="img" aria-label="Grafik infaq per malam Ramadhan">
        <defs>
          <linearGradient id="isi" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={warna} stopOpacity="0.35" />
            <stop offset="100%" stopColor={warna} stopOpacity="0" />
          </linearGradient>
          <filter id="pendar" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {garisBantu.map((g) => (
          <line key={g} x1={PX} x2={W - PX} y1={y(g)} y2={y(g)} stroke="white" strokeOpacity="0.06" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1={PX} x2={W - PX} y1={H - PB} y2={H - PB} stroke="white" strokeOpacity="0.12" vectorEffect="non-scaling-stroke" />
        {area && <motion.path d={area} fill="url(#isi)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.3 }} />}
        {garis && (
          <motion.path d={garis} fill="none" stroke={warna} strokeWidth="2" strokeLinecap="round" filter="url(#pendar)" vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
        )}
        {hariIni && hariIni >= 1 && hariIni <= n && (
          <line x1={x(hariIni - 1)} x2={x(hariIni - 1)} y1={PT} y2={H - PB} stroke="#f5c56b" strokeOpacity="0.35" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
        )}
        {aktif !== null && (
          <g>
            <line x1={x(aktif)} x2={x(aktif)} y1={PT} y2={H - PB} stroke="white" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
            <circle cx={x(aktif)} cy={y(nilai[aktif]!)} r="5" fill={warna} stroke="var(--color-surface)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </svg>
      <div className="mt-1 flex justify-between px-1 text-[11px] text-ink-mute">
        <span>Malam 1</span><span>10</span><span>20</span><span>{n}</span>
      </div>
      {aktif !== null && (
        <div className="glass-strong pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl px-3 py-2 text-xs"
          style={{ left: `${Math.min(88, Math.max(12, (x(aktif) / W) * 100))}%` }}>
          <p className="text-ink-mute">Malam ke-{aktif + 1}</p>
          <p className="font-bold tabular-nums">{rupiah(nilai[aktif]!)}</p>
        </div>
      )}
      <table className="sr-only">
        <caption>Infaq per malam</caption>
        <tbody>{nilai.map((v, i) => <tr key={i}><th>Malam {i + 1}</th><td>{rupiah(v)}</td></tr>)}</tbody>
      </table>
      <p className="sr-only">Nilai tertinggi {rupiahRingkas(Math.max(...nilai))}</p>
    </div>
  );
}

function halus(p: readonly (readonly [number, number])[]) {
  if (p.length < 2) return `M ${p[0]![0]} ${p[0]![1]}`;
  let d = `M ${p[0]![0]} ${p[0]![1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i - 1] ?? p[i]!;
    const [x1, y1] = p[i]!;
    const [x2, y2] = p[i + 1]!;
    const [x3, y3] = p[i + 2] ?? p[i + 1]!;
    const t = 0.18;
    d += ` C ${x1 + (x2 - x0) * t} ${y1 + (y2 - y0) * t}, ${x2 - (x3 - x1) * t} ${y2 - (y3 - y1) * t}, ${x2} ${y2}`;
  }
  return d;
}

/** Cincin progres hari Ramadhan */
export function CincinProgres({ nilai, total, ukuran = 120, children }: { nilai: number; total: number; ukuran?: number; children?: React.ReactNode }) {
  const r = 46, k = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, nilai / total));
  return (
    <div className="relative grid place-items-center" style={{ width: ukuran, height: ukuran }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <defs>
          <linearGradient id="cincin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde7b0" /><stop offset="100%" stopColor="var(--aksen)" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="white" strokeOpacity="0.08" strokeWidth="6" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke="url(#cincin)" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={k} initial={{ strokeDashoffset: k }} animate={{ strokeDashoffset: k * (1 - f) }}
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}
