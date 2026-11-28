// Niveau apres chaque validation : points du serveur, lisses en spline cubique monotone (Fritsch-Carlson)
// pour une courbe fluide qui ne redescend jamais entre deux validations. Zero attribut style (CSP stricte).
import type { Progression } from '../../partage/ecrans'
import { niveau } from '../format'

type Point = Progression['courbe'][number]
type XY = { x: number; y: number }

const L = 640
const H = 160
const MARGE = 10
const mois = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric', timeZone: 'Europe/Paris' })

/** Spline cubique monotone (C1, sans depassement) a travers une suite de points tries en x. */
function cheminLisse(pts: XY[]): string {
  if (pts.length === 0) return ''
  if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  if (pts.length === 2) {
    const [a, b] = pts
    const midX = ((a!.x + b!.x) / 2).toFixed(1)
    return `M ${a!.x.toFixed(1)} ${a!.y.toFixed(1)} C ${midX} ${a!.y.toFixed(1)}, ${midX} ${b!.y.toFixed(1)}, ${b!.x.toFixed(1)} ${b!.y.toFixed(1)}`
  }
  const n = pts.length
  const dx: number[] = []
  const m: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const d = Math.max(0.001, pts[i + 1]!.x - pts[i]!.x)
    dx.push(d)
    m.push((pts[i + 1]!.y - pts[i]!.y) / d)
  }
  // Tangentes initiales puis bornage de Fritsch-Carlson pour garantir la monotonicite.
  const t: number[] = new Array(n).fill(0)
  t[0] = m[0]!
  t[n - 1] = m[n - 2]!
  for (let i = 1; i < n - 1; i++) {
    t[i] = m[i - 1]! * m[i]! <= 0 ? 0 : (m[i - 1]! + m[i]!) / 2
  }
  for (let i = 0; i < n - 1; i++) {
    const mi = m[i]!
    if (mi === 0) {
      t[i] = 0
      t[i + 1] = 0
    } else {
      const a = t[i]! / mi
      const b = t[i + 1]! / mi
      const s = a * a + b * b
      if (s > 9) {
        const tau = 3 / Math.sqrt(s)
        t[i] = tau * a * mi
        t[i + 1] = tau * b * mi
      }
    }
  }

  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i]!
    const p1 = pts[i + 1]!
    const h = dx[i]!
    const c1x = p0.x + h / 3
    const c1y = p0.y + (t[i]! * h) / 3
    const c2x = p1.x - h / 3
    const c2y = p1.y - (t[i + 1]! * h) / 3
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
  }
  return d
}

export function CourbeNiveau({ points }: { points: Point[] }) {
  // Zero ou un point : le point seul sur la ligne de base, et ce qui la fera partir.
  if (points.length <= 1) {
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox={`0 0 ${L} ${H}`} aria-hidden="true" className="h-36 w-full">
          <line x1="0" y1={H - MARGE} x2={L} y2={H - MARGE} strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-white/[0.08]" />
          <circle cx={MARGE} cy={H - MARGE} r="4.5" className="fill-bone" />
        </svg>
        <p className="text-[13.5px] text-mist">Ta courbe démarre à ton premier projet validé.</p>
      </div>
    )
  }
  const t = points.map((p) => Date.parse(p.date))
  const t0 = Math.min(...t)
  const t1 = Math.max(...t)
  const niveaux = points.map((p) => p.niveau)
  const bas = Math.min(...niveaux)
  const haut = Math.max(...niveaux)
  const milieu = (bas + haut) / 2
  const versX = (instant: number) => MARGE + ((instant - t0) / (t1 - t0 || 1)) * (L - 2 * MARGE)
  const versY = (n: number) => H - MARGE - ((n - bas) / (haut - bas || 1)) * (H - 2 * MARGE)

  // Regroupe les points trop proches horizontalement (< 8 px) pour eviter les marches verticales abruptes.
  const bruts: XY[] = points.map((p, i) => ({ x: versX(t[i]!), y: versY(p.niveau) }))
  const echantillons: XY[] = [bruts[0]!]
  for (let i = 1; i < bruts.length - 1; i++) {
    const prev = echantillons[echantillons.length - 1]!
    const cur = bruts[i]!
    if (cur.x - prev.x < 8) {
      // Garde le niveau le plus haut (y le plus petit) sur le meme creneau.
      if (cur.y < prev.y) prev.y = cur.y
    } else {
      echantillons.push({ ...cur })
    }
  }
  const dernier = bruts[bruts.length - 1]!
  const avantDernier = echantillons[echantillons.length - 1]!
  if (dernier.x - avantDernier.x < 4 && echantillons.length > 1) echantillons[echantillons.length - 1] = { ...dernier }
  else if (dernier.x !== avantDernier.x || dernier.y !== avantDernier.y) echantillons.push({ ...dernier })

  const trace = cheminLisse(echantillons)
  const premier = echantillons[0]!
  const fin = echantillons[echantillons.length - 1]!
  const aire = `${trace} L ${fin.x.toFixed(1)} ${H - MARGE} L ${premier.x.toFixed(1)} ${H - MARGE} Z`

  return (
    <div className="flex flex-col gap-2 font-mono text-[11px] text-mist tabular-nums">
      <div className="flex items-stretch gap-3">
        <div className="flex w-10 shrink-0 flex-col justify-between py-0.5 text-right">
          <span>{niveau(haut)}</span>
          <span>{niveau(milieu)}</span>
          <span>{niveau(bas)}</span>
        </div>
        {/* Étiré sur toute la boîte (preserveAspectRatio="none") : les lignes restent face aux graduations à gauche.
            Les traits ne s'étirent pas (non-scaling-stroke) ; le point final est un trait de longueur nulle à bout rond, qui reste rond. */}
        <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" role="img" aria-label="Courbe du niveau" className="h-40 min-w-0 flex-1">
          <defs>
            <linearGradient id="courbe-niveau-aire" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF7A1A" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FF7A1A" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" y1={MARGE} x2={L} y2={MARGE} strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-white/[0.05]" />
          <line x1="0" y1={H / 2} x2={L} y2={H / 2} strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-white/[0.05]" />
          <line x1="0" y1={H - MARGE} x2={L} y2={H - MARGE} strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-white/[0.08]" />
          <path d={aire} fill="url(#courbe-niveau-aire)" />
          <path
            d={trace}
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-ember"
          />
          <line x1={fin.x} y1={fin.y} x2={fin.x} y2={fin.y} strokeWidth="12" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-ember" />
          <line x1={fin.x} y1={fin.y} x2={fin.x} y2={fin.y} strokeWidth="7" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-bone" />
        </svg>
      </div>
      <div className="flex justify-between pl-13">
        <span>{mois.format(t0)}</span>
        <span>{mois.format(t1)}</span>
      </div>
    </div>
  )
}
