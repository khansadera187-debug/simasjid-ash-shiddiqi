import { gatewayAktif } from "@/lib/server/fonnte";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ aktif: gatewayAktif(), otomatis: gatewayAktif() && !!process.env.CRON_SECRET });
}
