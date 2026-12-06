"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSWRConfig } from "swr";
import { ArrowLeft, Soup, CheckCircle2, HeartHandshake } from "lucide-react";
import { Logo } from "@/components/logo";
import { Bidang, Kartu, Kerangka, Masukan, AreaTeks, Tombol, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useKalenderPublik, usePengaturan } from "@/lib/hooks";
import { data } from "@/lib/data";
import { TARGET_PORSI } from "@/lib/types";
import { hariIniISO, selisihHari, tanggalPendek } from "@/lib/format";
import { tanggalMalam } from "@/lib/wa";
import { MASJID } from "@/lib/masjid";

export default function DaftarTakjil() {
  const { data: atur } = usePengaturan();
  const { data: kal } = useKalenderPublik();
  const { mutate } = useSWRConfig();
  const [pilih, setPilih] = useState<number[]>([]);
  const [f, setF] = useState({ nama: "", no_hp: "", isi: "", porsi: 40, catatan: "" });
  const [kirim, setKirim] = useState(false);
  const [selesai, setSelesai] = useState(false);

  const toggle = (m: number) => setPilih((p) => p.includes(m) ? p.filter((x) => x !== m) : p.length >= 5 ? (toast.galat("Maksimal 5 hari"), p) : [...p, m].sort((a, b) => a - b));

  const daftar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pilih.length) return toast.galat("Pilih minimal satu hari.");
    setKirim(true);
    try {
      await data.daftarTakjilOnline({ ...f, malam: pilih, nama: f.nama.trim(), no_hp: f.no_hp.trim(), isi: f.isi.trim(), catatan: f.catatan.trim() || undefined });
      await mutate("kalender-publik");
      setSelesai(true);
    } catch (err) { toast.galat((err as Error).message); } finally { setKirim(false); }
  };

  const n = atur?.jumlah_hari ?? 30;
  const hariKe = atur ? selisihHari(hariIniISO(), atur.tanggal_mulai) + 1 : 0;

  return (
    <div className="mx-auto max-w-3xl px-5 pb-12 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-1 text-sm text-ink-mute hover:text-ink"><ArrowLeft className="size-4" /> Beranda</Link>
        <Logo className="size-9" />
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 mt-8 text-center">
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-amber-300/15 text-gold ring-1 ring-amber-300/30 shadow-[0_0_40px_-8px_rgba(245,197,107,0.7)]"><HeartHandshake className="size-8" /></div>
        <p className="font-arab text-xl text-gold">مَنْ فَطَّرَ صَائِمًا</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Jadi Donatur Takjil</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
          Siapa memberi makan orang yang berbuka, baginya pahala seperti orang yang berpuasa itu. Pilih hari Ramadhan {atur?.tahun_hijriah ?? MASJID.tahun_hijriah} H di {atur?.nama_masjid ?? MASJID.nama_masjid}.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {selesai ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Kartu className="border-glow p-8 text-center">
              <CheckCircle2 className="mx-auto size-14 text-emerald-300 drop-shadow-[0_0_16px_rgb(var(--aksen-rgb)/0.8)]" />
              <p className="mt-4 text-xl font-bold">Jazakumullahu khairan, {f.nama.split(" ")[0]}!</p>
              <p className="mt-2 text-sm text-ink-soft">Pendaftaran untuk hari ke-{pilih.join(", ")} sudah kami terima. Panitia akan menghubungi Anda lewat WhatsApp untuk konfirmasi.</p>
              <Link href="/"><Tombol varian="kaca" className="mt-6">Kembali ke beranda</Tombol></Link>
            </Kartu>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={daftar} className="space-y-5" exit={{ opacity: 0 }}>
            <Kartu className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold">1. Pilih hari (maks. 5)</p>
                <div className="flex gap-3 text-[10px] text-ink-mute">
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-300" />Tersedia</span>
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-amber-300" />Sebagian</span>
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-white/25" />Penuh</span>
                </div>
              </div>
              {!kal || !atur ? <Kerangka className="h-64" /> : (
                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6 sm:gap-2">
                  {Array.from({ length: n }, (_, i) => i + 1).map((m) => {
                    const k = kal.find((x) => x.malam_ke === m);
                    const porsi = k?.porsi ?? 0;
                    const status = porsi >= TARGET_PORSI ? "penuh" : porsi > 0 ? "sebagian" : "tersedia";
                    const dipilih = pilih.includes(m);
                    const lewat = m <= hariKe;
                    return (
                      <motion.button type="button" key={m} whileTap={{ scale: 0.92 }} onClick={() => toggle(m)} disabled={lewat}
                        className={cx("relative flex aspect-square flex-col items-center justify-center rounded-2xl border text-center transition",
                          dipilih ? "border-emerald-300/60 bg-emerald-400/25 shadow-[0_0_24px_-6px_rgb(var(--aksen-rgb)/0.9)]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]",
                          status === "penuh" && !dipilih && "opacity-45", lewat && "pointer-events-none opacity-25")}>
                        <span className="text-base font-extrabold leading-none sm:text-lg">{m}</span>
                        <span className="mt-0.5 text-[9px] text-ink-mute">{tanggalPendek(tanggalMalam(atur, m))}</span>
                        <span className={cx("absolute right-1.5 top-1.5 size-1.5 rounded-full", status === "tersedia" ? "bg-emerald-300" : status === "sebagian" ? "bg-amber-300" : "bg-white/25")} />
                      </motion.button>
                    );
                  })}
                </div>
              )}
              <p className="mt-3 text-[11px] text-ink-mute">Hari yang penuh tetap bisa dipilih; panitia akan mengatur pembagiannya.</p>
            </Kartu>

            <Kartu className="space-y-4 p-4 sm:p-5">
              <p className="text-sm font-semibold">2. Data donatur</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Bidang label="Nama (boleh Hamba Allah)"><Masukan required minLength={2} maxLength={80} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Keluarga Bpk. …" /></Bidang>
                <Bidang label="No. WhatsApp"><Masukan required inputMode="tel" maxLength={20} value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} placeholder="08…" /></Bidang>
                <Bidang label="Menu takjil"><Masukan maxLength={120} value={f.isi} onChange={(e) => setF({ ...f, isi: e.target.value })} placeholder="Nasi box, kolak, gorengan…" /></Bidang>
                <Bidang label="Perkiraan porsi"><Masukan type="number" min={1} max={1000} value={f.porsi} onChange={(e) => setF({ ...f, porsi: Number(e.target.value) })} /></Bidang>
              </div>
              <Bidang label="Catatan (opsional)"><AreaTeks maxLength={300} value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Bidang>
              <Tombol type="submit" varian="emas" className="w-full py-3.5" memuat={kirim}>
                <Soup className="size-4" /> Daftar{pilih.length ? ` untuk hari ke-${pilih.join(", ")}` : ""}
              </Tombol>
              <p className="text-center text-[11px] text-ink-mute">Nomor WhatsApp hanya dipakai panitia untuk konfirmasi dan pengingat.</p>
            </Kartu>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
