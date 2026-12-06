import { kirimFonnte } from "@/lib/server/fonnte";
import { klienPengguna } from "@/lib/server/supabase";
import type { PesanWA } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ ok: false, alasan: "Belum login" }, { status: 401 });

  const sb = klienPengguna(token);
  const { data: boleh } = await sb.rpc("punya_peran", { daftar: ["ketua", "sekretaris", "bendahara"] });
  if (!boleh) return Response.json({ ok: false, alasan: "Peran Anda tidak boleh mengirim WhatsApp" }, { status: 403 });

  const { pesan } = (await req.json()) as { pesan: PesanWA[] };
  if (!Array.isArray(pesan) || pesan.length === 0 || pesan.length > 60)
    return Response.json({ ok: false, alasan: "Daftar pesan tidak valid" }, { status: 400 });
  const bersih = pesan
    .filter((p) => typeof p.target === "string" && typeof p.message === "string" && p.target.replace(/\D/g, "").length >= 9)
    .map((p) => ({ ...p, message: p.message.slice(0, 2000) }));

  const hasil = await kirimFonnte(bersih);
  if (!hasil.ok) return Response.json(hasil, { status: 502 });

  const sekarang = new Date().toISOString();
  for (const jenis of ["pengingat", "konfirmasi"] as const) {
    const ids = bersih.filter((p) => p.jenis === jenis && p.sumbangan_id).map((p) => p.sumbangan_id!);
    if (ids.length) await sb.from("sumbangan").update(jenis === "pengingat" ? { diingatkan_at: sekarang } : { dikonfirmasi_wa_at: sekarang }).in("id", ids);
  }
  return Response.json({ ok: true, terkirim: bersih.length });
}
