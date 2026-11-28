import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Api42 } from '../../src/server/api42/client.js'
import { UpstreamMalformed } from '../../src/server/api42/erreurs.js'
import type { Config } from '../../src/server/config.js'
import { RateLimiter } from '../../src/server/limiteur.js'
import { creerJournal } from '../../src/server/observabilite.js'

const config = { ftUid: 'u', ftSecret: 's', redirectUri: 'https://h.test/cb', ftApiBase: 'https://api.test', userAgent: 'horizon/test' } as Config
const fixture = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/api42/${n}.json`, import.meta.url), 'utf8')) as unknown[]

// fetch factice : `page` recoit le numero de page demandee et rend le corps.
function creer(page: (n: number, url: URL) => unknown) {
  const appels: URL[] = []
  const fetch = (async (url: string | URL) => {
    const u = new URL(String(url))
    appels.push(u)
    return new Response(JSON.stringify(page(Number(u.searchParams.get('page[number]') ?? 1), u)), { status: 200 })
  }) as typeof globalThis.fetch
  const api = new Api42({
    config,
    limiteur: new RateLimiter({ perHour: 1200, now: () => 0, sleep: async () => {} }),
    journal: creerJournal(() => {}, 'debug'),
    fetch,
    sleep: async () => {},
  })
  return { api, appels }
}

const projet = (id: number) => ({ id, name: `p${id}`, slug: `p-${id}`, difficulty: 1000, parent: null, children: [], exam: false, project_sessions: [] })
const lot = (n: number, debut = 1) => Array.from({ length: n }, (_, i) => projet(debut + i))

test('catalogueProjets : 2 pages de 50 puis 45 -> 145 projets en 3 requetes', async () => {
  const c = creer((n) => (n < 3 ? lot(50, n * 100) : lot(45, 300)))
  const r = await c.api.catalogueProjets('tok')
  expect(r).toHaveLength(145)
  expect(c.appels).toHaveLength(3)
  expect(c.appels[0]!.pathname).toBe('/v2/cursus/21/projects')
  expect(c.appels[0]!.searchParams.get('page[size]')).toBe('50')
})

test('catalogueProjets : au-dela de 20 pages pleines -> UpstreamMalformed', async () => {
  const c = creer((n) => lot(50, n * 100))
  await expect(c.api.catalogueProjets('tok')).rejects.toBeInstanceOf(UpstreamMalformed)
  expect(c.appels).toHaveLength(20)
})

test('catalogueProjets : une page qui n\'est pas un tableau -> UpstreamMalformed', async () => {
  const c = creer(() => ({ error: 'x' }))
  await expect(c.api.catalogueProjets('tok')).rejects.toBeInstanceOf(UpstreamMalformed)
})

test('catalogueProjets : un projet non conforme est ignore, pas fatal', async () => {
  const c = creer(() => [projet(1), { name: 'sans id' }])
  expect((await c.api.catalogueProjets('tok')).map((p) => p.id)).toEqual([1])
})

test('catalogueProjets : la fixture entiere passe le schema', async () => {
  const brut = fixture('cursus-projets')
  const c = creer((n) => brut.slice((n - 1) * 50, n * 50))
  const r = await c.api.catalogueProjets('tok', 1)
  expect(r).toHaveLength(brut.length)
  expect(r.some((p) => p.parentId !== null)).toBe(true)
  expect(r.some((p) => p.enfantsIds.length > 0)).toBe(true)
  // Lues par deux apres la premiere : au plus une page de trop.
  expect(c.appels.length - (Math.floor(brut.length / 50) + 1)).toBeLessThanOrEqual(1)
})

test('catalogueProjets : la premiere page seule, puis deux pages en vol a la fois', async () => {
  let enVol = 0
  let pic = 0
  const vus: number[] = []
  const fetch = (async (url: string | URL) => {
    const n = Number(new URL(String(url)).searchParams.get('page[number]'))
    vus.push(n)
    pic = Math.max(pic, ++enVol)
    await new Promise((r) => setTimeout(r, 5))
    enVol--
    return new Response(JSON.stringify(n < 5 ? lot(50, n * 100) : lot(10, 500)), { status: 200 })
  }) as typeof globalThis.fetch
  const api = new Api42({ config, limiteur: new RateLimiter({ perHour: 1200, now: () => 0, sleep: async () => {} }), journal: creerJournal(() => {}, 'error'), fetch, sleep: async () => {} })
  const compte = { pages: 0 }
  expect(await api.catalogueProjets('tok', null, compte)).toHaveLength(4 * 50 + 10)
  expect(pic).toBe(2)
  expect(vus).toEqual([1, 2, 3, 4, 5])
  expect(compte.pages).toBe(5)
})

test('scaleTeams : parse une correction a venir, jeCorrige selon le login', async () => {
  const st = (corrector: unknown) => ({
    id: 9,
    begin_at: '2026-11-03T14:00:00.000Z',
    corrector,
    correcteds: [{ login: 'user_2' }],
    team: { project_id: 2745, name: 'equipe' },
  })
  const c = creer(() => [st({ login: 'user_1' }), st({ login: 'user_3' }), st(null)])
  const r = await c.api.scaleTeams('tok', 'user_1')
  expect(r.map((s) => s.jeCorrige)).toEqual([true, false, false])
  expect(r[0]).toEqual({
    id: 9,
    debut: new Date('2026-11-03T14:00:00.000Z'),
    correcteurLogin: 'user_1',
    corrigesLogins: ['user_2'],
    projetId: 2745,
    nomEquipe: 'equipe',
    jeCorrige: true,
  })
  expect(r[2]!.correcteurLogin).toBeNull()
  expect(c.appels[0]!.pathname).toBe('/v2/me/scale_teams')
  expect(c.appels[0]!.searchParams.get('filter[future]')).toBe('true')
})

test('scaleTeams : team absente -> projetId et nomEquipe null ; fixture vide -> []', async () => {
  const c = creer(() => [{ id: 1, begin_at: '2026-11-03T14:00:00.000Z', corrector: null, correcteds: [] }])
  const r = await c.api.scaleTeams('tok', 'user_1')
  expect(r[0]).toMatchObject({ projetId: null, nomEquipe: null, corrigesLogins: [] })
  expect(await creer(() => fixture('scale-teams')).api.scaleTeams('tok', 'user_1')).toEqual([])
})

test('mesEvenements : id, kind et debut de chaque evenement de events-me', async () => {
  const brut = fixture('events-me') as { id: number; kind: string; begin_at: string }[]
  const c = creer(() => brut)
  const r = await c.api.mesEvenements('tok', 77)
  expect(r).toHaveLength(brut.length)
  expect(r.map((e) => e.kind)).toEqual(brut.map((e) => e.kind))
  expect(new Set(r.map((e) => e.kind))).toContain('association')
  expect(r[0]).toEqual({ id: brut[0]!.id, kind: brut[0]!.kind, debut: new Date(brut[0]!.begin_at) })
  expect(c.appels[0]!.pathname).toBe('/v2/users/77/events')
})
