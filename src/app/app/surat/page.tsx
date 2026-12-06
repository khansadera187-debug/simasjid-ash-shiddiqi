"use client";

import Link from "next/link";
import { useState } from "react";
import { useSWRConfig } from "swr";
import { FileSignature, FileText, Inbox, Mail, NotebookPen, Plus, Printer, Search, Send, Trash2, Users, Wand2 } from "lucide-react";
import { useAuth } from "@/components/providers";
import { AreaTeks, Bidang, JudulHalaman, Kartu, Kerangka, Kosong, Lembar, Masukan, Segmen, Tombol, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { usePengaturan, useRapat, useSurat } from "@/lib/hooks";
import { data } from "@/lib/data";
import { bisa, type Pengaturan, type Rapat, type Surat } from "@/lib/types";
import { hariIniISO, tanggalPanjang, tanggalPendek } from "@/lib/format";
import { TEMPLATE_SURAT, isiUndanganRapat, kodeSurat } from "@/lib/surat";
import { MASJID } from "@/lib/masjid";

type Tab = "keluar" | "masuk" | "rapat";
type Draf = Partial<Surat> & { arah: "keluar" | "masuk" };

export default function HalamanSurat() {
  const { profil } = useAuth();
  const lihat = bisa.lihatKeuangan(profil?.peran);
  const kelola = bisa.kelolaSekretariat(profil?.peran);
  const { data: surat } = useSurat(lihat);
  const { data: rapat } = useRapat(lihat);
  const { data: atur } = usePengaturan();
  const [tab, setTab] = useState<Tab>("keluar");
  const [cari, setCari] = useState("");
  const [formSurat, setFormSurat] = useState<{ draf: Draf; edit?: Surat } | null>(null);
  const [formRapat, setFormRapat] = useState<{ edit?: Rapat } | null>(null);

  if (!lihat) return <Kartu><Kosong ikon={<Mail className="size-7" />} judul="Khusus pengurus" teks="Surat dan notulensi hanya dapat dibuka oleh pengurus." /></Kartu>;
  const siap = surat && rapat && atur;
  const q = cari.toLowerCase();
  const daftarSurat = (surat ?? []).filter((s) => s.arah === tab && (!q || `${s.perihal} ${s.tujuan} ${s.nomor}`.toLowerCase().includes(q))).sort((a, b) => b.nomor - a.nomor);
  const daftarRapat = (rapat ?? []).filter((r) => !q || `${r.agenda} ${r.notulen}`.toLowerCase().includes(q)).sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  return (
    <div>
      <JudulHalaman judul="Surat & Rapat" sub="Penomoran otomatis, template undangan, notulensi"
        aksi={kelola && <Tombol aria-label="Tambah" onClick={() => tab === "rapat" ? setFormRapat({}) : setFormSurat({ draf: { arah: tab } })}><Plus className="size-4" /> <span className="hidden sm:inline">{tab === "rapat" ? "Rapat" : "Surat"}</span></Tombol>} />

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {[
          { ikon: Send, label: "Surat keluar", n: surat?.filter((s) => s.arah === "keluar").length, warna: "text-emerald-300" },
          { ikon: Inbox, label: "Surat masuk", n: surat?.filter((s) => s.arah === "masuk").length, warna: "text-sky-300" },
          { ikon: Users, label: "Rapat", n: rapat?.length, warna: "text-gold" },
        ].map((k, i) => (
          <Kartu key={k.label} className="p-3 sm:p-4" delay={i * 0.04}>
            <k.ikon className={cx("size-4", k.warna)} />
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{k.n ?? "…"}</p>
            <p className="text-[11px] text-ink-mute">{k.label}</p>
          </Kartu>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Segmen className="sm:w-96" nilai={tab} ubah={setTab} opsi={[{ id: "keluar", label: "Keluar" }, { id: "masuk", label: "Masuk" }, { id: "rapat", label: "Rapat" }]} />
        <div className="glass flex flex-1 items-center gap-2 rounded-2xl px-4">
          <Search className="size-4 text-ink-mute" />
          <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari perihal, agenda…" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-mute" />
        </div>
      </div>

      <div className="mt-4">
        {!siap ? <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Kerangka key={i} className="h-16" />)}</div>
          : tab !== "rapat" ? (daftarSurat.length === 0
            ? <Kartu><Kosong ikon={<Mail className="size-7" />} judul={`Belum ada surat ${tab}`} teks={tab === "keluar" ? "Buat surat dari template, nomornya terisi otomatis." : "Catat surat yang diterima panitia."} aksi={kelola && <Tombol onClick={() => setFormSurat({ draf: { arah: tab } })}><Plus className="size-4" /> Buat surat</Tombol>} /></Kartu>
            : (
              <div className="glass divide-y divide-white/[0.05] overflow-hidden rounded-3xl">
                {daftarSurat.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                    <button disabled={!kelola} onClick={() => setFormSurat({ draf: s, edit: s })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <div className="grid h-11 w-12 shrink-0 place-items-center rounded-xl bg-emerald-400/10 font-mono text-sm font-bold text-emerald-200 ring-1 ring-emerald-300/20">{String(s.nomor).padStart(3, "0")}</div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{s.perihal}</p>
                        <p className="truncate font-mono text-[10px] text-ink-mute">{kodeSurat(s, atur)}</p>
                        <p className="truncate text-[11px] text-ink-mute">{tanggalPendek(s.tanggal)}{s.tujuan ? ` · ${s.arah === "keluar" ? "Kepada" : "Dari"} ${s.tujuan}` : ""}</p>
                      </div>
                    </button>
                    {s.tautan && <a href={s.tautan} target="_blank" rel="noreferrer" aria-label="Buka scan PDF" className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-400/15 text-sky-200 ring-1 ring-sky-300/30 hover:bg-sky-400/25"><FileText className="size-4" /></a>}
                    {s.arah === "keluar" && <Link href={`/cetak/surat?id=${s.id}`} target="_blank" aria-label="Cetak surat" className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/5 text-ink-soft ring-1 ring-white/10 hover:bg-white/10"><Printer className="size-4" /></Link>}
                  </div>
                ))}
              </div>
            ))
          : (daftarRapat.length === 0
            ? <Kartu><Kosong ikon={<NotebookPen className="size-7" />} judul="Belum ada rapat" teks="Catat agenda rapat dan notulensinya." aksi={kelola && <Tombol onClick={() => setFormRapat({})}><Plus className="size-4" /> Catat rapat</Tombol>} /></Kartu>
            : (
              <div className="grid gap-3 lg:grid-cols-2">
                {daftarRapat.map((r, i) => (
                  <Kartu key={r.id} className="flex flex-col p-4" delay={i * 0.03}>
                    <button disabled={!kelola} onClick={() => setFormRapat({ edit: r })} className="text-left">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold">{r.agenda}</p>
                        {r.jumlah_hadir != null && <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">{r.jumlah_hadir} hadir</span>}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-mute">{tanggalPanjang(r.tanggal)}{r.waktu ? ` · ${r.waktu}` : ""}{r.tempat ? ` · ${r.tempat}` : ""}</p>
                      {r.keputusan && <p className="mt-2 line-clamp-2 text-xs text-ink-soft"><span className="font-semibold text-gold">Keputusan:</span> {r.keputusan}</p>}
                    </button>
                    <div className="mt-3 flex gap-2">
                      <Link href={`/cetak/surat?rapat=${r.id}`} target="_blank" className="flex-1"><Tombol varian="kaca" className="w-full py-2 text-xs"><Printer className="size-3.5" /> Notulen</Tombol></Link>
                      {kelola && <Tombol varian="kaca" className="flex-1 py-2 text-xs" onClick={() => setFormSurat({ draf: { arah: "keluar", perihal: "Undangan Rapat Panitia", tujuan: "Seluruh Panitia Ramadhan", isi: isiUndanganRapat(r, atur), tanggal: hariIniISO() } })}><FileSignature className="size-3.5" /> Buat undangan</Tombol>}
                    </div>
                  </Kartu>
                ))}
              </div>
            ))}
      </div>

      {atur && (
        <>
          <Lembar buka={!!formSurat} tutup={() => setFormSurat(null)} judul={formSurat?.edit ? `Surat No. ${String(formSurat.edit.nomor).padStart(3, "0")}` : formSurat?.draf.arah === "masuk" ? "Catat Surat Masuk" : "Buat Surat Keluar"}>
            {formSurat && <FormSurat key={formSurat.edit?.id ?? "baru"} {...formSurat} atur={atur} tutup={() => setFormSurat(null)} />}
          </Lembar>
          <Lembar buka={!!formRapat} tutup={() => setFormRapat(null)} judul={formRapat?.edit ? "Ubah Rapat" : "Catat Rapat"}>
            {formRapat && <FormRapat key={formRapat.edit?.id ?? "baru"} edit={formRapat.edit} tutup={() => setFormRapat(null)} />}
          </Lembar>
        </>
      )}
    </div>
  );
}

function FormSurat({ draf, edit, atur, tutup }: { draf: Draf; edit?: Surat; atur: Pengaturan; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const masuk = draf.arah === "masuk";
  const [f, setF] = useState({ tanggal: draf.tanggal ?? hariIniISO(), perihal: draf.perihal ?? "", tujuan: draf.tujuan ?? "", isi: draf.isi ?? "", nomor_masuk: draf.nomor_masuk ?? "", tautan: draf.tautan ?? "" });
  const [simpan, setSimpan] = useState(false);
  const pakai = (id: string) => {
    const t = TEMPLATE_SURAT.find((x) => x.id === id)!;
    setF((x) => ({ ...x, perihal: t.perihal || x.perihal, tujuan: t.tujuan || x.tujuan, isi: t.isi(atur) }));
  };
  return (
    <div className="space-y-4">
      {edit && <p className="rounded-xl bg-white/[0.04] px-3 py-2 font-mono text-xs text-gold">{kodeSurat(edit, atur)}</p>}
      {!edit && !masuk && (
        <Bidang grup label="Mulai dari template">
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {TEMPLATE_SURAT.map((t) => (
              <button key={t.id} type="button" onClick={() => pakai(t.id)} className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-emerald-300/40 hover:text-ink">
                <Wand2 className="size-3 text-gold" />{t.nama}
              </button>
            ))}
          </div>
        </Bidang>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Tanggal"><Masukan type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></Bidang>
        {masuk
          ? <Bidang label="Nomor surat pengirim"><Masukan value={f.nomor_masuk} onChange={(e) => setF({ ...f, nomor_masuk: e.target.value })} /></Bidang>
          : <Bidang label="Nomor" petunjuk="Otomatis saat disimpan"><Masukan disabled value={edit ? String(edit.nomor).padStart(3, "0") : "auto"} /></Bidang>}
      </div>
      <Bidang label="Perihal"><Masukan value={f.perihal} onChange={(e) => setF({ ...f, perihal: e.target.value })} /></Bidang>
      <Bidang label={masuk ? "Dari" : "Kepada"}><Masukan value={f.tujuan} onChange={(e) => setF({ ...f, tujuan: e.target.value })} /></Bidang>
      <Bidang label={masuk ? "Ringkasan isi" : "Isi surat"} petunjuk={masuk ? undefined : "Ganti bagian dalam [kurung siku] sebelum dicetak."}>
        <AreaTeks value={f.isi} onChange={(e) => setF({ ...f, isi: e.target.value })} className="min-h-64 font-mono text-[13px] leading-relaxed" />
      </Bidang>
      <Bidang label="Link scan PDF di Google Drive (opsional)" petunjuk={masuk ? "Scan surat yang diterima, simpan di Drive, lalu tempel link-nya." : "Setelah ditandatangani, scan surat, simpan di Drive, lalu tempel link-nya."}>
        <Masukan inputMode="url" value={f.tautan} onChange={(e) => setF({ ...f, tautan: e.target.value })} placeholder="https://drive.google.com/file/d/…" />
      </Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          if (!confirm(`Hapus surat "${edit.perihal}"? Nomornya tidak akan dipakai ulang kecuali ini surat terakhir.`)) return;
          try { await data.koleksi("surat").hapus(edit.id); await mutate("surat"); toast.ok("Surat dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        {edit && !masuk && <Link href={`/cetak/surat?id=${edit.id}`} target="_blank"><Tombol varian="kaca" className="py-3.5" aria-label="Cetak"><Printer className="size-4" /></Tombol></Link>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (f.perihal.trim().length < 3) return toast.galat("Isi perihal surat.");
          if (f.tautan.trim() && !/^https:\/\/\S+$/.test(f.tautan.trim())) return toast.galat("Link scan harus diawali https://");
          if (!masuk && f.isi.includes("[")) { if (!confirm("Masih ada bagian [dalam kurung siku] yang belum diganti. Tetap simpan?")) return; }
          setSimpan(true);
          try {
            const isi = { tanggal: f.tanggal, perihal: f.perihal.trim(), tujuan: f.tujuan.trim() || null, isi: f.isi.trim() || null, nomor_masuk: masuk ? f.nomor_masuk.trim() || null : null, tautan: f.tautan.trim() || null };
            await data.koleksi<Surat>("surat").simpan(edit ? isi : { ...isi, arah: draf.arah, tahun: atur.tahun_hijriah }, edit?.id);
            await mutate("surat"); toast.ok(edit ? "Surat diperbarui" : "Surat tersimpan dengan nomor otomatis"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}

function FormRapat({ edit, tutup }: { edit?: Rapat; tutup: () => void }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState({ tanggal: edit?.tanggal ?? hariIniISO(), waktu: edit?.waktu ?? "19.30", tempat: edit?.tempat ?? MASJID.nama_masjid, agenda: edit?.agenda ?? "", peserta: edit?.peserta ?? "", jumlah_hadir: edit?.jumlah_hadir ?? null as number | null, notulen: edit?.notulen ?? "", keputusan: edit?.keputusan ?? "" });
  const [simpan, setSimpan] = useState(false);
  return (
    <div className="space-y-4">
      <Bidang label="Agenda"><Masukan autoFocus={!edit} value={f.agenda} onChange={(e) => setF({ ...f, agenda: e.target.value })} placeholder="Persiapan takjil & jadwal imam" /></Bidang>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2"><Bidang label="Tanggal"><Masukan type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></Bidang></div>
        <Bidang label="Waktu"><Masukan value={f.waktu} onChange={(e) => setF({ ...f, waktu: e.target.value })} /></Bidang>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2"><Bidang label="Tempat"><Masukan value={f.tempat} onChange={(e) => setF({ ...f, tempat: e.target.value })} /></Bidang></div>
        <Bidang label="Jumlah hadir"><Masukan inputMode="numeric" value={f.jumlah_hadir ?? ""} onChange={(e) => setF({ ...f, jumlah_hadir: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })} /></Bidang>
      </div>
      <Bidang label="Peserta"><Masukan value={f.peserta} onChange={(e) => setF({ ...f, peserta: e.target.value })} placeholder="Seluruh panitia" /></Bidang>
      <Bidang label="Notulensi"><AreaTeks value={f.notulen} onChange={(e) => setF({ ...f, notulen: e.target.value })} className="min-h-40" placeholder={"1. Pembukaan\n2. …"} /></Bidang>
      <Bidang label="Keputusan / tindak lanjut"><AreaTeks value={f.keputusan} onChange={(e) => setF({ ...f, keputusan: e.target.value })} /></Bidang>
      <div className="flex gap-2 pt-2">
        {edit && <Tombol varian="bahaya" aria-label="Hapus" onClick={async () => {
          if (!confirm("Hapus catatan rapat ini?")) return;
          try { await data.koleksi("rapat").hapus(edit.id); await mutate("rapat"); toast.ok("Rapat dihapus"); tutup(); } catch (e) { toast.galat((e as Error).message); }
        }}><Trash2 className="size-4" /></Tombol>}
        <Tombol className="flex-1 py-3.5" memuat={simpan} onClick={async () => {
          if (f.agenda.trim().length < 3) return toast.galat("Isi agenda rapat.");
          setSimpan(true);
          try {
            await data.koleksi<Rapat>("rapat").simpan({ tanggal: f.tanggal, waktu: f.waktu.trim() || null, tempat: f.tempat.trim() || null, agenda: f.agenda.trim(), peserta: f.peserta.trim() || null, jumlah_hadir: f.jumlah_hadir, notulen: f.notulen.trim() || null, keputusan: f.keputusan.trim() || null }, edit?.id);
            await mutate("rapat"); toast.ok("Rapat disimpan"); tutup();
          } catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
        }}>Simpan</Tombol>
      </div>
    </div>
  );
}
