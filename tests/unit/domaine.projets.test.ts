import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { parserMe, parserProjet, type Projet, type ProjetUser } from '../../src/server/api42/modeles.js'
import { fileDeProjets } from '../../src/server/domaine/projets.js'

const MAINTENANT = new Date('2026-10-22T12:00:00Z')

const projet = (id: number, nom: string, p: Partial<Projet> = {}): Projet => ({
  id, nom, slug: nom.toLowerCase(), difficulte: 1000, parentId: null, enfantsIds: [], examen: false, solo: null, jours: null, equipeMax: null, sujet: null, ...p,
})
const mien = (projetId: number, statut: string, p: Partial<ProjetUser> = {}): ProjetUser => ({
  projetId, statut, noteFinale: null, valide: null, retriableA: null, marqueA: null, creeA: null, cursusIds: [21], ...p,
})
const ids = (l: { projetId: number }[]) => l.map((x) => x.projetId)

test('minishell en attente de correction -> en_correction', () => {
  const f = fileDeProjets([projet(1, 'minishell')], [mien(1, 'waiting_for_correction')], MAINTENANT)
  expect(f.enCours).toMatchObject([{ projetId: 1, statut: 'en_correction', detail: 'En attente de correction' }])
  expect(f.inscriptibles).toEqual([])
})

test('statuts de groupe -> en_cours', () => {
  const f = fileDeProjets([projet(1, 'a'), projet(2, 'b'), projet(3, 'c')], [mien(1, 'in_progress'), mien(2, 'searching_a_group'), mien(3, 'creating_group')], MAINTENANT)
  expect(f.enCours.map((l) => l.statut)).toEqual(['en_cours', 'en_cours', 'en_cours'])
  expect(f.enCours[0]!.detail).toBe('En cours')
})

test('racine du graphe (sans parent, avec enfants) -> inscriptible, tri par XP decroissant, equipe selon solo', () => {
  const f = fileDeProjets(
    [projet(1, 'Petit', { difficulte: 500, solo: false, enfantsIds: [9] }), projet(2, 'Philosophers', { difficulte: 4000, solo: true, enfantsIds: [9] }), projet(3, 'Sans', { difficulte: null, enfantsIds: [9] })],
    [],
    MAINTENANT,
  )
  expect(ids(f.inscriptibles)).toEqual([2, 1, 3])
  expect(f.inscriptibles[0]).toMatchObject({ statut: 'inscriptible', detail: 'Inscriptible', repousseHorizon: true, equipe: 'seul', xp: 4000 })
  expect(f.inscriptibles[1]!.equipe).toBe('equipe')
  expect(f.inscriptibles[2]).toMatchObject({ equipe: null, xp: 0 })
})

test('enfant d un parent non valide -> ensuite, avec le parent en detail', () => {
  const f = fileDeProjets(
    [projet(1, 'minishell', { enfantsIds: [2, 99] }), projet(2, 'cub3D', { parentId: 1 })],
    [mien(1, 'in_progress')],
    MAINTENANT,
  )
  expect(f.inscriptibles).toEqual([])
  expect(f.ensuite).toMatchObject([{ projetId: 2, statut: 'ensuite', detail: 'Après minishell', repousseHorizon: true }])
  expect(f.enCours[0]!.debloque).toEqual(['cub3D'])
})

test('un enfant ensuite n est ni examen ni deja au programme', () => {
  const f = fileDeProjets(
    [projet(1, 'p', { enfantsIds: [2, 3] }), projet(2, 'Exam', { parentId: 1, examen: true }), projet(3, 'deja', { parentId: 1 })],
    [mien(1, 'in_progress'), mien(3, 'in_progress')],
    MAINTENANT,
  )
  expect(f.ensuite).toEqual([])
})

test('orphelin (ni parent ni enfant) -> nulle part', () => {
  const f = fileDeProjets([projet(1, 'Piscine C')], [], MAINTENANT)
  expect(f).toEqual({ enCours: [], inscriptibles: [], ensuite: [] })
})

test('chaine complete : A <- B <- C, A non valide, B valide -> C non inscriptible', () => {
  const f = fileDeProjets(
    [projet(1, 'A', { enfantsIds: [2] }), projet(2, 'B', { parentId: 1, enfantsIds: [3] }), projet(3, 'C', { parentId: 2 })],
    [mien(2, 'finished', { valide: true })],
    MAINTENANT,
  )
  expect(ids(f.inscriptibles)).toEqual([1])
})

test('un examen n est jamais inscriptible', () => {
  const f = fileDeProjets([projet(1, 'Exam Rank 02', { examen: true, enfantsIds: [9] })], [], MAINTENANT)
  expect(f).toEqual({ enCours: [], inscriptibles: [], ensuite: [] })
})

test('examen deja valide mais laisse in_progress par 42 -> exclu de enCours ; non valide -> conserve', () => {
  const f = fileDeProjets(
    [
      projet(1, 'Exam Rank 05', { examen: true }),
      projet(2, 'Exam Rank 06', { examen: true }),
      projet(3, 'Exam Rank 03', { examen: true }),
    ],
    [
      mien(1, 'in_progress', { valide: true, noteFinale: 100 }),
      mien(2, 'waiting_for_correction', { valide: true, noteFinale: 100 }),
      mien(3, 'in_progress', { valide: null, noteFinale: null }),
    ],
    MAINTENANT,
  )
  expect(ids(f.enCours)).toEqual([3])
})

test('parent valide -> enfant inscriptible ; parent inconnu ignore', () => {
  const f = fileDeProjets(
    [projet(1, 'Libft', { enfantsIds: [2] }), projet(2, 'ft_printf', { parentId: 1 }), projet(3, 'orphelin', { parentId: 777 })],
    [mien(1, 'finished', { valide: true, noteFinale: 100 })],
    MAINTENANT,
  )
  expect(ids(f.inscriptibles).sort()).toEqual([2, 3])
  expect(f.ensuite).toEqual([])
})

