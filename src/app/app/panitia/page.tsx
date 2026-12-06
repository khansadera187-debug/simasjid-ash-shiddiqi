"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useSWRConfig } from "swr";
import { MessageCircle, Plus, Search, Trash2, Users, Crown } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Bidang, JudulHalaman, Kartu, Kerangka, Kosong, Lembar, Masukan, Tombol, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { usePanitia } from "@/lib/hooks";
import { data } from "@/lib/data";
import { bisa, type Panitia, type PanitiaInput } from "@/lib/types";
import { inisial } from "@/lib/format";
import { nomorWA } from "@/lib/wa";
import { JUDUL_RAMADHAN } from "@/lib/masjid";

const DIVISI = ["Inti", "Takjil & Konsumsi", "Peribadatan & Kajian", "Zakat, Infaq & Fidyah", "Humas & Proposal", "Perlengkapan & Dokumentasi", "Keamanan & Parkir"];
const WARNA = ["from-amber-200 to-amber-500 text-amber-950", "from-emerald-300 to-teal-500 text-emerald-950", "from-sky-300 to-blue-500 text-sky-950", "from-rose-200 to-rose-400 text-rose-950", "from-violet-200 to-violet-400 text-violet-950", "from-lime-200 to-lime-400 text-lime-950", "from-orange-200 to-orange-400 text-orange-950"];

