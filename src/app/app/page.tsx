"use client";

import Link from "next/link";
import { useMemo } from "react";
import { motion } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Moon, Sparkles, TrendingUp, Wallet, Users, HandCoins, CalendarDays, FileText, Soup, Mail, Package, Images } from "lucide-react";
import { useAuth } from "@/components/providers";
import { useFormTransaksi } from "@/components/shell";
import { AngkaAnimasi, Kartu, Kerangka, Lencana, cx } from "@/components/ui";
import { CincinProgres, GrafikMalam } from "@/components/grafik";
import { usePanitia, usePengaturan, useRingkasanPublik, useTransaksi } from "@/lib/hooks";
import { hitungRingkasan } from "@/lib/data";
import { POS, bisa, posInfo, LABEL_PERAN } from "@/lib/types";
import { hariIniISO, rupiah, rupiahRingkas, salam, selisihHari, tanggalHijriah, tanggalPendek } from "@/lib/format";
import { MASJID } from "@/lib/masjid";

export default function Beranda() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const { data: trx } = useTransaksi(lihat);
  const { data: publik } = useRingkasanPublik();
  const { data: atur } = usePengaturan();
  const { data: panitia } = usePanitia();
  const bukaForm = useFormTransaksi();

  const ring = useMemo(() => (lihat ? (trx ? hitungRingkasan(trx) : undefined) : publik), [lihat, trx, publik]);
  const saldo = ring ? ring.pemasukan - ring.pengeluaran : 0;

  const hariKe = atur ? selisihHari(hariIniISO(), atur.tanggal_mulai) + 1 : null;
  const sedangRamadhan = hariKe !== null && atur && hariKe >= 1 && hariKe <= atur.jumlah_hari;
  const menuju = hariKe !== null && hariKe < 1 ? 1 - hariKe : null;

  const perMalam = useMemo(() => {
    const arr = Array.from({ length: atur?.jumlah_hari ?? 30 }, () => 0);
    trx?.forEach((t) => { if (t.jenis === "masuk" && t.kategori === "Infaq" && t.malam_ke) arr[t.malam_ke - 1]! += t.nominal; });
    return arr;
  }, [trx, atur]);
  const malamTerisi = perMalam.filter((v) => v > 0);
  const rata = malamTerisi.length ? malamTerisi.reduce((a, b) => a + b, 0) / malamTerisi.length : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Sapaan + progres Ramadhan */}
      <Kartu className="overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="flex items-center gap-5">
          <div className="min-w-0 flex-1">
            <p className="font-arab text-lg text-gold/90">رَمَضَان كَرِيم</p>
            <h1 className="mt-1 text-[22px] font-extrabold leading-tight tracking-tight sm:text-3xl">
              {salam()}, <span className="text-gradient-gold">{namaSapaan(profil?.nama ?? "")}</span>
            </h1>
            <p className="mt-1.5 text-sm text-ink-mute">{tanggalHijriah()} · {atur?.nama_masjid ?? MASJID.nama_masjid}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Lencana warna="var(--aksen)">{profil ? LABEL_PERAN[profil.peran] : "…"}</Lencana>
              {panitia && <Lencana>{panitia.length} panitia</Lencana>}
            </div>
          </div>
          <CincinProgres nilai={sedangRamadhan ? hariKe! : 0} total={atur?.jumlah_hari ?? 30} ukuran={108}>
            {sedangRamadhan ? (
              <>
                <p className="text-[10px] uppercase tracking-widest text-ink-mute">Hari ke</p>
                <p className="text-3xl font-extrabold text-gradient-gold">{hariKe}</p>
              </>
            ) : menuju ? (
              <>
                <p className="text-3xl font-extrabold text-gradient-gold">{menuju}</p>
                <p className="text-[10px] uppercase tracking-widest text-ink-mute">hari lagi</p>
              </>
            ) : (
              <Moon className="size-7 text-gold" />
            )}
          </CincinProgres>
        </div>
      </Kartu>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-5">
        {/* Saldo utama */}
        <Kartu className="border-glow p-5 sm:p-7 lg:col-span-3" delay={0.05}>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-medium text-ink-soft"><Wallet className="size-4 text-emerald-300" /> Saldo Kas Ramadhan</p>
            <Lencana warna="var(--aksen)">Real-time</Lencana>
          </div>
          <div className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
            {ring ? <span className="text-gradient-emerald"><AngkaAnimasi nilai={saldo} format={rupiah} /></span> : <Kerangka className="h-12 w-64" />}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <MiniStat ikon={<ArrowDownLeft className="size-4" />} label="Pemasukan" nilai={ring?.pemasukan} warna="emerald" />
            <MiniStat ikon={<ArrowUpRight className="size-4" />} label="Pengeluaran" nilai={ring?.pengeluaran} warna="rose" />
          </div>
          {bisa.kelolaKeuangan(profil?.peran) && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:hidden">
              <button onClick={() => bukaForm()} className="rounded-2xl bg-emerald-400/15 py-2.5 text-xs font-bold text-emerald-200 ring-1 ring-emerald-300/25 active:scale-95">+ Infaq malam ini</button>
              <Link href="/app/keuangan" className="rounded-2xl bg-white/5 py-2.5 text-center text-xs font-bold text-ink-soft ring-1 ring-white/10 active:scale-95">Lihat buku kas</Link>
            </div>
          )}
        </Kartu>

        {/* Per pos */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-2">
          {POS.map((p, i) => {
            const d = ring?.per_pos.find((x) => x.pos === p.id) ?? { masuk: 0, keluar: 0 };
            const pakai = d.masuk ? Math.min(1, d.keluar / d.masuk) : 0;
            return (
              <Kartu key={p.id} className="p-4" interaktif delay={0.08 + i * 0.04}>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full" style={{ background: p.warna, boxShadow: `0 0 10px ${p.warna}` }} />
                  <p className="text-xs font-semibold text-ink-soft">{p.label}</p>
                </div>
                <p className="mt-2 text-lg font-extrabold tabular-nums tracking-tight">{ring ? rupiahRingkas(d.masuk - d.keluar) : "…"}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div className="h-full rounded-full" style={{ background: p.warna }}
                    initial={{ width: 0 }} animate={{ width: `${pakai * 100}%` }} transition={{ duration: 1.2, delay: 0.3 + i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
                </div>
                <p className="mt-1.5 text-[10px] text-ink-mute">Masuk {rupiahRingkas(d.masuk)} · terpakai {Math.round(pakai * 100)}%</p>
              </Kartu>
            );
          })}
        </div>
      </div>

      {lihat && (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-5">
          {/* Grafik infaq */}
          <Kartu className="p-5 sm:p-6 lg:col-span-3" delay={0.15}>
            <div className="mb-2 flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold"><TrendingUp className="size-4 text-emerald-300" /> Infaq per malam</p>
                <p className="text-xs text-ink-mute">Kotak infaq tarawih, takjil & kajian</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-ink-mute">Rata-rata</p>
                <p className="text-sm font-bold tabular-nums">{rupiahRingkas(rata)}</p>
              </div>
            </div>
            {trx ? <GrafikMalam nilai={perMalam} hariIni={sedangRamadhan ? hariKe : null} /> : <Kerangka className="h-48" />}
          </Kartu>

          {/* Transaksi terbaru */}
          <Kartu className="p-5 sm:p-6 lg:col-span-2" delay={0.2}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Transaksi terbaru</p>
              <Link href="/app/keuangan" className="flex items-center gap-0.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200">Semua <ChevronRight className="size-3.5" /></Link>
            </div>
            <div className="space-y-1">
              {!trx && Array.from({ length: 4 }, (_, i) => <Kerangka key={i} className="h-14" />)}
              {trx?.slice(0, 5).map((t, i) => (
                <motion.button key={t.id} onClick={() => bisa.kelolaKeuangan(profil?.peran) && bukaForm(t)}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.05 }}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/[0.04]">
                  <div className={cx("grid size-10 shrink-0 place-items-center rounded-xl", t.jenis === "masuk" ? "bg-emerald-400/12 text-emerald-300" : "bg-rose-400/12 text-rose-300")}>
                    {t.jenis === "masuk" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.nama || t.kategori}</p>
                    <p className="text-[11px] text-ink-mute">{tanggalPendek(t.tanggal)} · {posInfo(t.pos).label}{t.malam_ke ? ` · malam ${t.malam_ke}` : ""}</p>
                  </div>
                  <p className={cx("text-sm font-bold tabular-nums", t.jenis === "masuk" ? "text-emerald-300" : "text-rose-300")}>
                    {t.jenis === "masuk" ? "+" : "−"}{rupiahRingkas(t.nominal)}
                  </p>
                </motion.button>
              ))}
            </div>
          </Kartu>
        </div>
      )}

      {!lihat && (
        <Kartu className="p-5 text-sm text-ink-soft" delay={0.15}>
          <p className="flex items-center gap-2 font-semibold text-ink"><Sparkles className="size-4 text-gold" /> Transparansi untuk jamaah</p>
          <p className="mt-1">Anda melihat ringkasan dana yang terbuka untuk seluruh jamaah. Rincian transaksi hanya dapat diakses pengurus.</p>
        </Kartu>
      )}

      {/* Akses cepat modul */}
      <div>
        <p className="mb-3 px-1 text-sm font-semibold text-ink-soft">Modul Ramadhan</p>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {[
            { href: "/app/keuangan", label: "Keuangan", ikon: Wallet, siap: true },
            { href: "/app/panitia", label: "Panitia", ikon: Users, siap: true },
            { href: "/app/takjil", label: "Takjil", ikon: Soup, siap: true },
            { href: "/app/zakat", label: "Zakat & Fidyah", ikon: HandCoins, siap: true },
            { href: "/app/jadwal", label: "Jadwal Imam", ikon: CalendarDays, siap: true },
            { href: "/app/surat", label: "Surat & Rapat", ikon: Mail, siap: true },
            { href: "/app/inventaris", label: "Inventaris", ikon: Package, siap: true },
            { href: "/app/dokumentasi", label: "Dokumentasi", ikon: Images, siap: true },
            { href: "/app/lpj", label: "LPJ Otomatis", ikon: FileText, siap: true },
          ].map(({ href, label, ikon: Ikon, siap }, i) => (
            <Link key={label} href={href} className="snap-start">
              <Kartu className="flex w-32 flex-col items-start gap-3 p-4 sm:w-auto" interaktif delay={0.25 + i * 0.03}>
                <div className={cx("grid size-10 place-items-center rounded-xl", siap ? "bg-emerald-400/15 text-emerald-300" : "bg-white/5 text-ink-mute")}><Ikon className="size-5" /></div>
                <div>
                  <p className="text-sm font-semibold">{label}</p>
                  <p className={cx("text-[10px] font-semibold", siap ? "text-emerald-300" : "text-ink-mute")}>{siap ? "Aktif" : "Segera"}</p>
                </div>
              </Kartu>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ ikon, label, nilai, warna }: { ikon: React.ReactNode; label: string; nilai?: number; warna: "emerald" | "rose" }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
      <div className="flex items-center gap-2">
        <span className={cx("grid size-7 place-items-center rounded-lg", warna === "emerald" ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300")}>{ikon}</span>
        <span className="text-xs text-ink-mute">{label}</span>
      </div>
      <p className="mt-2 text-base font-bold tabular-nums sm:text-lg">{nilai === undefined ? "…" : <AngkaAnimasi nilai={nilai} format={rupiah} />}</p>
    </div>
  );
}

function namaSapaan(nama: string) {
  const k = nama.replace(/^(bpk\.?|ibu|h\.)\s+/i, "").split(/\s+/);
  return k[0] && k[0].length <= 2 ? k.slice(0, 2).join(" ") : k[0] ?? "";
}
