// Serie de jours au cluster et heures par semaine. Module pur : l'instant courant
// est toujours un parametre, jamais Date.now().
import type { Location } from '../api42/modeles.js'

const MIN = 60_000
const HEURE = 3_600_000
const JOUR = 24 * HEURE
const FENETRE = 35 * JOUR

type Fuseau = 'Europe/Paris'

const formats = new Map<Fuseau, Intl.DateTimeFormat>()
// fr-CA donne directement YYYY-MM-DD.
function cleJour(d: Date, fuseau: Fuseau): string {
  let f = formats.get(fuseau)
  if (!f) {
    f = new Intl.DateTimeFormat('fr-CA', { timeZone: fuseau, year: 'numeric', month: '2-digit', day: '2-digit' })
    formats.set(fuseau, f)
  }
  return f.format(d)
}

// Arithmetique calendaire sur les cles (UTC : pas de DST sur un simple jour de calendrier).
const ms = (cle: string) => Date.parse(`${cle}T00:00:00Z`)
const decaler = (cle: string, n: number) => new Date(ms(cle) + n * JOUR).toISOString().slice(0, 10)
const arrondi = (h: number) => Math.round(h * 10) / 10

// Millisecondes passees par jour local, sur [maintenant - 35 j, maintenant].
// Les offsets de Paris sont des heures pleines : minuit local tombe toujours sur
// une heure UTC pleine, donc decouper par heure UTC coupe exactement a minuit
// (jours de 23 h / 25 h inclus, sans perte ni doublon).
function msParJour(locations: Location[], maintenant: Date, fuseau: Fuseau): Map<string, number> {
  const fenetre = maintenant.getTime() - FENETRE
  const tot = new Map<string, number>()
  for (const l of locations) {
    const fin = Math.min(l.fin?.getTime() ?? maintenant.getTime(), maintenant.getTime())
    let t = Math.max(l.debut.getTime(), fenetre)
    if (fin <= t) continue // fin < debut (donnee invalide) ou hors fenetre
    while (t < fin) {
      const suivant = Math.min(fin, (Math.floor(t / HEURE) + 1) * HEURE)
      const cle = cleJour(new Date(t), fuseau)
      tot.set(cle, (tot.get(cle) ?? 0) + (suivant - t))
      t = suivant
    }
  }
  return tot
}

export function serieDeJours(
  locations: Location[],
  maintenant: Date,
  fuseau: Fuseau,
): { jours: number; record: number; parJour: { jour: string; heures: number }[] } {
  const tot = msParJour(locations, maintenant, fuseau)
  const compte = (cle: string) => (tot.get(cle) ?? 0) >= MIN
  const aujourdhui = cleJour(maintenant, fuseau)

  let fin = compte(aujourdhui) ? aujourdhui : decaler(aujourdhui, -1)
  let jours = 0
  while (compte(fin)) {
    jours++
    fin = decaler(fin, -1)
  }

  let record = 0
  let courant = 0
  let precedent = ''
  for (const cle of [...tot.keys()].filter(compte).sort()) {
    courant = precedent !== '' && decaler(precedent, 1) === cle ? courant + 1 : 1
    record = Math.max(record, courant)
    precedent = cle
  }

  const parJour = Array.from({ length: 14 }, (_, i) => {
    const jour = decaler(aujourdhui, i - 13)
    return { jour, heures: arrondi((tot.get(jour) ?? 0) / HEURE) }
  })
  return { jours, record, parJour }
}

// 5 semaines (lundi a dimanche, fuseau donne), la plus ancienne d'abord ; la derniere est en cours.
export function heuresParSemaine(locations: Location[], maintenant: Date, fuseau: Fuseau): number[] {
  const tot = msParJour(locations, maintenant, fuseau)
  const aujourdhui = cleJour(maintenant, fuseau)
  const lundi = decaler(aujourdhui, -((new Date(ms(aujourdhui)).getUTCDay() + 6) % 7))
  return Array.from({ length: 5 }, (_, i) => {
    const debut = decaler(lundi, (i - 4) * 7)
    let somme = 0
    for (let j = 0; j < 7; j++) somme += tot.get(decaler(debut, j)) ?? 0
    return arrondi(somme / HEURE)
  })
}
