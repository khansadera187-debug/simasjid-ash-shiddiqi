"use client";

import { useLogo } from "@/lib/hooks";

export function Logo({ className = "size-9" }: { className?: string }) {
  const logo = useLogo();
  // eslint-disable-next-line @next/next/no-img-element
  if (logo) return <img src={logo} alt="" className={`rounded-2xl object-contain ${className}`} />;
  return (
    <div className={`relative grid place-items-center rounded-2xl bg-gradient-to-br from-emerald-300/90 to-teal-600 shadow-[0_0_30px_-4px_rgb(var(--aksen-rgb)/0.8)] ${className}`}>
      <svg viewBox="0 0 32 32" className="size-[62%]" fill="none">
        <path d="M20.5 6.5a10 10 0 1 0 5 15.2A8.2 8.2 0 0 1 20.5 6.5Z" fill="#fde7b0" />
        <path d="m24 9 .9 2 2.1.3-1.5 1.5.4 2.1L24 13.9l-1.9 1 .4-2.1L21 11.3l2.1-.3.9-2Z" fill="#fde7b0" />
      </svg>
    </div>
  );
}
