import { OPTIONS, type OptionId } from '../../partage/rncp/regles'
import type { Plan } from '../../partage/rncp/types'
import { ecrireBrut, lireBrut } from '../stockageLocal'

// Stockage navigateur uniquement, par login.
const clefObjectif = (login: string) => `horizon:objectif:${login}`
const clefPlan = (login: string) => `horizon:plan:${login}`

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
