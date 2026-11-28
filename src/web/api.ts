// Client de l'API du serveur Horizon (meme origine, cookie de session).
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

export async function lireAccueil(): Promise<Accueil> {
  const r = await fetch('/api/accueil', { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/accueil')
  return (await r.json()) as Accueil
}

export async function lireProjets(): Promise<Projets> {
  const r = await fetch('/api/projets', { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/projets')
  return (await r.json()) as Projets
}

export async function lireProgression(): Promise<Progression> {
  const r = await fetch('/api/progression', { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/progression')
  return (await r.json()) as Progression
}

export async function lireCluster(): Promise<Cluster> {
  const r = await fetch('/api/cluster', { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/cluster')
  return (await r.json()) as Cluster
}

export async function lirePairsCluster(projetId: number): Promise<PairsProjet> {
  const r = await fetch(`/api/cluster/pairs?projet=${encodeURIComponent(String(projetId))}`, { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/cluster/pairs')
  return (await r.json()) as PairsProjet
}

export async function lireListeDocs(): Promise<ProjetListe[]> {
  const r = await fetch('/api/docs', { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/docs')
  return ((await r.json()) as { projets: ProjetListe[] }).projets
}

export async function lireDocsProjet(projet: string): Promise<DocsProjet> {
  const r = await fetch(`/api/docs/${encodeURIComponent(projet)}`, { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/docs')
  return (await r.json()) as DocsProjet
}

export async function lireDocsPage(projet: string, slug: string): Promise<DocsPage> {
  const r = await fetch(`/api/docs/${encodeURIComponent(projet)}/${encodeURIComponent(slug)}`, { credentials: 'same-origin' })
  if (!r.ok) throw new ErreurHttp(r.status, '/api/docs/page')
  return (await r.json()) as DocsPage
}
