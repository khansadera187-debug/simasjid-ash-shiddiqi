// Proyek Supabase bawaan salinan ini diambil dari masjid.config.json. URL dan publishable key memang publik
// (dipakai di browser), keamanan data dijaga oleh Row Level Security di database. Env var tetap bisa menimpa nilai ini.
// Kosongkan keduanya (config dan env) atau set NEXT_PUBLIC_DEMO=1 untuk mode demo (data contoh di browser).
import { MASJID } from "../masjid";

const DEFAULT_URL = MASJID.supabase_url;
const DEFAULT_KEY = MASJID.supabase_publishable_key;

const demo = process.env.NEXT_PUBLIC_DEMO === "1";

export const SUPABASE_URL = demo ? "" : process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
export const SUPABASE_KEY = demo
  ? ""
  : process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_KEY;
export const supabaseAktif = !!(SUPABASE_URL && SUPABASE_KEY);
