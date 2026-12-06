"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, Download, Plus, Receipt, Search, Paperclip } from "lucide-react";
import { useAuth } from "@/components/providers";
import { useFormTransaksi } from "@/components/shell";
import { JudulHalaman, Kartu, Kerangka, Kosong, Segmen, Tombol, cx } from "@/components/ui";
import { useTransaksi } from "@/lib/hooks";
import { POS, bisa, posInfo, type Pos, type Transaksi } from "@/lib/types";
import { rupiah, rupiahRingkas, tanggalPanjang } from "@/lib/format";
import { MASJID } from "@/lib/masjid";

type Filter = "semua" | "masuk" | "keluar";

export default function Keuangan() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const kelola = bisa.kelolaKeuangan(profil?.peran);
  const { data: trx } = useTransaksi(lihat);
  const bukaForm = useFormTransaksi();
  const [jenis, setJenis] = useState<Filter>("semua");
  const [pos, setPos] = useState<Pos | "semua">("semua");
  const [cari, setCari] = useState("");

  const tersaring = useMemo(() => (trx ?? []).filter((t) =>
    (jenis === "semua" || t.jenis === jenis) &&
    (pos === "semua" || t.pos === pos) &&
    (!cari || `${t.nama} ${t.kategori} ${t.keterangan}`.toLowerCase().includes(cari.toLowerCase()))), [trx, jenis, pos, cari]);

  const grup = useMemo(() => {
    const m = new Map<string, Transaksi[]>();
    tersaring.forEach((t) => m.set(t.tanggal, [...(m.get(t.tanggal) ?? []), t]));
    return [...m];
  }, [tersaring]);

  const masuk = tersaring.filter((t) => t.jenis === "masuk").reduce((a, t) => a + t.nominal, 0);
  const keluar = tersaring.filter((t) => t.jenis === "keluar").reduce((a, t) => a + t.nominal, 0);

  if (!lihat) {
    return <Kartu><Kosong ikon={<Receipt className="size-7" />} judul="Khusus pengurus" teks="Rincian buku kas hanya dapat dibuka oleh Ketua, Sekretaris, Bendahara, dan Divisi Zakat. Ringkasan saldo tetap terlihat di Beranda." /></Kartu>;
  }

  return (
    <div>
      <JudulHalaman judul="Buku Kas" sub="Infaq harian, donatur, dan pengeluaran per pos"
        aksi={
          <div className="flex gap-2">
            <Tombol varian="kaca" onClick={() => unduhCSV(tersaring)} aria-label="Unduh CSV" className="px-3"><Download className="size-4" /><span className="hidden sm:inline">CSV</span></Tombol>
            {kelola && <Tombol onClick={() => bukaForm()} className="hidden sm:inline-flex"><Plus className="size-4" /> Catat</Tombol>}
          </div>
        } />

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { l: "Masuk", v: masuk, c: "text-emerald-300" },
          { l: "Keluar", v: keluar, c: "text-rose-300" },
          { l: "Selisih", v: masuk - keluar, c: "text-gradient-gold" },
        ].map((s, i) => (
          <Kartu key={s.l} className="p-3 sm:p-5" delay={i * 0.04}>
            <p className="text-[11px] text-ink-mute sm:text-xs">{s.l}</p>
            <p className={cx("mt-1 text-sm font-extrabold tabular-nums sm:text-2xl", s.c)}>
              <span className="sm:hidden">{rupiahRingkas(s.v)}</span><span className="hidden sm:inline">{rupiah(s.v)}</span>
            </p>
          </Kartu>
        ))}
      </div>

      <div className="sticky top-[4.6rem] z-20 -mx-4 mt-4 space-y-2 bg-gradient-to-b from-surface via-surface/90 to-transparent px-4 pb-3 pt-2 lg:static lg:mx-0 lg:bg-none lg:px-0">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Segmen className="sm:w-80" nilai={jenis} ubah={setJenis} opsi={[{ id: "semua", label: "Semua" }, { id: "masuk", label: "Pemasukan" }, { id: "keluar", label: "Pengeluaran" }]} />
          <div className="glass flex flex-1 items-center gap-2 rounded-2xl px-4">
            <Search className="size-4 text-ink-mute" />
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari donatur, toko, keterangan…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
          </div>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {[{ id: "semua" as const, label: "Semua pos", warna: "" }, ...POS].map((p) => (
            <button key={p.id} onClick={() => setPos(p.id)}
              className={cx("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                pos === p.id ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute hover:text-ink")}>
              {p.warna && <span className="size-1.5 rounded-full" style={{ background: p.warna }} />}{p.label}
            </button>
          ))}
        </div>
      </div>

      {!trx ? (
        <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Kerangka key={i} className="h-16" />)}</div>
      ) : grup.length === 0 ? (
        <Kartu><Kosong ikon={<Receipt className="size-7" />} judul="Belum ada transaksi" teks="Catat infaq tarawih malam ini atau pengeluaran takjil pertama." aksi={kelola && <Tombol onClick={() => bukaForm()}><Plus className="size-4" /> Catat transaksi</Tombol>} /></Kartu>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {grup.map(([tgl, list]) => {
              const net = list.reduce((a, t) => a + (t.jenis === "masuk" ? t.nominal : -t.nominal), 0);
              return (
                <motion.section key={tgl} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <p className="text-xs font-semibold text-ink-soft">{tanggalPanjang(tgl)}{list[0]?.malam_ke ? <span className="text-gold/80"> · malam {list[0].malam_ke}</span> : null}</p>
                    <p className={cx("text-xs font-bold tabular-nums", net >= 0 ? "text-emerald-300/80" : "text-rose-300/80")}>{net >= 0 ? "+" : "−"}{rupiahRingkas(Math.abs(net))}</p>
                  </div>
                  <div className="glass divide-y divide-white/[0.05] overflow-hidden rounded-3xl">
                    {list.map((t) => (
                      <button key={t.id} disabled={!kelola} onClick={() => bukaForm(t)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition enabled:hover:bg-white/[0.04] enabled:active:bg-white/[0.06]">
                        <div className={cx("grid size-10 shrink-0 place-items-center rounded-xl", t.jenis === "masuk" ? "bg-emerald-400/12 text-emerald-300" : "bg-rose-400/12 text-rose-300")}>
                          {t.jenis === "masuk" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate text-sm font-medium">{t.nama || t.kategori}{t.bukti_url && <Paperclip className="size-3 shrink-0 text-ink-mute" />}</p>
                          <p className="truncate text-[11px] text-ink-mute">
                            <span style={{ color: posInfo(t.pos).warna }}>●</span> {posInfo(t.pos).label} · {t.kategori}{t.keterangan ? ` · ${t.keterangan}` : ""}
                          </p>
                        </div>
                        <p className={cx("shrink-0 text-sm font-bold tabular-nums", t.jenis === "masuk" ? "text-emerald-300" : "text-rose-300")}>
                          {t.jenis === "masuk" ? "+" : "−"}{rupiah(t.nominal).replace("Rp ", "")}
                        </p>
                      </button>
                    ))}
                  </div>
                </motion.section>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function unduhCSV(list: Transaksi[]) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const baris = [["Tanggal", "Malam ke", "Jenis", "Pos", "Kategori", "Nama", "Keterangan", "Nominal", "Bukti"],
    ...list.map((t) => [t.tanggal, t.malam_ke ?? "", t.jenis, posInfo(t.pos).label, t.kategori, t.nama, t.keterangan, t.nominal, t.bukti_url?.startsWith("http") ? t.bukti_url : ""])];
  const blob = new Blob(["﻿" + baris.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `buku-kas-ramadhan-${MASJID.tahun_hijriah}.csv`;
  a.click();
}
