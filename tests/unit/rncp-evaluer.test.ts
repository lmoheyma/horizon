// Évaluation d'une option RNCP : étudiant type (valeurs relevées sur gcc.42.fr le 2026-10-24) et règles de la spec.
import { expect, test } from 'vitest'
import { evaluer, xpProjet } from '../../src/partage/rncp/evaluer.js'
import { OPTIONS, PISCINES, type OptionId } from '../../src/partage/rncp/regles.js'
import type { Etudiant, Plan, ProjetCatalogue } from '../../src/partage/rncp/types.js'

const option = (id: OptionId) => OPTIONS.find((o) => o.id === id)!
const p = (slug: string, xp: number, seul: boolean | null = false, nom = slug): ProjetCatalogue => ({
  slug, nom, xp, jours: null, seul, equipeMax: null, sujet: null,
})
// difficulty du catalogue du cursus 21 (tests/fixtures/api42/cursus-projets.json).
const catalogue: ProjetCatalogue[] = [
  p('inception-of-things', 25450, false, 'Inception Of Things'),
  p('42cursus-taskmaster', 9450),
  p('42cursus-ft_nmap', 15750),
  p('42cursus-zappy', 25200),
  p('42cursus-rainfall', 25200),
  p('42cursus-override', 35700),
  p('ft_malcolm', 6000, true),
  p('42cursus-dslr', 6000),
  p('42cursus-gomoku', 25200),
  p('work-experience-i', 42000, true),
  p('work-experience-ii', 63000, true),
  p('inception', 10042),
  p('42cursus-rush-00', 0),
  ...PISCINES['python-for-data-science']!.sousProjets.map((s, i) => p(s, 1000 * (i + 1), true)),
]
const etudiantType: Etudiant = {
  level: 21.06,
  grade: 'Transcender',
  evenementsPedago: 24,
  valides: { 'work-experience-i': 125, 'work-experience-ii': 125, 'inception-of-things': 125, '42cursus-dslr': 100, '42cursus-gomoku': 100, inception: 100 },
  enCours: [],
}
const planSys: Plan = {
  '42cursus-taskmaster': 125, '42cursus-ft_nmap': 100, '42cursus-zappy': 100,
  '42cursus-rainfall': 125, '42cursus-override': 100, ft_malcolm: 100,
}
const etats = (ev: ReturnType<typeof evaluer>) => Object.fromEntries(ev.conditions.map((c) => [c.id, c.etat]))
const bloc = (ev: ReturnType<typeof evaluer>, id: string) => ev.blocs.find((b) => b.id === id)!

test('xpProjet arrondit comme l’intra', () => {
  expect(xpProjet(catalogue[0]!, 125)).toBe(31813)
  expect(xpProjet(catalogue[1]!, 125)).toBe(11813)
})

test('Étudiant type, rncp7-sys sans plan : 6 conditions remplies, blocs incomplets', () => {
  const ev = evaluer(option('rncp7-sys'), etudiantType, {}, catalogue)
  expect(ev.conditions.map((c) => c.id)).toEqual(['tronc_commun', 'level', 'evenements', 'experiences', 'suite', 'groupe'])
  expect(ev.conditions.every((c) => c.etat === 'remplie')).toBe(true)
  expect(ev.conditions.find((c) => c.id === 'level')!.valeur).toBe('21.06 / 21')
  expect(ev.conditions.find((c) => c.id === 'suite')!.valeur).toBe('Inception Of Things')
  expect(ev.conditions.find((c) => c.id === 'experiences')!.valeur).toBe('2 / 2')
  expect(ev.level).toBe(21.06)
  expect(bloc(ev, 'sysadmin')).toMatchObject({ xp: 31813, xpMin: 50000, projets: ['inception-of-things'], projetsMin: 3, rempli: false })
  expect(bloc(ev, 'unix')).toMatchObject({ xp: 0, projets: [], projetsMin: 2, rempli: false })
  expect(bloc(ev, 'securite')).toMatchObject({ xp: 0, projets: [], projetsMin: 3, rempli: false })
  expect(ev.valide).toBe(false)
})

test('Étudiant type, rncp7-sys avec le plan : les trois blocs remplis, level monte', () => {
  const ev = evaluer(option('rncp7-sys'), etudiantType, planSys, catalogue)
  expect(bloc(ev, 'sysadmin')).toMatchObject({ xp: 59376, rempli: true })
  expect(bloc(ev, 'sysadmin').projets).toHaveLength(3)
  expect(bloc(ev, 'unix')).toMatchObject({ xp: 11813 + 25200, rempli: true })
  expect(bloc(ev, 'securite')).toMatchObject({ xp: 31500 + 35700 + 6000, rempli: true })
  expect(ev.valide).toBe(true)
  expect(ev.level).toBeGreaterThan(21.06)
})

test('un projet de deux blocs compte dans les deux', () => {
  const ev = evaluer(option('rncp7-sys'), etudiantType, { '42cursus-taskmaster': 100 }, catalogue)
  expect(bloc(ev, 'unix').projets).toEqual(['42cursus-taskmaster'])
  expect(bloc(ev, 'sysadmin').projets).toContain('42cursus-taskmaster')
})

test('une note réelle prime sur la note simulée', () => {
  const ev = evaluer(option('rncp7-sys'), etudiantType, { 'inception-of-things': 80 }, catalogue)
  expect(bloc(ev, 'sysadmin').xp).toBe(31813)
  expect(ev.level).toBe(21.06)
})

