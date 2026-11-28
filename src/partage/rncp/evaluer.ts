// Évaluation d'une option RNCP pour un étudiant et un plan simulé (spec, « Règles de calcul »).
// Pur : partagé entre le serveur et le simulateur du front.
import { niveauDepuisXp, xpArrondi, xpDepuisNiveau } from '../niveau.js'
import { EXPERIENCES_PRO, OPTIONS, PISCINES, SUITE, TRONC_COMMUN, type OptionId, type OptionRncp } from './regles.js'
import type { Etudiant, Plan, ProjetCatalogue } from './types.js'

export type EtatCondition = 'remplie' | 'manque' | 'a_verifier'
export type IdCondition = 'tronc_commun' | 'level' | 'evenements' | 'experiences' | 'suite' | 'groupe'
export type Condition = { id: IdCondition; etat: EtatCondition; valeur: string } // valeur affichable : « 21.06 / 21 », « Inception Of Things », « 2 / 2 »
export type EtatBloc = { id: string; nom: string; xp: number; xpMin: number; projets: string[]; projetsMin: number; rempli: boolean }
export type Evaluation = { option: OptionId; conditions: Condition[]; blocs: EtatBloc[]; valide: boolean; level: number }

export function xpProjet(p: ProjetCatalogue, note: number): number {
  return xpArrondi(p.xp, note)
}

// XP d'un slug du catalogue : une piscine (XP nul au catalogue) vaut la somme de ses sous-projets. `valides` : note réelle d'un
// projet validé, qui prime sur `note` (simulée). Slug ou sous-projet absent du catalogue : 0.
export function xpDeSlug(slug: string, catalogue: ProjetCatalogue[], note = 100, valides: Record<string, number> = {}): number {
  const xp = (s: string) => {
    const p = catalogue.find((c) => c.slug === s)
    return p ? xpProjet(p, valides[s] ?? note) : 0
  }
  const piscine = PISCINES[slug]
  return piscine ? piscine.sousProjets.reduce((t, s) => t + xp(s), 0) : xp(slug)
}

// Slugs cités dans un bloc d'une option ou dans la Suite (règle « groupe »).
const CITES = new Set([...SUITE, ...OPTIONS.flatMap((o) => o.blocs.flatMap((b) => b.projets))])
const TRONC = new Set(TRONC_COMMUN)
// Contrats d'alternance : des slugs du catalogue, pas des projets qu'on choisit de faire.
export const ALTERNANCE = /^(fr-alternance-|fr-apprentissage-|apprentissage-)/
const GROUPE_MIN = 2
const GRADES_APRES_TRONC = new Set(['Transcender', 'Member'])
const EXPERIENCES_MIN = 2

// Une piscine au plan (une ligne dans le simulateur) = tous ses sous-projets à cette note ; une note explicite
// d'un sous-projet prime. Le slug de la piscine est remplacé par ses sous-projets.
function deplierPiscines(plan: Plan): Plan {
  const deplie: Plan = {}
  for (const [slug, n] of Object.entries(plan)) {
    const piscine = PISCINES[slug]
    if (piscine) for (const s of piscine.sousProjets) deplie[s] ??= n
  }
  for (const [slug, n] of Object.entries(plan)) if (!PISCINES[slug]) deplie[slug] = n
  return deplie
}

export function evaluer(option: OptionRncp, e: Etudiant, planBrut: Plan, catalogue: ProjetCatalogue[]): Evaluation {
  const plan = deplierPiscines(planBrut)
  const parSlug = new Map(catalogue.map((p) => [p.slug, p]))
  // Note retenue : réelle si validé, simulée sinon ; un slug absent du catalogue ne compte jamais.
  const note = (slug: string): number | undefined => (parSlug.has(slug) ? (e.valides[slug] ?? plan[slug]) : undefined)
  const valide = (slug: string) => note(slug) !== undefined
  const xp = (slug: string) => {
    const n = note(slug)
    return n === undefined ? 0 : xpProjet(parSlug.get(slug)!, n)
  }

  const xpPlan = Object.keys(plan).filter((s) => e.valides[s] === undefined).reduce((t, s) => t + xp(s), 0)
  const level = xpPlan > 0 ? niveauDepuisXp(xpDepuisNiveau(e.level) + xpPlan) : e.level

  const blocs: EtatBloc[] = option.blocs.map((b) => {
    let total = 0
    const projets: string[] = []
    for (const slug of b.projets) {
      const piscine = PISCINES[slug]
      total += piscine ? piscine.sousProjets.reduce((t, s) => t + xp(s), 0) : xp(slug)
      if (valide(piscine ? piscine.dernier : slug)) projets.push(slug)
    }
    const rempli = total >= b.xpMin && projets.length >= b.projetsMin
    return { id: b.id, nom: b.nom, xp: total, xpMin: b.xpMin, projets, projetsMin: b.projetsMin, rempli }
  })

  // Grades connus seulement ; tout autre grade (ou aucun) n'établit rien.
  const tronc: EtatCondition = e.grade === 'Learner' ? 'manque' : e.grade && GRADES_APRES_TRONC.has(e.grade) ? 'remplie' : 'a_verifier'
  const experiences = EXPERIENCES_PRO.filter(valide).length
  const alternant = Object.keys(e.valides).some((s) => ALTERNANCE.test(s))
  const suite = SUITE.find(valide)
  const tousValides = new Set([...Object.keys(e.valides), ...Object.keys(plan)])
  const candidats = [...tousValides].filter((s) => valide(s) && !TRONC.has(s) && CITES.has(s)).map((s) => parSlug.get(s)!)
  const groupe = candidats.filter((p) => p.seul === false).length
  const groupeInconnu = candidats.some((p) => p.seul === null) // session sans drapeau solo : peut-être en groupe

  const conditions: Condition[] = [
    { id: 'tronc_commun', etat: tronc, valeur: e.grade ?? '' },
    { id: 'level', etat: level >= option.level ? 'remplie' : 'manque', valeur: `${level} / ${option.level}` },
    {
      id: 'evenements',
      etat: e.evenementsPedago < 0 ? 'a_verifier' : e.evenementsPedago >= option.evenements ? 'remplie' : 'manque',
      valeur: e.evenementsPedago < 0 ? '' : `${e.evenementsPedago} / ${option.evenements}`,
    },
    {
      id: 'experiences',
      etat: experiences >= EXPERIENCES_MIN ? 'remplie' : alternant ? 'a_verifier' : 'manque',
      valeur: `${experiences} / ${EXPERIENCES_MIN}`,
    },
    { id: 'suite', etat: suite ? 'remplie' : 'manque', valeur: suite ? parSlug.get(suite)!.nom : '' },
    {
      id: 'groupe',
      etat: tronc === 'a_verifier' ? 'a_verifier' : groupe >= GROUPE_MIN ? 'remplie' : groupeInconnu ? 'a_verifier' : 'manque',
      valeur: `${groupe} / ${GROUPE_MIN}`,
    },
  ]

  return {
    option: option.id,
    conditions,
    blocs,
    valide: conditions.every((c) => c.etat === 'remplie') && blocs.every((b) => b.rempli),
    level,
  }
}
