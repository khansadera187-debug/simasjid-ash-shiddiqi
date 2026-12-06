"use client";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";

type Toast = { id: number; pesan: string; jenis: "ok" | "galat" };
let tambah: (t: Omit<Toast, "id">) => void = () => {};
export const toast = {
  ok: (pesan: string) => tambah({ pesan, jenis: "ok" }),
  galat: (pesan: string) => tambah({ pesan, jenis: "galat" }),
};

export function ToastHost() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    tambah = (t) => {
      const id = Date.now() + Math.random();
      setList((l) => [...l, { ...t, id }]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3200);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[80] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} role="status"
            initial={{ opacity: 0, y: -16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className={`glass-strong pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm ${t.jenis === "ok" ? "glow-emerald" : "ring-1 ring-rose-400/40"}`}>
            {t.jenis === "ok" ? <CheckCircle2 className="size-4 text-emerald-300" /> : <AlertTriangle className="size-4 text-rose-300" />}
            {t.pesan}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
