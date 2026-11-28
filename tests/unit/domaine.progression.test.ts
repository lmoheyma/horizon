import { expect, test } from 'vitest'
import { courbeDeNiveau } from '../../src/server/domaine/courbe.js'
import { niveauDepuisXp } from '../../src/partage/niveau.js'
import { heuresParSemaine, serieDeJours } from '../../src/server/domaine/serie.js'

test('serieDeJours et heuresParSemaine : serie active, record et 14 jours', () => {
  const maintenant = new Date('2026-10-22T12:00:00Z')
  const locations = [
    { debut: new Date('2026-10-20T09:00:00Z'), fin: new Date('2026-10-20T12:00:00Z'), hote: 'f2r1s1' },
    { debut: new Date('2026-10-21T09:00:00Z'), fin: new Date('2026-10-21T13:00:00Z'), hote: 'f2r1s1' },
    { debut: new Date('2026-10-22T09:00:00Z'), fin: null, hote: 'f2r1s1' },
  ]
  const s = serieDeJours(locations, maintenant, 'Europe/Paris')
  expect(s.jours).toBe(3)
  expect(s.record).toBe(3)
  expect(s.parJour).toHaveLength(14)
  expect(s.parJour[13]!.heures).toBe(3)
  const hebdo = heuresParSemaine(locations, maintenant, 'Europe/Paris')
  expect(hebdo).toEqual([0, 0, 0, 0, 10])
})

test('courbeDeNiveau : point initial a 0 puis monte apres chaque validation du cursus 21', () => {
  const catalogue = [
    { id: 1, nom: 'Libft', slug: 'libft', difficulte: 462, parentId: null, enfantsIds: [], examen: false, solo: true, jours: 7, equipeMax: 1, sujet: null },
    { id: 2, nom: 'Minishell', slug: 'minishell', difficulte: 2814, parentId: null, enfantsIds: [], examen: false, solo: false, jours: 21, equipeMax: 2, sujet: null },
  ]
  const pts = courbeDeNiveau(catalogue, [
    { projetId: 1, statut: 'finished', noteFinale: 100, valide: true, retriableA: null, marqueA: new Date('2026-09-01T10:00:00Z'), creeA: null, cursusIds: [21] },
    { projetId: 2, statut: 'finished', noteFinale: 125, valide: true, retriableA: null, marqueA: new Date('2026-10-15T10:00:00Z'), creeA: null, cursusIds: [21] },
  ], 4.2)
  expect(pts).toHaveLength(3)
  expect(pts[0]!.niveau).toBe(0)
  expect(pts[2]!.niveau).toBeGreaterThan(pts[1]!.niveau)
})

// L'intra compte de l'XP que le catalogue ne voit pas (bonus, arrondis) : la courbe finit au level affiche,
// les points intermediaires gardent la part d'XP de chaque validation.
test('courbeDeNiveau : recalee sur le level reel, le dernier point vaut ce level', () => {
  const catalogue = [
    { id: 1, nom: 'A', slug: 'a', difficulte: 1000, parentId: null, enfantsIds: [], examen: false, solo: true, jours: 7, equipeMax: 1, sujet: null },
    { id: 2, nom: 'B', slug: 'b', difficulte: 1000, parentId: null, enfantsIds: [], examen: false, solo: true, jours: 7, equipeMax: 1, sujet: null },
  ]
  const miens = [1, 2].map((projetId) => ({ projetId, statut: 'finished', noteFinale: 100, valide: true, retriableA: null, marqueA: new Date(`2026-09-0${projetId}T10:00:00Z`), creeA: null, cursusIds: [21] }))
  // 2 000 XP au catalogue, 4 000 XP reels : chaque validation compte double.
  const pts = courbeDeNiveau(catalogue, miens, niveauDepuisXp(4000))
  expect(pts.map((p) => p.niveau)).toEqual([0, niveauDepuisXp(2000), niveauDepuisXp(4000)])
})
