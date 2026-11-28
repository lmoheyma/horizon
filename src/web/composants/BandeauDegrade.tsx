import { useEffect, useRef } from 'react'

const RELECTURE_MS = 30_000

// Valeur perimee servie faute d'intra : `age` en secondes.
export function BandeauDegrade({ age }: { age: number }) {
  const minutes = Math.max(1, Math.round(age / 60))
  return (
    <div className="border-b border-white/[0.06] bg-night">
      <div className="mx-auto flex min-h-11 w-full max-w-[1160px] items-center gap-3.5 px-5 py-2.5 md:px-10">
        {/* Annonce unique : texte constant, donc pas relue a chaque relecture ni a chaque minute. */}
        <p role="status" className="sr-only">
          L'intra est saturé. Ce que tu vois est une lecture récente.
        </p>
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-mist" />
        <p className="min-w-0 flex-1 text-[13px] text-bone">L'intra est saturé. Ce que tu vois date d'il y a {minutes}&nbsp;min.</p>
        <p className="hidden text-[12.5px] text-mist md:block">On réessaie tout seuls · Les chiffres restent fiables, juste pas frais.</p>
      </div>
    </div>
  )
}

// Tant que l'ecran montre une valeur perimee, il relit son endpoint toutes les 30 s, sans repasser par le squelette.
// Un tour est saute si la relecture precedente est encore en vol, ou si l'onglet est cache.
export function useRelecture(actif: boolean, relire: () => Promise<unknown>) {
  const dernier = useRef(relire)
  const enVol = useRef(false)
  useEffect(() => {
    dernier.current = relire
  })
  useEffect(() => {
    if (!actif) return
    const t = setInterval(() => {
      if (enVol.current || document.hidden) return
      enVol.current = true
      dernier.current().finally(() => (enVol.current = false))
    }, RELECTURE_MS)
    return () => clearInterval(t)
  }, [actif])
}
