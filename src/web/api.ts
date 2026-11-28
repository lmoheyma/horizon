import type { DocsPage, DocsProjet, ProjetListe } from '../partage/docs'
import type { Accueil, Cluster, Me, PairsProjet, Progression, Projets } from '../partage/ecrans'

export type { Accueil, Cluster, Me, PairsProjet, Progression, Projets }

// Reponse HTTP non ok d'un endpoint : `status` distingue 401 (session perdue) de 503 (intra en panne).
export class ErreurHttp extends Error {
  constructor(public status: number, chemin: string) {
    super(`${chemin} : ${status}`)
  }
}

export async function lireMe(): Promise<Me | null> {
  const r = await fetch('/api/me', { credentials: 'same-origin' })
  if (r.status === 401) return null
  if (!r.ok) throw new Error(`/api/me : ${r.status}`)
  return (await r.json()) as Me
}

// `chemin` nomme l'endpoint dans le message d'erreur, sans les parametres.
async function lire<T>(url: string, chemin = url): Promise<T> {
  const r = await fetch(url, { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, chemin)
  return (await r.json()) as T
}

export const lireAccueil = () => lire<Accueil>('/api/accueil')
export const lireProjets = () => lire<Projets>('/api/projets')
export const lireProgression = () => lire<Progression>('/api/progression')
export const lireCluster = () => lire<Cluster>('/api/cluster')

export const lirePairsCluster = (projetId: number) =>
  lire<PairsProjet>(`/api/cluster/pairs?projet=${encodeURIComponent(String(projetId))}`, '/api/cluster/pairs')

export const lireListeDocs = async () => (await lire<{ projets: ProjetListe[] }>('/api/docs')).projets

export const lireDocsProjet = (projet: string) => lire<DocsProjet>(`/api/docs/${encodeURIComponent(projet)}`, '/api/docs')

export const lireDocsPage = (projet: string, slug: string) =>
  lire<DocsPage>(`/api/docs/${encodeURIComponent(projet)}/${encodeURIComponent(slug)}`, '/api/docs/page')