test('Libft valide : fait, nulle part (retriableA passe, futur ou null), mais parent valide', () => {
  const cat = [projet(1, 'Libft', { enfantsIds: [2] }), projet(2, 'ft_printf', { parentId: 1, difficulte: 10 })]
  for (const retriableA of [new Date('2026-10-01T00:00:00Z'), new Date('2026-11-01T00:00:00Z'), null]) {
    const f = fileDeProjets(cat, [mien(1, 'finished', { valide: true, noteFinale: 100, retriableA })], MAINTENANT)
    expect(ids(f.inscriptibles)).toEqual([2])
    expect(f.enCours).toEqual([])
  }
})

test('echoue avec retriableA futur ou null -> nulle part', () => {
  for (const retriableA of [new Date('2026-11-01T00:00:00Z'), null]) {
    const f = fileDeProjets([projet(1, 'Libft', { enfantsIds: [2] }), projet(2, 'x', { parentId: 1 })], [mien(1, 'finished', { valide: false, retriableA })], MAINTENANT)
    expect(ids(f.inscriptibles)).toEqual([])
  }
})

test('retry d un projet echoue ; son enfant reste bloque', () => {
  const f = fileDeProjets(
    [projet(1, 'Libft', { enfantsIds: [2] }), projet(2, 'ft_printf', { parentId: 1 })],
    [mien(1, 'finished', { valide: false, noteFinale: 40, retriableA: new Date('2026-10-01T00:00:00Z') })],
    MAINTENANT,
  )
  expect(f.inscriptibles).toMatchObject([{ projetId: 1, statut: 'retry', detail: 'Échoué à 40 · retry ouvert', repousseHorizon: true }])
  expect(f.ensuite).toMatchObject([{ projetId: 2, detail: 'Après Libft' }])
})

test('seules les lignes du cursus 21 comptent', () => {
  const f = fileDeProjets([projet(1, 'p', { enfantsIds: [9] })], [mien(1, 'in_progress', { cursusIds: [9] })], MAINTENANT)
  expect(ids(f.inscriptibles)).toEqual([1])
  expect(f.enCours).toEqual([])
})

test('tout valide -> trois listes vides', () => {
  const f = fileDeProjets(
    [projet(1, 'a', { enfantsIds: [2] }), projet(2, 'b', { parentId: 1 })],
    [mien(1, 'finished', { valide: true }), mien(2, 'finished', { valide: true })],
    MAINTENANT,
  )
  expect(f).toEqual({ enCours: [], inscriptibles: [], ensuite: [] })
})

test('ensuite : dedoublonne, tri XP decroissant, 5 max', () => {
  const enfants = [10, 11, 12, 13, 14, 15, 16].map((id) => projet(id, `e${id}`, { parentId: 1, difficulte: id * 100 }))
  const f = fileDeProjets([projet(1, 'p', { enfantsIds: [10, 11, 12, 13, 14, 15, 16, 10] }), ...enfants], [mien(1, 'in_progress')], MAINTENANT)
  expect(ids(f.ensuite)).toEqual([16, 15, 14, 13, 12])
})

test('fixtures reelles : file coherente', () => {
  const lire = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/api42/${n}.json`, import.meta.url), 'utf8')) as unknown
  const catalogue = (lire('cursus-projets') as unknown[]).flatMap((b) => parserProjet(b, null) ?? [])
  const me = parserMe(lire('me'))!
  const f = fileDeProjets(catalogue, me.projects_users, MAINTENANT)

  const relies = catalogue.filter((p) => p.parentId !== null || p.enfantsIds.length > 0).length
  const tous = [...f.enCours, ...f.inscriptibles, ...f.ensuite]
  expect(new Set(ids(tous)).size).toBe(tous.length)
  const parId = new Map(catalogue.map((p) => [p.id, p]))
  // Un examen en cours est une activite reelle du visiteur : il reste dans enCours, jamais ailleurs.
  expect([...f.inscriptibles, ...f.ensuite].some((l) => parId.get(l.projetId)!.examen)).toBe(false)
  const valides = new Set(me.projects_users.filter((m) => m.cursusIds.includes(21) && m.valide === true).map((m) => m.projetId))
  for (const l of f.inscriptibles.filter((x) => x.statut === 'inscriptible')) {
    for (let a = parId.get(parId.get(l.projetId)!.parentId ?? -1); a; a = parId.get(a.parentId ?? -1)) expect(valides.has(a.id)).toBe(true)
  }
})

test('retry sans note finale -> « — » plutot que null', () => {
  const g = fileDeProjets(
    [projet(1, 'Libft', { enfantsIds: [2] }), projet(2, 'ft_printf', { parentId: 1 })],
    [mien(1, 'finished', { valide: false, noteFinale: null, retriableA: new Date('2026-10-01T00:00:00Z') })],
    MAINTENANT,
  )
  expect(g.inscriptibles[0]!.detail).toBe('Échoué à — · retry ouvert')
})

test('contrat d alternance : jamais inscriptible ni ensuite, meme relie au graphe', () => {
  const f = fileDeProjets(
    [
      projet(1, 'FR - Alternance - RNCP7 - 2 ans', { slug: 'fr-alternance-rncp7-2-ans', difficulte: 180000, enfantsIds: [2] }),
      projet(2, 'Evaluation entreprise finale', { parentId: 1 }),
      projet(3, 'Philosophers', { enfantsIds: [9] }),
    ],
    [],
    MAINTENANT,
  )
  expect(ids(f.inscriptibles)).toEqual([3])
  expect(ids(f.ensuite)).toEqual([])
})
