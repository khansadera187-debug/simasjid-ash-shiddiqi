"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CameraOff, CheckCircle2, XCircle, Zap } from "lucide-react";
import type QrScanner from "qr-scanner";

export interface HasilKlaim { ok: boolean; judul: string; isi?: string }

/** Kamera pemindai QR kupon. Setelah satu kupon terbaca, hasil tampil 2 detik lalu siap memindai kupon berikutnya. */
export function PindaiKupon({ klaim }: { klaim: (teks: string) => Promise<HasilKlaim> }) {
  const video = useRef<HTMLVideoElement>(null);
  const scanner = useRef<QrScanner | null>(null);
  const sibuk = useRef(false);
  const klaimRef = useRef(klaim);
  const [hasil, setHasil] = useState<HasilKlaim | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [senter, setSenter] = useState<{ ada: boolean; nyala: boolean }>({ ada: false, nyala: false });

  useEffect(() => { klaimRef.current = klaim; }, [klaim]);

  useEffect(() => {
    let batal = false;
    import("qr-scanner").then(async ({ default: Qr }) => {
      if (batal || !video.current) return;
      const s = new Qr(video.current, async (r) => {
        if (sibuk.current) return;
        sibuk.current = true;
        navigator.vibrate?.(80);
        const h = await klaimRef.current(r.data);
        setHasil(h);
        setTimeout(() => { setHasil(null); sibuk.current = false; }, 2200);
      }, { preferredCamera: "environment", highlightScanRegion: true, highlightCodeOutline: true, maxScansPerSecond: 8 });
      scanner.current = s;
      try {
        await s.start();
        const ada = await s.hasFlash();
        if (!batal) setSenter({ ada, nyala: false });
      } catch {
        if (!batal) setGalat(location.protocol === "https:" || location.hostname === "localhost"
          ? "Kamera tidak dapat dibuka. Izinkan akses kamera di browser, lalu coba lagi."
          : "Kamera hanya bisa dipakai lewat alamat https.");
      }
    });
    return () => { batal = true; scanner.current?.destroy(); scanner.current = null; };
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-black ring-1 ring-white/10">
        <video ref={video} muted playsInline className="size-full object-cover" />
        {galat && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div><CameraOff className="mx-auto mb-3 size-8 text-ink-mute" /><p className="text-sm text-ink-soft">{galat}</p></div>
          </div>
        )}
        <AnimatePresence>
          {hasil && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className={`absolute inset-0 grid place-items-center p-6 text-center backdrop-blur-md ${hasil.ok ? "bg-emerald-950/80" : "bg-rose-950/80"}`}>
              <div>
                {hasil.ok ? <CheckCircle2 className="mx-auto mb-3 size-16 text-emerald-300 drop-shadow-[0_0_20px_rgb(var(--aksen-rgb)/0.8)]" /> : <XCircle className="mx-auto mb-3 size-16 text-rose-300" />}
                <p className="text-lg font-bold">{hasil.judul}</p>
                {hasil.isi && <p className="mt-1 text-sm text-ink-soft">{hasil.isi}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {senter.ada && (
          <button aria-label="Senter" onClick={async () => { await scanner.current?.toggleFlash(); setSenter((x) => ({ ...x, nyala: !x.nyala })); }}
            className={`absolute bottom-3 right-3 grid size-11 place-items-center rounded-full backdrop-blur ${senter.nyala ? "bg-amber-300 text-amber-950" : "bg-black/50 text-white"}`}><Zap className="size-5" /></button>
        )}
      </div>
      <p className="text-center text-xs text-ink-mute">Arahkan kamera ke QR code pada kupon. Kupon yang terbaca langsung ditandai sudah diambil.</p>
    </div>
  );
}