test('grade null : tronc commun et groupe à vérifier, valide faux', () => {
  const ev = evaluer(option('rncp7-sys'), { ...etudiantType, grade: null }, planSys, catalogue)
  expect(etats(ev)).toMatchObject({ tronc_commun: 'a_verifier', groupe: 'a_verifier' })
  expect(ev.valide).toBe(false)
  expect(etats(evaluer(option('rncp7-sys'), { ...etudiantType, grade: 'Learner' }, {}, catalogue)).tronc_commun).toBe('manque')
})

test('groupe : hors tronc commun, non solo, cité dans un bloc ou la Suite', () => {
  // inception (tronc commun) et un rush non solo ne comptent pas ; IoT seul ne suffit pas.
  const e = { ...etudiantType, valides: { 'inception-of-things': 125, inception: 100, '42cursus-rush-00': 100 } }
  expect(etats(evaluer(option('rncp7-sys'), e, {}, catalogue)).groupe).toBe('manque')
  expect(etats(evaluer(option('rncp7-sys'), e, { '42cursus-dslr': 100 }, catalogue)).groupe).toBe('remplie')
})

test('piscine : compte si son dernier sous-projet est validé, XP partielle sinon', () => {
  const sous = PISCINES['python-for-data-science']!.sousProjets
  const sansDernier = Object.fromEntries(sous.slice(0, 2).map((s) => [s, 100])) as Plan
  const ia = (plan: Plan) => bloc(evaluer(option('rncp7-data'), etudiantType, plan, catalogue), 'ia')
  // dslr 6000 + gomoku 25200 réels, plus 1000 + 2000.
  expect(ia(sansDernier)).toMatchObject({ xp: 6000 + 25200 + 3000, projets: ['42cursus-dslr', '42cursus-gomoku'] })
  const tous = Object.fromEntries(sous.map((s) => [s, 100])) as Plan
  expect(ia(tous)).toMatchObject({ xp: 6000 + 25200 + 15000, projets: ['python-for-data-science', '42cursus-dslr', '42cursus-gomoku'] })
})

test('expériences : alternance à vérifier, sinon manque', () => {
  const sansXp = { ...etudiantType, valides: { 'work-experience-i': 125 } }
  expect(etats(evaluer(option('rncp7-sys'), sansXp, {}, catalogue)).experiences).toBe('manque')
  const alternant = { ...sansXp, valides: { ...sansXp.valides, 'fr-alternance-rncp7-1-an': 100 } }
  expect(etats(evaluer(option('rncp7-sys'), alternant, {}, catalogue)).experiences).toBe('a_verifier')
  expect(etats(evaluer(option('rncp7-sys'), sansXp, { 'work-experience-ii': 100 }, catalogue)).experiences).toBe('remplie')
})

test('événements : inconnus à vérifier, trop peu manque', () => {
  expect(etats(evaluer(option('rncp7-sys'), { ...etudiantType, evenementsPedago: -1 }, {}, catalogue)).evenements).toBe('a_verifier')
  expect(etats(evaluer(option('rncp7-sys'), { ...etudiantType, evenementsPedago: 14 }, {}, catalogue)).evenements).toBe('manque')
})

test('un slug absent du catalogue ne compte jamais', () => {
  const ev = evaluer(option('rncp7-sys'), { ...etudiantType, valides: { ...etudiantType.valides, '42cursus-kfs-2': 125 } }, { '42cursus-kfs-1': 100 }, [])
  expect(ev.blocs.every((b) => b.xp === 0 && b.projets.length === 0)).toBe(true)
  expect(etats(ev)).toMatchObject({ suite: 'manque', experiences: 'manque', groupe: 'manque' })
  expect(ev.level).toBe(21.06)
})

test('piscine au plan : tous ses sous-projets à cette note, sous-projets validés à leur note réelle', () => {
  const sous = PISCINES['python-for-data-science']!.sousProjets
  const e = { ...etudiantType, valides: { ...etudiantType.valides, [sous[0]!]: 125 } }
  const ev = evaluer(option('rncp7-data'), e, { 'python-for-data-science': 100 }, catalogue)
  // 1000 × 1.25 réel + (2000 + 3000 + 4000 + 5000) simulés, plus dslr 6000 et gomoku 25200.
  expect(bloc(ev, 'ia')).toMatchObject({ xp: 1250 + 14000 + 6000 + 25200, projets: ['python-for-data-science', '42cursus-dslr', '42cursus-gomoku'] })
  expect(ev.level).toBeGreaterThan(21.06)
})

test('groupe : une session sans drapeau solo rend le compte à vérifier', () => {
  const cat = [...catalogue, p('42cursus-ft_ping', 4200, null)]
  const e = { ...etudiantType, valides: { 'inception-of-things': 125, '42cursus-ft_ping': 100 } }
  expect(etats(evaluer(option('rncp7-sys'), e, {}, cat)).groupe).toBe('a_verifier')
  expect(etats(evaluer(option('rncp7-sys'), e, { '42cursus-dslr': 100 }, cat)).groupe).toBe('remplie')
})

test('grades : Member rempli, grade inconnu à vérifier', () => {
  expect(etats(evaluer(option('rncp7-sys'), { ...etudiantType, grade: 'Member' }, {}, catalogue)).tronc_commun).toBe('remplie')
  const cadet = etats(evaluer(option('rncp7-sys'), { ...etudiantType, grade: 'Cadet' }, {}, catalogue))
  expect(cadet).toMatchObject({ tronc_commun: 'a_verifier', groupe: 'a_verifier' })
})
