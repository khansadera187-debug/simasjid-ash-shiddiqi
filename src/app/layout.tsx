import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Amiri } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { JUDUL_RAMADHAN, MASJID, NAMA_TEMA, TEMA } from "@/lib/masjid";
import { Latar } from "@/components/latar";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const amiri = Amiri({ variable: "--font-amiri", subsets: ["arabic"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: { default: `SiMasjid · ${JUDUL_RAMADHAN}`, template: "%s · SiMasjid" },
  description: `Sistem Informasi Manajemen ${MASJID.nama_masjid}: panitia, keuangan, takjil, zakat, dan LPJ ${JUDUL_RAMADHAN}.`,
  applicationName: "SiMasjid",
  appleWebApp: { capable: true, title: "SiMasjid", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: TEMA.latar,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-tema={NAMA_TEMA} className={`${jakarta.variable} ${amiri.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Latar />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
