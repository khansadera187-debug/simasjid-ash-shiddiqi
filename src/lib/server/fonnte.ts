import "server-only";
import type { PesanWA } from "../types";

/**
 * Gateway WhatsApp gratis lewat Fonnte (https://fonnte.com, paket Free).
 * Nomor WhatsApp masjid dihubungkan ke Fonnte dengan scan QR, lalu token disimpan
 * di env FONNTE_TOKEN (hanya di server, tidak pernah dikirim ke browser).
 */
export const gatewayAktif = () => !!process.env.FONNTE_TOKEN;

export async function kirimFonnte(pesan: PesanWA[]): Promise<{ ok: boolean; alasan?: string }> {
  const token = process.env.FONNTE_TOKEN;
  if (!token) return { ok: false, alasan: "FONNTE_TOKEN belum diatur" };
  if (!pesan.length) return { ok: true };
  const body = new FormData();
  // Jeda acak antarpesan supaya lebih aman dari pemblokiran nomor.
  body.append("data", JSON.stringify(pesan.map((p, i) => ({ target: p.target, message: p.message, delay: i === 0 ? "0" : "4-10" }))));
  body.append("countryCode", "62");
  const res = await fetch("https://api.fonnte.com/send", { method: "POST", headers: { Authorization: token }, body });
  const json = (await res.json().catch(() => ({}))) as { status?: boolean; Status?: boolean; reason?: string };
  const ok = json.status ?? json.Status ?? false;
  return ok ? { ok: true } : { ok: false, alasan: json.reason ?? `HTTP ${res.status}` };
}
