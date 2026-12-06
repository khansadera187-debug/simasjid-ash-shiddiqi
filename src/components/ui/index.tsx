"use client";
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { X, Loader2 } from "lucide-react";
import clsx from "clsx";
import { createPortal } from "react-dom";
import {
  useEffect, useId, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type InputHTMLAttributes, type MouseEvent, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from "react";

export { clsx as cx };

/* ---------- Kartu kaca dengan spotlight ---------- */
export function Kartu({ className, children, interaktif = false, delay = 0 }: { className?: string; children: ReactNode; interaktif?: boolean; delay?: number }) {
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={interaktif ? { y: -3 } : undefined}
      onMouseMove={onMove}
      className={clsx("glass spotlight rounded-3xl", className)}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Tombol ---------- */
type Varian = "utama" | "emas" | "kaca" | "hantu" | "bahaya";
export function Tombol({ varian = "utama", memuat, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { varian?: Varian; memuat?: boolean }) {
  return (
    <button
      {...p}
      disabled={p.disabled || memuat}
      className={clsx(
        "relative inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        varian === "utama" && "bg-gradient-to-br from-emerald-400 to-teal-500 text-emerald-950 shadow-[0_8px_30px_-8px_rgb(var(--aksen-rgb)/0.7)] hover:shadow-[0_10px_40px_-6px_rgb(var(--aksen-rgb)/0.9)] hover:brightness-110",
        varian === "emas" && "bg-gradient-to-br from-amber-200 via-amber-300 to-amber-500 text-amber-950 shadow-[0_8px_30px_-8px_rgba(245,197,107,0.7)] hover:brightness-110",
        varian === "kaca" && "glass text-ink hover:bg-white/10",
        varian === "hantu" && "text-ink-soft hover:bg-white/5 hover:text-ink",
        varian === "bahaya" && "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/25",
        className,
      )}
    >
      {memuat && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/* ---------- Form ---------- */
/** Label + kontrol. Pakai `grup` bila isinya beberapa tombol (Segmen, chip, stepper), supaya klik label tidak memicu tombol pertama. */
export function Bidang({ label, children, petunjuk, grup }: { label: string; children: ReactNode; petunjuk?: string; grup?: boolean }) {
  const isi = (
    <>
      <span className="block text-xs font-medium tracking-wide text-ink-soft">{label}</span>
      {children}
      {petunjuk && <span className="block text-[11px] text-ink-mute">{petunjuk}</span>}
    </>
  );
  return grup ? <div role="group" aria-label={label} className="block space-y-1.5">{isi}</div> : <label className="block space-y-1.5">{isi}</label>;
}
const kelasInput = "w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[15px] text-ink placeholder:text-ink-mute outline-none transition focus:border-emerald-300/50 focus:bg-white/[0.07] focus:shadow-[0_0_0_4px_rgb(var(--aksen-rgb)/0.12)]";
export const Masukan = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx(kelasInput, p.className)} />;
export const AreaTeks = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={2} {...p} className={clsx(kelasInput, "resize-none", p.className)} />;
export const Pilihan = (p: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={clsx(kelasInput, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23a7c4b8%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_1rem_center] bg-no-repeat pr-10 [&>option]:bg-[#0b1f1a]", p.className)} />
);

/** Input nominal rupiah dengan pemisah ribuan otomatis. */
export function MasukanRupiah({ nilai, ubah, autoFocus }: { nilai: number; ubah: (n: number) => void; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-mute">Rp</span>
      <input
        inputMode="numeric" autoFocus={autoFocus}
        value={nilai ? nilai.toLocaleString("id-ID") : ""}
        onChange={(e) => ubah(Number(e.target.value.replace(/\D/g, "").slice(0, 13)) || 0)}
        placeholder="0"
        className={clsx(kelasInput, "pl-11 text-2xl font-bold tabular-nums tracking-tight")}
      />
    </div>
  );
}

/* ---------- Tab segmen dengan indikator meluncur ---------- */
export function Segmen<T extends string>({ opsi, nilai, ubah, className }: { opsi: { id: T; label: string }[]; nilai: T; ubah: (v: T) => void; className?: string }) {
  const id = useId();
  return (
    <div className={clsx("glass flex rounded-2xl p-1", className)} role="tablist">
      {opsi.map((o) => (
        <button key={o.id} role="tab" aria-selected={nilai === o.id} onClick={() => ubah(o.id)}
          className={clsx("relative flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm", nilai === o.id ? "text-emerald-950" : "text-ink-soft hover:text-ink")}>
          {nilai === o.id && (
            <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-xl bg-gradient-to-br from-emerald-300 to-teal-400 shadow-[0_4px_20px_-4px_rgb(var(--aksen-rgb)/0.8)]"
              transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Bottom sheet (HP) / dialog (desktop) ---------- */
export function Lembar({ buka, tutup, judul, children }: { buka: boolean; tutup: () => void; judul: string; children: ReactNode }) {
  useEffect(() => {
    if (!buka) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && tutup();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [buka, tutup]);
  // Dirender lewat portal ke <body> supaya posisi fixed tidak terpengaruh transform/filter animasi halaman.
  const diKlien = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (!diKlien) return null;
  return createPortal(
    <AnimatePresence>
      {buka && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={tutup}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div role="dialog" aria-modal aria-label={judul}
            initial={{ y: "100%", opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) tutup(); }}
            className="glass-strong relative max-h-[92dvh] w-full overflow-hidden rounded-t-[2rem] sm:max-w-lg sm:rounded-[2rem]">
            <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between px-6 pb-2 pt-4">
              <h2 className="text-lg font-bold">{judul}</h2>
              <button onClick={tutup} aria-label="Tutup" className="grid size-9 place-items-center rounded-full bg-white/5 text-ink-soft transition hover:bg-white/10 hover:text-ink">
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-[calc(92dvh-5rem)] overflow-y-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2" onPointerDownCapture={(e) => e.stopPropagation()}>
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------- Angka yang menghitung naik ---------- */
export function AngkaAnimasi({ nilai, format }: { nilai: number; format: (n: number) => string }) {
  const mv = useMotionValue(0);
  const teks = useTransform(mv, (v) => format(v));
  const awal = useRef(true);
  useEffect(() => {
    const c = animate(mv, nilai, { duration: awal.current ? 1.4 : 0.6, ease: [0.16, 1, 0.3, 1] });
    awal.current = false;
    return c.stop;
  }, [nilai, mv]);
  return <motion.span className="tabular-nums">{teks}</motion.span>;
}

export const Kerangka = ({ className }: { className?: string }) => <div className={clsx("shimmer rounded-2xl", className)} />;

export function Lencana({ children, warna }: { children: ReactNode; warna?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
      {warna && <span className="size-1.5 rounded-full" style={{ background: warna, boxShadow: `0 0 8px ${warna}` }} />}
      {children}
    </span>
  );
}

export function Kosong({ ikon, judul, teks, aksi }: { ikon: ReactNode; judul: string; teks: string; aksi?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-3xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20">{ikon}</div>
      <p className="font-semibold">{judul}</p>
      <p className="mt-1 max-w-xs text-sm text-ink-mute">{teks}</p>
      {aksi && <div className="mt-5">{aksi}</div>}
    </div>
  );
}

export function JudulHalaman({ judul, sub, aksi }: { judul: string; sub?: string; aksi?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      className="mb-5 flex items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{judul}</h1>
        {sub && <p className="mt-1 text-sm text-ink-mute">{sub}</p>}
      </div>
      {aksi}
    </motion.div>
  );
}
