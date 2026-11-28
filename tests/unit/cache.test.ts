import { expect, test } from 'vitest'
import { TtlCache } from '../../src/server/cache.js'

function creer(opts: { ttl?: number; maxEntries?: number } = {}) {
  let t = 0
  const cache = new TtlCache({ ttl: 60, ...opts, now: () => t })
  return { cache, avancer: (s: number) => (t += s) }
}

// Fabrique qui compte ses appels ; `porte` la retient tant qu'on ne l'ouvre pas.
function fabrique<T>(valeur: T, porte?: Promise<void>) {
  const f = Object.assign(
    async () => {
      f.appels++
      if (porte) await porte
      return valeur
    },
    { appels: 0 },
  )
  return f
}

test('hit avant le TTL, miss apres', async () => {
  const { cache, avancer } = creer()
  const f = fabrique('v')
  await cache.getOrSet('k', f)
  avancer(59.9)
  await cache.getOrSet('k', f)
  expect(f.appels).toBe(1)
  avancer(0.2)
  await cache.getOrSet('k', f)
  expect(f.appels).toBe(2)
  expect(cache.stats()).toMatchObject({ hits: 1, misses: 2 })
})

test('les cles sont independantes', async () => {
  const { cache } = creer()
  const f = fabrique('v')
  await Promise.all([cache.getOrSet('a', f), cache.getOrSet('b', f)])
  expect(f.appels).toBe(2)
})

test('5 appels concurrents sur une fabrique lente : une seule fabrique, coalesced = 4', async () => {
  const { cache } = creer()
  let ouvrir!: () => void
  const f = fabrique('resultat', new Promise<void>((r) => (ouvrir = r)))
  const appels = Array.from({ length: 5 }, () => cache.getOrSet('k', f))
  ouvrir()
  expect(await Promise.all(appels)).toEqual(Array(5).fill('resultat'))
  expect(f.appels).toBe(1)
  expect(cache.stats().coalesced).toBe(4)
})

test("un echec rejette leader et attendants, et n'est jamais mis en cache", async () => {
  const { cache } = creer()
  let ouvrir!: () => void
  const porte = new Promise<void>((r) => (ouvrir = r))
  const echoue = async () => {
    await porte
    throw new Error('amont mort')
  }
  const appels = Array.from({ length: 5 }, () => cache.getOrSet('k', echoue))
  ouvrir()
  const res = await Promise.allSettled(appels)
  expect(res.every((r) => r.status === 'rejected' && r.reason.message === 'amont mort')).toBe(true)
  expect(cache.getStale('k')).toBeUndefined()
  expect(await cache.getOrSet('k', async () => 'ok')).toBe('ok')
})

test('getStale lit une valeur perimee, avec son age', async () => {
  const { cache, avancer } = creer()
  await cache.getOrSet('k', fabrique('ancienne'))
  avancer(300)
  expect(cache.getStale<string>('k')).toBe('ancienne')
  expect(cache.staleAge('k')).toBe(300)
  expect(cache.getStale('inconnue')).toBeUndefined()
  expect(cache.staleAge('inconnue')).toBeUndefined()
})

test("purgeOnExpiry : disparait au prochain getOrSet de n'importe quelle cle, les autres survivent", async () => {
  const { cache, avancer } = creer()
  await cache.getOrSet('piscine', fabrique('ids'), { purgeOnExpiry: true })
  await cache.getOrSet('normale', fabrique('v'))
  avancer(30)
  await cache.getOrSet('autre', fabrique('x'))
  expect(cache.getStale('piscine')).toBe('ids')
  avancer(30.1)
  await cache.getOrSet('autre', fabrique('x'))
  expect(cache.getStale('piscine')).toBeUndefined()
  expect(cache.getStale('normale')).toBe('v')
})

test('reecrire apres expiration reporte la purge', async () => {
  const { cache, avancer } = creer()
  await cache.getOrSet('piscine', fabrique('v1'), { purgeOnExpiry: true })
  avancer(60.1)
  await cache.getOrSet('piscine', fabrique('v2'), { purgeOnExpiry: true })
  avancer(59)
  await cache.getOrSet('autre', fabrique('x'))
  expect(cache.getStale('piscine')).toBe('v2')
})

test('au-dela de maxEntries, la plus ancienne est evincee', async () => {
  const { cache, avancer } = creer({ ttl: 600, maxEntries: 2 })
  await cache.getOrSet('vieille', fabrique('v'))
  avancer(1)
  await cache.getOrSet('moyenne', fabrique('m'))
  avancer(1)
  await cache.getOrSet('recente', fabrique('r'))
  expect(cache.getStale('vieille')).toBeUndefined()
  expect(cache.getStale('recente')).toBe('r')
  expect(cache.stats().entries).toBe(2)
})

test("une fabrique qui leve de facon synchrone n'empoisonne pas la cle", async () => {
  const { cache } = creer()
  await expect(
    cache.getOrSet('k', () => {
      throw new Error('sync')
    }),
  ).rejects.toThrow('sync')
  const f = fabrique('ok')
  expect(await cache.getOrSet('k', f)).toBe('ok')
  expect(f.appels).toBe(1)
  expect(cache.stats().coalesced).toBe(0)
})

test('purger() public retire une entree perimee sans passer par getOrSet', async () => {
  const { cache, avancer } = creer()
  await cache.getOrSet('piscine', fabrique('ids'), { purgeOnExpiry: true })
  avancer(60.1)
  expect(cache.getStale('piscine')).toBe('ids')
  cache.purger()
  expect(cache.getStale('piscine')).toBeUndefined()
})

test('set ensemence : servi sans appel amont, puis purge a expiration avec purgeOnExpiry', async () => {
  const { cache, avancer } = creer()
  cache.set('k', 'v', { purgeOnExpiry: true })
  const f = fabrique('autre')
  expect(await cache.getOrSet('k', f)).toBe('v')
  expect(f.appels).toBe(0)
  avancer(61)
  cache.purger()
  expect(cache.getStale('k')).toBeUndefined()
})
