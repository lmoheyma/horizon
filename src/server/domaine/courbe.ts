// Courbe du niveau : chaque projet valide du cursus 21 ajoute son XP a la date de sa validation.
// Pur, sans horloge. Point initial a la premiere validation (niveau 0) ; aucun valide -> [].
// Recalee sur l'XP reelle de l'intra (bonus, projets hors catalogue, arrondis) : le dernier point vaut le level affiche.
import type { Projet, ProjetUser } from '../api42/modeles.js'
import { niveauDepuisXp, xpArrondi, xpDepuisNiveau } from '../../partage/niveau.js'
import { CURSUS_42 } from '../config.js'


export type PointDeCourbe = { date: string; niveau: number }

export function courbeDeNiveau(catalogue: Projet[], miens: ProjetUser[], niveauReel: number): PointDeCourbe[] {
  const parId = new Map(catalogue.map((p) => [p.id, p]))
  const valides = miens
    .filter((m) => m.valide === true && m.marqueA !== null && m.cursusIds.includes(CURSUS_42) && parId.has(m.projetId))
    .sort((a, b) => a.marqueA!.getTime() - b.marqueA!.getTime())
  if (valides.length === 0) return []
  let xp = 0
  const cumuls = valides.map((m) => (xp += xpArrondi(parId.get(m.projetId)!.difficulte ?? 0, m.noteFinale ?? 0)))
  const echelle = xp > 0 ? xpDepuisNiveau(niveauReel) / xp : 1
  return [
    { date: valides[0]!.marqueA!.toISOString(), niveau: 0 },
    ...valides.map((m, i) => ({ date: m.marqueA!.toISOString(), niveau: niveauDepuisXp(cumuls[i]! * echelle) })),
  ]
}
