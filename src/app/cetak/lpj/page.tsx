"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Printer, RotateCcw } from "lucide-react";
import { useAuth } from "@/components/providers";
import { LogoMasjid, TandaTangan } from "@/components/cetak";
import { tanggalTarawih } from "@/components/jadwal-view";
import {
  useAgenda, useAlbum, useDokumentasi, useInventaris, useJadwal, useMustahik, usePanitia, usePengaturan,
  useRapat, useSumbangan, useSurat, useTransaksi, useZakatMasuk, useZakatSalur,
} from "@/lib/hooks";
import { JENIS_ZAKAT, LABEL_ASNAF, LABEL_KONDISI, LABEL_JENIS, bisa, posInfo, type Pengaturan, type Pos, type Transaksi } from "@/lib/types";
import { rupiah, tambahHari, tanggalPanjang, tanggalPendek } from "@/lib/format";
import { hitungStok, kg } from "@/lib/zakat";
import { kodeSurat } from "@/lib/surat";
import { PENGANTAR, PENUTUP, hitungKeuangan, pengurusInti, sumbanganAktif } from "@/lib/lpj";
import { MASJID } from "@/lib/masjid";

const CSS = `
.lpj { font-family: "Georgia", "Times New Roman", serif; font-size: 11pt; line-height: 1.55; color: #0f172a }
.lpj .hal { background: #fff; width: 210mm; max-width: 100%; min-height: 297mm; margin: 0 auto 24px; padding: 18mm 16mm 20mm; box-shadow: 0 10px 30px rgba(0,0,0,.15); }
.lpj h2.bab { font-size: 16pt; font-weight: 800; text-align: center; letter-spacing: .04em; margin-bottom: 4mm }
.lpj h3 { font-size: 13pt; font-weight: 700; margin: 7mm 0 3mm; padding-bottom: 1.5mm; border-bottom: 2px solid var(--cetak-sedang); color: var(--cetak-tua); break-after: avoid }
.lpj table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin: 2mm 0 4mm }
.lpj th, .lpj td { border: 1px solid #cbd5e1; padding: 3px 6px; vertical-align: top }
.lpj th { background: var(--cetak-muda); color: var(--cetak-tua); text-align: left; font-weight: 700 }
.lpj td.r, .lpj th.r { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums }
.lpj tr { break-inside: avoid }
.lpj tfoot td { font-weight: 700; background: #f8fafc }
.lpj .total { margin: 2mm 0 5mm; padding: 3mm 4mm; border: 1.5px solid var(--cetak-sedang); border-radius: 3mm; font-weight: 700; text-align: center; background: var(--cetak-muda) }
.lpj .kosong { color: #94a3b8; font-style: italic; font-size: 10pt }
.lpj [contenteditable]:hover { outline: 1px dashed var(--aksen); outline-offset: 4px }
@media print {
  .no-print { display: none !important }
  body { background: #fff !important }
  .lpj .hal { box-shadow: none; margin: 0; padding: 0; width: auto; min-height: 0; break-after: page }
  .lpj .hal:last-child { break-after: auto }
  .lpj .sampul { min-height: 262mm; padding: 10mm }
  .lpj [contenteditable] { outline: none !important }
}
@page { size: A4; margin: 16mm 15mm 18mm; @bottom-center { content: counter(page); font: 9pt Georgia, serif; color: #64748b } }
@page :first { @bottom-center { content: none } }
`;

export default function CetakLpj() {
  const { profil, memuat } = useAuth();
  const boleh = bisa.cetakLpj(profil?.peran);
  const atur = usePengaturan().data;
  const trx = useTransaksi(boleh).data;
  const panitia = usePanitia().data;
  const sumbangan = useSumbangan(boleh);
  const masuk = useZakatMasuk(boleh).data, mustahik = useMustahik(boleh).data, salur = useZakatSalur(boleh).data;
  const jadwal = useJadwal().data, agenda = useAgenda().data;
  const surat = useSurat(boleh).data, rapat = useRapat(boleh).data;
  const inventaris = useInventaris(boleh).data, foto = useDokumentasi(boleh).data, album = useAlbum(boleh).data;

  const siap = atur && trx && panitia && (sumbangan.data || sumbangan.error) && masuk && mustahik && salur && jadwal && agenda && surat && rapat && inventaris && foto && album;
  if (memuat) return null;
  if (!boleh) return <p className="p-10 text-center">LPJ hanya dapat dicetak oleh Ketua, Sekretaris, atau Bendahara. <Link className="underline" href="/app">Kembali</Link></p>;
  if (!siap) return <p className="p-10 text-center text-slate-500">Menyusun LPJ dari seluruh data…</p>;
  return <Dokumen {...{ atur, trx, panitia, sumbangan: sumbangan.data ?? [], masuk, mustahik, salur, jadwal, agenda, surat, rapat, inventaris, foto, album }} />;
}

