"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useSWRConfig } from "swr";
import { Plus, Soup, Users, BellRing, CalendarDays, MessageCircle, Search, CheckCheck, Globe, Package, Banknote, Trash2, Link2, Loader2, Check, Zap, Send } from "lucide-react";
import { kirimWA, useGatewayWA } from "@/lib/kirim-wa";
import { useAuth } from "@/components/providers";
import { Bidang, JudulHalaman, Kartu, Kerangka, Kosong, Lembar, Masukan, Segmen, Tombol, cx, Lencana } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { FormSumbangan } from "@/components/form-sumbangan";
import { useDonatur, usePengaturan, useSumbangan } from "@/lib/hooks";
import { data } from "@/lib/data";
import { STATUS_SUMBANGAN, TARGET_PORSI, bisa, type Donatur, type Pengaturan, type Sumbangan } from "@/lib/types";
import { hariIniISO, inisial, rupiah, rupiahRingkas, selisihHari, tanggalPendek } from "@/lib/format";
import { pesanKonfirmasi, pesanPengingat, tanggalMalam, tautanWA } from "@/lib/wa";

type Tab = "kalender" | "donatur" | "pengingat";

export default function Takjil() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const kelola = bisa.kelolaTakjil(profil?.peran);
  const { data: list } = useSumbangan(lihat);
  const { data: atur } = usePengaturan();
  const [tab, setTab] = useState<Tab>("kalender");
  const [form, setForm] = useState<{ buka: boolean; edit?: Sumbangan; malam?: number | null }>({ buka: false });
  const [hari, setHari] = useState<number | null>(null);

  const perMalam = useMemo(() => {
    const m = new Map<number, Sumbangan[]>();
    list?.forEach((s) => { if (s.malam_ke && s.jenis === "makanan" && s.status !== "batal") m.set(s.malam_ke, [...(m.get(s.malam_ke) ?? []), s]); });
    return m;
  }, [list]);

  if (!lihat) {
    return <Kartu><Kosong ikon={<Soup className="size-7" />} judul="Khusus pengurus" teks="Jamaah dapat mendaftar menjadi donatur takjil lewat halaman publik." aksi={<Link href="/takjil"><Tombol>Daftar donatur takjil</Tombol></Link>} /></Kartu>;
  }

  const jumlahHari = atur?.jumlah_hari ?? 30;
  const terisi = [...perMalam.keys()].filter((m) => m <= jumlahHari).length;
  const totalPorsi = [...perMalam.values()].flat().reduce((a, s) => a + (s.porsi ?? 0), 0);
  const menunggu = list?.filter((s) => s.status === "menunggu").length ?? 0;
  const hariKe = atur ? selisihHari(hariIniISO(), atur.tanggal_mulai) + 1 : null;
  const bukaForm = (malam?: number | null, edit?: Sumbangan) => setForm({ buka: true, malam, edit });

  return (
    <div>
      <JudulHalaman judul="Takjil & Donatur" sub="Kalender takjil 30 hari, donatur, dan pengingat"
        aksi={kelola && <Tombol aria-label="Tambah" onClick={() => bukaForm(null)}><Plus className="size-4" /> <span className="hidden sm:inline">Tambah</span></Tombol>} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { l: "Hari terisi", v: `${terisi}/${jumlahHari}`, ikon: CalendarDays, c: "text-emerald-300" },
          { l: "Total porsi", v: totalPorsi.toLocaleString("id-ID"), ikon: Soup, c: "text-gold" },
          { l: "Menunggu konfirmasi", v: String(menunggu), ikon: BellRing, c: "text-amber-200" },
          { l: "Hari kosong", v: String(jumlahHari - terisi), ikon: Plus, c: "text-rose-200" },
        ].map((s, i) => (
          <Kartu key={s.l} className="p-4" delay={i * 0.04}>
            <s.ikon className={cx("size-4", s.c)} />
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{list ? s.v : "…"}</p>
            <p className="text-[11px] text-ink-mute">{s.l}</p>
          </Kartu>
        ))}
      </div>

      <Segmen className="mt-5 sm:w-[28rem]" nilai={tab} ubah={setTab}
        opsi={[{ id: "kalender", label: "Kalender" }, { id: "donatur", label: "Donatur" }, { id: "pengingat", label: `Pengingat${menunggu ? ` (${menunggu})` : ""}` }]} />

      <div className="mt-5">
        {!list || !atur ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{Array.from({ length: 15 }, (_, i) => <Kerangka key={i} className="h-28" />)}</div>
        ) : tab === "kalender" ? (
          <Kalender atur={atur} perMalam={perMalam} hariKe={hariKe} lain={list.filter((s) => !s.malam_ke || s.jenis !== "makanan")}
            pilihHari={setHari} edit={(s) => kelola && bukaForm(s.malam_ke, s)} />
        ) : tab === "donatur" ? (
          <DaftarDonatur list={list} kelola={kelola} />
        ) : (
          <Pengingat atur={atur} list={list} hariKe={hariKe} kelola={kelola} edit={(s) => kelola && bukaForm(s.malam_ke, s)} />
        )}
      </div>

      {/* Detail satu hari */}
      <Lembar buka={hari !== null} tutup={() => setHari(null)} judul={hari ? `Hari ke-${hari} · ${atur ? tanggalPendek(tanggalMalam(atur, hari)) : ""}` : ""}>
        {hari && (
          <div className="space-y-3">
            <BarPorsi porsi={(perMalam.get(hari) ?? []).reduce((a, s) => a + (s.porsi ?? 0), 0)} />
            {(perMalam.get(hari) ?? []).map((s) => (
              <BarisSumbangan key={s.id} s={s} atur={atur!} onClick={() => { if (kelola) { setHari(null); bukaForm(hari, s); } }} />
            ))}
            {(perMalam.get(hari) ?? []).length === 0 && <p className="py-6 text-center text-sm text-ink-mute">Belum ada donatur untuk hari ini.</p>}
            {kelola && <Tombol className="w-full py-3" onClick={() => { const h = hari; setHari(null); bukaForm(h); }}><Plus className="size-4" /> Tambah donatur hari ke-{hari}</Tombol>}
          </div>
        )}
      </Lembar>

      <FormSumbangan buka={form.buka} edit={form.edit} malamAwal={form.malam} tutup={() => setForm({ buka: false })} />
    </div>
  );
}

