"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useSWRConfig } from "swr";
import { HandCoins, Plus, Search, Wheat, Banknote, Users, Printer, Trash2, Check, Minus, MessageCircle, Scale, Ticket, Sparkles, ScanLine } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Bidang, JudulHalaman, Kartu, Kerangka, Kosong, Lembar, Masukan, MasukanRupiah, AreaTeks, Segmen, Tombol, cx, Lencana } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useMustahik, usePengaturan, useZakatMasuk, useZakatSalur } from "@/lib/hooks";
import { data } from "@/lib/data";
import { JENIS_ZAKAT, LABEL_ASNAF, bisa, jenisZakatInfo, type Asnaf, type JenisZakat, type Mustahik, type Pengaturan, type ZakatMasuk, type ZakatSalur } from "@/lib/types";
import { hariIniISO, rupiah, rupiahRingkas, tanggalPendek } from "@/lib/format";
import { bagiRata, hitungStok, kg } from "@/lib/zakat";
import { tautanWA } from "@/lib/wa";
import { kodeKupon } from "@/lib/kupon";
import { PindaiKupon, type HasilKlaim } from "@/components/pindai-kupon";

type Tab = "penerimaan" | "mustahik" | "penyaluran" | "laporan";
const segarkanSemua = (mutate: (k: string) => Promise<unknown>) => Promise.all(["zakat_masuk", "mustahik", "zakat_salur"].map((k) => mutate(k)));

export default function Zakat() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const kelola = bisa.kelolaZakat(profil?.peran);
  const { data: masuk } = useZakatMasuk(lihat);
  const { data: mustahik } = useMustahik(lihat);
  const { data: salur } = useZakatSalur(lihat);
  const { data: atur } = usePengaturan();
  const [tab, setTab] = useState<Tab>("penerimaan");
  const [formMasuk, setFormMasuk] = useState<{ buka: boolean; edit?: ZakatMasuk }>({ buka: false });
  const [formMustahik, setFormMustahik] = useState<{ buka: boolean; edit?: Mustahik }>({ buka: false });

  const stok = useMemo(() => hitungStok(masuk ?? [], salur ?? []), [masuk, salur]);
  const jiwa = (masuk ?? []).filter((m) => m.jenis === "fitrah").reduce((a, m) => a + (m.jumlah_jiwa ?? 0), 0);

  if (!lihat) return <Kartu><Kosong ikon={<HandCoins className="size-7" />} judul="Khusus pengurus" teks="Data zakat hanya dapat dibuka oleh pengurus." /></Kartu>;
  const siap = masuk && mustahik && salur && atur;

  return (
    <div>
      <JudulHalaman judul="Zakat & Fidyah" sub="Penerimaan, mustahik, dan penyaluran"
        aksi={kelola && (
          <Tombol aria-label="Tambah" onClick={() => tab === "mustahik" ? setFormMustahik({ buka: true }) : setFormMasuk({ buka: true })}>
            <Plus className="size-4" /> <span className="hidden sm:inline">{tab === "mustahik" ? "Mustahik" : "Penerimaan"}</span>
          </Tombol>
        )} />

      {/* Ringkasan ala LPJ */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <Kartu className="border-glow col-span-3 p-5 sm:col-span-2" delay={0}>
          <div className="flex items-start justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold"><Wheat className="size-4 text-gold" /> Zakat Fitrah</p>
            <Lencana warna="#10b981">{jiwa} jiwa · {masuk?.filter((m) => m.jenis === "fitrah").length ?? 0} muzakki</Lencana>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] text-ink-mute">Beras</p>
              <p className="text-3xl font-extrabold tracking-tight text-gradient-gold">{siap ? kg(stok.fitrah.masukBeras) : "…"}</p>
              <p className="text-[11px] text-ink-mute">Tersalur {kg(stok.fitrah.diambilBeras)}</p>
            </div>
            <div>
              <p className="text-[11px] text-ink-mute">Uang</p>
              <p className="text-3xl font-extrabold tracking-tight text-gradient-emerald">{siap ? rupiahRingkas(stok.fitrah.masukUang) : "…"}</p>
              <p className="text-[11px] text-ink-mute">Tersalur {rupiahRingkas(stok.fitrah.diambilUang)}</p>
            </div>
          </div>
          {siap && stok.fitrah.masukBeras > 0 && (
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400"
                initial={{ width: 0 }} animate={{ width: `${Math.min(100, (stok.fitrah.diambilBeras / stok.fitrah.masukBeras) * 100)}%` }} transition={{ duration: 1 }} />
            </div>
          )}
        </Kartu>
        {(["mal", "fidyah", "sedekah"] as JenisZakat[]).map((j, i) => (
          <Kartu key={j} className={cx("p-3 sm:p-4", j === "sedekah" && "sm:col-span-2 lg:col-span-1")} delay={0.05 + i * 0.04}>
            <p className="flex items-center gap-1.5 truncate text-[11px] font-semibold text-ink-soft sm:gap-2 sm:text-xs">
              <span className="size-2 shrink-0 rounded-full" style={{ background: jenisZakatInfo(j).warna, boxShadow: `0 0 8px ${jenisZakatInfo(j).warna}` }} />{jenisZakatInfo(j).label}
            </p>
            <p className="mt-2 text-base font-extrabold tabular-nums sm:text-xl">{siap ? <><span className="sm:hidden">{rupiahRingkas(stok[j].masukUang)}</span><span className="hidden sm:inline">{rupiah(stok[j].masukUang)}</span></> : "…"}</p>
            <p className="truncate text-[10px] text-ink-mute sm:text-[11px]">Tersalur {rupiahRingkas(stok[j].diambilUang)}</p>
          </Kartu>
        ))}
      </div>

      <Segmen className="mt-5 sm:w-[34rem]" nilai={tab} ubah={setTab}
        opsi={[{ id: "penerimaan", label: "Penerimaan" }, { id: "mustahik", label: `Mustahik${mustahik ? ` (${mustahik.length})` : ""}` }, { id: "penyaluran", label: "Salur" }, { id: "laporan", label: "Laporan" }]} />

      <div className="mt-5">
        {!siap ? <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Kerangka key={i} className="h-16" />)}</div>
          : tab === "penerimaan" ? <DaftarPenerimaan list={masuk} atur={atur} kelola={kelola} edit={(z) => setFormMasuk({ buka: true, edit: z })} tambah={() => setFormMasuk({ buka: true })} />
          : tab === "mustahik" ? <DaftarMustahik list={mustahik} salur={salur} kelola={kelola} edit={(m) => setFormMustahik({ buka: true, edit: m })} tambah={() => setFormMustahik({ buka: true })} />
          : tab === "penyaluran" ? <Penyaluran mustahik={mustahik} salur={salur} stok={stok} kelola={kelola} />
          : <Laporan masuk={masuk} mustahik={mustahik} salur={salur} stok={stok} />}
      </div>

      <Lembar buka={formMasuk.buka} tutup={() => setFormMasuk({ buka: false })} judul={formMasuk.edit ? "Ubah Penerimaan" : "Catat Penerimaan"}>
        {atur && <FormMasuk key={formMasuk.edit?.id ?? "baru"} edit={formMasuk.edit} atur={atur} tutup={() => setFormMasuk({ buka: false })} />}
      </Lembar>
      <Lembar buka={formMustahik.buka} tutup={() => setFormMustahik({ buka: false })} judul={formMustahik.edit ? "Ubah Mustahik" : "Tambah Mustahik"}>
        <FormMustahik key={formMustahik.edit?.id ?? "baru"} edit={formMustahik.edit} tutup={() => setFormMustahik({ buka: false })} />
      </Lembar>
    </div>
  );
}

