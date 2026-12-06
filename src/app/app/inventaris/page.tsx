"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Boxes, MapPin, Minus, Package, Plus, Search, Trash2, Wrench } from "lucide-react";
import { useAuth } from "@/components/providers";
import { AreaTeks, Bidang, JudulHalaman, Kartu, Kerangka, Kosong, Lembar, Masukan, Tombol, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useInventaris } from "@/lib/hooks";
import { data } from "@/lib/data";
import { LABEL_KONDISI, bisa, type Inventaris, type Kondisi } from "@/lib/types";

export default function HalamanInventaris() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const kelola = bisa.kelolaInventaris(profil?.peran);
  const { data: list } = useInventaris(lihat);
  const { mutate } = useSWRConfig();
  const [cari, setCari] = useState("");
  const [kondisi, setKondisi] = useState<Kondisi | "semua">("semua");
  const [form, setForm] = useState<{ edit?: Inventaris } | null>(null);

  if (!lihat) return <Kartu><Kosong ikon={<Package className="size-7" />} judul="Khusus pengurus" teks="Inventaris hanya dapat dibuka oleh pengurus." /></Kartu>;
  const tersaring = (list ?? []).filter((b) => (kondisi === "semua" || b.kondisi === kondisi) && (!cari || `${b.nama} ${b.lokasi}`.toLowerCase().includes(cari.toLowerCase())))
    .sort((a, b) => a.nama.localeCompare(b.nama));
  const total = (list ?? []).reduce((a, b) => a + b.jumlah, 0);
  const rusak = (list ?? []).filter((b) => b.kondisi !== "baik").length;

  const ubahJumlah = async (b: Inventaris, d: number) => {
    const baru = Math.max(0, b.jumlah + d);
    mutate("inventaris", (l?: Inventaris[]) => l?.map((x) => x.id === b.id ? { ...x, jumlah: baru } : x), { revalidate: false });
    try { await data.koleksi<Inventaris>("inventaris").simpan({ jumlah: baru }, b.id); } catch (e) { toast.galat((e as Error).message); mutate("inventaris"); }
  };

  return (
    <div>
      <JudulHalaman judul="Inventaris" sub="Perlengkapan masjid untuk kegiatan Ramadhan"
        aksi={kelola && <Tombol aria-label="Tambah" onClick={() => setForm({})}><Plus className="size-4" /> <span className="hidden sm:inline">Barang</span></Tombol>} />

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Kartu className="p-3 sm:p-4"><Boxes className="size-4 text-emerald-300" /><p className="mt-2 text-2xl font-extrabold">{list?.length ?? "…"}</p><p className="text-[11px] text-ink-mute">Jenis barang</p></Kartu>
        <Kartu className="p-3 sm:p-4" delay={0.04}><Package className="size-4 text-gold" /><p className="mt-2 text-2xl font-extrabold">{list ? total.toLocaleString("id-ID") : "…"}</p><p className="text-[11px] text-ink-mute">Total unit</p></Kartu>
        <Kartu className="p-3 sm:p-4" delay={0.08}><Wrench className="size-4 text-rose-300" /><p className="mt-2 text-2xl font-extrabold">{list ? rusak : "…"}</p><p className="text-[11px] text-ink-mute">Perlu perbaikan</p></Kartu>
      </div>

      <div className="glass mt-5 flex items-center gap-2 rounded-2xl px-4">
        <Search className="size-4 text-ink-mute" />
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari barang atau lokasi…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {[{ id: "semua" as const, label: "Semua", warna: "" }, ...Object.entries(LABEL_KONDISI).map(([id, v]) => ({ id: id as Kondisi, ...v }))].map((k) => (
          <button key={k.id} onClick={() => setKondisi(k.id)} className={cx("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
            kondisi === k.id ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute hover:text-ink")}>
            {k.warna && <span className="size-1.5 rounded-full" style={{ background: k.warna }} />}{k.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {!list ? <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Kerangka key={i} className="h-14" />)}</div>
          : tersaring.length === 0 ? <Kartu><Kosong ikon={<Package className="size-7" />} judul="Tidak ada barang" teks="Tambahkan perlengkapan seperti krat, gelas, tikar, dan ember." aksi={kelola && <Tombol onClick={() => setForm({})}><Plus className="size-4" /> Tambah barang</Tombol>} /></Kartu>
          : (
            <div className="glass divide-y divide-white/[0.05] overflow-hidden rounded-3xl">
              {tersaring.map((b) => (
                <div key={b.id} className="flex items-center gap-3 px-4 py-3">
                  <button disabled={!kelola} onClick={() => setForm({ edit: b })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: LABEL_KONDISI[b.kondisi].warna, boxShadow: `0 0 8px ${LABEL_KONDISI[b.kondisi].warna}` }} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{b.nama}</p>
                      <p className="flex items-center gap-1 truncate text-[11px] text-ink-mute">
                        {LABEL_KONDISI[b.kondisi].label}{b.lokasi && <><span>·</span><MapPin className="size-3" />{b.lokasi}</>}{b.catatan ? ` · ${b.catatan}` : ""}
                      </p>
                    </div>
                  </button>
                  {kelola && <button aria-label={`Kurangi ${b.nama}`} onClick={() => ubahJumlah(b, -1)} className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 active:scale-90"><Minus className="size-3.5" /></button>}
                  <p className="w-16 shrink-0 text-center"><span className="text-lg font-extrabold tabular-nums">{b.jumlah}</span> <span className="text-[10px] text-ink-mute">{b.satuan}</span></p>
                  {kelola && <button aria-label={`Tambah ${b.nama}`} onClick={() => ubahJumlah(b, 1)} className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-400/15 text-emerald-200 active:scale-90"><Plus className="size-3.5" /></button>}
                </div>
              ))}
            </div>
          )}
      </div>

      <Lembar buka={!!form} tutup={() => setForm(null)} judul={form?.edit ? "Ubah Barang" : "Tambah Barang"}>
        {form && <FormBarang key={form.edit?.id ?? "baru"} edit={form.edit} tutup={() => setForm(null)} />}
      </Lembar>
    </div>
  );
}

function FormBarang({ edit, tutup }: { edit?: Inventaris; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState({ nama: edit?.nama ?? "", jumlah: edit?.jumlah ?? 1, satuan: edit?.satuan ?? "buah", kondisi: edit?.kondisi ?? ("baik" as Kondisi), lokasi: edit?.lokasi ?? "", catatan: edit?.catatan ?? "" });
  const [simpan, setSimpan] = useState(false);
  return (
    <div className="space-y-4">
      <Bidang label="Nama barang"><Masukan autoFocus={!edit} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Tikar besar" /></Bidang>
      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Jumlah"><Masukan inputMode="numeric" value={f.jumlah} onChange={(e) => setF({ ...f, jumlah: Number(e.target.value.replace(/\D/g, "")) || 0 })} className="text-lg font-bold" /></Bidang>
        <Bidang label="Satuan"><Masukan value={f.satuan} onChange={(e) => setF({ ...f, satuan: e.target.value })} /></Bidang>
      </div>
      <Bidang grup label="Kondisi">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(LABEL_KONDISI) as Kondisi[]).map((k) => (
            <button key={k} type="button" onClick={() => setF({ ...f, kondisi: k })} className={cx("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              f.kondisi === k ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute")}>
              <span className="size-1.5 rounded-full" style={{ background: LABEL_KONDISI[k].warna }} />{LABEL_KONDISI[k].label}
            </button>
          ))}
        </div>
      </Bidang>
      <Bidang label="Lokasi penyimpanan"><Masukan value={f.lokasi} onChange={(e) => setF({ ...f, lokasi: e.target.value })} placeholder="Gudang / dapur masjid" /></Bidang>
      <Bidang label="Catatan"><AreaTeks value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          if (!confirm(`Hapus ${edit.nama} dari inventaris?`)) return;
          try { await data.koleksi("inventaris").hapus(edit.id); await mutate("inventaris"); toast.ok("Barang dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (f.nama.trim().length < 2) return toast.galat("Isi nama barang.");
          setSimpan(true);
          try {
            await data.koleksi<Inventaris>("inventaris").simpan({ nama: f.nama.trim(), jumlah: f.jumlah, satuan: f.satuan.trim() || "buah", kondisi: f.kondisi, lokasi: f.lokasi.trim() || null, catatan: f.catatan.trim() || null }, edit?.id);
            await mutate("inventaris"); toast.ok("Inventaris disimpan"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}
