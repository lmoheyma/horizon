import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { QuotaExhausted, TokenExpired, UpstreamUnavailable } from '../../src/server/api42/erreurs.js'
import type { Me } from '../../src/server/api42/modeles.js'
import { TtlCache } from '../../src/server/cache.js'
import { cookieDe, ME, monter, NOW, sessionCookie, type Monte } from './aide.js'

const JOUR = 86400
const jour = (s: number) => new Date(Math.floor(s / JOUR) * JOUR * 1000) // minuit UTC, comme versDate

const cursus21 = (o: Partial<Me['cursus_users'][number]> = {}) => ({
  cursus_id: 21,
  level: 7.42,
  begin_at: jour(NOW - 200 * JOUR),
  blackholed_at: jour(NOW + 46 * JOUR),
  grade: null,
  ...o,
})

const moi = (m: Monte, chemin = '/api/me') => m.app.request(chemin, { headers: { cookie: sessionCookie(m) } })
const servies = (m: Monte) => m.lignes.filter((l) => l.evenement === 'requete_servie')

test('/api/me sans cookie -> 401 non_connecte', async () => {
  const m = monter()
  const r = await m.app.request('/api/me')
  expect(r.status).toBe(401)
  expect(await r.json()).toEqual({ erreur: 'non_connecte' })
  expect(m.appels.me).toEqual([])
})

test('/api/me avec cursus 21 : blackhole dans 46 jours', async () => {
  const m = monter({ me: async () => ({ ...ME, cursus_users: [cursus21()] }) })
  const r = await moi(m)
  expect(r.status).toBe(200)
  expect(await r.json()).toEqual({
    login: 'jdupont',
    imageUrl: 'https://cdn.intra.42.fr/u/jdupont.jpg',
    level: 7.42,
    blackhole: {
      date: jour(NOW + 46 * JOUR).toISOString().slice(0, 10),
      joursRestants: 46,
      debut: jour(NOW - 200 * JOUR).toISOString().slice(0, 10),
    },
    luIlYA: 0,
  })
  expect(m.appels.me).toEqual(['acc-0'])
})

test('/api/me : blackhole passe -> joursRestants negatif ; sans blackholed_at -> null', async () => {
  const passe = monter({ me: async () => ({ ...ME, cursus_users: [cursus21({ blackholed_at: jour(NOW - 3 * JOUR) })] }) })
  expect((await (await moi(passe)).json()).blackhole.joursRestants).toBe(-3)
  const sans = monter({ me: async () => ({ ...ME, cursus_users: [cursus21({ blackholed_at: null })] }) })
  expect((await (await moi(sans)).json()).blackhole).toBeNull()
})

test('/api/me sans cursus 21 -> 200, blackhole et level null', async () => {
  const m = monter({ me: async () => ({ ...ME, cursus_users: [{ ...cursus21(), cursus_id: 9 }] }) })
  const r = await moi(m)
  expect(r.status).toBe(200)
  expect(await r.json()).toMatchObject({ login: 'jdupont', level: null, blackhole: null })
})

test('/api/me deux fois en 60 s -> un seul /v2/me amont, luIlYA = age du cache', async () => {
  let t = 0
  const m = monter({}, { cache: new TtlCache({ ttl: 60, now: () => t }) })
  expect((await (await moi(m)).json()).luIlYA).toBe(0)
  t = 30.4
  expect((await (await moi(m)).json()).luIlYA).toBe(30)
  expect(m.appels.me).toEqual(['acc-0'])
  t = 61
  await moi(m)
  expect(m.appels.me).toHaveLength(2)
})

test('/api/me : 42 indisponible ou quota epuise -> 503, cookie conserve', async () => {
  for (const e of [new UpstreamUnavailable('panne'), new QuotaExhausted('quota')]) {
    const m = monter({ me: async () => { throw e } })
    const r = await moi(m)
    expect(r.status).toBe(503)
    expect(await r.json()).toEqual({ erreur: 'intra_indisponible' })
    expect(cookieDe(r, 'horizon_session')).toBeUndefined()
  }
})

test('/api/me : token refuse par 42 -> 401 et cookie efface', async () => {
  const m = monter({ me: async () => { throw new TokenExpired('401') } })
  const r = await moi(m)
  expect(r.status).toBe(401)
  expect(await r.json()).toEqual({ erreur: 'non_connecte' })
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
})

test('requete_servie : gabarit de route, jamais la query', async () => {
  const m = monter()
  await moi(m, '/api/me?x=secret')
  const [l, ...reste] = servies(m)
  expect(reste).toEqual([])
  expect(l).toMatchObject({ level: 'INFO', logger: 'web', methode: 'GET', route: '/api/me', statut: 200 })
  expect(typeof l!.duree_ms).toBe('number')
  expect(JSON.stringify(l)).not.toMatch(/secret|\?|127\.0\.0\.1/)
})

