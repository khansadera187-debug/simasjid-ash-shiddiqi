"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Home, Wallet, Users, UserCircle2, LayoutGrid, Plus, LogOut, FlaskConical, Soup, HandCoins, CalendarDays, Mail, Package, Images, FileText } from "lucide-react";
import { useAuth } from "./providers";
import { Logo } from "./logo";
import { cx } from "./ui";
import { LABEL_PERAN, bisa, type Transaksi } from "@/lib/types";
import { data } from "@/lib/data";
import { inisial } from "@/lib/format";
import { FormTransaksi } from "./form-transaksi";
import { JUDUL_RAMADHAN } from "@/lib/masjid";

const NAV = [
  { href: "/app", label: "Beranda", ikon: Home },
  { href: "/app/keuangan", label: "Keuangan", ikon: Wallet },
  { href: "/app/takjil", label: "Takjil", ikon: Soup },
  { href: "/app/zakat", label: "Zakat", ikon: HandCoins },
  { href: "/app/jadwal", label: "Jadwal", ikon: CalendarDays },
  { href: "/app/surat", label: "Surat & Rapat", ikon: Mail },
  { href: "/app/inventaris", label: "Inventaris", ikon: Package },
  { href: "/app/dokumentasi", label: "Dokumentasi", ikon: Images },
  { href: "/app/lpj", label: "LPJ & Sertifikat", ikon: FileText },
  { href: "/app/panitia", label: "Panitia", ikon: Users },
  { href: "/app/modul", label: "Modul", ikon: LayoutGrid },
  { href: "/app/akun", label: "Akun", ikon: UserCircle2 },
];

const FormCtx = createContext<(t?: Transaksi) => void>(() => {});
export const useFormTransaksi = () => useContext(FormCtx);

