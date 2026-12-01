export function MoviePosterArtwork({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#0D1322] ${
        compact ? 'h-16 w-12 shrink-0 rounded-lg' : 'aspect-[3/4] w-full'
      }`}
    >
      <svg
        viewBox="0 0 300 400"
        className="h-full w-full object-cover"
        role="img"
        aria-label="Poster minh họa phim Hành Trình Vô Tận"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#141C33" />
            <stop offset="48%" stopColor="#4A2525" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="55%" cy="42%" r="42%">
            <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#F97316" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FF4D2E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill="url(#skyGrad)" />
        <circle cx="165" cy="165" r="130" fill="url(#sunGlow)" />
        <circle cx="165" cy="155" r="46" fill="#FDE68A" fillOpacity="0.88" />
        <path d="M0 265 Q90 225 180 260 T300 245 L300 400 L0 400 Z" fill="#18121E" />
        <path d="M0 305 Q120 270 220 305 T300 295 L300 400 L0 400 Z" fill="#0B0F19" />
        <circle cx="52" cy="54" r="1.5" fill="#F8FAFC" fillOpacity="0.7" />
        <circle cx="240" cy="48" r="1.8" fill="#F8FAFC" fillOpacity="0.6" />
        <circle cx="268" cy="98" r="1.2" fill="#FDE68A" fillOpacity="0.8" />
        <circle cx="94" cy="92" r="1.2" fill="#F8FAFC" fillOpacity="0.5" />
      </svg>

      {!compact && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/75 to-transparent p-3.5 pt-10">
          <p className="font-mono text-[10px] tracking-[0.26em] text-amber-300/90 uppercase">
            CineFlow Original Preview
          </p>
          <p className="mt-0.5 text-base font-bold tracking-wide text-white">HÀNH TRÌNH VÔ TẬN</p>
        </div>
      )}
    </div>
  )
}

export function TheaterHeroBackdrop() {
  return (
    <svg
      viewBox="0 0 600 240"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="screenAmbient" cx="76%" cy="38%" r="52%">
          <stop offset="0%" stopColor="#FB923C" stopOpacity="0.48" />
          <stop offset="45%" stopColor="#FF4D2E" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0E1424" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="miniScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#C2410C" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="leftFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#111726" stopOpacity="1" />
          <stop offset="42%" stopColor="#111726" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#111726" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      <rect width="600" height="240" fill="#111726" />
      <rect width="600" height="240" fill="url(#screenAmbient)" />

      {/* Cinema screen on the right side of the hero banner */}
      <g transform="translate(310, 22)">
        <rect
          x="0"
          y="0"
          width="266"
          height="132"
          rx="10"
          fill="url(#miniScreen)"
          stroke="#FB923C"
          strokeOpacity="0.35"
        />
        <circle cx="176" cy="58" r="28" fill="#FDE68A" fillOpacity="0.55" />
        <path d="M0 95 Q95 72 175 94 T266 86 L266 132 L0 132 Z" fill="#1C1917" fillOpacity="0.72" />
      </g>

      {/* Subtle theater seat rows silhouette */}
      <g fill="#0A0E18" fillOpacity="0.85">
        <rect x="295" y="176" width="290" height="14" rx="4" />
        <rect x="275" y="196" width="315" height="16" rx="4" />
        <rect x="255" y="218" width="340" height="20" rx="4" />
      </g>

      {/* Smooth fade to dark left panel for readable typography */}
      <rect width="600" height="240" fill="url(#leftFade)" />
    </svg>
  )
}
