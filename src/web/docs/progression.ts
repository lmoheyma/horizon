import type { DocsProjet, LienPage } from '../../partage/docs'

export type EtatConcept = 'rien' | 'lu' | 'compris'

type Stock = { lus: string[]; compris: string[] }

// Stockage navigateur uniquement : localStorage peut lever (mode prive, donnees bloquees).
const clefStock = (login: string) => `horizon:docs:${login}`

// null : lecture impossible (on n'ecrit pas par-dessus). JSON corrompu : stock vide.
function lireStock(login: string): Stock | null {
  let brut: string | null
  try {
    brut = localStorage.getItem(clefStock(login))
  } catch {
    return null
  }
  try {
    const val = JSON.parse(brut ?? 'null')
    const chaines = (v: unknown): string[] =>
      Array.isArray(v) ? v.filter((c): c is string => typeof c === 'string') : []
    return { lus: chaines(val?.lus), compris: chaines(val?.compris) }
  } catch {
    return { lus: [], compris: [] }
  }
}

export function lireEtats(login: string): Record<string, EtatConcept> {
  const stock = lireStock(login) ?? { lus: [], compris: [] }
  // Sans prototype : une cle comme « __proto__ » reste une cle ordinaire.
  const etats: Record<string, EtatConcept> = Object.create(null)
  for (const cle of stock.lus) etats[cle] = 'lu'
  for (const cle of stock.compris) etats[cle] = 'compris'
  return etats
}

// compris n'est jamais retrograde en lu.
export function marquer(login: string, cle: string, etat: 'lu' | 'compris'): void {
  const stock = lireStock(login)
  if (stock === null || stock.compris.includes(cle)) return
  if (etat === 'compris') {
    stock.compris.push(cle)
    stock.lus = stock.lus.filter((c) => c !== cle)
  } else if (!stock.lus.includes(cle)) {
    stock.lus.push(cle)
  }
  try {
    localStorage.setItem(clefStock(login), JSON.stringify(stock))
  } catch {
    // stockage indisponible : la progression reste simplement non sauvegardee
  }
}

// « Vue d'ensemble » ne peut jamais etre comprise : hors du compte et de la reprise.
export function progressionProjet(projet: Pick<DocsProjet, 'projet' | 'concepts'>, etats: Record<string, EtatConcept>) {
  const comptes = projet.concepts.filter((c) => c.slug !== 'vue-ensemble')
  const nonComprisDispo = comptes.filter((c) => c.disponible && etats[`${projet.projet}/${c.slug}`] !== 'compris')
  const premier = nonComprisDispo[0]
  return {
    compris: comptes.filter((c) => etats[`${projet.projet}/${c.slug}`] === 'compris').length,
    total: comptes.length,
    reprendre: premier ? ({ slug: premier.slug, titre: premier.titre } satisfies LienPage) : null,
    toutCompris: nonComprisDispo.length === 0 && comptes.some((c) => c.disponible),
  }
}
