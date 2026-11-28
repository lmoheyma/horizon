// Le dessin de l'horizon : ligne, arc pointille, soleil place selon `fraction`, trou noir a `dateFin`.
const libelle = { fontFamily: 'Geist Variable', fontWeight: 500, fontSize: 12, letterSpacing: 1 } as const

// '2026-12-07' -> '7 DÉC.'
// Date invalide -> '—' (Intl leverait RangeError).
export function dateCourte(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d).toUpperCase()
}

export function Horizon({
  fraction,
  dateFin,
  dateDebut = null,
}: {
  fraction: number
  dateFin: string | null
  dateDebut?: string | null
}) {
  // fraction bornee a [0, 1] ; NaN -> 0
  const f = Number.isNaN(fraction) ? 0 : Math.min(1, Math.max(0, fraction))
  // x suit l'etendue de l'arc (40 -> 700) ; y reste sur l'ellipse M40 330 A340 280 (centre 370, 330)
  const x = 40 + f * 660
  const y = 330 - 280 * Math.sin(Math.PI * f)
  return (
    <svg viewBox="0 0 740 400" className="w-full max-w-185">
      <defs>
        <radialGradient id="lueur">
          <stop offset="0" stopColor="#FF7A1A" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#FF7A1A" stopOpacity="0.1" />
          <stop offset="1" stopColor="#FF7A1A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="soleil">
          <stop offset="0" stopColor="#FFD9A8" />
          <stop offset="1" stopColor="#FF7A1A" />
        </radialGradient>
      </defs>
      <ellipse cx="500" cy="324" rx="240" ry="70" fill="url(#lueur)" />
      <path d="M40 330 A340 280 0 0 1 700 330" fill="none" stroke="#F2EFE6" strokeOpacity="0.18" strokeDasharray="2 6" />
      <line x1="0" y1="330" x2="740" y2="330" stroke="#F2EFE6" strokeOpacity="0.35" />
      <circle cx="40" cy="330" r="3" fill="#8E93A3" />
      <circle cx={x} cy={y} r="38" fill="none" stroke="#FF7A1A" strokeOpacity="0.35" />
      <circle cx={x} cy={y} r="26" fill="url(#soleil)" />
      {y + 38 < 318 && (
        <line x1={x} y1={y + 38} x2={x} y2="318" stroke="#FF7A1A" strokeOpacity="0.4" strokeDasharray="2 4" />
      )}
      {dateFin && (
        <>
          <circle cx="700" cy="330" r="22" fill="none" stroke="#FF4D6D" strokeOpacity="0.3" />
          <circle cx="700" cy="330" r="14" fill="#07080D" stroke="#FF4D6D" strokeWidth="1.5" />
          <text x="700" y="376" fill="#FF4D6D" textAnchor="middle" {...libelle}>
            {dateCourte(dateFin)}
          </text>
        </>
      )}
      {dateDebut && (
        <text x="40" y="356" fill="#8E93A3" {...libelle}>
          {dateCourte(dateDebut)}
        </text>
      )}
      {/* Soleil collé au trou noir : les deux libellés se chevaucheraient, la date suffit. */}
      {!(dateFin && x > 620) && (
        <text x={x} y="356" fill="#8E93A3" textAnchor="middle" {...libelle}>
          AUJOURD'HUI
        </text>
      )}
    </svg>
  )
}
