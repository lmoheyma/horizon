// Chemin le plus court vers une option RNCP : étudiant type, blocs impossibles, optimalité contre une recherche exhaustive,
// temps sur le vrai catalogue du cursus 21.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { cheminLePlusCourt, joursPourOption } from '../../src/partage/rncp/chemin.js'
import { evaluer } from '../../src/partage/rncp/evaluer.js'
import { OPTIONS, PREDECESSEURS, SUITE, type OptionId } from '../../src/partage/rncp/regles.js'
import type { Etudiant, Plan, ProjetCatalogue } from '../../src/partage/rncp/types.js'
import { parserProjet } from '../../src/server/api42/modeles.js'

const option = (id: OptionId) => OPTIONS.find((o) => o.id === id)!
const p = (slug: string, xp: number, jours: number | null = null): ProjetCatalogue => ({
  slug, nom: slug, xp, jours, seul: false, equipeMax: null, sujet: null,
})
// difficulty du catalogue du cursus 21 ; durées inconnues (14 jours).
const catalogue: ProjetCatalogue[] = [
  p('inception-of-things', 25450),
  p('42cursus-taskmaster', 9450),
  p('42cursus-ft_nmap', 15750),
  p('42cursus-zappy', 25200),
  p('42cursus-snow-crash', 9450),
  p('42cursus-rainfall', 25200),
  p('42cursus-override', 35700),
  p('ft_malcolm', 6000),
  p('work-experience-i', 42000),
  p('work-experience-ii', 63000),
  p('inception', 10042),
]
const etudiantType: Etudiant = {
  level: 21.06,
  grade: 'Transcender',
  evenementsPedago: 24,
  valides: { 'work-experience-i': 125, 'work-experience-ii': 125, 'inception-of-things': 125, inception: 100 },
  enCours: [],
}
const vide: Etudiant = { level: 0, grade: null, evenementsPedago: 0, valides: {}, enCours: [] }
const planDe = (projets: string[]): Plan => Object.fromEntries(projets.map((s) => [s, 100]))
const blocsRemplis = (id: OptionId, e: Etudiant, projets: string[], cat: ProjetCatalogue[]) =>
  evaluer(option(id), e, planDe(projets), cat).blocs.every((b) => b.rempli)

test('Étudiant type, rncp7-sys : trois blocs remplis, taskmaster en tête, Rainfall avant Override', () => {
  const c = cheminLePlusCourt(option('rncp7-sys'), etudiantType, catalogue)
  if (!c.ok) throw new Error(c.blocImpossible)
  expect([...c.projets].sort()).toEqual(
    ['42cursus-ft_nmap', '42cursus-override', '42cursus-rainfall', '42cursus-snow-crash', '42cursus-taskmaster', '42cursus-zappy'],
  )
  expect(c.jours).toBe(6 * 14)
  expect(c.projets[0]).toBe('42cursus-taskmaster') // compte dans Unix/Kernel et System administration
  expect(c.projets.indexOf('42cursus-snow-crash')).toBeLessThan(c.projets.indexOf('42cursus-rainfall'))
  expect(c.projets.indexOf('42cursus-rainfall')).toBeLessThan(c.projets.indexOf('42cursus-override'))
  expect(blocsRemplis('rncp7-sys', etudiantType, c.projets, catalogue)).toBe(true)
  expect(joursPourOption(option('rncp7-sys'), etudiantType, catalogue)).toBe(84)
})

test('un bloc que le catalogue ne peut pas remplir : blocImpossible', () => {
  const sansOverride = catalogue.filter((x) => x.slug !== '42cursus-override')
  expect(cheminLePlusCourt(option('rncp7-sys'), etudiantType, sansOverride)).toEqual({ ok: false, blocImpossible: 'securite' })
  expect(joursPourOption(option('rncp7-sys'), etudiantType, sansOverride)).toBeNull()
})

test('un slug absent du catalogue n’est jamais proposé, même comme prédécesseur', () => {
  // Sans snow-crash, Rainfall reste verrouillé : Override non plus n'est pas faisable.
  const sansSnow = catalogue.filter((x) => x.slug !== '42cursus-snow-crash')
  expect(cheminLePlusCourt(option('rncp7-sys'), etudiantType, sansSnow)).toEqual({ ok: false, blocImpossible: 'securite' })
  // Snow Crash déjà validé : Rainfall est ouvert sans être proposé.
  const e = { ...etudiantType, valides: { ...etudiantType.valides, '42cursus-snow-crash': 100 } }
  const c = cheminLePlusCourt(option('rncp7-sys'), e, sansSnow)
  if (!c.ok) throw new Error(c.blocImpossible)
  expect(c.projets).not.toContain('42cursus-snow-crash')
  expect(c.projets).toContain('42cursus-rainfall')
})

