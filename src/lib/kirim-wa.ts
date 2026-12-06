"use client";
import useSWR from "swr";
import { data } from "./data";
import { aksesToken } from "./data/supabase";
import type { PesanWA } from "./types";

/** Status gateway WhatsApp otomatis. Di mode demo selalu nonaktif (pakai tautan wa.me). */
export function useGatewayWA() {
  const { data: s } = useSWR(data.mode === "supabase" ? "wa-status" : null, () =>
    fetch("/api/wa/status").then((r) => r.json() as Promise<{ aktif: boolean; otomatis: boolean }>));
  return { aktif: !!s?.aktif, otomatis: !!s?.otomatis };
}

export async function kirimWA(pesan: PesanWA[]) {
  const token = await aksesToken();
  if (!token) throw new Error("Sesi berakhir, silakan masuk lagi.");
  const res = await fetch("/api/wa/kirim", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ pesan }),
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; alasan?: string; terkirim?: number };
  if (!json.ok) throw new Error(`WhatsApp gagal terkirim: ${json.alasan ?? res.status}`);
  return json.terkirim ?? pesan.length;
}