/* ---------------- Penerimaan ---------------- */
function DaftarPenerimaan({ list, atur, kelola, edit, tambah }: { list: ZakatMasuk[]; atur: Pengaturan; kelola: boolean; edit: (z: ZakatMasuk) => void; tambah: () => void }) {
  const [jenis, setJenis] = useState<JenisZakat | "semua">("semua");
  const [cari, setCari] = useState("");
  const tersaring = list.filter((z) => (jenis === "semua" || z.jenis === jenis) && (!cari || z.nama.toLowerCase().includes(cari.toLowerCase())));
  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="glass flex flex-1 items-center gap-2 rounded-2xl px-4">
          <Search className="size-4 text-ink-mute" />
          <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari muzakki…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
        </div>
      </div>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {[{ id: "semua" as const, label: "Semua", warna: "" }, ...JENIS_ZAKAT].map((j) => (
          <button key={j.id} onClick={() => setJenis(j.id)}
            className={cx("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              jenis === j.id ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute hover:text-ink")}>
            {j.warna && <span className="size-1.5 rounded-full" style={{ background: j.warna }} />}{j.label}
          </button>
        ))}
      </div>
      {tersaring.length === 0 ? (
        <Kartu><Kosong ikon={<HandCoins className="size-7" />} judul="Belum ada penerimaan" teks="Catat zakat fitrah, zakat mal, fidyah, atau sedekah yang diterima." aksi={kelola && <Tombol onClick={tambah}><Plus className="size-4" /> Catat penerimaan</Tombol>} /></Kartu>
      ) : (
        <div className="glass divide-y divide-white/[0.05] overflow-hidden rounded-3xl">
          {tersaring.map((z) => (
            <div key={z.id} className="flex items-center gap-3 px-4 py-3">
              <button disabled={!kelola} onClick={() => edit(z)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: `${jenisZakatInfo(z.jenis).warna}22`, color: jenisZakatInfo(z.jenis).warna }}>
                  {z.beras_kg > 0 ? <Wheat className="size-4" /> : <Banknote className="size-4" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{z.nama}</p>
                  <p className="truncate text-[11px] text-ink-mute">
                    {jenisZakatInfo(z.jenis).label} · {tanggalPendek(z.tanggal)}{z.jumlah_jiwa ? ` · ${z.jumlah_jiwa} jiwa` : ""}{z.hari_fidyah ? ` · ${z.hari_fidyah} hari` : ""}
                  </p>
                </div>
              </button>
              <p className="shrink-0 text-right text-sm font-bold tabular-nums">
                {z.beras_kg > 0 && <span className="block text-gold">{kg(z.beras_kg)}</span>}
                {z.nominal > 0 && <span className="block text-emerald-300">{rupiahRingkas(z.nominal)}</span>}
              </p>
              {z.no_hp && (
                <a href={tautanWA(z.no_hp, buktiTerima(z, atur))} target="_blank" rel="noreferrer" aria-label="Kirim bukti terima via WhatsApp"
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20 hover:bg-emerald-400/20"><MessageCircle className="size-4" /></a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const buktiTerima = (z: ZakatMasuk, atur: Pengaturan) =>
  `Assalamu'alaikum ${z.nama},\n\nKami telah menerima ${jenisZakatInfo(z.jenis).label}${z.jumlah_jiwa ? ` untuk ${z.jumlah_jiwa} jiwa` : ""}` +
  `${z.beras_kg > 0 ? ` berupa beras ${kg(z.beras_kg)}` : ""}${z.nominal > 0 ? `${z.beras_kg > 0 ? " dan" : " sebesar"} ${rupiah(z.nominal)}` : ""} pada ${tanggalPendek(z.tanggal)}.\n\n` +
  `آجَرَكَ اللهُ فِيْمَا أَعْطَيْتَ، وَبَارَكَ لَكَ فِيْمَا أَبْقَيْتَ، وَجَعَلَهُ لَكَ طَهُوْرًا\nSemoga Allah memberi pahala atas apa yang diberikan, memberkahi harta yang tersisa, dan menjadikannya penyuci.\n\nPanitia Zakat ${atur.nama_masjid} ${atur.tahun_hijriah} H`;

function FormMasuk({ edit, atur, tutup }: { edit?: ZakatMasuk; atur: Pengaturan; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState(() => edit
    ? { ...edit, bentuk: edit.beras_kg > 0 ? "beras" as const : "uang" as const }
    : { tanggal: hariIniISO(), jenis: "fitrah" as JenisZakat, nama: "", no_hp: "", alamat: "", jumlah_jiwa: 1, hari_fidyah: 1, beras_kg: atur.zakat_beras_kg, nominal: 0, catatan: "", bentuk: "beras" as "beras" | "uang" });
  const [simpan, setSimpan] = useState(false);

  const setJiwa = (n: number) => setF((x) => ({ ...x, jumlah_jiwa: n, beras_kg: x.bentuk === "beras" ? +(n * atur.zakat_beras_kg).toFixed(2) : 0, nominal: x.bentuk === "uang" ? n * atur.zakat_uang : 0 }));
  const setBentuk = (b: "beras" | "uang") => setF((x) => ({ ...x, bentuk: b, beras_kg: b === "beras" ? +((x.jumlah_jiwa ?? 1) * atur.zakat_beras_kg).toFixed(2) : 0, nominal: b === "uang" ? (x.jumlah_jiwa ?? 1) * atur.zakat_uang : 0 }));
  const setHari = (n: number) => setF((x) => ({ ...x, hari_fidyah: n, nominal: n * atur.fidyah_per_hari }));
  const setJenis = (j: JenisZakat) => setF((x) => ({ ...x, jenis: j,
    ...(j === "fitrah" ? { bentuk: "beras" as const, beras_kg: +((x.jumlah_jiwa || 1) * atur.zakat_beras_kg).toFixed(2), nominal: 0 }
      : j === "fidyah" ? { bentuk: "uang" as const, beras_kg: 0, nominal: (x.hari_fidyah || 1) * atur.fidyah_per_hari }
      : { bentuk: "uang" as const, beras_kg: 0, nominal: 0 }) }));

  const kirim = async () => {
    if (f.nama.trim().length < 2) return toast.galat("Isi nama muzakki.");
    if (!(f.beras_kg > 0) && !(f.nominal > 0)) return toast.galat("Isi jumlah beras atau uang.");
    setSimpan(true);
    try {
      await data.koleksi<ZakatMasuk>("zakat_masuk").simpan({
        tanggal: f.tanggal, jenis: f.jenis, nama: f.nama.trim(), no_hp: f.no_hp?.trim() || null, alamat: f.alamat?.trim() || null,
        jumlah_jiwa: f.jenis === "fitrah" ? f.jumlah_jiwa : null, hari_fidyah: f.jenis === "fidyah" ? f.hari_fidyah : null,
        beras_kg: f.bentuk === "beras" ? f.beras_kg : 0, nominal: f.bentuk === "uang" ? f.nominal : 0, catatan: f.catatan?.trim() || null,
      }, edit?.id);
      await mutate("zakat_masuk");
      toast.ok(`${jenisZakatInfo(f.jenis).label} dari ${f.nama} tercatat`);
      tutup();
    } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
  };

  return (
    <div className="space-y-4">
      <Bidang grup label="Jenis"><Segmen nilai={f.jenis} ubah={setJenis} opsi={JENIS_ZAKAT.map((j) => ({ id: j.id, label: j.label.replace("Zakat ", "") }))} /></Bidang>
      <div className="grid grid-cols-[1fr_9rem] gap-3">
        <Bidang label={f.jenis === "fitrah" ? "Nama kepala keluarga" : "Nama"}><Masukan autoFocus={!edit} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Kel. Bpk. Ahmad" /></Bidang>
        <Bidang label="No. WhatsApp"><Masukan inputMode="tel" value={f.no_hp ?? ""} onChange={(e) => setF({ ...f, no_hp: e.target.value })} placeholder="08…" /></Bidang>
      </div>

      {f.jenis === "fitrah" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Bidang grup label="Jumlah jiwa"><Stepper nilai={f.jumlah_jiwa ?? 1} ubah={setJiwa} /></Bidang>
            <Bidang grup label="Dibayar dengan"><Segmen nilai={f.bentuk} ubah={setBentuk} opsi={[{ id: "beras", label: "Beras" }, { id: "uang", label: "Uang" }]} /></Bidang>
          </div>
          {f.bentuk === "beras" ? (
            <Bidang label="Berat beras (kg)" petunjuk={`${atur.zakat_beras_kg} kg per jiwa`}>
              <Masukan type="number" step="0.1" min={0} value={f.beras_kg} onChange={(e) => setF({ ...f, beras_kg: Number(e.target.value) })} className="text-2xl font-bold" />
            </Bidang>
          ) : (
            <Bidang label="Nominal" petunjuk={`${rupiah(atur.zakat_uang)} per jiwa`}><MasukanRupiah nilai={f.nominal} ubah={(n) => setF({ ...f, nominal: n })} /></Bidang>
          )}
        </>
      )}
      {f.jenis === "fidyah" && (
        <div className="grid grid-cols-2 gap-3">
          <Bidang grup label="Jumlah hari"><Stepper nilai={f.hari_fidyah ?? 1} ubah={setHari} /></Bidang>
          <Bidang label="Nominal" petunjuk={`${rupiah(atur.fidyah_per_hari)} per hari`}><MasukanRupiah nilai={f.nominal} ubah={(n) => setF({ ...f, nominal: n })} /></Bidang>
        </div>
      )}
      {(f.jenis === "mal" || f.jenis === "sedekah") && <Bidang label="Nominal"><MasukanRupiah nilai={f.nominal} ubah={(n) => setF({ ...f, nominal: n })} /></Bidang>}

      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Tanggal"><Masukan type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></Bidang>
        <Bidang label="Alamat / RT"><Masukan value={f.alamat ?? ""} onChange={(e) => setF({ ...f, alamat: e.target.value })} /></Bidang>
      </div>
      <Bidang label="Catatan"><AreaTeks value={f.catatan ?? ""} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          if (!confirm(`Hapus penerimaan dari ${edit.nama}?`)) return;
          try { await data.koleksi("zakat_masuk").hapus(edit.id); await mutate("zakat_masuk"); toast.ok("Dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={kirim}>Simpan</Tombol>
      </div>
    </div>
  );
}

function Stepper({ nilai, ubah }: { nilai: number; ubah: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5">
      <button type="button" aria-label="Kurangi" onClick={() => ubah(Math.max(1, nilai - 1))} className="grid size-9 place-items-center rounded-xl bg-white/5 active:scale-90"><Minus className="size-4" /></button>
      <input inputMode="numeric" value={nilai} onChange={(e) => ubah(Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1))} className="w-full bg-transparent text-center text-lg font-bold outline-none" />
      <button type="button" aria-label="Tambah" onClick={() => ubah(nilai + 1)} className="grid size-9 place-items-center rounded-xl bg-emerald-400/20 text-emerald-200 active:scale-90"><Plus className="size-4" /></button>
    </div>
  );
}

/* ---------------- Mustahik ---------------- */
const ASNAF_URUT = Object.keys(LABEL_ASNAF) as Asnaf[];

function DaftarMustahik({ list, salur, kelola, edit, tambah }: { list: Mustahik[]; salur: ZakatSalur[]; kelola: boolean; edit: (m: Mustahik) => void; tambah: () => void }) {
  const [cari, setCari] = useState("");
  const grup = ASNAF_URUT.map((a) => [a, list.filter((m) => m.asnaf === a && (!cari || `${m.nama} ${m.kode} ${m.alamat}`.toLowerCase().includes(cari.toLowerCase())))] as const).filter(([, l]) => l.length);
  const total = list.reduce((a, m) => a + m.jumlah_jiwa, 0);
  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="glass flex flex-1 items-center gap-2 rounded-2xl px-4">
          <Search className="size-4 text-ink-mute" />
          <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama, kode kupon, alamat…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
        </div>
        <Link href="/cetak/kupon" target="_blank"><Tombol varian="emas" className="w-full py-3"><Printer className="size-4" /> Cetak kupon</Tombol></Link>
      </div>
      <p className="mb-3 px-1 text-xs text-ink-mute">{list.length} keluarga · {total} jiwa</p>
      {grup.length === 0 ? (
        <Kartu><Kosong ikon={<Users className="size-7" />} judul="Belum ada mustahik" teks="Tambahkan daftar penerima zakat. Setiap mustahik otomatis mendapat kode kupon." aksi={kelola && <Tombol onClick={tambah}><Plus className="size-4" /> Tambah mustahik</Tombol>} /></Kartu>
      ) : (
        <div className="space-y-5">
          {grup.map(([asnaf, anggota]) => (
            <section key={asnaf}>
              <div className="mb-2 flex items-center gap-2 px-1">
                <p className="text-sm font-bold">{LABEL_ASNAF[asnaf]}</p>
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-ink-mute">{anggota.length}</span>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {anggota.map((m) => {
                  const al = salur.filter((s) => s.mustahik_id === m.id);
                  const diambil = al.length > 0 && al.every((s) => s.diambil_at);
                  return (
                    <button key={m.id} disabled={!kelola} onClick={() => edit(m)} className="glass flex items-center gap-3 rounded-3xl p-3.5 text-left transition enabled:hover:-translate-y-0.5">
                      <div className="grid h-12 w-14 shrink-0 place-items-center rounded-2xl bg-amber-300/10 font-mono text-[11px] font-bold text-gold ring-1 ring-amber-300/25">{m.kode}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{m.nama}</p>
                        <p className="truncate text-[11px] text-ink-mute">{m.jumlah_jiwa} jiwa{m.alamat ? ` · ${m.alamat}` : ""}</p>
                      </div>
                      {al.length > 0 && (
                        <span className={cx("shrink-0 rounded-full px-2 py-1 text-[10px] font-bold", diambil ? "bg-sky-400/15 text-sky-200" : "bg-emerald-400/15 text-emerald-200")}>{diambil ? "Diambil" : "Dialokasi"}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function FormMustahik({ edit, tutup }: { edit?: Mustahik; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState(() => ({ nama: edit?.nama ?? "", alamat: edit?.alamat ?? "", asnaf: edit?.asnaf ?? ("miskin" as Asnaf), jumlah_jiwa: edit?.jumlah_jiwa ?? 1, no_hp: edit?.no_hp ?? "", catatan: edit?.catatan ?? "" }));
  const [simpan, setSimpan] = useState(false);
  return (
    <div className="space-y-4">
      {edit && <p className="text-xs text-ink-mute">Kode kupon: <span className="font-mono font-bold text-gold">{edit.kode}</span></p>}
      <Bidang label="Nama"><Masukan autoFocus={!edit} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Mbah Karto" /></Bidang>
      <div className="grid grid-cols-2 gap-3">
        <Bidang grup label="Jumlah jiwa"><Stepper nilai={f.jumlah_jiwa} ubah={(n) => setF({ ...f, jumlah_jiwa: n })} /></Bidang>
        <Bidang label="Alamat / RT"><Masukan value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} placeholder="RT 03" /></Bidang>
      </div>
      <Bidang grup label="Asnaf">
        <div className="flex flex-wrap gap-2">
          {ASNAF_URUT.map((a) => (
            <button key={a} type="button" onClick={() => setF({ ...f, asnaf: a })}
              className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold transition", f.asnaf === a ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute hover:text-ink")}>{LABEL_ASNAF[a]}</button>
          ))}
        </div>
      </Bidang>
      <Bidang label="No. HP (opsional)"><Masukan inputMode="tel" value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} /></Bidang>
      <Bidang label="Catatan"><AreaTeks value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          if (!confirm(`Hapus ${edit.nama} beserta alokasinya?`)) return;
          try { await data.koleksi("mustahik").hapus(edit.id); await segarkanSemua(mutate); toast.ok("Mustahik dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (f.nama.trim().length < 2) return toast.galat("Isi nama mustahik.");
          setSimpan(true);
          try {
            await data.koleksi<Mustahik>("mustahik").simpan({ nama: f.nama.trim(), alamat: f.alamat.trim() || null, asnaf: f.asnaf, jumlah_jiwa: f.jumlah_jiwa, no_hp: f.no_hp.trim() || null, catatan: f.catatan.trim() || null }, edit?.id);
            await mutate("mustahik"); toast.ok(edit ? "Mustahik diperbarui" : "Mustahik ditambahkan"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}

/* ---------------- Penyaluran ---------------- */
function Penyaluran({ mustahik, salur, stok, kelola }: { mustahik: Mustahik[]; salur: ZakatSalur[]; stok: ReturnType<typeof hitungStok>; kelola: boolean }) {
  const { mutate } = useSWRConfig();
  const [bagi, setBagi] = useState(false);
  const [kode, setKode] = useState("");
  const [pindai, setPindai] = useState(false);
  const [cari, setCari] = useState("");
  const perMustahik = useMemo(() => {
    const m = new Map<string, ZakatSalur[]>();
    salur.forEach((s) => m.set(s.mustahik_id, [...(m.get(s.mustahik_id) ?? []), s]));
    return m;
  }, [salur]);

  const tandai = async (ids: string[], diambil: boolean, nama?: string) => {
    try {
      await data.koleksi<ZakatSalur>("zakat_salur").ubahBanyak(ids, { diambil_at: diambil ? new Date().toISOString() : null });
      await mutate("zakat_salur");
      toast.ok(diambil ? `${nama ?? "Zakat"} sudah diambil` : "Status dibatalkan");
    } catch (e) { toast.galat((e as Error).message); }
  };

  const klaim = async (teks: string): Promise<HasilKlaim> => {
    const k = kodeKupon(teks);
    const m = k ? mustahik.find((x) => x.kode === k) : undefined;
    if (!m) return { ok: false, judul: "Kupon tidak dikenal", isi: k ? `Kode ${k} tidak ada di daftar mustahik` : "QR ini bukan kupon zakat" };
    const semua = perMustahik.get(m.id) ?? [];
    const al = semua.filter((s) => !s.diambil_at);
    if (!semua.length) return { ok: false, judul: m.nama, isi: `${m.kode} belum mendapat alokasi` };
    if (!al.length) {
      const jam = semua.map((s) => s.diambil_at!).sort().at(-1)!;
      return { ok: false, judul: "Sudah diambil", isi: `${m.nama} (${m.kode}) sudah mengambil pada ${new Date(jam).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` };
    }
    try {
      await data.koleksi<ZakatSalur>("zakat_salur").ubahBanyak(al.map((s) => s.id), { diambil_at: new Date().toISOString() });
      await mutate("zakat_salur");
    } catch (e) { return { ok: false, judul: "Gagal menyimpan", isi: (e as Error).message }; }
    const beras = al.reduce((a, s) => a + s.beras_kg, 0), uang = al.reduce((a, s) => a + s.nominal, 0);
    return { ok: true, judul: `${m.nama} · ${m.kode}`, isi: `Serahkan ${[beras > 0 && `beras ${kg(beras)}`, uang > 0 && rupiah(uang)].filter(Boolean).join(" + ")}` };
  };
  const klaimKetik = async () => {
    const h = await klaim(kode);
    if (h.ok) { toast.ok(`${h.judul} sudah diambil. ${h.isi}`); setKode(""); } else toast.galat(`${h.judul}: ${h.isi ?? ""}`);
  };

  const sisaBeras = Object.values(stok).reduce((a, s) => a + s.masukBeras - s.alokasiBeras, 0);
  const sisaUang = Object.values(stok).reduce((a, s) => a + s.masukUang - s.alokasiUang, 0);
  const daftar = mustahik.filter((m) => perMustahik.has(m.id) && (!cari || `${m.nama} ${m.kode}`.toLowerCase().includes(cari.toLowerCase())));
  const diambil = salur.filter((s) => s.diambil_at).length;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kartu className="p-4"><p className="flex items-center gap-2 text-xs text-ink-mute"><Scale className="size-3.5 text-gold" /> Beras belum dialokasikan</p><p className="mt-1 text-xl font-extrabold tabular-nums text-gradient-gold">{kg(Math.max(0, sisaBeras))}</p></Kartu>
        <Kartu className="p-4"><p className="flex items-center gap-2 text-xs text-ink-mute"><Banknote className="size-3.5 text-emerald-300" /> Uang belum dialokasikan</p><p className="mt-1 text-xl font-extrabold tabular-nums text-gradient-emerald">{rupiah(Math.max(0, sisaUang))}</p></Kartu>
        <Kartu className="p-4"><p className="flex items-center gap-2 text-xs text-ink-mute"><Ticket className="size-3.5 text-sky-300" /> Kupon sudah diambil</p><p className="mt-1 text-xl font-extrabold tabular-nums">{diambil} / {salur.length}</p></Kartu>
      </div>

      {kelola && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Kartu className="flex flex-col gap-3 p-5">
            <p className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-gold" /> Bagi rata otomatis</p>
            <p className="text-xs text-ink-mute">Hitung alokasi per mustahik sebanding dengan jumlah jiwa, dari stok yang belum dialokasikan.</p>
            <Tombol varian="emas" onClick={() => setBagi(true)} disabled={!mustahik.length}><Scale className="size-4" /> Atur pembagian</Tombol>
          </Kartu>
          <Kartu className="flex flex-col gap-3 p-5">
            <p className="flex items-center gap-2 font-semibold"><Ticket className="size-4 text-sky-300" /> Tukar kupon</p>
            <p className="text-xs text-ink-mute">Scan QR code pada kupon, atau ketik kodenya, saat mustahik datang mengambil zakat.</p>
            <Tombol onClick={() => setPindai(true)} className="py-3"><ScanLine className="size-4" /> Scan kupon dengan kamera</Tombol>
            <form onSubmit={(e) => { e.preventDefault(); klaimKetik(); }} className="flex gap-2">
              <Masukan value={kode} onChange={(e) => setKode(e.target.value)} placeholder="ZK-001" className="font-mono uppercase" />
              <Tombol type="submit" varian="kaca" className="shrink-0"><Check className="size-4" /> Diambil</Tombol>
            </form>
          </Kartu>
        </div>
      )}

      <div>
        <div className="glass mb-3 flex items-center gap-2 rounded-2xl px-4">
          <Search className="size-4 text-ink-mute" />
          <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari penerima…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
        </div>
        {daftar.length === 0 ? (
          <Kartu><Kosong ikon={<Scale className="size-7" />} judul="Belum ada alokasi" teks="Gunakan Bagi rata otomatis setelah data penerimaan dan mustahik lengkap." /></Kartu>
        ) : (
          <div className="glass divide-y divide-white/[0.05] overflow-hidden rounded-3xl">
            {daftar.map((m) => {
              const al = perMustahik.get(m.id)!;
              const beras = al.reduce((a, s) => a + s.beras_kg, 0), uang = al.reduce((a, s) => a + s.nominal, 0);
              const semua = al.every((s) => s.diambil_at);
              return (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-14 shrink-0 font-mono text-[11px] font-bold text-gold">{m.kode}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.nama}</p>
                    <p className="truncate text-[11px] text-ink-mute">{LABEL_ASNAF[m.asnaf]} · {m.jumlah_jiwa} jiwa · {[beras > 0 && kg(beras), uang > 0 && rupiah(uang)].filter(Boolean).join(" + ")}</p>
                  </div>
                  {kelola ? (
                    <button onClick={() => tandai(al.map((s) => s.id), !semua, m.nama)}
                      className={cx("flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ring-1 transition",
                        semua ? "bg-sky-400/15 text-sky-200 ring-sky-300/30" : "bg-white/5 text-ink-soft ring-white/10 hover:bg-white/10")}>
                      {semua ? <><Check className="size-3.5" /> Diambil</> : "Tandai"}
                    </button>
                  ) : <span className="text-xs text-ink-mute">{semua ? "Diambil" : "Belum"}</span>}
                  {kelola && (
                    <button aria-label="Hapus alokasi" onClick={async () => {
                      if (!confirm(`Hapus alokasi untuk ${m.nama}?`)) return;
                      try { await data.koleksi("zakat_salur").hapusBanyak(al.map((s) => s.id)); await mutate("zakat_salur"); toast.ok("Alokasi dihapus"); } catch (e) { toast.galat((e as Error).message); }
                    }} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-mute hover:bg-rose-500/15 hover:text-rose-300"><Trash2 className="size-3.5" /></button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Lembar buka={pindai} tutup={() => setPindai(false)} judul="Scan Kupon Zakat">
        {pindai && <PindaiKupon klaim={klaim} />}
      </Lembar>
      <Lembar buka={bagi} tutup={() => setBagi(false)} judul="Bagi Rata Otomatis">
        {bagi && <FormBagi mustahik={mustahik} stok={stok} tutup={() => setBagi(false)} />}
      </Lembar>
    </div>
  );
}

function FormBagi({ mustahik, stok, tutup }: { mustahik: Mustahik[]; stok: ReturnType<typeof hitungStok>; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [jenis, setJenis] = useState<JenisZakat>("fitrah");
  const [bentuk, setBentuk] = useState<"beras" | "uang">("beras");
  const [asnaf, setAsnaf] = useState<Asnaf[]>(ASNAF_URUT.filter((a) => a !== "amil"));
  const [simpan, setSimpan] = useState(false);
  const s = stok[jenis];
  const tersedia = bentuk === "beras" ? s.masukBeras - s.alokasiBeras : s.masukUang - s.alokasiUang;
  const [jumlah, setJumlah] = useState<number | null>(null);
  const total = Math.max(0, Math.min(jumlah ?? tersedia, tersedia));
  const penerima = mustahik.filter((m) => asnaf.includes(m.asnaf));
  const hasil = bagiRata(total, penerima, bentuk === "beras" ? 0.5 : 1000);

  return (
    <div className="space-y-4">
      <Bidang grup label="Sumber dana"><Segmen nilai={jenis} ubah={(v: JenisZakat) => { setJenis(v); setJumlah(null); if (v !== "fitrah") setBentuk("uang"); }} opsi={JENIS_ZAKAT.map((j) => ({ id: j.id, label: j.label.replace("Zakat ", "") }))} /></Bidang>
      {jenis === "fitrah" && <Bidang grup label="Bentuk"><Segmen nilai={bentuk} ubah={(v: "beras" | "uang") => { setBentuk(v); setJumlah(null); }} opsi={[{ id: "beras", label: "Beras" }, { id: "uang", label: "Uang" }]} /></Bidang>}
      <Bidang label={`Jumlah dibagikan (tersedia ${bentuk === "beras" ? kg(tersedia) : rupiah(tersedia)})`}>
        {bentuk === "beras"
          ? <Masukan type="number" step="0.5" min={0} max={tersedia} value={jumlah ?? tersedia} onChange={(e) => setJumlah(Number(e.target.value))} />
          : <MasukanRupiah nilai={jumlah ?? tersedia} ubah={(n) => setJumlah(n)} />}
      </Bidang>
      <Bidang grup label="Asnaf penerima">
        <div className="flex flex-wrap gap-2">
          {ASNAF_URUT.map((a) => (
            <button key={a} type="button" onClick={() => setAsnaf((x) => x.includes(a) ? x.filter((y) => y !== a) : [...x, a])}
              className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold transition", asnaf.includes(a) ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute")}>{LABEL_ASNAF[a]}</button>
          ))}
        </div>
      </Bidang>
      <div className="max-h-60 overflow-y-auto rounded-2xl bg-white/[0.03] p-2">
        {penerima.length === 0 && <p className="p-4 text-center text-sm text-ink-mute">Tidak ada mustahik pada asnaf terpilih.</p>}
        {penerima.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm">
            <span className="truncate">{m.nama} <span className="text-[11px] text-ink-mute">· {m.jumlah_jiwa} jiwa</span></span>
            <span className="shrink-0 font-semibold tabular-nums">{bentuk === "beras" ? kg(hasil.get(m.id) ?? 0) : rupiah(hasil.get(m.id) ?? 0)}</span>
          </div>
        ))}
      </div>
      <Tombol className="w-full py-3.5" memuat={simpan} disabled={!penerima.length || total <= 0} onClick={async () => {
        setSimpan(true);
        try {
          const rows = penerima.filter((m) => (hasil.get(m.id) ?? 0) > 0).map((m) => ({
            mustahik_id: m.id, jenis, beras_kg: bentuk === "beras" ? hasil.get(m.id)! : 0, nominal: bentuk === "uang" ? hasil.get(m.id)! : 0, diambil_at: null, catatan: null,
          }));
          await data.koleksi<ZakatSalur>("zakat_salur").tambahBanyak(rows);
          await mutate("zakat_salur");
          toast.ok(`Alokasi untuk ${rows.length} mustahik tersimpan`);
          tutup();
        } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
      }}>Simpan alokasi untuk {penerima.length} mustahik</Tombol>
    </div>
  );
}

/* ---------------- Laporan (format LPJ) ---------------- */
function Laporan({ masuk, mustahik, salur, stok }: { masuk: ZakatMasuk[]; mustahik: Mustahik[]; salur: ZakatSalur[]; stok: ReturnType<typeof hitungStok> }) {
  const sel = "px-3 py-2.5 text-right tabular-nums";
  const muzakki = (j: JenisZakat) => masuk.filter((m) => m.jenis === j).length;
  const nilai = (b: number, u: number) => [b > 0 && kg(b), (u > 0 || b === 0) && rupiah(u)].filter(Boolean).join(" + ");
  const perAsnaf = ASNAF_URUT.map((a) => {
    const ids = new Set(mustahik.filter((m) => m.asnaf === a).map((m) => m.id));
    const al = salur.filter((s) => ids.has(s.mustahik_id));
    return { a, kk: ids.size, jiwa: mustahik.filter((m) => m.asnaf === a).reduce((x, m) => x + m.jumlah_jiwa, 0), beras: al.reduce((x, s) => x + s.beras_kg, 0), uang: al.reduce((x, s) => x + s.nominal, 0) };
  }).filter((r) => r.kk);
  return (
    <div className="space-y-5">
      <Kartu className="overflow-hidden p-0">
        <p className="border-b border-white/[0.06] px-4 py-3 font-semibold">A. Rincian perolehan &amp; penyaluran</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-ink-mute"><tr><th className="px-3 py-2 text-left">Jenis</th><th className="px-3 py-2 text-right">Muzakki</th><th className="px-3 py-2 text-right">Diterima</th><th className="px-3 py-2 text-right">Disalurkan</th><th className="px-3 py-2 text-right">Sisa</th></tr></thead>
            <tbody className="divide-y divide-white/[0.05]">
              {JENIS_ZAKAT.map((j) => { const s = stok[j.id]; return (
                <tr key={j.id}>
                  <td className="px-3 py-2.5"><span className="mr-2 inline-block size-2 rounded-full" style={{ background: j.warna }} />{j.label}</td>
                  <td className={sel}>{muzakki(j.id)}</td>
                  <td className={sel}>{nilai(s.masukBeras, s.masukUang)}</td>
                  <td className={sel}>{nilai(s.diambilBeras, s.diambilUang)}</td>
                  <td className={cx(sel, "font-semibold")}>{nilai(s.masukBeras - s.diambilBeras, s.masukUang - s.diambilUang)}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </Kartu>
      <Kartu className="overflow-hidden p-0">
        <p className="border-b border-white/[0.06] px-4 py-3 font-semibold">B. Penyaluran per asnaf</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-ink-mute"><tr><th className="px-3 py-2 text-left">Asnaf</th><th className="px-3 py-2 text-right">KK</th><th className="px-3 py-2 text-right">Jiwa</th><th className="px-3 py-2 text-right">Beras</th><th className="px-3 py-2 text-right">Uang</th></tr></thead>
            <tbody className="divide-y divide-white/[0.05]">
              {perAsnaf.map((r) => (
                <tr key={r.a}><td className="px-3 py-2.5">{LABEL_ASNAF[r.a]}</td><td className={sel}>{r.kk}</td><td className={sel}>{r.jiwa}</td><td className={sel}>{kg(r.beras)}</td><td className={sel}>{rupiah(r.uang)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kartu>
      <p className="px-1 text-xs text-ink-mute">Angka &quot;Disalurkan&quot; dihitung dari kupon yang sudah diambil. Tabel ini akan masuk ke LPJ otomatis di Tahap 5.</p>
    </div>
  );
}