test('déterministe : même entrée, même sortie, quel que soit l’ordre du catalogue', () => {
  const a = cheminLePlusCourt(option('rncp7-sys'), etudiantType, catalogue)
  expect(cheminLePlusCourt(option('rncp7-sys'), etudiantType, catalogue)).toEqual(a)
  expect(cheminLePlusCourt(option('rncp7-sys'), etudiantType, [...catalogue].reverse())).toEqual(a)
})

test('projet en cours : 0 jour, toujours dans le chemin, signalé', () => {
  const e = { ...etudiantType, enCours: ['42cursus-ft_nmap'] }
  const c = cheminLePlusCourt(option('rncp7-sys'), e, catalogue)
  if (!c.ok) throw new Error(c.blocImpossible)
  expect(c.projets).toContain('42cursus-ft_nmap')
  expect(c.enCours).toEqual(['42cursus-ft_nmap'])
  expect(c.jours).toBe(5 * 14)
  expect(cheminLePlusCourt(option('rncp7-sys'), etudiantType, catalogue)).toMatchObject({ enCours: [] })
})

test('égalité de jours et de nombre : le plus petit ensemble de slugs gagne', () => {
  // Unix/Kernel, System administration et Suite déjà remplis ; Security : 3 projets, 50 000 XP, 10 jours chacun.
  // Les trois projets sans préfixe rapportent plus (essayés d'abord) ; les trois « 42cursus-… » suffisent aussi.
  const cat = [
    p('inception-of-things', 25450), p('42cursus-taskmaster', 9450), p('42cursus-ft_nmap', 15750), p('42cursus-zappy', 25200),
    p('activeconnect', 20000, 10), p('microforensx', 20000, 10), p('unleashthebox', 20000, 10),
    p('42cursus-boot2root', 17000, 10), p('42cursus-darkly', 17000, 10), p('42cursus-ft_shield', 17000, 10),
  ]
  const e = { ...etudiantType, valides: { 'inception-of-things': 125, '42cursus-taskmaster': 125, '42cursus-ft_nmap': 100, '42cursus-zappy': 125 } }
  const c = cheminLePlusCourt(option('rncp7-sys'), e, cat)
  expect(c).toEqual({ ok: true, projets: ['42cursus-boot2root', '42cursus-darkly', '42cursus-ft_shield'], jours: 30, enCours: [] })
})

test('blocs déjà remplis : chemin vide', () => {
  const e = { ...etudiantType, valides: { ...etudiantType.valides, ...planDe(['42cursus-taskmaster', '42cursus-ft_nmap', '42cursus-zappy', '42cursus-snow-crash', '42cursus-rainfall', '42cursus-override']) } }
  expect(cheminLePlusCourt(option('rncp7-sys'), e, catalogue)).toEqual({ ok: true, projets: [], jours: 0, enCours: [] })
})

test('Suite manquante : le chemin contient un projet de la Suite', () => {
  const e = { ...etudiantType, valides: { ...etudiantType.valides } }
  delete e.valides['inception-of-things']
  const c = cheminLePlusCourt(option('rncp7-sys'), e, catalogue)
  if (!c.ok) throw new Error(c.blocImpossible)
  expect(c.projets.some((s) => SUITE.includes(s))).toBe(true)
})