export default function HalamanPanitia() {
  const { profil } = useAuth();
  const kelola = bisa.kelolaPanitia(profil?.peran);
  const { data: list } = usePanitia();
  const [cari, setCari] = useState("");
  const [form, setForm] = useState<{ buka: boolean; edit?: Panitia }>({ buka: false });

  const grup = useMemo(() => {
    const m = new Map<string, Panitia[]>();
    (list ?? []).filter((p) => !cari || `${p.nama} ${p.jabatan} ${p.divisi}`.toLowerCase().includes(cari.toLowerCase()))
      .forEach((p) => m.set(p.divisi, [...(m.get(p.divisi) ?? []), p]));
    return [...m].sort((a, b) => idx(a[0]) - idx(b[0]));
  }, [list, cari]);

  return (
    <div>
      <JudulHalaman judul="Susunan Panitia" sub={`${JUDUL_RAMADHAN} · ${list?.length ?? 0} orang`}
        aksi={kelola && <Tombol aria-label="Tambah" onClick={() => setForm({ buka: true })}><Plus className="size-4" /> <span className="hidden sm:inline">Tambah</span></Tombol>} />

      <div className="glass mb-5 flex items-center gap-2 rounded-2xl px-4">
        <Search className="size-4 text-ink-mute" />
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama, jabatan, divisi…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
      </div>

      {!list ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Kerangka key={i} className="h-20" />)}</div>
      ) : grup.length === 0 ? (
        <Kartu><Kosong ikon={<Users className="size-7" />} judul="Belum ada panitia" teks="Tambahkan susunan panitia sesuai hasil rapat pembentukan." aksi={kelola && <Tombol onClick={() => setForm({ buka: true })}><Plus className="size-4" /> Tambah panitia</Tombol>} /></Kartu>
      ) : (
        <div className="space-y-6">
          {grup.map(([divisi, anggota], gi) => (
            <section key={divisi}>
              <div className="mb-2.5 flex items-center gap-2 px-1">
                <p className="text-sm font-bold">{divisi}</p>
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-ink-mute">{anggota.length}</span>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {anggota.map((p, i) => (
                  <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(0.4, gi * 0.06 + i * 0.03) }}
                    whileHover={{ y: -2 }}
                    className="glass group flex items-center gap-3 rounded-3xl p-3.5">
                    <button disabled={!kelola} onClick={() => setForm({ buka: true, edit: p })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <div className={cx("relative grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-sm font-extrabold", WARNA[idx(divisi) % WARNA.length])}>
                        {inisial(p.nama)}
                        {/ketua|penasehat/i.test(p.jabatan) && <Crown className="absolute -right-1.5 -top-1.5 size-4 rotate-12 text-amber-300 drop-shadow-[0_0_6px_rgba(245,197,107,0.9)]" />}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{p.nama}</p>
                        <p className="truncate text-xs text-ink-mute">{p.jabatan}</p>
                      </div>
                    </button>
                    {p.no_hp && (
                      <a href={`https://wa.me/${nomorWA(p.no_hp)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${p.nama}`}
                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20 transition hover:bg-emerald-400/20 hover:shadow-[0_0_20px_-4px_rgb(var(--aksen-rgb)/0.7)]">
                        <MessageCircle className="size-4" />
                      </a>
                    )}
                  </motion.div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <FormPanitia buka={form.buka} edit={form.edit} tutup={() => setForm({ buka: false })} />
    </div>
  );
}

const idx = (d: string) => { const i = DIVISI.indexOf(d); return i === -1 ? 99 : i; };

function FormPanitia({ buka, tutup, edit }: { buka: boolean; tutup: () => void; edit?: Panitia }) {
  return (
    <Lembar buka={buka} tutup={tutup} judul={edit ? "Ubah Panitia" : "Tambah Panitia"}>
      <IsiPanitia key={edit?.id ?? "baru"} edit={edit} tutup={tutup} />
    </Lembar>
  );
}

function IsiPanitia({ tutup, edit }: { tutup: () => void; edit?: Panitia }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState<PanitiaInput>(() => edit
    ? { nama: edit.nama, jabatan: edit.jabatan, divisi: edit.divisi, no_hp: edit.no_hp ?? "", urutan: edit.urutan }
    : { nama: "", jabatan: "Anggota", divisi: "Inti", no_hp: "", urutan: 100 });
  const [simpan, setSimpan] = useState(false);

  const kirim = async () => {
    if (!f.nama.trim() || !f.jabatan.trim()) return toast.galat("Nama dan jabatan wajib diisi.");
    setSimpan(true);
    try {
      await data.simpanPanitia({ ...f, nama: f.nama.trim(), no_hp: f.no_hp?.trim() || null }, edit?.id);
      await mutate("panitia");
      toast.ok(edit ? "Data panitia diperbarui" : "Panitia ditambahkan");
      tutup();
    } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
  };
  const hapus = async () => {
    if (!edit || !confirm(`Hapus ${edit.nama} dari panitia?`)) return;
    try { await data.hapusPanitia(edit.id); await mutate("panitia"); toast.ok("Panitia dihapus"); tutup(); }
    catch (e) { toast.galat((e as Error).message); }
  };

  return (
      <div className="space-y-4">
        <Bidang label="Nama lengkap"><Masukan autoFocus value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="mis. Ahmad Fauzi" /></Bidang>
        <div className="grid grid-cols-2 gap-3">
          <Bidang label="Jabatan"><Masukan value={f.jabatan} onChange={(e) => setF({ ...f, jabatan: e.target.value })} placeholder="Koordinator" list="daftar-jabatan" /></Bidang>
          <Bidang label="Urutan" petunjuk="Kecil = tampil di atas"><Masukan type="number" value={f.urutan} onChange={(e) => setF({ ...f, urutan: Number(e.target.value) || 0 })} /></Bidang>
        </div>
        <Bidang grup label="Divisi">
          <div className="flex flex-wrap gap-2">
            {DIVISI.map((d) => (
              <button key={d} type="button" onClick={() => setF({ ...f, divisi: d })}
                className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold transition", f.divisi === d ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100" : "border-white/10 bg-white/[0.03] text-ink-mute hover:text-ink")}>{d}</button>
            ))}
          </div>
        </Bidang>
        <Bidang label="No. HP / WhatsApp"><Masukan inputMode="tel" value={f.no_hp ?? ""} onChange={(e) => setF({ ...f, no_hp: e.target.value })} placeholder="0812-xxxx-xxxx" /></Bidang>
        <datalist id="daftar-jabatan">{["Penasehat", "Ketua Panitia", "Wakil Ketua", "Sekretaris 1", "Sekretaris 2", "Bendahara 1", "Bendahara 2", "Koordinator", "Anggota"].map((j) => <option key={j} value={j} />)}</datalist>
        <div className="flex gap-2 pt-2">
          {edit && <Tombol varian="bahaya" onClick={hapus} aria-label="Hapus"><Trash2 className="size-4" /></Tombol>}
          <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={kirim}>Simpan</Tombol>
        </div>
      </div>
  );
}