function BarPorsi({ porsi }: { porsi: number }) {
  const f = Math.min(1, porsi / TARGET_PORSI);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs"><span className="text-ink-mute">Porsi terkumpul</span><span className="font-semibold tabular-nums">{porsi} / {TARGET_PORSI}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300" initial={{ width: 0 }} animate={{ width: `${f * 100}%` }} transition={{ duration: 0.8 }} />
      </div>
    </div>
  );
}

function Kalender({ atur, perMalam, hariKe, lain, pilihHari, edit }: {
  atur: Pengaturan; perMalam: Map<number, Sumbangan[]>; hariKe: number | null; lain: Sumbangan[];
  pilihHari: (m: number) => void; edit: (s: Sumbangan) => void;
}) {
  const n = atur.jumlah_hari;
  const bagian = [{ judul: "15 hari awal", dari: 1, sampai: 15 }, { judul: "15 hari akhir", dari: 16, sampai: n }];
  return (
    <div className="space-y-6">
      {bagian.map((b) => (
        <section key={b.judul}>
          <p className="mb-2.5 px-1 text-sm font-bold">{b.judul}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
            {Array.from({ length: b.sampai - b.dari + 1 }, (_, i) => b.dari + i).map((m, i) => {
              const isi = perMalam.get(m) ?? [];
              const porsi = isi.reduce((a, s) => a + (s.porsi ?? 0), 0);
              const f = Math.min(1, porsi / TARGET_PORSI);
              const ini = hariKe === m;
              const lewat = hariKe !== null && m < hariKe;
              const nunggu = isi.some((s) => s.status === "menunggu");
              return (
                <motion.button key={m} onClick={() => pilihHari(m)}
                  initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(0.3, i * 0.02) }}
                  whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }}
                  className={cx("relative flex min-h-28 flex-col overflow-hidden rounded-2xl p-2.5 text-left transition sm:p-3",
                    isi.length ? "glass" : "border border-dashed border-white/12 bg-white/[0.015] hover:border-emerald-300/40",
                    ini && "border-glow shadow-[0_0_30px_-8px_rgba(245,197,107,0.7)]", lewat && "opacity-60")}>
                  {isi.length > 0 && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-emerald-400/15 to-transparent" style={{ height: `${f * 100}%` }} />}
                  <div className="relative flex items-center justify-between">
                    <span className={cx("text-lg font-extrabold leading-none", ini ? "text-gradient-gold" : "")}>{m}</span>
                    {nunggu && <span className="size-2 rounded-full bg-amber-300 shadow-[0_0_8px_#f5c56b]" title="Menunggu konfirmasi" />}
                  </div>
                  <span className="relative text-[10px] text-ink-mute">{tanggalPendek(tanggalMalam(atur, m))}{ini ? " · hari ini" : ""}</span>
                  <div className="relative mt-auto space-y-0.5 pt-2">
                    {isi.length === 0 ? (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-ink-mute"><Plus className="size-3" /> Kosong</span>
                    ) : (
                      <>
                        {isi.slice(0, 2).map((s) => <p key={s.id} className="truncate text-[11px] font-medium leading-tight">{s.nama_donatur}</p>)}
                        {isi.length > 2 && <p className="text-[10px] text-ink-mute">+{isi.length - 2} lainnya</p>}
                        <p className="text-[10px] font-semibold text-emerald-300">{porsi} porsi</p>
                      </>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>
      ))}

      <section>
        <p className="mb-2.5 px-1 text-sm font-bold">Sumbangan uang & barang</p>
        {lain.length === 0 ? <p className="px-1 text-sm text-ink-mute">Belum ada.</p> : (
          <div className="glass divide-y divide-white/[0.05] overflow-hidden rounded-3xl">
            {lain.map((s) => <BarisSumbangan key={s.id} s={s} atur={atur} onClick={() => edit(s)} datar />)}
          </div>
        )}
      </section>
    </div>
  );
}

function BarisSumbangan({ s, atur, onClick, datar }: { s: Sumbangan; atur: Pengaturan; onClick: () => void; datar?: boolean }) {
  const Ikon = s.jenis === "uang" ? Banknote : s.jenis === "barang" ? Package : Soup;
  return (
    <div className={cx("flex items-center gap-3 p-3", !datar && "rounded-2xl bg-white/[0.03]")}>
      <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/12 text-emerald-300"><Ikon className="size-4" /></div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate text-sm font-semibold">{s.nama_donatur}{s.sumber === "daftar-online" && <Globe className="size-3 text-amber-300" aria-label="Daftar online" />}</p>
          <p className="truncate text-[11px] text-ink-mute">
            <span style={{ color: STATUS_SUMBANGAN[s.status].warna }}>●</span> {STATUS_SUMBANGAN[s.status].label}
            {s.jenis === "uang" ? ` · ${rupiah(s.nominal ?? 0)}` : s.isi ? ` · ${s.isi}` : ""}{s.porsi ? ` · ${s.porsi} porsi` : ""}
          </p>
        </div>
      </button>
      {s.no_hp && (
        <a href={tautanWA(s.no_hp, s.status === "menunggu" ? pesanKonfirmasi(s, atur) : pesanPengingat(s, atur))} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${s.nama_donatur}`}
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20 transition hover:bg-emerald-400/20">
          <MessageCircle className="size-4" />
        </a>
      )}
    </div>
  );
}

function DaftarDonatur({ list, kelola }: { list: Sumbangan[]; kelola: boolean }) {
  const { data: donatur } = useDonatur();
  const [cari, setCari] = useState("");
  const [edit, setEdit] = useState<Donatur | null>(null);
  const rekap = useMemo(() => {
    const m = new Map<string, { hari: number; porsi: number; uang: number }>();
    list.filter((s) => s.status !== "batal").forEach((s) => {
      if (!s.donatur_id) return;
      const r = m.get(s.donatur_id) ?? { hari: 0, porsi: 0, uang: 0 };
      if (s.malam_ke && s.jenis === "makanan") r.hari++;
      r.porsi += s.porsi ?? 0; r.uang += s.nominal ?? 0;
      m.set(s.donatur_id, r);
    });
    return m;
  }, [list]);
  const tersaring = (donatur ?? []).filter((d) => !cari || d.nama.toLowerCase().includes(cari.toLowerCase()));

  return (
    <div>
      <div className="glass mb-4 flex items-center gap-2 rounded-2xl px-4">
        <Search className="size-4 text-ink-mute" />
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari donatur…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
      </div>
      {!donatur ? <Kerangka className="h-40" /> : tersaring.length === 0 ? (
        <Kartu><Kosong ikon={<Users className="size-7" />} judul="Belum ada donatur" teks="Donatur otomatis tersimpan saat Anda menambahkan sumbangan di kalender." /></Kartu>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tersaring.map((d, i) => {
            const r = rekap.get(d.id);
            return (
              <motion.div key={d.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(0.3, i * 0.02) }}
                className="glass flex items-center gap-3 rounded-3xl p-3.5">
                <button disabled={!kelola} onClick={() => setEdit(d)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-300 to-teal-500 text-sm font-extrabold text-emerald-950">{inisial(d.nama)}</div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{d.nama}</p>
                    <p className="truncate text-[11px] text-ink-mute">
                      {r ? [r.hari && `${r.hari} hari takjil`, r.porsi && `${r.porsi} porsi`, r.uang && rupiahRingkas(r.uang)].filter(Boolean).join(" · ") || "Barang" : "Belum ada sumbangan"}
                    </p>
                  </div>
                </button>
                {d.no_hp && (
                  <a href={tautanWA(d.no_hp, `Assalamu'alaikum ${d.nama},`)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${d.nama}`}
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20 hover:bg-emerald-400/20"><MessageCircle className="size-4" /></a>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
      <Lembar buka={!!edit} tutup={() => setEdit(null)} judul="Ubah Donatur">
        {edit && <FormDonatur key={edit.id} d={edit} tutup={() => setEdit(null)} />}
      </Lembar>
    </div>
  );
}

function FormDonatur({ d, tutup }: { d: Donatur; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState({ nama: d.nama, no_hp: d.no_hp ?? "", alamat: d.alamat ?? "", catatan: d.catatan ?? "" });
  const [simpan, setSimpan] = useState(false);
  return (
    <div className="space-y-4">
      <Bidang label="Nama"><Masukan value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Bidang>
      <Bidang label="No. WhatsApp"><Masukan inputMode="tel" value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} /></Bidang>
      <Bidang label="Alamat"><Masukan value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} /></Bidang>
      <Bidang label="Catatan"><Masukan value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          if (!confirm(`Hapus donatur ${d.nama}? Riwayat sumbangannya tetap tersimpan.`)) return;
          try { await data.hapusDonatur(d.id); await Promise.all([mutate("donatur"), mutate("sumbangan")]); toast.ok("Donatur dihapus"); tutup(); }
          catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (f.nama.trim().length < 2) return toast.galat("Isi nama donatur.");
          setSimpan(true);
          try {
            await data.simpanDonatur({ nama: f.nama.trim(), no_hp: f.no_hp.trim() || null, alamat: f.alamat.trim() || null, catatan: f.catatan.trim() || null }, d.id);
            await mutate("donatur"); toast.ok("Donatur diperbarui"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}

function TombolWA({ s, jenis, gateway, label, kecil }: { s: Sumbangan; jenis: "pengingat" | "konfirmasi"; gateway: boolean; label?: string; kecil?: boolean }) {
  const { mutate } = useSWRConfig();
  const { data: atur } = usePengaturan();
  const [kirim, setKirim] = useState(false);
  if (!s.no_hp || !atur) return null;
  const pesan = jenis === "pengingat" ? pesanPengingat(s, atur) : pesanKonfirmasi(s, atur);
  const sudah = jenis === "pengingat" ? s.diingatkan_at : s.dikonfirmasi_wa_at;
  const kelas = cx("flex shrink-0 items-center gap-1.5 rounded-xl text-xs font-bold ring-1 transition",
    kecil ? "size-9 justify-center" : "px-3 py-2",
    sudah ? "bg-white/5 text-ink-mute ring-white/10" : "bg-emerald-400/15 text-emerald-200 ring-emerald-300/25 hover:bg-emerald-400/25");
  const isi = <>{kirim ? <Loader2 className="size-3.5 animate-spin" /> : sudah ? <Check className="size-3.5" /> : <MessageCircle className="size-3.5" />}{!kecil && (sudah ? "Terkirim" : label)}</>;
  if (!gateway) return <a href={tautanWA(s.no_hp, pesan)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${s.nama_donatur}`} className={kelas}>{isi}</a>;
  return (
    <button disabled={kirim} aria-label={`Kirim WhatsApp ke ${s.nama_donatur}`} className={kelas} onClick={async () => {
      if (sudah && !confirm("Pesan ini sudah pernah terkirim. Kirim lagi?")) return;
      setKirim(true);
      try { await kirimWA([{ target: s.no_hp!, message: pesan, sumbangan_id: s.id, jenis }]); await mutate("sumbangan"); toast.ok(`WhatsApp terkirim ke ${s.nama_donatur}`); }
      catch (e) { toast.galat((e as Error).message); } finally { setKirim(false); }
    }}>{isi}</button>
  );
}

function Pengingat({ atur, list, hariKe, kelola, edit }: { atur: Pengaturan; list: Sumbangan[]; hariKe: number | null; kelola: boolean; edit: (s: Sumbangan) => void }) {
  const { mutate } = useSWRConfig();
  const { aktif: gateway, otomatis } = useGatewayWA();
  const besokDefault = hariKe === null ? 1 : Math.min(atur.jumlah_hari, Math.max(1, hariKe + 1));
  const [malam, setMalam] = useState(besokDefault);
  const besok = list.filter((s) => s.malam_ke === malam && s.status !== "batal");
  const menunggu = list.filter((s) => s.status === "menunggu");
  const [salin, setSalin] = useState(false);
  const [kirimSemua, setKirimSemua] = useState(false);
  const belum = besok.filter((s) => s.no_hp && !s.diingatkan_at);

  const konfirmasi = async (s: Sumbangan) => {
    try {
      await data.simpanSumbangan({ nama_donatur: s.nama_donatur, no_hp: s.no_hp, malam_ke: s.malam_ke, jenis: s.jenis, isi: s.isi, porsi: s.porsi,
        nominal: s.nominal, catatan: s.catatan, status: "terkonfirmasi" }, s.id);
      await Promise.all([mutate("sumbangan"), mutate("donatur")]);
      toast.ok(`${s.nama_donatur} terkonfirmasi`);
    } catch (e) { toast.galat((e as Error).message); }
  };

  return (
    <div className="space-y-5">
      <div className={cx("flex items-start gap-3 rounded-3xl p-4 text-sm ring-1", gateway ? "bg-emerald-400/10 ring-emerald-300/25" : "bg-white/[0.03] ring-white/10")}>
        <div className={cx("grid size-10 shrink-0 place-items-center rounded-2xl", gateway ? "bg-emerald-400/20 text-emerald-200 shadow-[0_0_20px_-4px_rgb(var(--aksen-rgb)/0.8)]" : "bg-white/5 text-ink-mute")}>
          {gateway ? <Zap className="size-5" /> : <MessageCircle className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{gateway ? "WhatsApp otomatis aktif" : "Mode manual"}</p>
          <p className="text-xs text-ink-mute">
            {gateway
              ? otomatis ? "Pesan terkirim langsung dari nomor masjid. Pengingat H-1 juga dikirim otomatis setiap pagi sekitar pukul 08.00 WIB." : "Pesan terkirim langsung dari nomor masjid. Atur CRON_SECRET agar pengingat H-1 terkirim otomatis setiap pagi."
              : data.mode === "demo" ? "Mode demo: tombol membuka WhatsApp di HP Anda dengan pesan siap kirim." : "Tombol membuka WhatsApp di HP Anda. Hubungkan Fonnte (gratis) agar pesan terkirim otomatis, lihat README."}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Kartu className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-2 font-semibold"><BellRing className="size-4 text-gold" /> Pengingat H-1</p>
              <p className="text-xs text-ink-mute">Donatur yang bertugas pada hari terpilih</p>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setMalam(Math.max(1, malam - 1))} aria-label="Hari sebelumnya" className="grid size-8 place-items-center rounded-lg bg-white/5 text-ink-soft">‹</button>
              <span className="whitespace-nowrap"><Lencana warna="#f5c56b">Hari ke-{malam}</Lencana></span>
              <button onClick={() => setMalam(Math.min(atur.jumlah_hari, malam + 1))} aria-label="Hari berikutnya" className="grid size-8 place-items-center rounded-lg bg-white/5 text-ink-soft">›</button>
            </div>
          </div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs text-ink-soft">{tanggalPendek(tanggalMalam(atur, malam))} · {besok.length} donatur</p>
            {gateway && kelola && belum.length > 0 && (
              <Tombol className="!px-3 !py-2 text-xs" memuat={kirimSemua} onClick={async () => {
                setKirimSemua(true);
                try {
                  const n = await kirimWA(belum.map((s) => ({ target: s.no_hp!, message: pesanPengingat(s, atur), sumbangan_id: s.id, jenis: "pengingat" as const })));
                  await mutate("sumbangan"); toast.ok(`${n} pengingat terkirim`);
                } catch (e) { toast.galat((e as Error).message); } finally { setKirimSemua(false); }
              }}><Send className="size-3.5" /> Kirim semua ({belum.length})</Tombol>
            )}
          </div>
          <div className="space-y-2">
            {besok.length === 0 && <p className="py-6 text-center text-sm text-ink-mute">Tidak ada donatur pada hari ini.</p>}
            {besok.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] p-3">
                <button onClick={() => edit(s)} className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-semibold">{s.nama_donatur}</p>
                  <p className="truncate text-[11px] text-ink-mute">{s.isi ?? "Takjil"}{s.porsi ? ` · ${s.porsi} porsi` : ""}{!s.no_hp ? " · belum ada nomor" : ""}</p>
                </button>
                {kelola && <TombolWA s={s} jenis="pengingat" gateway={gateway} label="Ingatkan" />}
              </div>
            ))}
          </div>
        </Kartu>

        <Kartu className="p-5">
          <p className="flex items-center gap-2 font-semibold"><CheckCheck className="size-4 text-emerald-300" /> Menunggu konfirmasi</p>
          <p className="mb-3 text-xs text-ink-mute">Termasuk jamaah yang mendaftar lewat halaman publik</p>
          <div className="space-y-2">
            {menunggu.length === 0 && <p className="py-6 text-center text-sm text-ink-mute">Semua sudah dikonfirmasi.</p>}
            {menunggu.map((s) => (
              <div key={s.id} className="flex items-center gap-2 rounded-2xl bg-white/[0.03] p-3">
                <button onClick={() => edit(s)} className="min-w-0 flex-1 text-left">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold">{s.nama_donatur}{s.sumber === "daftar-online" && <Globe className="size-3 text-amber-300" />}</p>
                  <p className="truncate text-[11px] text-ink-mute">Hari ke-{s.malam_ke ?? "–"}{s.isi ? ` · ${s.isi}` : ""}{s.porsi ? ` · ${s.porsi} porsi` : ""}</p>
                </button>
                {kelola && <TombolWA s={s} jenis="konfirmasi" gateway={gateway} kecil />}
                {kelola && <Tombol varian="kaca" className="!px-3 !py-2 text-xs" onClick={() => konfirmasi(s)}>Konfirmasi</Tombol>}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-amber-300/10 p-3 text-xs text-amber-100 ring-1 ring-amber-300/20">
            <Globe className="size-4 shrink-0" />
            <span className="flex-1">Bagikan tautan pendaftaran donatur ke grup WhatsApp jamaah.</span>
            <button onClick={async () => { await navigator.clipboard.writeText(`${location.origin}/takjil`); setSalin(true); toast.ok("Tautan disalin"); setTimeout(() => setSalin(false), 2000); }}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-300/20 px-2.5 py-1.5 font-bold"><Link2 className="size-3.5" />{salin ? "Disalin" : "Salin"}</button>
          </div>
        </Kartu>
      </div>
    </div>
  );
}
