import { useEffect, useState } from 'react'

// Photo de profil ; les URLs cdn.intra.42.fr passent par le relais authentifie /api/avatar.
// Une image absente ou qui ne charge pas devient l'initiale du login.
export function Avatar({ url, login }: { url: string | null; login: string }) {
  const [casse, setCasse] = useState(false)
  useEffect(() => setCasse(false), [url])
  const base = 'flex size-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-raised'
  if (!url || casse) {
    return <span className={`${base} font-titre text-[11px] font-bold text-bone uppercase`}>{login.charAt(0)}</span>
  }
  const src = url.startsWith('https://cdn.intra.42.fr/') ? `/api/avatar?u=${encodeURIComponent(url)}` : url
  return (
    <img
      src={src}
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
