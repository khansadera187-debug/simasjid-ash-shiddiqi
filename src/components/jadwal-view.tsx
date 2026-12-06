"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useSWRConfig } from "swr";
import { BookOpen, CalendarClock, MapPin, Mic2, Plus, Share2, Trash2, UserRound } from "lucide-react";
import { AreaTeks, Bidang, Kartu, Kerangka, Kosong, Lembar, Masukan, Pilihan, Segmen, Tombol, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useAgenda, useJadwal, usePengaturan } from "@/lib/hooks";
import { data } from "@/lib/data";
import { hariIniISO, selisihHari, tambahHari, tanggalPanjang, tanggalPendek } from "@/lib/format";
import type { Agenda, Jadwal, JenisJadwal, Pengaturan } from "@/lib/types";
import { MASJID } from "@/lib/masjid";

type Tab = "tarawih" | "kajian" | "agenda";
/** Tarawih malam ke-N jatuh pada malam sebelum puasa hari ke-N. */
export const tanggalTarawih = (atur: Pengaturan, malam: number) => tambahHari(atur.tanggal_mulai, malam - 2);
const tanggalKajian = (atur: Pengaturan, hari: number) => tambahHari(atur.tanggal_mulai, hari - 1);

export function JadwalView({ kelola }: { kelola: boolean }) {
  const { data: jadwal } = useJadwal();
  const { data: agenda } = useAgenda();
  const { data: atur } = usePengaturan();
  const [tab, setTab] = useState<Tab>("tarawih");
  const [form, setForm] = useState<{ jenis: JenisJadwal; malam: number; edit?: Jadwal } | null>(null);
  const [formAgenda, setFormAgenda] = useState<{ edit?: Agenda } | null>(null);

  const peta = useMemo(() => {
    const m = new Map<string, Jadwal>();
    (jadwal ?? []).forEach((j) => m.set(`${j.jenis}-${j.malam}`, j));
    return m;
  }, [jadwal]);

  if (!jadwal || !agenda || !atur) return <div className="space-y-3">{Array.from({ length: 6 }, (_, i) => <Kerangka key={i} className="h-16" />)}</div>;
  const n = atur.jumlah_hari;
  const hariIni = hariIniISO();
  const malamIni = selisihHari(hariIni, atur.tanggal_mulai) + 2; // tarawih malam ini
  const hariKe = selisihHari(hariIni, atur.tanggal_mulai) + 1;
  const kajian = jadwal.filter((j) => j.jenis === "kajian").sort((a, b) => a.malam - b.malam);
  const agendaUrut = [...agenda].sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const bagikan = () => {
    const baris = tab === "agenda"
      ? agendaUrut.map((a) => `• ${tanggalPendek(a.tanggal)}${a.waktu ? `, ${a.waktu}` : ""}: ${a.judul}${a.tempat ? ` (${a.tempat})` : ""}`)
      : tab === "kajian"
        ? kajian.map((j) => `• ${tanggalPendek(tanggalKajian(atur, j.malam))}: ${j.penceramah ?? "-"}${j.tema ? `, "${j.tema}"` : ""}`)
        : Array.from({ length: n }, (_, i) => { const j = peta.get(`tarawih-${i + 1}`); return `${i + 1}. ${tanggalPendek(tanggalTarawih(atur, i + 1))}: Imam ${j?.imam ?? "-"}, Kultum ${j?.penceramah ?? "-"}`; });
    const judul = tab === "agenda" ? "Agenda Kegiatan" : tab === "kajian" ? "Jadwal Kajian Sore Menjelang Berbuka" : "Jadwal Imam & Kultum Tarawih";
    const teks = `*${judul}*\n${atur.nama_masjid} · Ramadhan ${atur.tahun_hijriah} H\n\n${baris.join("\n")}\n\n${location.origin}/jadwal`;
    window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, "_blank");
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segmen className="flex-1 sm:max-w-md" nilai={tab} ubah={setTab} opsi={[{ id: "tarawih", label: "Tarawih" }, { id: "kajian", label: "Kajian sore" }, { id: "agenda", label: "Agenda" }]} />
        <div className="flex gap-2">
          <Tombol varian="kaca" onClick={bagikan} className="flex-1"><Share2 className="size-4" /> Bagikan</Tombol>
          {kelola && tab !== "tarawih" && (
            <Tombol onClick={() => tab === "agenda" ? setFormAgenda({}) : setForm({ jenis: "kajian", malam: Math.min(n, Math.max(1, hariKe)) })} className="flex-1"><Plus className="size-4" /> Tambah</Tombol>
          )}
        </div>
      </div>

      <div className="mt-5">
        {tab === "tarawih" && (
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: n }, (_, i) => {
              const malam = i + 1, j = peta.get(`tarawih-${malam}`), kini = malam === malamIni, lewat = malam < malamIni;
              return (
                <motion.button key={malam} disabled={!kelola} onClick={() => setForm({ jenis: "tarawih", malam, edit: j })}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.015, 0.3) }}
                  className={cx("glass flex items-center gap-3 rounded-3xl p-3.5 text-left transition enabled:hover:-translate-y-0.5", kini && "border-glow", lewat && "opacity-55")}>
                  <div className={cx("grid size-12 shrink-0 place-items-center rounded-2xl text-center", kini ? "bg-emerald-300 text-emerald-950 shadow-[0_0_20px_rgb(var(--aksen-rgb)/0.6)]" : "bg-white/5")}>
                    <div><p className="text-[9px] font-semibold uppercase leading-none opacity-70">Malam</p><p className="text-lg font-extrabold leading-tight">{malam}</p></div>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[11px] text-ink-mute">{tanggalPendek(tanggalTarawih(atur, malam))}{kini && <span className="ml-1.5 font-semibold text-emerald-300">· Malam ini</span>}</p>
                    <p className="flex items-center gap-1.5 truncate text-sm"><UserRound className="size-3.5 shrink-0 text-gold" /><span className="text-ink-mute">Imam</span> <span className="truncate font-semibold">{j?.imam || "-"}</span></p>
                    <p className="flex items-center gap-1.5 truncate text-sm"><Mic2 className="size-3.5 shrink-0 text-emerald-300" /><span className="text-ink-mute">Kultum</span> <span className="truncate font-semibold">{j?.penceramah || "-"}</span></p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {tab === "kajian" && (kajian.length === 0
          ? <Kartu><Kosong ikon={<BookOpen className="size-7" />} judul="Belum ada kajian" teks="Tambahkan jadwal kajian sore menjelang berbuka." /></Kartu>
          : (
            <div className="space-y-2.5">
              {kajian.map((j) => {
                const kini = j.malam === hariKe, lewat = j.malam < hariKe;
                return (
                  <button key={j.id} disabled={!kelola} onClick={() => setForm({ jenis: "kajian", malam: j.malam, edit: j })}
                    className={cx("glass flex w-full items-center gap-4 rounded-3xl p-4 text-left transition enabled:hover:-translate-y-0.5", kini && "border-glow", lewat && "opacity-55")}>
                    <div className="w-14 shrink-0 text-center">
                      <p className="text-[10px] uppercase text-ink-mute">Hari</p>
                      <p className="text-2xl font-extrabold text-gradient-gold">{j.malam}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{j.tema || "Kajian sore"}</p>
                      <p className="truncate text-sm text-ink-soft">{j.penceramah || "-"}</p>
                      <p className="text-[11px] text-ink-mute">{tanggalPanjang(tanggalKajian(atur, j.malam))}{j.catatan ? ` · ${j.catatan}` : ""}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}

        {tab === "agenda" && (agendaUrut.length === 0
          ? <Kartu><Kosong ikon={<CalendarClock className="size-7" />} judul="Belum ada agenda" teks="Catat kegiatan seperti kerja bakti, khataman, dan takbir keliling." /></Kartu>
          : (
            <div className="relative space-y-3 pl-5">
              <div className="absolute bottom-3 left-[7px] top-3 w-px bg-gradient-to-b from-amber-300/50 via-white/10 to-transparent" />
              {agendaUrut.map((a) => {
                const sisa = selisihHari(a.tanggal, hariIni);
                return (
                  <div key={a.id} className="relative">
                    <span className={cx("absolute -left-5 top-5 size-3.5 rounded-full ring-4 ring-surface", sisa < 0 ? "bg-white/20" : sisa === 0 ? "bg-emerald-300 shadow-[0_0_12px_rgb(var(--aksen-rgb)/.9)]" : "bg-amber-300")} />
                    <button disabled={!kelola} onClick={() => setFormAgenda({ edit: a })} className={cx("glass w-full rounded-3xl p-4 text-left transition enabled:hover:-translate-y-0.5", sisa < 0 && "opacity-55")}>
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold">{a.judul}</p>
                        <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold", sisa < 0 ? "bg-white/5 text-ink-mute" : sisa === 0 ? "bg-emerald-400/15 text-emerald-200" : "bg-amber-300/10 text-amber-200")}>
                          {sisa < 0 ? "Selesai" : sisa === 0 ? "Hari ini" : `${sisa} hari lagi`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-soft">{tanggalPanjang(a.tanggal)}{a.waktu ? ` · ${a.waktu}` : ""}</p>
                      {a.tempat && <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-mute"><MapPin className="size-3" />{a.tempat}</p>}
                      {a.keterangan && <p className="mt-1.5 text-xs text-ink-mute">{a.keterangan}</p>}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
      </div>

      {kelola && (
        <>
          <Lembar buka={!!form} tutup={() => setForm(null)} judul={form?.jenis === "kajian" ? "Jadwal Kajian Sore" : `Tarawih Malam ${form?.malam ?? ""}`}>
            {form && <FormJadwal key={`${form.jenis}-${form.malam}-${form.edit?.id}`} {...form} n={n} atur={atur} ada={peta} tutup={() => setForm(null)} />}
          </Lembar>
          <Lembar buka={!!formAgenda} tutup={() => setFormAgenda(null)} judul={formAgenda?.edit ? "Ubah Agenda" : "Tambah Agenda"}>
            {formAgenda && <FormAgenda key={formAgenda.edit?.id ?? "baru"} edit={formAgenda.edit} tutup={() => setFormAgenda(null)} />}
          </Lembar>
        </>
      )}
    </div>
  );
}

function FormJadwal({ jenis, malam: awal, edit, n, atur, ada, tutup }: { jenis: JenisJadwal; malam: number; edit?: Jadwal; n: number; atur: Pengaturan; ada: Map<string, Jadwal>; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState({ malam: awal, imam: edit?.imam ?? "", penceramah: edit?.penceramah ?? "", tema: edit?.tema ?? "", catatan: edit?.catatan ?? (jenis === "kajian" ? "16.30 menjelang berbuka" : "") });
  const [simpan, setSimpan] = useState(false);
  const bentrok = !edit && jenis === "kajian" ? ada.get(`kajian-${f.malam}`) : undefined;
  const id = edit?.id ?? bentrok?.id;
  return (
    <div className="space-y-4">
      {jenis === "kajian" ? (
        <Bidang label="Hari ke-" petunjuk={`${tanggalPanjang(tanggalKajian(atur, f.malam))}${bentrok ? " · sudah ada kajian, akan ditimpa" : ""}`}>
          <Pilihan value={f.malam} onChange={(e) => setF({ ...f, malam: Number(e.target.value) })}>
            {Array.from({ length: n }, (_, i) => <option key={i} value={i + 1}>Hari {i + 1}</option>)}
          </Pilihan>
        </Bidang>
      ) : <p className="text-sm text-ink-soft">{tanggalPanjang(tanggalTarawih(atur, f.malam))}, ba&apos;da Isya</p>}
      {jenis === "tarawih" && <Bidang label="Imam"><Masukan autoFocus value={f.imam} onChange={(e) => setF({ ...f, imam: e.target.value })} placeholder="Ust. …" /></Bidang>}
      <Bidang label={jenis === "tarawih" ? "Penceramah kultum" : "Pemateri"}><Masukan value={f.penceramah} onChange={(e) => setF({ ...f, penceramah: e.target.value })} placeholder="Ust. …" /></Bidang>
      {jenis === "kajian" && <Bidang label="Tema"><Masukan value={f.tema} onChange={(e) => setF({ ...f, tema: e.target.value })} placeholder="Keutamaan Ramadhan" /></Bidang>}
      <Bidang label="Catatan"><AreaTeks value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          try { await data.koleksi("jadwal").hapus(edit.id); await mutate("jadwal"); toast.ok("Jadwal dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          setSimpan(true);
          try {
            const isi = { malam: f.malam, jenis, imam: f.imam.trim() || null, penceramah: f.penceramah.trim() || null, tema: f.tema.trim() || null, catatan: f.catatan.trim() || null };
            await data.koleksi<Jadwal>("jadwal").simpan(isi, id);
            await mutate("jadwal"); toast.ok("Jadwal disimpan"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}

function FormAgenda({ edit, tutup }: { edit?: Agenda; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState({ judul: edit?.judul ?? "", tanggal: edit?.tanggal ?? hariIniISO(), waktu: edit?.waktu ?? "", tempat: edit?.tempat ?? MASJID.nama_masjid, keterangan: edit?.keterangan ?? "" });
  const [simpan, setSimpan] = useState(false);
  return (
    <div className="space-y-4">
      <Bidang label="Nama kegiatan"><Masukan autoFocus={!edit} value={f.judul} onChange={(e) => setF({ ...f, judul: e.target.value })} placeholder="Khataman tadarusan" /></Bidang>
      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Tanggal"><Masukan type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></Bidang>
        <Bidang label="Waktu"><Masukan value={f.waktu} onChange={(e) => setF({ ...f, waktu: e.target.value })} placeholder="Ba'da Isya" /></Bidang>
      </div>
      <Bidang label="Tempat"><Masukan value={f.tempat} onChange={(e) => setF({ ...f, tempat: e.target.value })} /></Bidang>
      <Bidang label="Keterangan"><AreaTeks value={f.keterangan} onChange={(e) => setF({ ...f, keterangan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          try { await data.koleksi("agenda").hapus(edit.id); await mutate("agenda"); toast.ok("Agenda dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (f.judul.trim().length < 3) return toast.galat("Isi nama kegiatan.");
          setSimpan(true);
          try {
            await data.koleksi<Agenda>("agenda").simpan({ judul: f.judul.trim(), tanggal: f.tanggal, waktu: f.waktu.trim() || null, tempat: f.tempat.trim() || null, keterangan: f.keterangan.trim() || null }, edit?.id);
            await mutate("agenda"); toast.ok("Agenda disimpan"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}

