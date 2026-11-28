// File de projets du visiteur (cursus 21) : ce qu'il fait, ce qu'il peut
// commencer, ce qui vient ensuite. Pur : l'horloge est un parametre.
import { ALTERNANCE } from '../../partage/rncp/evaluer.js'
import type { Projet, ProjetUser } from '../api42/modeles.js'

export type LigneProjet = {
  projetId: number
  nom: string
  slug: string
  xp: number // difficulte ; 0 quand le catalogue ne la donne pas
  equipe: 'seul' | 'equipe' | null
  statut: 'en_cours' | 'en_correction' | 'inscriptible' | 'retry' | 'ensuite'
  detail: string
  repousseHorizon: boolean
  debloque: string[] // noms des enfants directs
}

export type FileDeProjets = { enCours: LigneProjet[]; inscriptibles: LigneProjet[]; ensuite: LigneProjet[] }

const CURSUS = 21
const EN_COURS = new Set(['in_progress', 'searching_a_group', 'creating_group'])
const MAX_ENSUITE = 5

/** Vrai si le visiteur a ce projet en cours ou en correction : les seuls proposes par l'ecran Cluster. */
export function estEnCours(miens: ProjetUser[], projetId: number): boolean {
  return miens.some((m) => m.projetId === projetId && (EN_COURS.has(m.statut) || m.statut === 'waiting_for_correction'))
}

export function fileDeProjets(catalogue: Projet[], miens: ProjetUser[], maintenant: Date): FileDeProjets {
  const parId = new Map(catalogue.map((p) => [p.id, p]))
  const lignes = new Map<number, ProjetUser[]>()
  for (const m of miens) {
    if (m.cursusIds.includes(CURSUS)) lignes.set(m.projetId, [...(lignes.get(m.projetId) ?? []), m])
  }
  const valide = (id: number) => lignes.get(id)?.some((m) => m.valide === true) ?? false
  // Plusieurs lignes pour un projet (tentatives) : celle en cours prime, sinon la derniere.
  const actuelle = (l: ProjetUser[]) => l.find((m) => EN_COURS.has(m.statut) || m.statut === 'waiting_for_correction') ?? l[l.length - 1]!

  const ligne = (p: Projet, statut: LigneProjet['statut'], detail: string, repousseHorizon: boolean): LigneProjet => ({
    projetId: p.id,
    nom: p.nom,
    slug: p.slug,
    xp: p.difficulte ?? 0,
    equipe: p.solo === null ? null : p.solo ? 'seul' : 'equipe',
    statut,
    detail,
    repousseHorizon,
    debloque: p.enfantsIds.flatMap((id) => parId.get(id)?.nom ?? []),
  })
  const parXp = (a: LigneProjet, b: LigneProjet) => b.xp - a.xp

  const enCours: LigneProjet[] = []
  const retries: LigneProjet[] = []
  for (const [id, l] of lignes) {
    const p = parId.get(id)
    if (!p) continue
    // L'API 42 laisse parfois des examens valides en status « in_progress » (ex. Exam Rank 05/06) :
    // un examen deja valide est termine, jamais « en cours ».
    if (p.examen && valide(id)) continue
    const m = actuelle(l)
    if (EN_COURS.has(m.statut)) enCours.push(ligne(p, 'en_cours', 'En cours', false))
    else if (m.statut === 'waiting_for_correction') enCours.push(ligne(p, 'en_correction', 'En attente de correction', false))
    else if (!p.examen && !valide(id) && m.statut === 'finished' && m.retriableA !== null && m.retriableA <= maintenant) {
      retries.push(ligne(p, 'retry', `Échoué à ${m.noteFinale ?? '—'} · retry ouvert`, true))
    }
  }

  const inscriptibles: LigneProjet[] = []
  // Chaine complete des ancetres validee ; un parentId absent du catalogue coupe la chaine (ref. cassee, ignoree).
  const ancetresValides = (p: Projet): boolean => {
    const vus = new Set([p.id])
    for (let a = p.parentId === null ? undefined : parId.get(p.parentId); a && !vus.has(a.id); a = a.parentId === null ? undefined : parId.get(a.parentId)) {
      if (!valide(a.id)) return false
      vus.add(a.id)
    }
    return true
  }
  // Seuls les projets relies au graphe sont candidats : ni piscines ni modules isoles, ni contrats d'alternance.
  const relie = (p: Projet) => (p.parentId !== null || p.enfantsIds.length > 0) && !ALTERNANCE.test(p.slug)
  const estInscriptible = (p: Projet) => relie(p) && !p.examen && !lignes.has(p.id) && ancetresValides(p)
  for (const p of catalogue) if (estInscriptible(p)) inscriptibles.push(ligne(p, 'inscriptible', 'Inscriptible', true))
  inscriptibles.sort(parXp)
  retries.sort(parXp)

  const vus = new Set<number>()
  const ensuite: LigneProjet[] = []
  for (const source of [...enCours, ...inscriptibles, ...retries]) {
    for (const idEnfant of parId.get(source.projetId)!.enfantsIds) {
      const e = parId.get(idEnfant)
      if (!e || !relie(e) || e.examen || lignes.has(e.id) || estInscriptible(e) || vus.has(e.id)) continue
      vus.add(e.id)
      ensuite.push(ligne(e, 'ensuite', `Après ${source.nom}`, true))
    }
  }
  ensuite.sort(parXp)

  return { enCours, inscriptibles: [...inscriptibles, ...retries], ensuite: ensuite.slice(0, MAX_ENSUITE) }
}
