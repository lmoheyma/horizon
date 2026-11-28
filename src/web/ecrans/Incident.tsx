import { useEffect, useState } from 'react'
import { Marque } from '../composants/Marque'

const ATTENTE = 30

// L'intra ne repond pas et rien n'est en memoire : on le dit, et on reessaie seuls toutes les 30 s.
export function Incident({ reessayer }: { reessayer: () => void }) {
  const [reste, setReste] = useState(ATTENTE)
  useEffect(() => {
    const t = setInterval(() => setReste((n) => n - 1), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (reste > 0) return
    setReste(ATTENTE)
    reessayer()
  }, [reste])
  return (
    <main id="contenu-principal" className="flex min-h-dvh flex-col justify-between bg-ink px-6 py-8 pb-24 md:pb-8 lg:px-14">
      <div className="flex items-center justify-between">
        <Marque />
        <p className="font-mono text-[11px] tracking-label text-[#5C606D]">API.INTRA.42.FR · AUCUNE RÉPONSE</p>
      </div>

      {/* Sous l'horizon : la ligne, et le soleil passe dessous. */}
      <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-7 text-center">
        <div className="flex flex-col items-center gap-2" aria-hidden="true">
          <svg viewBox="0 0 320 96" className="w-72 sm:w-80">
            <line x1="16" y1="48" x2="304" y2="48" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
            <path d="M132 48 A28 28 0 0 0 188 48 Z" fill="#FF7A1A" />
          </svg>
          <span className="font-mono text-[11px] tracking-label text-[#5C606D]">SOUS L'HORIZON</span>
        </div>

        <div className="flex flex-col items-center gap-3">
          <h1 className="font-titre text-[36px] leading-[40px] font-extrabold tracking-[-0.045em] text-balance lowercase text-bone sm:text-[44px] sm:leading-[48px]">
            L’intra ne répond pas.
          </h1>
          <p className="max-w-[400px] text-[15px] leading-[23px] text-mist">
            Rien n’est perdu&nbsp;: tes données restent sur l’intra 42. Horizon réessaie automatiquement toutes les 30&nbsp;secondes.
          </p>
        </div>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
          <button
            type="button"
            onClick={reessayer}
            className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-bone px-6 font-titre text-[14px] font-bold text-ink transition-colors hover:bg-bone/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
          >
            Réessayer maintenant
          </button>
          <p className="font-mono text-[12px] text-mist tabular-nums">prochain essai dans {reste}&nbsp;s</p>
        </div>
      </div>

      <p className="text-center text-[12px] text-[#4C505C] sm:text-left">Reconnexion automatique active</p>
    </main>
  )
}
