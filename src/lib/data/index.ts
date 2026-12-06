import { demoSource } from "./demo";
import { supabaseSource } from "./supabase";

import { supabaseAktif } from "./env";
export { supabaseAktif };
export const data = supabaseAktif ? supabaseSource : demoSource;
export { hitungRingkasan } from "./source";
