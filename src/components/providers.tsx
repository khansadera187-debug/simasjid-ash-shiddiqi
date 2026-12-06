"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { SWRConfig } from "swr";
import { data } from "@/lib/data";
import type { Profil } from "@/lib/types";
import { ToastHost } from "./ui/toast";

interface AuthCtx {
  profil: Profil | null;
  memuat: boolean;
  segarkan: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>({ profil: null, memuat: true, segarkan: async () => {} });
export const useAuth = () => useContext(Ctx);

export function Providers({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useState<Profil | null>(null);
  const [memuat, setMemuat] = useState(true);

  const segarkan = useCallback(async () => {
    const p = await data.profilSaya().catch(() => null);
    setProfil(p);
    setMemuat(false);
  }, []);

  useEffect(() => {
    let aktif = true;
    data.profilSaya().catch(() => null).then((p) => { if (aktif) { setProfil(p); setMemuat(false); } });
    const lepas = data.onAuthChange(() => { segarkan(); });
    return () => { aktif = false; lepas(); };
  }, [segarkan]);

  return (
    <SWRConfig value={{ revalidateOnFocus: true, keepPreviousData: true }}>
      <Ctx value={{ profil, memuat, segarkan }}>
        {children}
        <ToastHost />
      </Ctx>
    </SWRConfig>
  );
}
