"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Trash2, BookCheck } from "lucide-react";
import { AreaTeks, Bidang, Lembar, Masukan, MasukanRupiah, Pilihan, Segmen, Tombol, cx } from "./ui";
import { toast } from "./ui/toast";
import { data } from "@/lib/data";
import { useDonatur } from "@/lib/hooks";
import { LABEL_JENIS, STATUS_SUMBANGAN, TARGET_PORSI, type JenisSumbangan, type StatusSumbangan, type Sumbangan, type SumbanganInput } from "@/lib/types";

export function FormSumbangan({ buka, tutup, edit, malamAwal }: { buka: boolean; tutup: () => void; edit?: Sumbangan; malamAwal?: number | null }) {
  return (
    <Lembar buka={buka} tutup={tutup} judul={edit ? "Ubah Sumbangan" : "Tambah Donatur Takjil"}>
      <Isi key={edit?.id ?? `baru-${malamAwal}`} edit={edit} malamAwal={malamAwal ?? null} tutup={tutup} />
    </Lembar>
  );
}

function Isi({ tutup, edit, malamAwal }: { tutup: () => void; edit?: Sumbangan; malamAwal: number | null }) {
  const { mutate } = useSWRConfig();
  const { data: donatur } = useDonatur();
  const [f, setF] = useState<SumbanganInput>(() => edit
    ? { nama_donatur: edit.nama_donatur, no_hp: edit.no_hp, malam_ke: edit.malam_ke, jenis: edit.jenis, isi: edit.isi, porsi: edit.porsi, nominal: edit.nominal, status: edit.status, catatan: edit.catatan }
    : { nama_donatur: "", no_hp: "", malam_ke: malamAwal, jenis: "makanan", isi: "", porsi: TARGET_PORSI, nominal: null, status: "terkonfirmasi", catatan: "" });
  const [catatKas, setCatatKas] = useState(true);
  const [simpan, setSimpan] = useState(false);
  const set = <K extends keyof SumbanganInput>(k: K, v: SumbanganInput[K]) => setF((x) => ({ ...x, [k]: v }));

  const bisaCatatKas = f.jenis === "uang" && f.status === "diterima" && !edit?.transaksi_id;

  const kirim = async () => {
    if (f.nama_donatur.trim().length < 2) return toast.galat("Isi nama donatur.");
    if (f.jenis === "uang" && !f.nominal) return toast.galat("Isi nominal sumbangan uang.");
    setSimpan(true);
    try {
      await data.simpanSumbangan({
        ...f, nama_donatur: f.nama_donatur.trim(), no_hp: f.no_hp?.trim() || null, isi: f.isi?.trim() || null, catatan: f.catatan?.trim() || null,
        porsi: f.jenis === "makanan" ? f.porsi : null, nominal: f.jenis === "uang" ? f.nominal : null,
      }, edit?.id, bisaCatatKas && catatKas);
      await Promise.all([mutate("sumbangan"), mutate("donatur"), mutate("kalender-publik"), mutate("transaksi"), mutate("ringkasan-publik")]);
      toast.ok(bisaCatatKas && catatKas ? "Tersimpan & tercatat di buku kas" : "Sumbangan tersimpan");
      tutup();
    } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
  };

  const hapus = async () => {
    if (!edit || !confirm(`Hapus sumbangan dari ${edit.nama_donatur}?`)) return;
    try {
      await data.hapusSumbangan(edit.id);
      await Promise.all([mutate("sumbangan"), mutate("kalender-publik")]);
      toast.ok("Sumbangan dihapus"); tutup();
    } catch (e) { toast.galat((e as Error).message); }
  };

  return (
    <div className="space-y-4">
      {edit?.sumber === "daftar-online" && (
        <p className="rounded-2xl bg-amber-300/10 px-3 py-2 text-xs text-amber-100 ring-1 ring-amber-300/20">Didaftarkan sendiri oleh jamaah lewat halaman publik.</p>
      )}
      <div className="grid grid-cols-[1fr_9rem] gap-3">
        <Bidang label="Nama donatur">
          <Masukan autoFocus={!edit} list="daftar-donatur" value={f.nama_donatur} placeholder="Keluarga Bpk. Ahmad"
            onChange={(e) => {
              const nama = e.target.value;
              const d = donatur?.find((x) => x.nama.toLowerCase() === nama.toLowerCase());
              setF((x) => ({ ...x, nama_donatur: nama, no_hp: d?.no_hp && !x.no_hp ? d.no_hp : x.no_hp }));
            }} />
        </Bidang>
        <Bidang label="No. WhatsApp"><Masukan inputMode="tel" value={f.no_hp ?? ""} onChange={(e) => set("no_hp", e.target.value)} placeholder="08…" /></Bidang>
      </div>
      <datalist id="daftar-donatur">{donatur?.map((d) => <option key={d.id} value={d.nama} />)}</datalist>

      <Bidang grup label="Jenis sumbangan">
        <Segmen nilai={f.jenis} ubah={(v: JenisSumbangan) => set("jenis", v)}
          opsi={(["makanan", "uang", "barang"] as JenisSumbangan[]).map((j) => ({ id: j, label: LABEL_JENIS[j].split(" ")[0]! }))} />
      </Bidang>

      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Hari Ramadhan">
          <Pilihan value={f.malam_ke ?? ""} onChange={(e) => set("malam_ke", e.target.value ? Number(e.target.value) : null)}>
            <option value="">Tidak terikat hari</option>
            {Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>Hari ke-{i + 1}</option>)}
          </Pilihan>
        </Bidang>
        {f.jenis === "makanan" && (
          <Bidang label="Jumlah porsi"><Masukan type="number" min={0} value={f.porsi ?? ""} onChange={(e) => set("porsi", e.target.value ? Number(e.target.value) : null)} /></Bidang>
        )}
      </div>

      {f.jenis === "uang"
        ? <Bidang label="Nominal"><MasukanRupiah nilai={f.nominal ?? 0} ubah={(n) => set("nominal", n || null)} /></Bidang>
        : <Bidang label={f.jenis === "makanan" ? "Menu" : "Barang"}>
            <Masukan value={f.isi ?? ""} onChange={(e) => set("isi", e.target.value)} placeholder={f.jenis === "makanan" ? "Nasi box + es teh" : "Gula 3 kg & teh 1 pack"} />
          </Bidang>}

      <Bidang grup label="Status">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STATUS_SUMBANGAN) as StatusSumbangan[]).map((s) => (
            <button key={s} type="button" onClick={() => set("status", s)}
              className={cx("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                f.status === s ? "border-white/25 bg-white/10 text-ink" : "border-white/10 bg-white/[0.03] text-ink-mute hover:text-ink")}>
              <span className="size-1.5 rounded-full" style={{ background: STATUS_SUMBANGAN[s].warna }} />{STATUS_SUMBANGAN[s].label}
            </button>
          ))}
        </div>
      </Bidang>

      {bisaCatatKas && (
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-emerald-400/10 p-3 text-sm ring-1 ring-emerald-300/20">
          <input type="checkbox" checked={catatKas} onChange={(e) => setCatatKas(e.target.checked)} className="size-4 accent-emerald-400" />
          <BookCheck className="size-4 text-emerald-300" />
          <span>Catat otomatis ke buku kas (pos Takjil)</span>
        </label>
      )}
      {edit?.transaksi_id && <p className="flex items-center gap-2 text-xs text-emerald-300"><BookCheck className="size-4" /> Sudah tercatat di buku kas</p>}

      <Bidang label="Catatan"><AreaTeks value={f.catatan ?? ""} onChange={(e) => set("catatan", e.target.value)} placeholder="mis. diantar jam 16.30" /></Bidang>

      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" onClick={hapus} aria-label="Hapus"><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={kirim}>Simpan</Tombol>
      </div>
    </div>
  );
}
