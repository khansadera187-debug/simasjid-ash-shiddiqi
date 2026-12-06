/** Isi QR code pada kupon zakat. */
export const isiQR = (kode: string) => `SIMASJID-ZAKAT:${kode}`;

/** Ambil kode kupon (ZK-007) dari hasil scan atau ketikan: "7", "zk7", "SIMASJID-ZAKAT:ZK-007". */
export function kodeKupon(teks: string) {
  const m = teks.trim().toUpperCase().match(/(?:ZK-?)?(\d{1,6})\s*$/);
  return m ? `ZK-${String(Number(m[1])).padStart(3, "0")}` : null;
}
