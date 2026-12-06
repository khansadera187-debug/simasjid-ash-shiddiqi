// Membuat ulang ikon aplikasi (favicon, ikon PWA, ikon iPhone) sesuai "tema" di masjid.config.json.
// Pakai: npm run ikon
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const akar = new URL("../", import.meta.url);
const c = JSON.parse(readFileSync(new URL("masjid.config.json", akar), "utf8"));
const WARNA = {
  zamrud: { atas: "#0f3d33", bawah: "#05130f", cahaya: "#34d399" },
  biru: { atas: "#12306a", bawah: "#040b1a", cahaya: "#38bdf8" },
};
const w = WARNA[c.tema] ?? WARNA.zamrud;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${w.atas}"/><stop offset="100%" stop-color="${w.bawah}"/></linearGradient>
    <linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4d6"/><stop offset="100%" stop-color="#e9a23b"/></linearGradient>
    <radialGradient id="g" cx="0.5" cy="0.45" r="0.5"><stop offset="0%" stop-color="${w.cahaya}" stop-opacity="0.45"/><stop offset="100%" stop-color="${w.cahaya}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="240" r="210" fill="url(#g)"/>
  <path d="M300 120a140 140 0 1 0 76 210A115 115 0 0 1 300 120Z" fill="url(#m)"/>
  <path d="m350 160 8 17 18 2.5-13 12.5 3.3 18-16.3-9-16.3 9 3.3-18-13-12.5 18-2.5 8-17Z" fill="#fff4d6"/>
</svg>
`;
writeFileSync(new URL("src/app/icon.svg", akar), svg);
for (const [file, size] of [["public/icon-192.png", 192], ["public/icon-512.png", 512], ["src/app/apple-icon.png", 180]]) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(new URL(file, akar).pathname);
}
console.log(`Ikon tema "${c.tema}" selesai dibuat.`);