// Recherche exhaustive : tous les sous-ensembles des slugs cités, ouverts (prédécesseur validé ou dans le plan),
// qui remplissent les blocs et la Suite ; coût = somme des jours (14 si inconnus).
// Ordre : jours, puis nombre de projets, puis slugs triés.
function exhaustif(id: OptionId, e: Etudiant, cat: ProjetCatalogue[]): { jours: number; projets: string[] } | null {
  const o = option(id)
  const parSlug = new Map(cat.map((x) => [x.slug, x]))
  const slugs = [...new Set([...o.blocs.flatMap((b) => b.projets), ...SUITE, ...Object.values(PREDECESSEURS).flat()])]
    .filter((s) => parSlug.has(s) && e.valides[s] === undefined)
    .sort()
  let meilleur: { jours: number; projets: string[] } | null = null
  for (let m = 0; m < 1 << slugs.length; m++) {
    const choix = slugs.filter((_, i) => m & (1 << i))
    const ouvert = choix.every((s) => !PREDECESSEURS[s] || PREDECESSEURS[s]!.some((q) => e.valides[q] !== undefined || choix.includes(q)))
    if (!ouvert) continue
    const ev = evaluer(o, e, planDe(choix), cat)
    if (!ev.blocs.every((b) => b.rempli) || ev.conditions.find((c) => c.id === 'suite')!.etat !== 'remplie') continue
    const jours = choix.reduce((t, s) => t + (parSlug.get(s)!.jours ?? 14), 0)
    const mieux = !meilleur || jours < meilleur.jours || (jours === meilleur.jours &&
      (choix.length < meilleur.projets.length || (choix.length === meilleur.projets.length && choix.join(' ') < meilleur.projets.join(' '))))
    if (mieux) meilleur = { jours, projets: choix }
  }
  return meilleur
}

test('optimal : même chemin qu’une recherche exhaustive, départages compris', () => {
  const cat = [
    p('42cursus-taskmaster', 9450, 4), p('42cursus-ft_nmap', 15750, 2), p('42cursus-zappy', 25200, 12),
    p('42cursus-snow-crash', 9450, 6), p('42cursus-rainfall', 25200, 28), p('42cursus-override', 35700, 8),
    p('ft_malcolm', 6000, 2), p('42cursus-boot2root', 11500, 2), p('42cursus-kfs-1', 15750, 12), p('42cursus-kfs-2', 15750, 12),
    p('42cursus-cloud-1', 9450, 4), p('inception-of-things', 25450, 8), p('inception', 10042, 14), p('42cursus-malloc', 9450, 2),
  ]
  const cas: Etudiant[] = [
    { ...etudiantType, valides: { 'work-experience-i': 125 } },
    { ...etudiantType, valides: { 'inception-of-things': 125 } },
    { ...etudiantType, valides: { 'inception-of-things': 125, '42cursus-taskmaster': 100, '42cursus-snow-crash': 100 } },
    { ...etudiantType, valides: { '42cursus-kfs-1': 100, '42cursus-zappy': 125 } },
  ]
  for (const e of cas) {
    const attendu = exhaustif('rncp7-sys', e, cat)
    const c = cheminLePlusCourt(option('rncp7-sys'), e, cat)
    if (!attendu) expect(c.ok).toBe(false)
    else expect(c.ok ? { jours: c.jours, projets: [...c.projets].sort() } : c).toEqual(attendu)
  }
})

test('chaînes linéaires : aucun projet n’en ouvre deux (hypothèse de la recherche)', () => {
  const ouvreurs = Object.values(PREDECESSEURS).flat()
  expect(new Set(ouvreurs).size).toBe(ouvreurs.length)
})

// Vrai catalogue du cursus 21, tel que le serveur le construit.
const reel: ProjetCatalogue[] = (JSON.parse(readFileSync(new URL('../fixtures/api42/cursus-projets.json', import.meta.url), 'utf8')) as unknown[])
  .flatMap((b) => {
    const x = parserProjet(b, 1)
    return x ? [{ slug: x.slug, nom: x.nom, xp: x.difficulte ?? 0, jours: x.jours, seul: x.solo, equipeMax: x.equipeMax, sujet: x.sujet }] : []
  })

test('vrai catalogue : chaque option, chemin valide, uniquement des slugs du catalogue, moins d’une seconde', () => {
  const slugs = new Set(reel.map((x) => x.slug))
  for (const e of [etudiantType, vide]) {
    for (const o of OPTIONS) {
      const t0 = performance.now()
      const c = cheminLePlusCourt(o, e, reel)
      expect(performance.now() - t0).toBeLessThan(1000) // ~25 ms seul ; plafond large, la suite tourne en parallèle
      if (!c.ok) throw new Error(`${o.id} : ${c.blocImpossible}`)
      expect(c.projets.every((s) => slugs.has(s))).toBe(true)
      const ev = evaluer(o, e, planDe(c.projets), reel)
      expect(ev.blocs.every((b) => b.rempli)).toBe(true)
      expect(ev.conditions.find((x) => x.id === 'suite')!.etat).toBe('remplie')
    }
  }
})
