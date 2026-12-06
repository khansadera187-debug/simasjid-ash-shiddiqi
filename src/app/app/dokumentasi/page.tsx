"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useSWRConfig } from "swr";
import { ChevronLeft, ChevronRight, Download, FolderOpen, ImagePlus, Images, Link2, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Bidang, JudulHalaman, Kartu, Kerangka, Kosong, Lembar, Masukan, Tombol } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useAlbum, useDokumentasi } from "@/lib/hooks";
import { data, supabaseAktif } from "@/lib/data";
import { bisa, type Album, type Dokumentasi } from "@/lib/types";
import { hariIniISO, tanggalPanjang } from "@/lib/format";
import { kompresFoto } from "@/lib/gambar";

export default function HalamanDokumentasi() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const unggah = bisa.unggahDokumentasi(profil?.peran);
  const { data: list } = useDokumentasi(lihat);
  const { data: tautan } = useAlbum(lihat);
  const [formTautan, setFormTautan] = useState<{ kegiatan: string; tanggal: string; edit?: Album } | null>(null);
  const [form, setForm] = useState<{ kegiatan?: string; tanggal?: string } | null>(null);
  const [lihatFoto, setLihatFoto] = useState<{ album: Dokumentasi[]; i: number } | null>(null);

  const album = useMemo(() => {
    const m = new Map<string, Dokumentasi[]>();
    (list ?? []).forEach((d) => m.set(d.kegiatan, [...(m.get(d.kegiatan) ?? []), d]));
    (tautan ?? []).forEach((t) => { if (!m.has(t.kegiatan)) m.set(t.kegiatan, []); });
    return [...m.entries()].map(([k, f]) => {
      const t = tautan?.find((x) => x.kegiatan === k);
      return { kegiatan: k, tautan: t, foto: f.sort((a, b) => a.created_at.localeCompare(b.created_at)), tanggal: f.reduce((a, x) => (x.tanggal < a ? x.tanggal : a), t?.tanggal ?? f[0]?.tanggal ?? hariIniISO()) };
    }).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [list, tautan]);

  if (!lihat) return <Kartu><Kosong ikon={<Images className="size-7" />} judul="Khusus pengurus" teks="Dokumentasi hanya dapat dibuka oleh pengurus." /></Kartu>;

  return (
    <div>
      <JudulHalaman judul="Dokumentasi" sub={list ? `${album.length} kegiatan · ${list.length} foto` : "Galeri foto per kegiatan"}
        aksi={unggah && <Tombol aria-label="Tambah" onClick={() => setForm({})}><ImagePlus className="size-4" /> <span className="hidden sm:inline">Unggah foto</span></Tombol>} />

      {!list ? <div className="grid grid-cols-3 gap-2">{Array.from({ length: 9 }, (_, i) => <Kerangka key={i} className="aspect-square" />)}</div>
        : album.length === 0 ? <Kartu><Kosong ikon={<Images className="size-7" />} judul="Belum ada foto" teks="Unggah foto kegiatan: rapat, kerja bakti, kajian, buka bersama, tarawih, takbir keliling." aksi={unggah && <Tombol onClick={() => setForm({})}><ImagePlus className="size-4" /> Unggah foto</Tombol>} /></Kartu>
        : (
          <div className="space-y-6">
            {album.map((a, ai) => (
              <motion.section key={a.kegiatan} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(ai * 0.05, 0.3) }}>
                <div className="mb-2.5 flex items-end justify-between gap-3 px-1">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{a.kegiatan}</p>
                    <p className="text-[11px] text-ink-mute">{tanggalPanjang(a.tanggal)}{a.foto.length ? ` · ${a.foto.length} foto` : " · di Google Drive"}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {a.tautan
                      ? <a href={a.tautan.tautan} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full bg-sky-400/15 px-3 py-1.5 text-xs font-semibold text-sky-100 ring-1 ring-sky-300/30 hover:bg-sky-400/25"><FolderOpen className="size-3.5" /> Album lengkap</a>
                      : unggah && <button onClick={() => setFormTautan({ kegiatan: a.kegiatan, tanggal: a.tanggal })} className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-white/10 hover:bg-white/10"><Link2 className="size-3.5" /> Drive</button>}
                    {unggah && a.tautan && <button aria-label="Ubah link album" onClick={() => setFormTautan({ kegiatan: a.kegiatan, tanggal: a.tanggal, edit: a.tautan })} className="grid size-8 place-items-center rounded-full bg-white/5 text-ink-mute ring-1 ring-white/10 hover:text-ink"><Link2 className="size-3.5" /></button>}
                    {unggah && <button aria-label="Tambah foto" onClick={() => setForm({ kegiatan: a.kegiatan, tanggal: a.tanggal })} className="grid size-8 place-items-center rounded-full bg-white/5 text-ink-soft ring-1 ring-white/10 hover:bg-white/10"><Plus className="size-3.5" /></button>}
                  </div>
                </div>
                {a.foto.length === 0 && <p className="rounded-2xl bg-white/[0.03] px-4 py-5 text-center text-xs text-ink-mute">Foto kegiatan ini disimpan di Google Drive. Ketuk “Album lengkap”.</p>}
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2 lg:grid-cols-6">
                  {a.foto.map((f, i) => (
                    <button key={f.id} onClick={() => setLihatFoto({ album: a.foto, i })} className="group relative aspect-square overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt={f.keterangan ?? a.kegiatan} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
                    </button>
                  ))}
                </div>
              </motion.section>
            ))}
          </div>
        )}

      <Lembar buka={!!formTautan} tutup={() => setFormTautan(null)} judul="Link Album Google Drive">
        {formTautan && <FormTautan {...formTautan} tutup={() => setFormTautan(null)} />}
      </Lembar>
      <Lembar buka={!!form} tutup={() => setForm(null)} judul="Unggah Foto Kegiatan">
        {form && <FormUnggah awal={form} saran={album.map((a) => a.kegiatan)} tutup={() => setForm(null)} />}
      </Lembar>
      {typeof document !== "undefined" && createPortal(<AnimatePresence>
        {lihatFoto && <Penampil {...lihatFoto} bolehHapus={bisa.kelolaSekretariat(profil?.peran)} tutup={() => setLihatFoto(null)} ganti={(i) => setLihatFoto({ ...lihatFoto, i })} />}
      </AnimatePresence>, document.body)}
    </div>
  );
}