export function Shell({ children }: { children: ReactNode }) {
  const { profil, memuat } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [form, setForm] = useState<{ buka: boolean; edit?: Transaksi }>({ buka: false });

  useEffect(() => { if (!memuat && !profil) router.replace("/masuk"); }, [memuat, profil, router]);

  if (memuat || !profil) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <motion.div animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <Logo className="size-14" />
        </motion.div>
      </div>
    );
  }

  const aktif = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  const bisaTambah = bisa.kelolaKeuangan(profil.peran);
  const NAV_HP = ["/app", "/app/keuangan", "/app/takjil", "/app/zakat"];
  const navHp = NAV.filter((n) => NAV_HP.includes(n.href));

  return (
    <FormCtx value={(edit) => setForm({ buka: true, edit })}>
      {/* Sidebar desktop */}
      <aside className="glass fixed inset-y-4 left-4 z-40 hidden w-64 flex-col rounded-[2rem] p-4 lg:flex">
        <Link href="/app" className="mb-5 flex shrink-0 items-center gap-3 px-2 pt-2">
          <Logo />
          <div className="leading-tight">
            <p className="font-extrabold tracking-tight">SiMasjid</p>
            <p className="text-[11px] text-gold/80">{JUDUL_RAMADHAN}</p>
          </div>
        </Link>
        <nav className="-mx-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-color:rgba(255,255,255,.15)_transparent] [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,transparent,#000_8px,#000_calc(100%-16px),transparent)]">
          {NAV.map(({ href, label, ikon: Ikon }) => (
            <Link key={href} href={href}
              className={cx("relative flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium transition-colors", aktif(href) ? "text-ink" : "text-ink-mute hover:text-ink")}>
              {aktif(href) && (
                <motion.span layoutId="nav-desktop" className="absolute inset-0 rounded-2xl border border-emerald-300/20 bg-emerald-400/10 shadow-[0_0_24px_-6px_rgb(var(--aksen-rgb)/0.6)]"
                  transition={{ type: "spring", stiffness: 450, damping: 36 }} />
              )}
              <Ikon className={cx("relative size-[18px]", aktif(href) && "text-emerald-300")} />
              <span className="relative">{label}</span>
            </Link>
          ))}
        </nav>
        {bisaTambah && (
          <button onClick={() => setForm({ buka: true })}
            className="border-glow mb-4 mt-3 flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 py-3 text-sm font-bold text-emerald-950 shadow-[0_10px_30px_-8px_rgb(var(--aksen-rgb)/0.8)] transition hover:brightness-110 active:scale-[0.98]">
            <Plus className="size-4" /> Catat Transaksi
          </button>
        )}
        <KartuPengguna />
      </aside>

      {/* Header HP */}
      <header className="sticky top-0 z-30 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] lg:hidden">
        <div className="glass flex items-center justify-between rounded-2xl px-3 py-2">
          <Link href="/app" className="flex items-center gap-2.5">
            <Logo className="size-8" />
            <div className="leading-tight">
              <p className="text-sm font-extrabold">SiMasjid</p>
              <p className="text-[10px] text-gold/80">{JUDUL_RAMADHAN}</p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            {data.mode === "demo" && <span className="rounded-full bg-amber-300/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">DEMO</span>}
            <Link href="/app/modul" aria-label="Semua modul" className="grid size-9 place-items-center rounded-xl bg-white/5 text-ink-soft"><LayoutGrid className="size-4" /></Link>
            <Link href="/app/akun" className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-amber-200 to-amber-500 text-xs font-bold text-amber-950">{inisial(profil.nama)}</Link>
          </div>
        </div>
      </header>

      <div className="lg:pl-72">
      <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 lg:px-8 lg:pb-12 lg:pt-8">
        <motion.div key={path} initial={{ opacity: 0, y: 10, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
          {children}
        </motion.div>
      </main>
      </div>

      {/* Navigasi bawah HP */}
      <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="glass-strong relative mx-auto flex max-w-md !bg-[#0a1f1a]/95 items-center justify-around rounded-[1.75rem] px-2 py-2">
          {navHp.map(({ href, label, ikon: Ikon }, i) => (
            <FragmenNav key={href} sisipTombol={bisaTambah && i === 2} onTambah={() => setForm({ buka: true })}>
              <Link href={href} className="relative flex w-16 flex-col items-center gap-1 rounded-2xl py-1.5">
                {aktif(href) && (
                  <motion.span layoutId="nav-hp" className="absolute inset-0 rounded-2xl bg-emerald-400/12 shadow-[0_0_20px_-4px_rgb(var(--aksen-rgb)/0.55)]"
                    transition={{ type: "spring", stiffness: 500, damping: 36 }} />
                )}
                <Ikon className={cx("relative size-5 transition-colors", aktif(href) ? "text-emerald-300" : "text-ink-mute")} />
                <span className={cx("relative text-[10px] font-semibold", aktif(href) ? "text-ink" : "text-ink-mute")}>{label}</span>
              </Link>
            </FragmenNav>
          ))}
        </div>
      </nav>

      <FormTransaksi buka={form.buka} edit={form.edit} tutup={() => setForm({ buka: false })} />
    </FormCtx>
  );
}

function FragmenNav({ children, sisipTombol, onTambah }: { children: ReactNode; sisipTombol: boolean; onTambah: () => void }) {
  return (
    <>
      {sisipTombol && (
        <motion.button whileTap={{ scale: 0.9 }} onClick={onTambah} aria-label="Catat transaksi"
          className="-mt-8 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-emerald-300 to-teal-500 text-emerald-950 shadow-[0_10px_30px_-4px_rgb(var(--aksen-rgb)/0.9)] ring-4 ring-surface">
          <Plus className="size-6" strokeWidth={2.6} />
        </motion.button>
      )}
      {children}
    </>
  );
}

function KartuPengguna() {
  const { profil } = useAuth();
  if (!profil) return null;
  return (
    <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-white/[0.03] p-3">
      <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-amber-200 to-amber-500 text-sm font-bold text-amber-950">{inisial(profil.nama)}</div>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold">{profil.nama}</p>
        <p className="flex items-center gap-1 text-[11px] text-ink-mute">
          {data.mode === "demo" && <FlaskConical className="size-3 text-amber-300" />}{LABEL_PERAN[profil.peran]}
        </p>
      </div>
      <button onClick={() => data.keluar()} aria-label="Keluar" className="grid size-8 place-items-center rounded-lg text-ink-mute transition hover:bg-white/5 hover:text-rose-300">
        <LogOut className="size-4" />
      </button>
    </div>
  );
}
