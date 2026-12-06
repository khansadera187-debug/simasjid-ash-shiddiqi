import type { JenisZakat, Mustahik, ZakatMasuk, ZakatSalur } from "./types";

export const kg = (n: number) => `${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })} kg`;

export interface Stok { masukBeras: number; masukUang: number; alokasiBeras: number; alokasiUang: number; diambilBeras: number; diambilUang: number }

export function hitungStok(masuk: ZakatMasuk[], salur: ZakatSalur[]) {
  const per = {} as Record<JenisZakat, Stok>;
  for (const j of ["fitrah", "mal", "fidyah", "sedekah"] as JenisZakat[]) per[j] = { masukBeras: 0, masukUang: 0, alokasiBeras: 0, alokasiUang: 0, diambilBeras: 0, diambilUang: 0 };
  masuk.forEach((m) => { per[m.jenis].masukBeras += m.beras_kg; per[m.jenis].masukUang += m.nominal; });
  salur.forEach((s) => {
    per[s.jenis].alokasiBeras += s.beras_kg; per[s.jenis].alokasiUang += s.nominal;
    if (s.diambil_at) { per[s.jenis].diambilBeras += s.beras_kg; per[s.jenis].diambilUang += s.nominal; }
  });
  return per;
}

/** Bagi jumlah secara proporsional terhadap jumlah jiwa, dibulatkan ke kelipatan `bulat`, tanpa melebihi total. */
export function bagiRata(total: number, penerima: Mustahik[], bulat: number) {
  const jiwa = penerima.reduce((a, m) => a + m.jumlah_jiwa, 0);
  if (!jiwa || total <= 0) return new Map<string, number>();
  const per = total / jiwa;
  const hasil = new Map<string, number>();
  let sisa = total;
  for (const m of penerima) {
    const v = Math.floor((per * m.jumlah_jiwa) / bulat) * bulat;
    hasil.set(m.id, v); sisa -= v;
  }
  // Sisa pembulatan dibagikan satu kelipatan per penerima dengan jiwa terbanyak
  const urut = [...penerima].sort((a, b) => b.jumlah_jiwa - a.jumlah_jiwa);
  for (let i = 0; sisa >= bulat - 1e-9 && urut.length; i = (i + 1) % urut.length) {
    hasil.set(urut[i]!.id, hasil.get(urut[i]!.id)! + bulat); sisa -= bulat;
  }
  return hasil;
}
