/** Latar aurora lembut + pola geometris Islami tipis. Server component, murni CSS. */
export function Latar() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--permukaan-atas)_0%,var(--color-surface)_55%,var(--permukaan-bawah)_100%)]" />
      <div className="aurora-blob left-[-10%] top-[-10%] h-[55vh] w-[55vh] bg-emerald-500/50" style={{ animation: "melayang-1 18s ease-in-out infinite" }} />
      <div className="aurora-blob right-[-15%] top-[20%] h-[50vh] w-[50vh] bg-teal-400/35" style={{ animation: "melayang-2 22s ease-in-out infinite" }} />
      <div className="aurora-blob bottom-[-15%] left-[25%] h-[45vh] w-[45vh] bg-amber-400/25" style={{ animation: "melayang-3 26s ease-in-out infinite" }} />
      <svg className="absolute inset-0 h-full w-full opacity-[0.07]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="girih" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M28 4 L34 22 L52 28 L34 34 L28 52 L22 34 L4 28 L22 22 Z" fill="none" stroke="var(--color-emerald-200)" strokeWidth="0.8" />
            <circle cx="28" cy="28" r="6" fill="none" stroke="#fde68a" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#girih)" />
      </svg>
      {/* bintang berkelip */}
      {[[12, 18], [78, 9], [64, 30], [22, 62], [88, 54], [45, 12], [6, 40], [70, 76]].map(([x, y], i) => (
        <span key={i} className="absolute h-[2px] w-[2px] rounded-full bg-amber-100"
          style={{ left: `${x}%`, top: `${y}%`, animation: `kedip ${3 + (i % 4)}s ease-in-out ${i * 0.7}s infinite` }} />
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_60%,rgb(var(--permukaan-bawah-rgb)/0.8))]" />
    </div>
  );
}
