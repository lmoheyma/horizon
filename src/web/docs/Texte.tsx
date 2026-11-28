import type { ReactNode } from 'react'
import { Link } from 'react-router'

const INLINE = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g

// Syntaxe inline : `code`, **gras**, [libelle](https://…) ou [libelle](/comprendre/…). Jamais de HTML brut.
const LIEN = 'rounded-sm text-ember underline underline-offset-2 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'
export function Texte({ texte }: { texte: string }) {
  const noeuds: ReactNode[] = []
  let dernier = 0
  for (const m of texte.matchAll(INLINE)) {
    if (m.index > dernier) noeuds.push(texte.slice(dernier, m.index))
    const k = m.index
    if (m[1] !== undefined) noeuds.push(<code key={k} translate="no" className="rounded-sm bg-night px-1.5 py-0.5 font-mono text-[0.9em] text-bone">{m[1]}</code>)
    else if (m[2] !== undefined) noeuds.push(<strong key={k} className="font-medium text-bone">{m[2]}</strong>)
    else if (m[4].startsWith('https://'))
      noeuds.push(<a key={k} href={m[4]} target="_blank" rel="noopener noreferrer" className={LIEN}>{m[3]}</a>)
    else if (m[4].startsWith('/comprendre/')) noeuds.push(<Link key={k} to={m[4]} className={LIEN}>{m[3]}</Link>)
    else noeuds.push(m[3])
    dernier = m.index + m[0].length
  }
  if (dernier < texte.length) noeuds.push(texte.slice(dernier))
  return <>{noeuds}</>
}
