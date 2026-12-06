import type { MetadataRoute } from "next";
import { JUDUL_RAMADHAN, MASJID, TEMA } from "@/lib/masjid";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `SiMasjid · ${JUDUL_RAMADHAN}`,
    short_name: "SiMasjid",
    description: `Sistem Informasi Manajemen ${MASJID.nama_masjid}`,
    start_url: "/app",
    display: "standalone",
    orientation: "portrait",
    background_color: TEMA.latar,
    theme_color: TEMA.latar,
    lang: "id",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