type Data = {
  atur: Pengaturan; trx: Transaksi[];
  panitia: NonNullable<ReturnType<typeof usePanitia>["data"]>; sumbangan: NonNullable<ReturnType<typeof useSumbangan>["data"]>;
  masuk: NonNullable<ReturnType<typeof useZakatMasuk>["data"]>; mustahik: NonNullable<ReturnType<typeof useMustahik>["data"]>; salur: NonNullable<ReturnType<typeof useZakatSalur>["data"]>;
  jadwal: NonNullable<ReturnType<typeof useJadwal>["data"]>; agenda: NonNullable<ReturnType<typeof useAgenda>["data"]>;
  surat: NonNullable<ReturnType<typeof useSurat>["data"]>; rapat: NonNullable<ReturnType<typeof useRapat>["data"]>;
  inventaris: NonNullable<ReturnType<typeof useInventaris>["data"]>; foto: NonNullable<ReturnType<typeof useDokumentasi>["data"]>; album: NonNullable<ReturnType<typeof useAlbum>["data"]>;
};

/** Teks yang bisa diedit langsung di halaman; disimpan di perangkat ini. */
function TeksBebas({ kunci, awal }: { kunci: string; awal: string }) {
  const [teks] = useState(() => (typeof localStorage !== "undefined" && localStorage.getItem(kunci)) || awal);
  return (
    <div contentEditable suppressContentEditableWarning className="whitespace-pre-wrap text-justify indent-[1cm]"
      onBlur={(e) => localStorage.setItem(kunci, e.currentTarget.innerText)}>{teks}</div>
  );
}

const Kosong = ({ children }: { children: ReactNode }) => <p className="kosong">{children}</p>;

