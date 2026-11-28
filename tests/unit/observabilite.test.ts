import { expect, test } from 'vitest'
import { creerJournal, hashLogin, verifierProcessUnique } from '../../src/server/observabilite.js'

function capter(niveau: 'debug' | 'info' | 'warn' | 'error' = 'info') {
  const lignes: string[] = []
  const journal = creerJournal((l) => lignes.push(l), niveau, () => Date.UTC(2026, 9, 22, 8, 5, 3, 999))
  return { lignes, journal }
}

test('une ligne JSON avec ts, level, logger, message et les extras', () => {
  const { lignes, journal } = capter()
  journal.info('app.test', 'bonjour é', { route: '/x', statut: 200 })
  expect(lignes).toHaveLength(1)
  expect(lignes[0]).not.toContain('\n')
  expect(JSON.parse(lignes[0]!)).toEqual({
    ts: '2026-10-22T08:05:03',
    level: 'INFO',
    logger: 'app.test',
    message: 'bonjour é',
    route: '/x',
    statut: 200,
  })
})

test('les niveaux sortent en majuscules comme la v1', () => {
  const { lignes, journal } = capter('debug')
  journal.debug('l', 'a')
  journal.warn('l', 'b')
  journal.error('l', 'c')
  expect(lignes.map((l) => JSON.parse(l).level)).toEqual(['DEBUG', 'WARNING', 'ERROR'])
})

test('un message sous le niveau configure est ignore', () => {
  const { lignes, journal } = capter('warn')
  journal.debug('l', 'a')
  journal.info('l', 'b')
  journal.warn('l', 'c')
  journal.error('l', 'd')
  expect(lignes.map((l) => JSON.parse(l).message)).toEqual(['c', 'd'])
})

test('un extra nomme ts, level, logger ou message est prefixe extra_', () => {
  const { lignes, journal } = capter()
  journal.info('vrai', 'vrai message', { ts: 1, level: 'x', logger: 'y', message: 'z', exception: 'e', autre: 2 })
  const o = JSON.parse(lignes[0]!)
  expect(o).toMatchObject({
    level: 'INFO',
    logger: 'vrai',
    message: 'vrai message',
    extra_ts: 1,
    extra_level: 'x',
    extra_logger: 'y',
    extra_message: 'z',
    autre: 2,
  })
  expect(o.ts).toBe('2026-10-22T08:05:03')
  expect(o.exception).toBe('e')
})

test('un extra non serialisable (reference circulaire, BigInt) ne fait pas lever et garde la ligne', () => {
  const { lignes, journal } = capter()
  const cycle: Record<string, unknown> = {}
  cycle.soi = cycle
  expect(() => journal.error('l', 'm', { cycle })).not.toThrow()
  expect(() => journal.error('l', 'm2', { n: 10n })).not.toThrow()
  for (const [i, message] of ['m', 'm2'].entries()) {
    expect(JSON.parse(lignes[i]!)).toEqual({
      ts: '2026-10-22T08:05:03',
      level: 'ERROR',
      logger: 'l',
      message,
      log_error: 'extras non serialisables (reference circulaire ou objet incompatible)',
    })
  }
})

test('hashLogin est stable, 12 hex, et change avec la cle', () => {
  const cle = Buffer.alloc(32, 1)
  const h = hashLogin('lmoheyma', cle)
  expect(h).toMatch(/^[0-9a-f]{12}$/)
  expect(hashLogin('lmoheyma', cle)).toBe(h)
  expect(hashLogin('lmoheyma', Buffer.alloc(32, 2))).not.toBe(h)
  expect(hashLogin('autre', cle)).not.toBe(h)
})

test('verifierProcessUnique accepte absent, vide, blanc et "1"', () => {
  for (const v of [undefined, '', '  ', '1']) expect(() => verifierProcessUnique(v)).not.toThrow()
})

test('verifierProcessUnique refuse "2", "0", "-1", "abc" en nommant WEB_CONCURRENCY', () => {
  for (const v of ['2', '0', '-1', 'abc']) {
    expect(() => verifierProcessUnique(v)).toThrow(/WEB_CONCURRENCY/)
    expect(() => verifierProcessUnique(v)).toThrow(new RegExp(`'${v}'`))
    expect(() => verifierProcessUnique(v)).toThrow(/>= 1/)
  }
  expect(() => verifierProcessUnique('2')).toThrow(/rate limiter et le cache vivent dans le process/)
})
