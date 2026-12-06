"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import { LogOut, ShieldCheck, Settings2, RotateCcw, UsersRound, Check, X, ImageUp } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Bidang, JudulHalaman, Kartu, Masukan, MasukanRupiah, Pilihan, Tombol, Lencana, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { usePengaturan, usePengguna } from "@/lib/hooks";
import { data } from "@/lib/data";
import { resetDemo } from "@/lib/data/demo";
import { LABEL_PERAN, bisa, type Pengaturan, type Peran } from "@/lib/types";
import { MASJID } from "@/lib/masjid";
import { kompresLogo } from "@/lib/gambar";
import { Logo } from "@/components/logo";
import { Kredit } from "@/components/kredit";
import { inisial, tanggalPanjang } from "@/lib/format";

const HAK: { label: string; peran: Peran[] }[] = [
  { label: "Lihat ringkasan saldo", peran: ["ketua", "sekretaris", "bendahara", "zakat", "jamaah"] },
  { label: "Lihat buku kas lengkap", peran: ["ketua", "sekretaris", "bendahara", "zakat"] },
  { label: "Catat & ubah transaksi", peran: ["ketua", "bendahara"] },
  { label: "Kelola panitia", peran: ["ketua", "sekretaris"] },
  { label: "Atur peran & pengaturan", peran: ["ketua"] },
];

