"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { motion } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, Camera, Trash2, ImageIcon } from "lucide-react";
import { Bidang, Lembar, Masukan, MasukanRupiah, AreaTeks, Pilihan, Segmen, Tombol, cx } from "./ui";
import { toast } from "./ui/toast";
import { data } from "@/lib/data";
import { KATEGORI_KELUAR, KATEGORI_MASUK, POS, type Jenis, type Pos, type Transaksi, type TransaksiInput } from "@/lib/types";
import { hariIniISO, selisihHari } from "@/lib/format";
import { usePengaturan } from "@/lib/hooks";

const kosong = (tanggal: string, malam: number | null): TransaksiInput => ({
  tanggal, jenis: "masuk", pos: "tarawih", kategori: "Infaq", nama: "", keterangan: "", nominal: 0, malam_ke: malam,
});

export function FormTransaksi({ buka, tutup, edit }: { buka: boolean; tutup: () => void; edit?: Transaksi }) {
  return (
    <Lembar buka={buka} tutup={tutup} judul={edit ? "Ubah Transaksi" : "Catat Transaksi"}>
      <IsiForm key={edit?.id ?? "baru"} edit={edit} tutup={tutup} />
    </Lembar>
  );
}

function IsiForm({ tutup, edit }: { tutup: () => void; edit?: Transaksi }) {
  const { mutate } = useSWRConfig();
  const { data: atur } = usePengaturan();
  const malamDari = (tgl: string) => {
    if (!atur) return null;
    const n = selisihHari(tgl, atur.tanggal_mulai) + 1;
    return n >= 1 && n <= atur.jumlah_hari ? n : null;
  };
  const [f, setF] = useState<TransaksiInput>(() => {
    if (edit) {
      const { tanggal, jenis, pos, kategori, nama, keterangan, nominal, malam_ke, bukti_url } = edit;
      return { tanggal, jenis, pos, kategori, nama, keterangan, nominal, malam_ke, bukti_url };
    }
    const t = hariIniISO();
    return kosong(t, malamDari(t));
  });
  const [bukti, setBukti] = useState<File | null>(null);
  const [simpan, setSimpan] = useState(false);

  const set = <K extends keyof TransaksiInput>(k: K, v: TransaksiInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const ubahJenis = (j: Jenis) => setF((x) => ({ ...x, jenis: j, kategori: j === "masuk" ? "Infaq" : "Belanja takjil", pos: j === "keluar" && x.pos === "tarawih" ? "takjil" : x.pos }));

  const kirim = async () => {
    if (!f.nominal) return toast.galat("Isi nominal terlebih dahulu.");
    setSimpan(true);
    try {
      await data.simpanTransaksi({ ...f, nama: f.nama?.trim() || null, keterangan: f.keterangan?.trim() || null }, edit?.id, bukti);
      await Promise.all([mutate("transaksi"), mutate("ringkasan-publik")]);
      toast.ok(edit ? "Transaksi diperbarui" : f.jenis === "masuk" ? "Pemasukan tercatat" : "Pengeluaran tercatat");
      tutup();
    } catch (e) {
      toast.galat((e as Error).message);
    } finally {
      setSimpan(false);
    }
  };

  const hapus = async () => {
    if (!edit || !confirm("Hapus transaksi ini?")) return;
    try {
      await data.hapusTransaksi(edit.id);
      await Promise.all([mutate("transaksi"), mutate("ringkasan-publik")]);
      toast.ok("Transaksi dihapus");
      tutup();
    } catch (e) { toast.galat((e as Error).message); }
  };

  const kategori = f.jenis === "masuk" ? KATEGORI_MASUK : KATEGORI_KELUAR;
  const pratinjau = bukti ? URL.createObjectURL(bukti) : f.bukti_url;

  return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(["masuk", "keluar"] as Jenis[]).map((j) => (
            <motion.button key={j} whileTap={{ scale: 0.97 }} onClick={() => ubahJenis(j)}
              className={cx("flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold transition-all",
                f.jenis === j
                  ? j === "masuk" ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-200 shadow-[0_0_24px_-6px_rgb(var(--aksen-rgb)/0.7)]" : "border-rose-300/40 bg-rose-400/15 text-rose-200 shadow-[0_0_24px_-6px_rgba(251,113,133,0.6)]"
                  : "border-white/10 bg-white/[0.03] text-ink-mute")}>
              {j === "masuk" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
              {j === "masuk" ? "Pemasukan" : "Pengeluaran"}
            </motion.button>
          ))}
        </div>

        <Bidang label="Nominal"><MasukanRupiah nilai={f.nominal} ubah={(n) => set("nominal", n)} /></Bidang>

        <Bidang grup label="Pos dana">
          <Segmen opsi={POS.filter((p) => f.jenis === "masuk" || p.id !== "tarawih").map((p) => ({ id: p.id, label: p.label }))}
            nilai={f.pos} ubah={(v: Pos) => set("pos", v)} />
        </Bidang>

        <div className="grid grid-cols-2 gap-3">
          <Bidang label="Kategori">
            <Pilihan value={f.kategori} onChange={(e) => set("kategori", e.target.value)}>
              {kategori.map((k) => <option key={k}>{k}</option>)}
            </Pilihan>
          </Bidang>
          <Bidang label="Tanggal">
            <Masukan type="date" value={f.tanggal} onChange={(e) => setF((x) => ({ ...x, tanggal: e.target.value, malam_ke: malamDari(e.target.value) }))} />
          </Bidang>
        </div>

        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <Bidang label={f.jenis === "masuk" ? "Dari (donatur / kotak infaq)" : "Dibayar ke (toko / orang)"}>
            <Masukan value={f.nama ?? ""} onChange={(e) => set("nama", e.target.value)} placeholder={f.jenis === "masuk" ? "Hamba Allah" : "Warung Bu Sri"} />
          </Bidang>
          <Bidang label="Malam ke-">
            <Masukan type="number" min={1} max={30} value={f.malam_ke ?? ""} onChange={(e) => set("malam_ke", e.target.value ? Number(e.target.value) : null)} placeholder="–" />
          </Bidang>
        </div>

        <Bidang label="Keterangan">
          <AreaTeks value={f.keterangan ?? ""} onChange={(e) => set("keterangan", e.target.value)} placeholder="mis. Nasi box 80 porsi" />
        </Bidang>

        <Bidang label="Foto nota / bukti" petunjuk="Opsional. Bisa langsung memotret dari kamera HP.">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-3 transition hover:border-emerald-300/40 hover:bg-white/[0.05]">
            {pratinjau ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pratinjau} alt="Pratinjau nota" className="size-14 rounded-xl object-cover" />
            ) : (
              <div className="grid size-14 place-items-center rounded-xl bg-white/5 text-ink-mute"><Camera className="size-5" /></div>
            )}
            <div className="text-sm">
              <p className="font-semibold">{pratinjau ? "Ganti foto" : "Ambil / pilih foto"}</p>
              <p className="text-xs text-ink-mute">{bukti?.name ?? (f.bukti_url ? "Nota tersimpan" : "JPG / PNG")}</p>
            </div>
            <ImageIcon className="ml-auto size-4 text-ink-mute" />
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setBukti(e.target.files?.[0] ?? null)} />
          </label>
        </Bidang>

        <div className="flex gap-2 pt-2">
          {edit && <Tombol varian="bahaya" onClick={hapus} aria-label="Hapus"><Trash2 className="size-4" /></Tombol>}
          <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={kirim}>{edit ? "Simpan Perubahan" : "Simpan Transaksi"}</Tombol>
        </div>
      </div>
  );
}
