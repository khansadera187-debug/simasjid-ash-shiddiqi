import { kirimFonnte, gatewayAktif } from "@/lib/server/fonnte";
import { klienAdmin } from "@/lib/server/supabase";
import { pesanPengingat } from "@/lib/wa";
import { selisihHari, tambahHari } from "@/lib/format";
import type { Pengaturan, Sumbangan } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Dipanggil Vercel Cron sekali sehari (lihat vercel.json, ±08.00 WIB).
 * Mengirim pengingat WhatsApp ke donatur takjil yang bertugas BESOK.
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return Response.json({ ok: false, alasan: "Tidak diizinkan" }, { status: 401 });
  if (!gatewayAktif()) return Response.json({ ok: false, alasan: "FONNTE_TOKEN belum diatur" });
  const sb = klienAdmin();
  if (!sb) return Response.json({ ok: false, alasan: "SUPABASE_SECRET_KEY belum diatur" });

  const { data: atur } = await sb.from("pengaturan").select("*").eq("id", 1).single<Pengaturan>();
  if (!atur) return Response.json({ ok: false, alasan: "Pengaturan tidak ditemukan" });

  const hariIniWIB = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const malamBesok = selisihHari(tambahHari(hariIniWIB, 1), atur.tanggal_mulai) + 1;
  if (malamBesok < 1 || malamBesok > atur.jumlah_hari) return Response.json({ ok: true, info: "Bukan masa Ramadhan", malamBesok });

  const { data: list } = await sb.from("sumbangan").select("*")
    .eq("malam_ke", malamBesok).in("status", ["menunggu", "terkonfirmasi"]).is("diingatkan_at", null).not("no_hp", "is", null);
  const tujuan = (list ?? []) as Sumbangan[];
  if (!tujuan.length) return Response.json({ ok: true, terkirim: 0, malamBesok });

  const hasil = await kirimFonnte(tujuan.map((s) => ({ target: s.no_hp!, message: pesanPengingat(s, atur) })));
  if (!hasil.ok) return Response.json(hasil, { status: 502 });
  await sb.from("sumbangan").update({ diingatkan_at: new Date().toISOString() }).in("id", tujuan.map((s) => s.id));
  return Response.json({ ok: true, terkirim: tujuan.length, malamBesok });
}