test('requete_servie : une URL sans route est regroupee en (inconnue)', async () => {
  const m = monter()
  const r = await m.app.request('/api/nope?q=1')
  expect(r.status).toBe(404)
  expect(await r.json()).toEqual({ erreur: 'inconnue' })
  await m.app.request('/robots/wp-admin', { method: 'POST' })
  expect(servies(m).map((l) => [l.route, l.statut])).toEqual([['(inconnue)', 404], ['(inconnue)', 404]])
})

test('/healthz -> ok, non journalise', async () => {
  const m = monter()
  const r = await m.app.request('/healthz')
  expect(r.status).toBe(200)
  expect(await r.text()).toBe('ok')
  expect(servies(m)).toEqual([])
})

function webDir() {
  const d = mkdtempSync(join(tmpdir(), 'horizon-'))
  writeFileSync(join(d, 'index.html'), '<!doctype html><title>Horizon</title>')
  return d
}

test('GET /projets (route SPA) -> 200 index.html', async () => {
  const m = monter({}, { webDir: webDir() })
  const r = await m.app.request('/projets')
  expect(r.status).toBe(200)
  expect(r.headers.get('content-type')).toBe('text/html; charset=utf-8')
  expect(await r.text()).toContain('<title>Horizon</title>')
})

test('?from= : arrivée depuis 42ranking journalisée sur liste fermée, valeur libre ignorée', async () => {
  const m = monter({}, { webDir: webDir() })
  expect((await m.app.request('/?from=42ranking-encart')).status).toBe(200)
  await m.app.request('/?from=42ranking-ligne')
  await m.app.request('/?from=<script>')
  await m.app.request('/')
  expect(m.lignes.filter((l) => l.evenement === 'arrivee_externe').map((l) => l.from)).toEqual(['42ranking-encart', '42ranking-ligne'])
})

test('statique : /assets/ servi tel quel, asset absent -> 404 et pas index.html', async () => {
  const d = webDir()
  const { mkdirSync } = await import('node:fs')
  mkdirSync(join(d, 'assets'))
  writeFileSync(join(d, 'assets', 'app.js'), 'export {}')
  const m = monter({}, { webDir: d })
  const r = await m.app.request('/assets/app.js')
  expect(r.status).toBe(200)
  expect(await r.text()).toBe('export {}')
  expect((await m.app.request('/assets/absent.js')).status).toBe(404)
  expect(servies(m)).toEqual([])
})

test('webDir absent : route SPA -> 404 sans planter', async () => {
  const m = monter({}, { webDir: join(tmpdir(), 'horizon-inexistant-xyz') })
  expect((await m.app.request('/projets')).status).toBe(404)
})

test('/api/me stocke en purgeOnExpiry, sous une cle sans le login en clair', async () => {
  const cache = new TtlCache({ ttl: 60 })
  const appels: { cle: string; opts: unknown }[] = []
  const getOrSet = cache.getOrSet.bind(cache)
  cache.getOrSet = ((cle: string, f: () => Promise<unknown>, opts?: unknown) => (appels.push({ cle, opts }), getOrSet(cle, f, opts as never))) as typeof cache.getOrSet
  const m = monter({}, { cache })
  expect((await moi(m)).status).toBe(200)
  expect(appels).toHaveLength(1)
  expect(appels[0]!.opts).toEqual({ purgeOnExpiry: true })
  expect(appels[0]!.cle).toMatch(/^me:/)
  expect(appels[0]!.cle).not.toContain('jdupont')
})

test('/api/avatar : 401 sans session, 400 hors cdn.intra.42.fr/users/, 200 image relayee en cache prive', async () => {
  const m = monter()
  expect((await m.app.request('/api/avatar?u=https://cdn.intra.42.fr/users/abc/small_a.jpg')).status).toBe(401)
  expect((await moi(m, '/api/avatar?u=https://evil.test/users/a.jpg')).status).toBe(400)
  expect((await moi(m, '/api/avatar?u=https://cdn.intra.42.fr/autre/a.jpg')).status).toBe(400)
  expect((await moi(m, '/api/avatar?u=https://cdn.intra.42.fr/users/../secret')).status).toBe(400)
  const ok = await moi(m, '/api/avatar?u=https://cdn.intra.42.fr/users/abc/small_a.jpg')
  expect(ok.status).toBe(200)
  expect(ok.headers.get('content-type')).toBe('image/jpeg')
  expect(ok.headers.get('cache-control')).toBe('private, max-age=300')
  expect(m.appels.avatar).toEqual(['https://cdn.intra.42.fr/users/abc/small_a.jpg'])
})

test('/api/avatar : relais refuse -> 404 jamais mis en cache', async () => {
  const m = monter({ avatar: async () => null })
  const r = await moi(m, '/api/avatar?u=https://cdn.intra.42.fr/users/abc/small_a.jpg')
  expect(r.status).toBe(404)
  expect(r.headers.get('cache-control')).toBe('no-store')
})
