import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { Api42 } from '../../src/server/api42/client.js'
import { creerApp, type Deps } from '../../src/server/app.js'
import { TtlCache } from '../../src/server/cache.js'
import type { Config } from '../../src/server/config.js'
import { creerJournal } from '../../src/server/observabilite.js'
import { CodecSession, NoncesUtilises, SessionsFermees } from '../../src/server/session.js'

const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://cdn.intra.42.fr data:; " +
  "connect-src 'self'; font-src 'self'; form-action 'self' https://api.intra.42.fr; object-src 'none'; " +
  "base-uri 'none'; frame-ancestors 'none'"

function app(peer: string, now: () => number = () => 1_000) {
  const cle = randomBytes(32)
  const config = { ftUid: 'uid', sessionKey: cle, redirectUri: 'https://h.test/auth/callback', ftApiBase: 'https://api.test' } as Config
  const deps: Deps = {
    config,
    api: {} as Api42,
    cache: new TtlCache({ ttl: 60 }),
    codec: new CodecSession(cle),
    nonces: new NoncesUtilises(),
    fermees: new SessionsFermees(),
    journal: creerJournal(() => {}, 'error'),
    now,
    peer: () => peer,
  }
  return creerApp(deps)
}

test('tous les en-tetes de securite sur /healthz', async () => {
  const r = await app('127.0.0.1').request('/healthz')
  expect(r.status).toBe(200)
  expect(await r.text()).toBe('ok')
  expect(r.headers.get('content-security-policy')).toBe(CSP)
  expect(r.headers.get('x-content-type-options')).toBe('nosniff')
  expect(r.headers.get('x-frame-options')).toBe('DENY')
  expect(r.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
  expect(r.headers.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains')
  expect(r.headers.get('cross-origin-opener-policy')).toBe('same-origin')
  expect(r.headers.get('cache-control')).toBe('no-store, private')
})

test('Cache-Control : no-store sur /api/me, public sous /assets/', async () => {
  const a = app('127.0.0.1')
  expect((await a.request('/api/me')).headers.get('cache-control')).toBe('no-store, private')
  expect((await a.request('/assets/x.js')).headers.get('cache-control')).toBe('public, max-age=3600')
})

const login = (a: ReturnType<typeof app>, headers: Record<string, string> = {}) => a.request('/login', { headers })

test('11e /login en 60 s depuis la meme cle -> 429 avec Retry-After: 60', async () => {
  const a = app('203.0.113.9')
  for (let i = 0; i < 10; i++) expect((await login(a)).status).not.toBe(429)
  const r = await login(a)
  expect(r.status).toBe(429)
  expect(r.headers.get('retry-after')).toBe('60')
  // l'en-tete de securite s'applique aussi au refus
  expect(r.headers.get('content-security-policy')).toBe(CSP)
})

test('/login et /auth/callback partagent le meme seau', async () => {
  const a = app('203.0.113.9')
  for (let i = 0; i < 5; i++) await login(a)
  for (let i = 0; i < 5; i++) expect((await a.request('/auth/callback')).status).not.toBe(429)
  expect((await a.request('/auth/callback')).status).toBe(429)
})

test('la fenetre glisse : apres 60 s la cle repart a zero', async () => {
  let t = 1_000
  const a = app('203.0.113.9', () => t)
  for (let i = 0; i < 10; i++) await login(a)
  expect((await login(a)).status).toBe(429)
  t += 61
  expect((await login(a)).status).not.toBe(429)
})

test('pair non loopback : X-Forwarded-For et X-Real-IP ignores', async () => {
  const a = app('203.0.113.9')
  for (let i = 0; i < 10; i++) await login(a, { 'x-forwarded-for': `10.0.0.${i}`, 'x-real-ip': `10.1.0.${i}` })
  expect((await login(a, { 'x-forwarded-for': '10.0.0.99', 'x-real-ip': '10.1.0.99' })).status).toBe(429)
})

test('pair loopback : la DERNIERE entree de X-Forwarded-For fait la cle, jamais la premiere', async () => {
  const a = app('127.0.0.1')
  // Un client qui fait tourner la premiere entree ne s'offre pas de nouveau seau.
  for (let i = 0; i < 10; i++) await login(a, { 'x-forwarded-for': `10.0.0.${i}, 198.51.100.7` })
  expect((await login(a, { 'x-forwarded-for': '10.0.0.99, 198.51.100.7' })).status).toBe(429)
  // Une autre derniere entree est un autre visiteur.
  expect((await login(a, { 'x-forwarded-for': '198.51.100.8' })).status).not.toBe(429)
})

test('pair loopback : X-Real-IP prefere a X-Forwarded-For', async () => {
  const a = app('127.0.0.1')
  for (let i = 0; i < 10; i++) await login(a, { 'x-real-ip': '198.51.100.1', 'x-forwarded-for': `10.0.0.${i}` })
  expect((await login(a, { 'x-real-ip': '198.51.100.1', 'x-forwarded-for': '10.9.9.9' })).status).toBe(429)
  expect((await login(a, { 'x-real-ip': '198.51.100.2' })).status).not.toBe(429)
})

test('pair loopback mappe IPv4 (::ffff:127.0.0.1) : de confiance', async () => {
  const a = app('::ffff:127.0.0.1')
  for (let i = 0; i < 10; i++) await login(a, { 'x-real-ip': '198.51.100.1' })
  expect((await login(a, { 'x-real-ip': '198.51.100.1' })).status).toBe(429)
  expect((await login(a, { 'x-real-ip': '198.51.100.2' })).status).not.toBe(429)
})

// Audit run-2 : cleClient croit X-Real-IP venant de nginx, donc chaque location qui proxifie
// vers l'application doit l'ecraser, et un « \ » brut ne doit pas atteindre le routage.
test('nginx : chaque location proxifiee ecrase X-Real-IP, et « \\ » est refuse', () => {
  const conf = readFileSync(new URL('../../deploy/nginx-horizon.conf', import.meta.url), 'utf8')
  const blocs = conf.split(/\n\s*location /).slice(1).map((b) => b.slice(0, b.indexOf('\n    }')))
  const proxifies = blocs.filter((b) => b.includes('proxy_pass'))
  expect(proxifies.length).toBeGreaterThanOrEqual(3)
  for (const b of proxifies) expect(b).toContain('proxy_set_header X-Real-IP $remote_addr;')
  expect(conf).toMatch(/if \(\$request_uri ~ "\\x5C"\) \{\s*return 400;/)
})

// installer.sh telecharge Node pour le VPS : meme version que celle des tests et de la CI (.nvmrc).
test('deploy : la version de Node installee sur le VPS est celle de .nvmrc', () => {
  const installeur = readFileSync(new URL('../../deploy/installer.sh', import.meta.url), 'utf8')
  const nvmrc = readFileSync(new URL('../../.nvmrc', import.meta.url), 'utf8').trim()
  expect(installeur).toMatch(new RegExp(`^NODE_VERSION=v${nvmrc.replaceAll('.', '\\.')}$`, 'm'))
})
