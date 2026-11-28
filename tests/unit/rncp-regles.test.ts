// Tables RNCP : valeurs de la page officielle (docs/ressources/rncp-officiel.md) et slugs du catalogue.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { A_VERIFIER, EXPERIENCES_PRO, OPTIONS, PISCINES, PREDECESSEURS, SUITE, TRONC_COMMUN, type OptionId } from '../../src/partage/rncp/regles.js'

const catalogue = new Set(
  (JSON.parse(readFileSync(new URL('../fixtures/api42/cursus-projets.json', import.meta.url), 'utf8')) as { slug: string }[]).map((p) => p.slug),
)
const option = (id: OptionId) => OPTIONS.find((o) => o.id === id)!
const blocs = (id: OptionId) => option(id).blocs.map((b) => [b.nom, b.xpMin, b.projetsMin])

test('4 options, level et événements par titre', () => {
  expect(OPTIONS.map((o) => o.id).sort()).toEqual(['rncp6-app', 'rncp6-web', 'rncp7-data', 'rncp7-sys'])
  for (const o of OPTIONS) {
    if (o.titre === 'RNCP 6') expect([o.level, o.evenements, o.equivalent]).toEqual([17, 10, 'licence'])
    else expect([o.level, o.evenements, o.equivalent]).toEqual([21, 15, 'master'])
  }
})

test('blocs et minimums de chaque option', () => {
  expect(blocs('rncp7-sys')).toEqual([['Unix/Kernel', 30000, 2], ['System administration', 50000, 3], ['Security', 50000, 3]])
  expect(blocs('rncp7-data')).toEqual([['Web - Database', 50000, 2], ['Artificial Intelligence', 70000, 3]])
  expect(blocs('rncp6-web')).toEqual([['Web', 15000, 2], ['Mobile', 10000, 2]])
  expect(blocs('rncp6-app')).toEqual([
    ['Object Oriented Programming', 10000, 2],
    ['Functional programming', 10000, 2],
    ['Imperative programming', 10000, 2],
  ])
})

test('SUITE : 10 projets, chacun avec son prédécesseur', () => {
  expect(SUITE).toHaveLength(10)
  for (const s of SUITE) expect(PREDECESSEURS[s]?.length, s).toBeGreaterThan(0)
})

test('dernier sous-projet de chaque piscine parmi ses sous-projets', () => {
  for (const [p, { sousProjets, dernier }] of Object.entries(PISCINES)) expect(sousProjets, p).toContain(dernier)
})

test('chaque slug cité est au catalogue, une piscine de PISCINES ou dans A_VERIFIER', () => {
  const cites = [
    ...OPTIONS.flatMap((o) => o.blocs.flatMap((b) => b.projets)),
    ...SUITE,
    ...TRONC_COMMUN,
    ...EXPERIENCES_PRO,
    ...Object.entries(PISCINES).flatMap(([p, v]) => [p, ...v.sousProjets, v.dernier]),
    ...Object.entries(PREDECESSEURS).flatMap(([p, v]) => [p, ...v]),
  ]
  const inconnus = cites.filter((s) => !catalogue.has(s) && !(s in PISCINES) && !A_VERIFIER.includes(s))
  expect(inconnus).toEqual([])
})
