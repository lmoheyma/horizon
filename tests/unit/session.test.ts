import { randomBytes } from 'node:crypto'
import { expect, test } from 'vitest'
import {
  CodecSession,
  DUREE_MAX_SESSION,
  SessionsFermees,
  NoncesUtilises,
  type SessionData,
  cheminSur,
  decoderState,
  doitRafraichir,
  encoderState,
  estExpiree,
  expiresAtDepuis,
} from '../../src/server/session.js'

const cle = randomBytes(32)
const base: SessionData = {
  accessToken: 'at',
  refreshToken: 'rt',
  expiresAt: 10_000,
  login: 'lmoheyma',
  userId: 42,
  imageUrl: null,
  campusId: 1,
  sid: 'sid-de-test-0000000',
  debut: 9_000,
}

test('aller-retour de la session', () => {
  const c = new CodecSession(cle)
  expect(c.decoder(c.encoder(base))).toEqual(base)
  // IV aleatoire : deux encodages du meme contenu different.
  expect(c.encoder(base)).not.toBe(c.encoder(base))
})

test('cookie altere d un caractere -> null', () => {
  const c = new CodecSession(cle)
  const brut = c.encoder(base)
  const i = Math.floor(brut.length / 2)
  const altere = brut.slice(0, i) + (brut[i] === 'A' ? 'B' : 'A') + brut.slice(i + 1)
  expect(c.decoder(altere)).toBeNull()
})

test('autre cle -> null', () => {
  const brut = new CodecSession(cle).encoder(base)
  expect(new CodecSession(randomBytes(32)).decoder(brut)).toBeNull()
})

test('entrees non conformes -> null sans lever', () => {
  const c = new CodecSession(cle)
  for (const v of [undefined, null, 42, [], {}, Buffer.from('x'), '', 'pas-du-base64!!', 'AAAA'])
    expect(c.decoder(v)).toBeNull()
})

test('un state n est pas decodable comme session', () => {
  const c = new CodecSession(cle)
  expect(c.decoder(encoderState(cle, 'n', '/x'))).toBeNull()
})

test('une session n est pas decodable comme state', () => {
  expect(decoderState(cle, new CodecSession(cle).encoder(base))).toBeNull()
})

test('expiresAt non fini refuse a l encodage', () => {
  const c = new CodecSession(cle)
  for (const v of [NaN, Infinity, -Infinity]) expect(() => c.encoder({ ...base, expiresAt: v })).toThrow()
})

test('charge authentique de mauvaise forme -> null', () => {
  // Chiffre avec la vraie cle mais un contenu hors schema : le codec le rejette.
  const c = new CodecSession(cle)
  const bon = c.encoder(base)
  expect(c.decoder(bon)).not.toBeNull()
  const faux = new CodecSession(cle) as unknown as { encoder: (d: unknown) => string }
  expect(c.decoder(faux.encoder({ ...base, login: 12 }))).toBeNull()
  expect(c.decoder(faux.encoder({ ...base, imageUrl: undefined }))).toBeNull()
  // Cookie d'avant le campus en session : reconnexion, jamais un campus suppose.
  expect(c.decoder(faux.encoder({ ...base, campusId: undefined }))).toBeNull()
  expect(c.decoder(faux.encoder({ ...base, campusId: 0 }))).toBeNull()
})

test('estExpiree et doitRafraichir', () => {
  expect(estExpiree(base, 10_000)).toBe(false)
  expect(estExpiree(base, 10_001)).toBe(true)
  expect(doitRafraichir(base, 10_000 - 121)).toBe(false)
  expect(doitRafraichir(base, 10_000 - 120)).toBe(true)
  expect(doitRafraichir({ ...base, refreshToken: null }, 10_000)).toBe(false)
})

test('state : aller-retour et chemin neutralise', () => {
  expect(decoderState(cle, encoderState(cle, 'abc', '/profil?x=1'))).toEqual({ nonce: 'abc', next: '/profil?x=1' })
  expect(decoderState(cle, encoderState(cle, 'abc', '//evil.com'))).toEqual({ nonce: 'abc', next: '/' })
  expect(decoderState(randomBytes(32), encoderState(cle, 'a', '/'))).toBeNull()
  expect(decoderState(cle, 42)).toBeNull()
})

test('cheminSur', () => {
  expect(cheminSur('/a/b?c=d:e')).toBe('/a/b?c=d:e')
  for (const u of ['//evil', '\\', '/\\evil', 'http://x', 'rel', '']) expect(cheminSur(u)).toBe('/')
})

test('cheminSur : caracteres de controle (que le navigateur retire avant resolution) -> /', () => {
  for (const u of ['/\t/evil.test', '/\n', '/\r/evil.test', '/ /evil.test', '/\x7f', '/\\evil.test']) expect(cheminSur(u)).toBe('/')
})

test('expiresAtDepuis', () => {
  expect(expiresAtDepuis(100, 50)).toBe(150)
  for (const v of [0, -1, NaN, Infinity, '50', null, undefined]) expect(expiresAtDepuis(100, v)).toBe(7300)
})

test('nonces : idempotent et TTL 600 s', () => {
  let t = 0
  const n = new NoncesUtilises({ now: () => t })
  expect(n.estUtilise('a')).toBe(false)
  n.marquerUtilise('a')
  n.marquerUtilise('a')
  expect(n.estUtilise('a')).toBe(true)
  t = 600
  expect(n.estUtilise('a')).toBe(true)
  t = 601
  expect(n.estUtilise('a')).toBe(false)
})

test('nonces : borne, le plus ancien est evince', () => {
  let t = 0
  const n = new NoncesUtilises({ maxEntries: 3, now: () => t })
  for (const x of ['a', 'b', 'c', 'd']) {
    n.marquerUtilise(x)
    t += 1
  }
  expect(n.estUtilise('a')).toBe(false)
  for (const x of ['b', 'c', 'd']) expect(n.estUtilise(x)).toBe(true)
})

test('SessionsFermees : un sid ferme le reste 7 jours, puis est oublie', () => {
  let t = 1_000
  const f = new SessionsFermees({ now: () => t })
  f.fermer('abc')
  expect(f.estFermee('abc')).toBe(true)
  expect(f.estFermee('autre')).toBe(false)
  t += DUREE_MAX_SESSION
  expect(f.estFermee('abc')).toBe(true)
  t += 1
  expect(f.estFermee('abc')).toBe(false)
})

test('session sans sid ni debut (ancien format) : refusee au decodage', () => {
  const c = new CodecSession(cle)
  const { sid: _sid, debut: _debut, ...ancien } = base
  expect(c.decoder(c.encoder(ancien as SessionData))).toBeNull()
})
