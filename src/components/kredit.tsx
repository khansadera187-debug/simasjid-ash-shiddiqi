import { PEMBUAT } from "@/lib/masjid";

/** Baris kecil nama pembuat aplikasi. */
export function Kredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-center text-[11px] text-ink-mute ${className}`}>
      SiMasjid dibuat oleh {PEMBUAT.nama} ·{" "}
      <a href={`mailto:${PEMBUAT.email}`} className="underline decoration-white/20 underline-offset-2 hover:text-ink">{PEMBUAT.email}</a>
    </p>
  );
}
