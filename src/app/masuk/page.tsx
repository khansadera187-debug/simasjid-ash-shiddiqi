"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Crown, PenLine, Wallet, HandCoins, User, FlaskConical, MailCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { Bidang, Masukan, Segmen, Tombol } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/components/providers";
import { data } from "@/lib/data";
import type { Peran } from "@/lib/types";
import { Kredit } from "@/components/kredit";
import { JUDUL_RAMADHAN } from "@/lib/masjid";

const DEMO: { peran: Peran; label: string; ket: string; ikon: typeof Crown }[] = [
  { peran: "ketua", label: "Ketua", ket: "Akses penuh", ikon: Crown },
  { peran: "bendahara", label: "Bendahara", ket: "Catat keuangan", ikon: Wallet },
  { peran: "sekretaris", label: "Sekretaris", ket: "Kelola panitia", ikon: PenLine },
  { peran: "zakat", label: "Divisi Zakat", ket: "Lihat kas", ikon: HandCoins },
  { peran: "jamaah", label: "Jamaah", ket: "Ringkasan saja", ikon: User },
];

export default function Masuk() {
  const router = useRouter();
  const { profil, segarkan } = useAuth();
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [f, setF] = useState({ nama: "", email: "", password: "" });
  const [proses, setProses] = useState(false);
  const [cekEmail, setCekEmail] = useState(false);

  useEffect(() => { if (profil) router.replace("/app"); }, [profil, router]);

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    try {
      if (mode === "masuk") await data.masuk(f.email, f.password);
      else {
        const r = await data.daftar(f.nama, f.email, f.password);
        if (r.perluKonfirmasi) { setCekEmail(true); return; }
      }
      await segarkan();
    } catch (err) { toast.galat((err as Error).message); } finally { setProses(false); }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <Link href="/" className="flex w-fit items-center gap-1 text-sm text-ink-mute hover:text-ink"><ArrowLeft className="size-4" /> Beranda</Link>
      <div className="flex flex-1 flex-col justify-center py-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo className="size-16" />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Assalamu&apos;alaikum</h1>
            <p className="mt-1 text-sm text-ink-mute">Masuk ke SiMasjid · {JUDUL_RAMADHAN}</p>
          </div>

          {data.mode === "demo" ? (
            <div className="glass border-glow rounded-[2rem] p-5">
              <div className="mb-4 flex items-start gap-3 rounded-2xl bg-amber-300/10 p-3 text-sm text-amber-100 ring-1 ring-amber-300/20">
                <FlaskConical className="mt-0.5 size-4 shrink-0" />
                <p>Mode demo: database belum dihubungkan. Pilih peran untuk mencoba aplikasi dengan data contoh.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO.map((d, i) => (
                  <motion.button key={d.peran} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05 }}
                    whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}
                    onClick={async () => { await data.masukDemo(d.peran); await segarkan(); }}
                    className={`flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-emerald-300/40 hover:bg-emerald-400/10 hover:shadow-[0_0_24px_-8px_rgb(var(--aksen-rgb)/0.8)] ${i === 0 ? "col-span-2" : ""}`}>
                    <div className="grid size-10 place-items-center rounded-xl bg-emerald-400/12 text-emerald-300"><d.ikon className="size-5" /></div>
                    <div><p className="text-sm font-semibold">{d.label}</p><p className="text-[11px] text-ink-mute">{d.ket}</p></div>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : cekEmail ? (
            <div className="glass rounded-[2rem] p-6 text-center">
              <MailCheck className="mx-auto size-10 text-emerald-300" />
              <p className="mt-3 font-semibold">Cek email Anda</p>
              <p className="mt-1 text-sm text-ink-mute">Kami mengirim tautan konfirmasi ke {f.email}. Setelah dikonfirmasi, silakan masuk.</p>
              <Tombol varian="kaca" className="mt-5" onClick={() => { setCekEmail(false); setMode("masuk"); }}>Kembali ke masuk</Tombol>
            </div>
          ) : (
            <form onSubmit={kirim} className="glass space-y-4 rounded-[2rem] p-5">
              <Segmen nilai={mode} ubah={setMode} opsi={[{ id: "masuk", label: "Masuk" }, { id: "daftar", label: "Daftar" }]} />
              <AnimatePresence initial={false}>
                {mode === "daftar" && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <Bidang label="Nama lengkap"><Masukan required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Nama Anda" /></Bidang>
                  </motion.div>
                )}
              </AnimatePresence>
              <Bidang label="Email"><Masukan required type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nama@email.com" /></Bidang>
              <Bidang label="Kata sandi"><Masukan required type="password" minLength={6} autoComplete={mode === "masuk" ? "current-password" : "new-password"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="••••••••" /></Bidang>
              <Tombol type="submit" className="w-full py-3.5" memuat={proses}>{mode === "masuk" ? "Masuk" : "Buat akun"}</Tombol>
              {mode === "daftar" && <p className="text-center text-[11px] text-ink-mute">Akun baru berperan Jamaah. Ketua dapat mengubah peran Anda setelah diverifikasi.</p>}
            </form>
          )}
        </motion.div>
      </div>
      <Kredit />
    </div>
  );
}
