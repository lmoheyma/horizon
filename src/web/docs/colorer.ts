export type Segment = { genre: 'texte' | 'flag' | 'var' | 'op'; texte: string }

// var avant op avant flag : `$(…)` et `${…}` absorbent leurs flags internes.
const JETON = /(\$\$|\$\?|\$\{[^}]*\}|\$\([^)]*\)|\$[A-Za-z_]\w*)|(\|\||\||&&|;|<<|<|>>|>)|((?<![^\s])-[^\s|;&<>$]*)/g

export function colorer(commande: string): Segment[] {
  const segments: Segment[] = []
  let dernier = 0
  let fin = commande.length // apres la ligne du premier `<<` : corps du heredoc et lignes suivantes, du texte (souvent du C)
  for (const m of commande.matchAll(JETON)) {
    if (m.index >= fin) break
    if (m.index > dernier) segments.push({ genre: 'texte', texte: commande.slice(dernier, m.index) })
    segments.push({ genre: m[1] ? 'var' : m[2] ? 'op' : 'flag', texte: m[0] })
    dernier = m.index + m[0].length
    const ligne = m[0] === '<<' ? commande.indexOf('\n', m.index) : -1
    if (ligne !== -1 && ligne < fin) fin = ligne
  }
  if (dernier < commande.length) segments.push({ genre: 'texte', texte: commande.slice(dernier) })
  return segments
}
