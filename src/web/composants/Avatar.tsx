import { useEffect, useState } from 'react'

// Photo de profil, toujours par le relais authentifie /api/avatar. Une image absente, hors de
// cdn.intra.42.fr (la CSP la bloquerait de toute facon) ou qui ne charge pas devient l'initiale.
const CDN = 'https://cdn.intra.42.fr/'
export function Avatar({ url, login }: { url: string | null; login: string }) {
  const [casse, setCasse] = useState(false)
  useEffect(() => setCasse(false), [url])
  const base = 'flex size-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-raised'
  if (!url || !url.startsWith(CDN) || casse) {
    return <span className={`${base} font-titre text-[11px] font-bold text-bone uppercase`}>{login.charAt(0)}</span>
  }
  return (
    <img
      src={`/api/avatar?u=${encodeURIComponent(url)}`}
      alt=""
      width={28}
      height={28}
      loading="lazy"
      decoding="async"
      onError={() => setCasse(true)}
      className={`${base} object-cover`}
    />
  )
}
