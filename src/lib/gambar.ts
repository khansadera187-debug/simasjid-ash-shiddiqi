/** Perkecil logo: sisi terpanjang 512 px, PNG supaya latar transparan tetap terjaga. */
export async function kompresLogo(berkas: File, maks = 512): Promise<Blob> {
  const bmp = await createImageBitmap(berkas);
  const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal memproses logo"))), "image/png"));
}

/** Perkecil foto di HP sebelum diunggah: sisi terpanjang `maks` px, JPEG. */
export async function kompresFoto(berkas: File, maks = 1600, mutu = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(berkas, { imageOrientation: "from-image" });
  const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal memproses foto"))), "image/jpeg", mutu));
}
