import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "../data/env";

const URL_SB = SUPABASE_URL;

/** Klien atas nama pengguna yang login (RLS tetap berlaku). */
export const klienPengguna = (token: string) =>
  createClient(URL_SB, SUPABASE_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });

/** Klien admin untuk cron. Memakai secret key / service role key (jangan pernah dipakai di browser). */
export const klienAdmin = () => {
  const kunci = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL_SB || !kunci) return null;
  return createClient(URL_SB, kunci, { auth: { persistSession: false } });
};