function Dokumen(d: Data) {
  const { atur } = d;
  const k = useMemo(() => hitungKeuangan(d.trx, atur), [d.trx, atur]);
  const stok = useMemo(() => hitungStok(d.masuk, d.salur), [d.masuk, d.salur]);
  const inti = pengurusInti(d.panitia, atur);
  const sb = sumbanganAktif(d.sumbangan);
  const makanan = sb.filter((s) => s.jenis === "makanan" && s.malam_ke).sort((a, b) => a.malam_ke! - b.malam_ke!);
  const barang = sb.filter((s) => s.jenis === "barang");
  const namaDonatur = [...new Set([...sb.map((s) => s.nama_donatur.trim()), ...d.trx.filter((t) => t.jenis === "masuk" && t.kategori === "Donatur" && t.nama).map((t) => t.nama!.trim())])].sort((a, b) => a.localeCompare(b));
  const divisi = [...new Set([...d.panitia].sort((a, b) => a.urutan - b.urutan).map((p) => p.divisi))];
  const tahunM = atur.tanggal_mulai.slice(0, 4);
  const [cetakFoto, setCetakFoto] = useState(true);
  const fotoPerKegiatan = useMemo(() => {
    const m = new Map<string, typeof d.foto>();
    [...d.foto].sort((a, b) => a.tanggal.localeCompare(b.tanggal)).forEach((f) => m.set(f.kegiatan, [...(m.get(f.kegiatan) ?? []), f]));
    d.album.forEach((a) => { if (!m.has(a.kegiatan)) m.set(a.kegiatan, []); });
    return [...m];
  }, [d]);
  useEffect(() => { document.title = `LPJ Ramadhan ${atur.tahun_hijriah} H - ${atur.nama_masjid}`; }, [atur]);

  const tabelTrx = (list: Transaksi[], judulNama = "Keterangan") => list.length === 0 ? <Kosong>Belum ada data.</Kosong> : (
    <table>
      <thead><tr><th className="w-8">No</th><th className="w-24">Tanggal</th><th>{judulNama}</th><th className="r w-32">Nominal</th></tr></thead>
      <tbody>{list.map((t, i) => <tr key={t.id}><td>{i + 1}</td><td>{tanggalPendek(t.tanggal)}</td><td>{[t.nama, t.keterangan || t.kategori].filter(Boolean).join(" · ")}</td><td className="r">{rupiah(t.nominal)}</td></tr>)}</tbody>
      <tfoot><tr><td colSpan={3}>Jumlah</td><td className="r">{rupiah(list.reduce((a, t) => a + t.nominal, 0))}</td></tr></tfoot>
    </table>
  );
  const tabelMakanan = (dari: number, sampai: number) => {
    const l = makanan.filter((s) => s.malam_ke! >= dari && s.malam_ke! <= sampai);
    return l.length === 0 ? <Kosong>Belum ada data.</Kosong> : (
      <table>
        <thead><tr><th className="w-14">Hari</th><th className="w-24">Tanggal</th><th>Nama donatur</th><th>Isi</th><th className="r w-16">Porsi</th></tr></thead>
        <tbody>{l.map((s) => <tr key={s.id}><td>{s.malam_ke}</td><td>{tanggalPendek(tambahHari(atur.tanggal_mulai, s.malam_ke! - 1))}</td><td>{s.nama_donatur}</td><td>{s.isi ?? "-"}</td><td className="r">{s.porsi ?? "-"}</td></tr>)}</tbody>
        <tfoot><tr><td colSpan={4}>Jumlah porsi</td><td className="r">{l.reduce((a, s) => a + (s.porsi ?? 0), 0)}</td></tr></tfoot>
      </table>
    );
  };
  const POS_URUT: Pos[] = ["takjil", "kegiatan", "tarawih", "umum"];
  const daftarIsi: [string, string[]][] = [
    ["BAB I · Laporan Ketua Panitia", ["Susunan Panitia", "Ucapan Terima Kasih kepada Donatur", "Sertifikat Kepanitiaan"]],
    ["BAB II · Laporan Sekretaris", ["Agenda Rapat", "Notulensi Rapat", "Agenda Kegiatan", "Penomoran Surat"]],
    ["BAB III · Laporan Bendahara", ["Donatur Takjil Berupa Uang", "Donatur Takjil Berupa Makanan 15 Hari Awal", "Donatur Takjil Berupa Makanan 15 Hari Akhir", "Donatur Kegiatan Berupa Uang & Barang", "Perolehan Infaq Takjil, Kegiatan, & Tarawih", "Rincian Pengeluaran Takjil", "Rincian Pengeluaran Kegiatan", "Akumulasi Dana Keseluruhan"]],
    ["BAB IV · Laporan Divisi-Divisi", ["Jadwal Imam, Kultum & Kajian Sore", "Perolehan Zakat Fitrah, Mal, Sedekah & Fidyah", "Daftar Penerima Zakat", "Perlengkapan", "Dokumentasi"]],
    ["Penutup", []],
  ];

  return (
    <div className="lpj min-h-screen bg-slate-200 print:bg-white">
      <style>{CSS}</style>
      <div className="no-print sticky top-0 z-10 mb-6 flex flex-wrap items-center gap-3 border-b bg-white/95 p-3 font-sans backdrop-blur">
        <Link href="/app/lpj" className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-slate-100"><ArrowLeft className="size-4" /> Kembali</Link>
        <p className="flex-1 text-xs text-slate-500">Kata pengantar dan penutup bisa diedit langsung dengan mengetuk teksnya. Untuk PDF, pilih &quot;Simpan sebagai PDF&quot; di jendela cetak.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cetakFoto} onChange={(e) => setCetakFoto(e.target.checked)} /> Sertakan foto</label>
        <button onClick={() => { ["lpj-pengantar", "lpj-penutup"].forEach((x) => localStorage.removeItem(x)); location.reload(); }} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"><RotateCcw className="size-4" /> Teks awal</button>
        <button onClick={() => print()} className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"><Printer className="size-4" /> Cetak / PDF</button>
      </div>

      {/* Sampul */}
      <section className="hal sampul flex flex-col items-center justify-between text-center" style={{ background: "linear-gradient(160deg,var(--cetak-muda),#fff 45%,#fffbeb)" }}>
        <p className="self-end font-sans text-sm font-bold tracking-[0.3em] text-emerald-800">{tahunM}</p>
        <div>
          <LogoMasjid className="mx-auto mb-8 size-28" />
          <p className="text-[13pt] font-bold tracking-[0.25em] text-emerald-800">LAPORAN PERTANGGUNGJAWABAN</p>
          <h1 className="mt-3 text-[30pt] font-extrabold leading-tight">KEGIATAN RAMADHAN<br />{atur.tahun_hijriah} H</h1>
          <p className="mt-4 text-[20pt] font-bold uppercase text-emerald-900">{atur.nama_masjid}</p>
        </div>
        <div className="space-y-1 text-[11pt]">
          <p>Disusun oleh:</p>
          <p className="font-bold">Ketua, Sekretaris, &amp; Bendahara</p>
          <p className="mt-4 text-[10pt] text-slate-600">{atur.alamat}</p>
        </div>
      </section>

      {/* Kata pengantar & daftar isi */}
      <section className="hal">
        <h2 className="bab">KATA PENGANTAR</h2>
        <TeksBebas kunci="lpj-pengantar" awal={PENGANTAR(atur)} />
        <TandaTangan kolom={[{ jabatan: "Ketua Panitia", nama: inti.ketua }]} />
        <h2 className="bab mt-12" style={{ breakBefore: "page" }}>DAFTAR ISI</h2>
        {daftarIsi.map(([bab, isi]) => (
          <div key={bab} className="mb-4">
            <p className="font-bold">{bab}</p>
            <ol className="ml-6 list-decimal">{isi.map((x) => <li key={x}>{x}</li>)}</ol>
          </div>
        ))}
      </section>

      {/* BAB I */}
      <section className="hal">
        <h2 className="bab">BAB I<br />LAPORAN KETUA PANITIA</h2>
        <h3>Susunan Panitia Ramadhan {atur.tahun_hijriah} H</h3>
        {d.panitia.length === 0 ? <Kosong>Data panitia belum diisi.</Kosong> : divisi.map((dv) => (
          <div key={dv} className="mb-3" style={{ breakInside: "avoid" }}>
            <p className="font-bold text-emerald-900">{dv}</p>
            <table><tbody>{d.panitia.filter((p) => p.divisi === dv).sort((a, b) => a.urutan - b.urutan).map((p) => <tr key={p.id}><td className="w-1/2">{p.jabatan}</td><td>{p.nama}</td></tr>)}</tbody></table>
          </div>
        ))}
        <h3>Ucapan Terima Kasih kepada Donatur</h3>
        <p className="mb-2">Panitia mengucapkan jazakumullahu khairan katsiran kepada para donatur berikut atas dukungan dana, makanan, dan barang selama Ramadhan {atur.tahun_hijriah} H:</p>
        {namaDonatur.length === 0 ? <Kosong>Belum ada data donatur.</Kosong> : <div className="columns-3 gap-6 text-[10pt]">{namaDonatur.map((n) => <p key={n}>• {n}</p>)}</div>}
        <h3>Sertifikat Kepanitiaan</h3>
        <p>Sertifikat kepanitiaan diberikan kepada {d.panitia.length} anggota panitia sebagai bentuk apresiasi. Sertifikat dicetak terpisah melalui menu LPJ &amp; Sertifikat.</p>
      </section>

      {/* BAB II */}
      <section className="hal">
        <h2 className="bab">BAB II<br />LAPORAN SEKRETARIS</h2>
        <h3>Agenda Rapat</h3>
        {d.rapat.length === 0 ? <Kosong>Belum ada rapat tercatat.</Kosong> : (
          <table><thead><tr><th className="w-8">No</th><th className="w-44">Hari/Tanggal</th><th>Agenda</th><th className="r w-16">Hadir</th></tr></thead>
            <tbody>{[...d.rapat].sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map((r, i) => <tr key={r.id}><td>{i + 1}</td><td>{tanggalPanjang(r.tanggal)}</td><td>{r.agenda}</td><td className="r">{r.jumlah_hadir ?? "-"}</td></tr>)}</tbody></table>
        )}
        <h3>Notulensi Rapat</h3>
        {[...d.rapat].sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map((r) => (
          <div key={r.id} className="mb-4" style={{ breakInside: "avoid" }}>
            <p className="font-bold">{r.agenda} <span className="font-normal text-slate-600">· {tanggalPanjang(r.tanggal)}{r.tempat ? `, ${r.tempat}` : ""}</span></p>
            {r.notulen && <div className="mt-1 whitespace-pre-wrap text-[10pt]">{r.notulen}</div>}
            {r.keputusan && <p className="mt-1 text-[10pt]"><b>Keputusan:</b> {r.keputusan}</p>}
          </div>
        ))}
        <h3>Agenda Kegiatan</h3>
        {d.agenda.length === 0 ? <Kosong>Belum ada agenda.</Kosong> : (
          <table><thead><tr><th className="w-44">Hari/Tanggal</th><th>Kegiatan</th><th>Waktu &amp; tempat</th></tr></thead>
            <tbody>{[...d.agenda].sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map((a) => <tr key={a.id}><td>{tanggalPanjang(a.tanggal)}</td><td>{a.judul}</td><td>{[a.waktu, a.tempat].filter(Boolean).join(", ")}</td></tr>)}</tbody></table>
        )}
        <h3>Penomoran Surat</h3>
        {d.surat.length === 0 ? <Kosong>Belum ada surat.</Kosong> : (
          <table><thead><tr><th className="w-48">Nomor</th><th className="w-24">Tanggal</th><th>Perihal</th><th className="w-16">Jenis</th></tr></thead>
            <tbody>{[...d.surat].sort((a, b) => a.arah.localeCompare(b.arah) || a.nomor - b.nomor).map((s) => <tr key={s.id}><td className="font-mono text-[8.5pt]">{kodeSurat(s, atur)}</td><td>{tanggalPendek(s.tanggal)}</td><td>{s.perihal}</td><td>{s.arah === "keluar" ? "Keluar" : "Masuk"}</td></tr>)}</tbody></table>
        )}
      </section>

      {/* BAB III */}
      <section className="hal">
        <h2 className="bab">BAB III<br />LAPORAN BENDAHARA</h2>
        <h3>Donatur Takjil Berupa Uang</h3>
        {tabelTrx(k.donaturUang.takjil, "Nama donatur")}
        <h3>Donatur Takjil Berupa Makanan 15 Hari Awal</h3>
        {tabelMakanan(1, 15)}
        <h3>Donatur Takjil Berupa Makanan 15 Hari Akhir</h3>
        {tabelMakanan(16, 30)}
        <h3>Donatur Kegiatan Berupa Uang</h3>
        {tabelTrx([...k.donaturUang.kegiatan, ...k.donaturUang.tarawih, ...k.donaturUang.umum], "Nama donatur")}
        <h3>Donatur Berupa Barang</h3>
        {barang.length === 0 ? <Kosong>Belum ada data.</Kosong> : <table><tbody>{barang.map((s, i) => <tr key={s.id}><td className="w-8">{i + 1}</td><td className="w-1/3">{s.nama_donatur}</td><td>{s.isi ?? LABEL_JENIS[s.jenis]}</td></tr>)}</tbody></table>}
        <h3>Perolehan Infaq Takjil, Kegiatan, &amp; Tarawih</h3>
        <table><thead><tr><th>Pos</th><th className="r">Infaq</th></tr></thead>
          <tbody>{POS_URUT.filter((p) => k.infaq[p] > 0 || p !== "umum").map((p) => <tr key={p}><td>Infaq {posInfo(p).label}</td><td className="r">{rupiah(k.infaq[p])}</td></tr>)}</tbody>
          <tfoot><tr><td>Jumlah infaq</td><td className="r">{rupiah(POS_URUT.reduce((a, p) => a + k.infaq[p], 0))}</td></tr></tfoot></table>
        {k.infaqTarawihPerMalam.length > 0 && (
          <>
            <p className="mb-1 mt-3 font-bold">Rincian infaq tarawih per malam</p>
            <table className="text-[9pt]"><thead><tr><th>Malam</th><th>Tanggal</th><th className="r">Infaq</th><th>Malam</th><th>Tanggal</th><th className="r">Infaq</th></tr></thead>
              <tbody>{Array.from({ length: Math.ceil(k.infaqTarawihPerMalam.length / 2) }, (_, i) => {
                const a = k.infaqTarawihPerMalam[i], b = k.infaqTarawihPerMalam[i + Math.ceil(k.infaqTarawihPerMalam.length / 2)];
                return <tr key={i}><td>{a.malam}</td><td>{tanggalPendek(a.tanggal)}</td><td className="r">{rupiah(a.nominal)}</td><td>{b?.malam ?? ""}</td><td>{b ? tanggalPendek(b.tanggal) : ""}</td><td className="r">{b ? rupiah(b.nominal) : ""}</td></tr>;
              })}</tbody></table>
          </>
        )}
        <h3>Rincian Pengeluaran Takjil Ramadhan {atur.tahun_hijriah} H</h3>
        {tabelTrx(k.keluarPerPos.takjil)}
        <h3>Rincian Pengeluaran Kegiatan Ramadhan {atur.tahun_hijriah} H</h3>
        {tabelTrx([...k.keluarPerPos.kegiatan, ...k.keluarPerPos.tarawih, ...k.keluarPerPos.umum])}
        <h3>Akumulasi Dana Keseluruhan</h3>
        <table><thead><tr><th>Pos dana</th><th className="r">Pemasukan</th><th className="r">Pengeluaran</th><th className="r">Saldo</th></tr></thead>
          <tbody>{POS_URUT.map((p) => <tr key={p}><td>{posInfo(p).label}</td><td className="r">{rupiah(k.perPos[p].masuk)}</td><td className="r">{rupiah(k.perPos[p].keluar)}</td><td className="r">{rupiah(k.perPos[p].masuk - k.perPos[p].keluar)}</td></tr>)}</tbody>
          <tfoot><tr><td>Total</td><td className="r">{rupiah(k.masuk)}</td><td className="r">{rupiah(k.keluar)}</td><td className="r">{rupiah(k.masuk - k.keluar)}</td></tr></tfoot></table>
        <div className="total">{k.masuk - k.keluar >= 0 ? "KELEBIHAN DANA" : "KEKURANGAN DANA"} {rupiah(Math.abs(k.masuk - k.keluar))}</div>
        <TandaTangan kolom={[{ jabatan: "Bendahara", nama: inti.bendahara }, { jabatan: "Ketua Panitia", nama: inti.ketua }]} />
      </section>

      {/* BAB IV */}
      <section className="hal">
        <h2 className="bab">BAB IV<br />LAPORAN DIVISI-DIVISI</h2>
        <h3>Jadwal Imam, Kultum &amp; Kajian Sore</h3>
        {d.jadwal.length === 0 ? <Kosong>Belum ada jadwal.</Kosong> : (
          <table className="text-[9pt]"><thead><tr><th className="w-12">Malam</th><th className="w-20">Tanggal</th><th>Imam tarawih</th><th>Kultum</th><th>Kajian sore (pemateri · tema)</th></tr></thead>
            <tbody>{Array.from({ length: atur.jumlah_hari }, (_, i) => {
              const t = d.jadwal.find((j) => j.jenis === "tarawih" && j.malam === i + 1), kj = d.jadwal.find((j) => j.jenis === "kajian" && j.malam === i + 1);
              return <tr key={i}><td>{i + 1}</td><td>{tanggalPendek(tanggalTarawih(atur, i + 1))}</td><td>{t?.imam ?? "-"}</td><td>{t?.penceramah ?? "-"}</td><td>{kj ? [kj.penceramah, kj.tema].filter(Boolean).join(" · ") : ""}</td></tr>;
            })}</tbody></table>
        )}
        <h3>Perolehan Zakat Fitrah, Mal, Sedekah &amp; Fidyah</h3>
        <table><thead><tr><th>Jenis</th><th className="r">Muzakki</th><th className="r">Diterima</th><th className="r">Disalurkan</th><th className="r">Sisa</th></tr></thead>
          <tbody>{JENIS_ZAKAT.map((j) => {
            const s = stok[j.id], n = (b: number, u: number) => [b > 0 && kg(b), (u > 0 || b === 0) && rupiah(u)].filter(Boolean).join(" + ");
            return <tr key={j.id}><td>{j.label}</td><td className="r">{d.masuk.filter((m) => m.jenis === j.id).length}</td><td className="r">{n(s.masukBeras, s.masukUang)}</td><td className="r">{n(s.diambilBeras, s.diambilUang)}</td><td className="r">{n(s.masukBeras - s.diambilBeras, s.masukUang - s.diambilUang)}</td></tr>;
          })}</tbody></table>
        <p className="text-[10pt]">Zakat fitrah dari {d.masuk.filter((m) => m.jenis === "fitrah").reduce((a, m) => a + (m.jumlah_jiwa ?? 0), 0)} jiwa. Besaran: {kg(atur.zakat_beras_kg)} atau {rupiah(atur.zakat_uang)} per jiwa; fidyah {rupiah(atur.fidyah_per_hari)} per hari.</p>
        <h3>Daftar Penerima Zakat</h3>
        {d.mustahik.length === 0 ? <Kosong>Belum ada data mustahik.</Kosong> : (
          <table className="text-[9pt]"><thead><tr><th className="w-14">Kupon</th><th>Nama</th><th>Alamat</th><th>Asnaf</th><th className="r">Jiwa</th><th className="r">Menerima</th><th className="w-14">Status</th></tr></thead>
            <tbody>{[...d.mustahik].sort((a, b) => a.kode.localeCompare(b.kode)).map((m) => {
              const al = d.salur.filter((s) => s.mustahik_id === m.id), b = al.reduce((a, s) => a + s.beras_kg, 0), u = al.reduce((a, s) => a + s.nominal, 0);
              return <tr key={m.id}><td className="whitespace-nowrap font-mono">{m.kode}</td><td>{m.nama}</td><td>{m.alamat ?? "-"}</td><td>{LABEL_ASNAF[m.asnaf]}</td><td className="r">{m.jumlah_jiwa}</td><td className="r">{[b > 0 && kg(b), u > 0 && rupiah(u)].filter(Boolean).join(" + ") || "-"}</td><td>{al.length ? (al.every((s) => s.diambil_at) ? "Diambil" : "Belum") : "-"}</td></tr>;
            })}</tbody></table>
        )}
        <h3>Perlengkapan</h3>
        {d.inventaris.length === 0 ? <Kosong>Belum ada data.</Kosong> : (
          <table><thead><tr><th className="w-8">No</th><th>Barang</th><th className="r w-24">Jumlah</th><th className="w-28">Kondisi</th><th>Keterangan</th></tr></thead>
            <tbody>{[...d.inventaris].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((b, i) => <tr key={b.id}><td>{i + 1}</td><td>{b.nama}</td><td className="r">{b.jumlah} {b.satuan}</td><td>{LABEL_KONDISI[b.kondisi].label}</td><td>{[b.lokasi, b.catatan].filter(Boolean).join(" · ")}</td></tr>)}</tbody></table>
        )}
        <h3>Dokumentasi Kegiatan</h3>
        {fotoPerKegiatan.length === 0 ? <Kosong>Belum ada dokumentasi.</Kosong> : fotoPerKegiatan.map(([keg, fs]) => {
          const al = d.album.find((a) => a.kegiatan === keg);
          return (
            <div key={keg} className="mb-5" style={{ breakInside: "avoid" }}>
              <p className="mb-1.5 text-center font-bold uppercase tracking-wide text-emerald-900">{keg}</p>
              {cetakFoto && fs.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {fs.slice(0, 6).map((f) => <img key={f.id} src={f.url} alt={keg} className="aspect-[4/3] w-full rounded object-cover" />)}
                </div>
              )}
              <p className="mt-1 text-center text-[9pt] text-slate-500">{fs[0] ? tanggalPanjang(fs[0].tanggal) : ""}{fs.length > 6 ? ` · ${fs.length} foto` : ""}{al ? ` · Album lengkap: ${al.tautan}` : ""}</p>
            </div>
          );
        })}
      </section>

      {/* Penutup */}
      <section className="hal">
        <h2 className="bab">PENUTUP</h2>
        <TeksBebas kunci="lpj-penutup" awal={PENUTUP()} />
        <p className="mt-8 text-right">{MASJID.kota}, {tanggalPanjang(new Date().toISOString().slice(0, 10)).replace(/^[^,]+, /, "")}</p>
        <TandaTangan kolom={[{ jabatan: "Sekretaris", nama: inti.sekretaris }, { jabatan: "Bendahara", nama: inti.bendahara }, { jabatan: "Ketua Panitia", nama: inti.ketua }]} />
      </section>
    </div>
  );
}
