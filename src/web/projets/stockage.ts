import { OPTIONS, type OptionId } from '../../partage/rncp/regles'
import type { Plan } from '../../partage/rncp/types'

// Stockage navigateur uniquement : localStorage peut lever (mode prive, donnees bloquees).
const clefObjectif = (login: string) => `horizon:objectif:${login}`
const clefPlan = (login: string) => `horizon:plan:${login}`

// undefined : lecture impossible. null : rien d'enregistre.
function lireBrut(clef: string): string | null | undefined {
  try {
    return localStorage.getItem(clef)
  } catch {
    return undefined
  }
}

// Une ecriture ne passe que si la lecture marche : sinon on pourrait ecraser des donnees illisibles.
function ecrireBrut(clef: string, valeur: string): void {
  if (lireBrut(clef) === undefined) return
  try {
    localStorage.setItem(clef, valeur)
  } catch {
    // stockage indisponible : le choix reste simplement non sauvegarde
  }
}

export function lireObjectif(login: string): OptionId | null {
  const brut = lireBrut(clefObjectif(login))
  const id = OPTIONS.find((o) => o.id === brut)?.id
  return id ?? null
}

export function ecrireObjectif(login: string, id: OptionId): void {
  ecrireBrut(clefObjectif(login), id)
}

export function lirePlan(login: string): Plan {
  const brut = lireBrut(clefPlan(login))
  let val: unknown
  try {
    val = JSON.parse(brut ?? 'null')
  } catch {
    return {}
  }
  // Sans prototype : un slug comme « __proto__ » reste une cle ordinaire.
  const plan: Plan = Object.create(null)
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return plan
  for (const [slug, note] of Object.entries(val)) {
    if (slug !== '' && (note === 80 || note === 100 || note === 125)) plan[slug] = note
  }
  return plan
}

export function ecrirePlan(login: string, plan: Plan): void {
  ecrireBrut(clefPlan(login), JSON.stringify(plan))
}