export default function Akun() {
  const { profil, segarkan } = useAuth();
  const router = useRouter();
  const ketua = bisa.kelolaPengguna(profil?.peran);
  if (!profil) return null;

  return (
    <div className="space-y-5">
      <JudulHalaman judul="Akun" sub="Profil, peran, dan pengaturan Ramadhan" />

      <Kartu className="flex items-center gap-4 p-5">
        <div className="grid size-16 place-items-center rounded-3xl bg-gradient-to-br from-amber-200 to-amber-500 text-xl font-extrabold text-amber-950 shadow-[0_0_30px_-6px_rgba(245,197,107,0.8)]">{inisial(profil.nama)}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{profil.nama}</p>
          <p className="truncate text-sm text-ink-mute">{profil.email}</p>
          <div className="mt-2"><Lencana warna="var(--aksen)">{LABEL_PERAN[profil.peran]}</Lencana></div>
        </div>
        <Tombol varian="kaca" onClick={() => data.keluar()} className="shrink-0"><LogOut className="size-4" /> <span className="hidden sm:inline">Keluar</span></Tombol>
      </Kartu>

      {ketua && <PengaturanRamadhan />}
      {ketua && <KelolaPengguna />}

      <Kartu className="p-5">
        <p className="mb-3 flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-emerald-300" /> Hak akses per peran</p>
        <div className="no-scrollbar -mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-[11px] text-ink-mute">
                <th className="py-2 font-medium">Akses</th>
                {(Object.keys(LABEL_PERAN) as Peran[]).map((p) => <th key={p} className={cx("py-2 text-center font-medium", p === profil.peran && "text-emerald-300")}>{LABEL_PERAN[p]}</th>)}
              </tr>
            </thead>
            <tbody>
              {HAK.map((h) => (
                <tr key={h.label} className="border-t border-white/5">
                  <td className="py-2.5 pr-2 text-ink-soft">{h.label}</td>
                  {(Object.keys(LABEL_PERAN) as Peran[]).map((p) => (
                    <td key={p} className="text-center">{h.peran.includes(p) ? <Check className="mx-auto size-4 text-emerald-300" aria-label="ya" /> : <X className="mx-auto size-4 text-white/15" aria-label="tidak" />}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kartu>

      {data.mode === "demo" && (
        <Kartu className="flex items-center justify-between gap-3 border-amber-300/20 p-5">
          <div>
            <p className="font-semibold text-amber-100">Mode demo</p>
            <p className="text-sm text-ink-mute">Data contoh tersimpan di browser ini saja. Hubungkan Supabase untuk data asli.</p>
          </div>
          <Tombol varian="kaca" onClick={async () => { resetDemo(); await segarkan(); router.replace("/masuk"); }}><RotateCcw className="size-4" /> Reset</Tombol>
        </Kartu>
      )}
      <Kredit className="pt-2" />
    </div>
  );
}

function PengaturanRamadhan() {
  const { data: atur } = usePengaturan();
  return atur ? <FormPengaturan awal={atur} /> : null;
}

function FormPengaturan({ awal }: { awal: Pengaturan }) {
  const { mutate } = useSWRConfig();
  const [f, setF] = useState<Pengaturan>(awal);
  const [simpan, setSimpan] = useState(false);
  return (
    <Kartu className="p-5">
      <p className="mb-4 flex items-center gap-2 font-semibold"><Settings2 className="size-4 text-gold" /> Pengaturan Ramadhan</p>
      <GantiLogo atur={f} ubah={(logo_url) => setF({ ...f, logo_url })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Bidang label="Nama masjid"><Masukan value={f.nama_masjid} onChange={(e) => setF({ ...f, nama_masjid: e.target.value })} /></Bidang>
        <Bidang label="Tahun Hijriah"><Masukan type="number" value={f.tahun_hijriah} onChange={(e) => setF({ ...f, tahun_hijriah: Number(e.target.value) })} /></Bidang>
        <Bidang label="1 Ramadhan (tanggal Masehi)" petunjuk={`Perkiraan ${tanggalPanjang(MASJID.tanggal_mulai).replace(/^[^,]+, /, "")}. Sesuaikan setelah sidang isbat.`}>
          <Masukan type="date" value={f.tanggal_mulai} onChange={(e) => setF({ ...f, tanggal_mulai: e.target.value })} />
        </Bidang>
        <Bidang label="Jumlah hari puasa">
          <Pilihan value={f.jumlah_hari} onChange={(e) => setF({ ...f, jumlah_hari: Number(e.target.value) })}><option value={29}>29 hari</option><option value={30}>30 hari</option></Pilihan>
        </Bidang>
        <div className="sm:col-span-2"><Bidang label="Alamat"><Masukan value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} /></Bidang></div>
      </div>
      <p className="mb-3 mt-5 text-xs font-semibold uppercase tracking-wider text-ink-mute">Surat & tanda tangan</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Bidang label="Kode surat" petunjuk={`001/KODE/II/${MASJID.tanggal_mulai.slice(0, 4)}`}><Masukan value={f.kode_surat} onChange={(e) => setF({ ...f, kode_surat: e.target.value })} /></Bidang>
        <Bidang label="Nama ketua panitia"><Masukan value={f.ketua_nama ?? ""} onChange={(e) => setF({ ...f, ketua_nama: e.target.value || null })} /></Bidang>
        <Bidang label="Nama sekretaris"><Masukan value={f.sekretaris_nama ?? ""} onChange={(e) => setF({ ...f, sekretaris_nama: e.target.value || null })} /></Bidang>
      </div>
      <p className="mb-3 mt-5 text-xs font-semibold uppercase tracking-wider text-ink-mute">Besaran zakat & fidyah</p>
      <div className="grid grid-cols-3 gap-3">
        <Bidang label="Beras/jiwa (kg)"><Masukan type="number" step="0.1" value={f.zakat_beras_kg} onChange={(e) => setF({ ...f, zakat_beras_kg: Number(e.target.value) })} /></Bidang>
        <Bidang label="Uang/jiwa"><MasukanRupiah nilai={f.zakat_uang} ubah={(n) => setF({ ...f, zakat_uang: n })} /></Bidang>
        <Bidang label="Fidyah/hari"><MasukanRupiah nilai={f.fidyah_per_hari} ubah={(n) => setF({ ...f, fidyah_per_hari: n })} /></Bidang>
      </div>
      <p className="mt-2 text-[11px] text-ink-mute">Acuan SK BAZNAS RI 2026: Rp 50.000/jiwa dan fidyah Rp 65.000/hari. Sesuaikan dengan ketetapan setempat.</p>
      <Tombol className="mt-4" memuat={simpan} onClick={async () => {
        setSimpan(true);
        try { await data.simpanPengaturan(f); await mutate("pengaturan"); toast.ok("Pengaturan disimpan"); }
        catch (e) { toast.galat((e as Error).message); } finally { setSimpan(false); }
      }}>Simpan pengaturan</Tombol>
    </Kartu>
  );
}

function GantiLogo({ atur, ubah }: { atur: Pengaturan; ubah: (url: string | null) => void }) {
  const { mutate } = useSWRConfig();
  const [proses, setProses] = useState(false);
  const simpanLogo = async (logo_url: string | null) => {
    await data.simpanPengaturan({ ...atur, logo_url });
    ubah(logo_url);
    await mutate("pengaturan");
  };
  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    e.target.value = "";
    if (!berkas) return;
    if (!berkas.type.startsWith("image/")) return toast.galat("Pilih berkas gambar (PNG, JPG, atau WebP).");
    setProses(true);
    try {
      const url = await data.unggahLogo(await kompresLogo(berkas));
      await simpanLogo(url);
      toast.ok("Logo masjid diganti");
    } catch (err) { toast.galat((err as Error).message); } finally { setProses(false); }
  };
  return (
    <div className="mb-5 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <Logo className="size-16 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Logo masjid</p>
        <p className="text-xs text-ink-mute">Tampil di aplikasi, kop surat, LPJ, sertifikat. PNG berlatar transparan paling bagus.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className={cx("inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/15", proses && "pointer-events-none opacity-60")}>
            <ImageUp className="size-3.5" /> {proses ? "Mengunggah…" : "Ganti logo"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pilih} />
          </label>
          {atur.logo_url && (
            <button type="button" disabled={proses} className="rounded-xl px-3 py-1.5 text-xs text-ink-mute hover:bg-white/5 hover:text-ink"
              onClick={async () => { setProses(true); try { await simpanLogo(null); toast.ok("Kembali ke logo bawaan"); } catch (err) { toast.galat((err as Error).message); } finally { setProses(false); } }}>
              Pakai logo bawaan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function KelolaPengguna() {
  const { profil } = useAuth();
  const { data: list, mutate } = usePengguna();
  return (
    <Kartu className="p-5">
      <p className="mb-1 flex items-center gap-2 font-semibold"><UsersRound className="size-4 text-emerald-300" /> Pengguna & peran</p>
      <p className="mb-4 text-xs text-ink-mute">Pendaftar baru otomatis menjadi Jamaah. Ubah perannya di sini setelah diverifikasi.</p>
      <div className="space-y-2">
        {list?.map((u) => (
          <div key={u.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] p-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5 text-xs font-bold">{inisial(u.nama)}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{u.nama}{u.id === profil?.id && <span className="text-ink-mute"> (Anda)</span>}</p>
              <p className="truncate text-[11px] text-ink-mute">{u.email}</p>
            </div>
            <Pilihan className="!w-36 !py-2 !text-xs" value={u.peran} disabled={u.id === profil?.id}
              onChange={async (e) => {
                try { await data.ubahPeran(u.id, e.target.value as Peran); await mutate(); toast.ok(`Peran ${u.nama} diubah`); }
                catch (err) { toast.galat((err as Error).message); }
              }}>
              {(Object.keys(LABEL_PERAN) as Peran[]).map((p) => <option key={p} value={p}>{LABEL_PERAN[p]}</option>)}
            </Pilihan>
          </div>
        ))}
      </div>
    </Kartu>
  );
}
