import { randomBytes } from 'node:crypto'
import { expect, test } from 'vitest'
import { lireConfig } from '../../src/server/config.js'

const valide = {
  FT_UID: 'u',
  FT_SECRET: 's',
  SESSION_KEY: randomBytes(32).toString('base64url'),
  PUBLIC_BASE_URL: 'https://horizon.42ranking.fr',
}

test('applique les valeurs par defaut', () => {
  const c = lireConfig(valide)
  expect(c).toMatchObject({
    ftApiBase: 'https://api.intra.42.fr',
    cacheTtlSeconds: 60,
    port: 8100,
    host: '127.0.0.1',
    logLevel: 'info',
    userAgent: 'horizon/2.0 (+https://github.com/lmoheyma)',
    cursus42Id: 21,
    campusId: 1,
  })
  expect(c.sessionKey.length).toBe(32)
})
test('refuse CACHE_TTL_SECONDS au-dessus de 60', () => {
  expect(() => lireConfig({ ...valide, CACHE_TTL_SECONDS: '61' })).toThrow(/CACHE_TTL_SECONDS/)
})
test('refuse une SESSION_KEY qui ne fait pas 32 octets', () => {
  expect(() => lireConfig({ ...valide, SESSION_KEY: 'court' })).toThrow(/SESSION_KEY/)
})
test('refuse PUBLIC_BASE_URL relative et retire le slash final', () => {
  expect(() => lireConfig({ ...valide, PUBLIC_BASE_URL: 'horizon.42ranking.fr' })).toThrow(/PUBLIC_BASE_URL/)
  expect(lireConfig({ ...valide, PUBLIC_BASE_URL: 'https://h.fr/' }).redirectUri).toBe('https://h.fr/auth/callback')
})
test('refuse FT_UID manquant', () => {
  expect(() => lireConfig({ ...valide, FT_UID: undefined })).toThrow(/FT_UID/)
})
test('une valeur vide vaut absence pour les variables avec defaut', () => {
  const c = lireConfig({ ...valide, CACHE_TTL_SECONDS: '', PORT: ' ', HOST: '', LOG_LEVEL: '', FT_API_BASE: '' })
  expect(c).toMatchObject({ cacheTtlSeconds: 60, port: 8100, host: '127.0.0.1', logLevel: 'info', ftApiBase: 'https://api.intra.42.fr' })
})
test('refuse CACHE_TTL_SECONDS a 0', () => {
  expect(() => lireConfig({ ...valide, CACHE_TTL_SECONDS: '0' })).toThrow(/CACHE_TTL_SECONDS/)
})
test('refuse FT_UID vide', () => {
  expect(() => lireConfig({ ...valide, FT_UID: '' })).toThrow(/FT_UID/)
})

test('retire le slash final de FT_API_BASE', () => {
  expect(lireConfig({ ...valide, FT_API_BASE: 'https://api.test/' }).ftApiBase).toBe('https://api.test')
})