function FormUnggah({ awal, saran, tutup }: { awal: { kegiatan?: string; tanggal?: string }; saran: string[]; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [kegiatan, setKegiatan] = useState(awal.kegiatan ?? "");
  const [tanggal, setTanggal] = useState(awal.tanggal ?? hariIniISO());
  const [berkas, setBerkas] = useState<File[]>([]);
  const [drive, setDrive] = useState("");
  const [proses, setProses] = useState<number | null>(null);
  const pratinjau = useMemo(() => berkas.map((b) => URL.createObjectURL(b)), [berkas]);
  useEffect(() => () => pratinjau.forEach(URL.revokeObjectURL), [pratinjau]);

  const kirim = async () => {
    if (kegiatan.trim().length < 3) return toast.galat("Isi nama kegiatan.");
    if (drive && !tautanValid(drive)) return toast.galat("Link harus diawali https://");
    if (!berkas.length && !drive) return toast.galat("Pilih foto atau isi link album Drive.");
    setProses(0);
    try {
      const rows: Partial<Dokumentasi>[] = [];
      for (const [i, b] of berkas.entries()) {
        const kecil = await kompresFoto(b, supabaseAktif ? 1600 : 700, supabaseAktif ? 0.82 : 0.6);
        const { url, path } = await data.unggahFoto(kecil, b.name.replace(/\.\w+$/, ".jpg"));
        rows.push({ kegiatan: kegiatan.trim(), tanggal, url, path: path || null, keterangan: null });
        setProses(i + 1);
      }
      await data.koleksi<Dokumentasi>("dokumentasi").tambahBanyak(rows);
      if (drive) await simpanTautan(kegiatan.trim(), tanggal, drive.trim());
      await Promise.all([mutate("dokumentasi"), mutate("album")]);
      toast.ok(rows.length ? `${rows.length} foto diunggah ke "${kegiatan.trim()}"` : "Link album disimpan");
      tutup();
    } catch (e) { toast.galat((e as Error).message); setProses(null); }
  };

  return (
    <div className="space-y-4">
      <Bidang label="Kegiatan">
        <Masukan list="saran-kegiatan" value={kegiatan} onChange={(e) => setKegiatan(e.target.value)} placeholder="Buka bersama dewasa & TPA" />
        <datalist id="saran-kegiatan">{[...new Set([...saran, "Rapat panitia", "Kerja bakti", "Kajian sore menjelang berbuka", "Buka bersama", "Pelaksanaan shalat tarawih", "Khataman tadarusan", "Penyaluran zakat", "Takbir keliling"])].map((s) => <option key={s} value={s} />)}</datalist>
      </Bidang>
      <Bidang label="Tanggal"><Masukan type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} /></Bidang>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-white/15 bg-white/[0.03] px-4 py-8 text-center transition hover:border-emerald-300/40">
        <ImagePlus className="size-8 text-emerald-300" />
        <span className="text-sm font-semibold">Pilih foto dari galeri atau kamera</span>
        <span className="text-[11px] text-ink-mute">Bisa beberapa sekaligus. Foto diperkecil otomatis agar hemat kuota.</span>
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setBerkas([...berkas, ...Array.from(e.target.files ?? [])].slice(0, 30))} />
      </label>
      {berkas.length > 0 && (
        <div className="grid grid-cols-4 gap-1.5">
          {pratinjau.map((u, i) => (
            <div key={u} className="relative aspect-square overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="size-full object-cover" />
              {proses === null && <button aria-label="Batal pilih" onClick={() => setBerkas(berkas.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/60"><X className="size-3.5" /></button>}
              {proses !== null && i < proses && <div className="absolute inset-0 grid place-items-center bg-emerald-950/60 text-emerald-200">✓</div>}
            </div>
          ))}
        </div>
      )}
      <Bidang label="Link folder Google Drive (opsional)" petunjuk="Simpan foto asli di Drive, lalu di sini cukup unggah 3–5 foto pilihan sebagai sampul. Atur folder Drive: Bagikan → Siapa saja yang memiliki link.">
        <Masukan inputMode="url" value={drive} onChange={(e) => setDrive(e.target.value)} placeholder="https://drive.google.com/drive/folders/…" />
      </Bidang>
      <Tombol className="w-full py-3.5" memuat={proses !== null} onClick={kirim}>
        {proses !== null ? `Mengunggah ${proses}/${berkas.length}…` : berkas.length ? `Unggah ${berkas.length} foto` : "Simpan"}
      </Tombol>
    </div>
  );
}

const tautanValid = (u: string) => /^https:\/\/\S+\.\S+/.test(u.trim());
async function simpanTautan(kegiatan: string, tanggal: string, tautan: string, id?: string) {
  const ada = id ?? (await data.koleksi<Album>("album").daftar()).find((a) => a.kegiatan === kegiatan)?.id;
  await data.koleksi<Album>("album").simpan({ kegiatan, tanggal, tautan }, ada);
}

function FormTautan({ kegiatan, tanggal, edit, tutup }: { kegiatan: string; tanggal: string; edit?: Album; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [u, setU] = useState(edit?.tautan ?? "");
  const [simpan, setSimpan] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">{kegiatan}</p>
      <Bidang label="Link folder Google Drive / Google Photos" petunjuk="Di Drive: klik kanan folder → Bagikan → Akses umum: Siapa saja yang memiliki link → Salin link.">
        <Masukan autoFocus inputMode="url" value={u} onChange={(e) => setU(e.target.value)} placeholder="https://drive.google.com/drive/folders/…" />
      </Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus link" onClick={async () => {
          try { await data.koleksi("album").hapus(edit.id); await mutate("album"); toast.ok("Link dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (!tautanValid(u)) return toast.galat("Link harus diawali https://");
          setSimpan(true);
          try { await simpanTautan(kegiatan, tanggal, u.trim(), edit?.id); await mutate("album"); toast.ok("Link album disimpan"); tutup(); }
          catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}

function Penampil({ album, i, bolehHapus, tutup, ganti }: { album: Dokumentasi[]; i: number; bolehHapus: boolean; tutup: () => void; ganti: (i: number) => void }) {
  const { mutate } = useSWRConfig();
  const f = album[i];
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") tutup(); if (e.key === "ArrowRight" && i < album.length - 1) ganti(i + 1); if (e.key === "ArrowLeft" && i > 0) ganti(i - 1); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [i, album.length, tutup, ganti]);
  if (!f) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-xl">
      <div className="flex items-center gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button aria-label="Tutup" onClick={tutup} className="grid size-10 place-items-center rounded-full bg-white/10"><X className="size-5" /></button>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{f.kegiatan}</p><p className="text-[11px] text-ink-mute">{i + 1} / {album.length}</p></div>
        <a href={f.url} download={`${f.kegiatan}-${i + 1}.jpg`} target="_blank" rel="noreferrer" aria-label="Unduh" className="grid size-10 place-items-center rounded-full bg-white/10"><Download className="size-5" /></a>
        {bolehHapus && <button aria-label="Hapus foto" onClick={async () => {
          if (!confirm("Hapus foto ini?")) return;
          try {
            if (f.path) await data.hapusFoto(f.path);
            await data.koleksi("dokumentasi").hapus(f.id); await mutate("dokumentasi"); toast.ok("Foto dihapus");
            if (album.length <= 1) tutup(); else ganti(Math.max(0, i - 1));
          } catch (e) { toast.galat((e as Error).message); }
        }} className="grid size-10 place-items-center rounded-full bg-rose-500/20 text-rose-200"><Trash2 className="size-5" /></button>}
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2 pb-6">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img key={f.id} src={f.url} alt={f.kegiatan} drag="x" dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, d) => { if (d.offset.x < -60 && i < album.length - 1) ganti(i + 1); if (d.offset.x > 60 && i > 0) ganti(i - 1); }}
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="max-h-full max-w-full rounded-2xl object-contain" />
        </AnimatePresence>
        {i > 0 && <button aria-label="Sebelumnya" onClick={() => ganti(i - 1)} className="absolute left-3 hidden size-11 place-items-center rounded-full bg-white/10 sm:grid"><ChevronLeft /></button>}
        {i < album.length - 1 && <button aria-label="Berikutnya" onClick={() => ganti(i + 1)} className="absolute right-3 hidden size-11 place-items-center rounded-full bg-white/10 sm:grid"><ChevronRight /></button>}
      </div>
    </motion.div>
  );
}
