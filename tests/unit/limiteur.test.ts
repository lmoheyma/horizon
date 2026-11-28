import { expect, test } from 'vitest'
import { QuotaExhausted } from '../../src/server/api42/erreurs.js'
import { RateLimiter } from '../../src/server/limiteur.js'

// Horloge simulee : sleep fait avancer le temps, sans jamais dormir.
function creer(opts: { perSecond?: number; perHour?: number } = {}) {
  let t = 1000
  const dormis: number[] = []
  const lim = new RateLimiter({
    ...opts,
    now: () => t,
    sleep: async (s) => {
      dormis.push(s)
      t += s
    },
  })
  return { lim, dormis, now: () => t, avancer: (s: number) => (t += s) }
}

// Le plus grand nombre d'emissions dans une meme fenetre glissante de 1 s.
const pireFenetre = (ts: number[]) => Math.max(...ts.map((d) => ts.filter((t) => t >= d && t < d + 1).length))

async function emettre(c: ReturnType<typeof creer>, n: number) {
  const ts: number[] = []
  for (let i = 0; i < n; i++) {
    await c.lim.acquire()
    ts.push(c.now())
  }
  return ts
}

test('jamais plus de 2 emissions par fenetre glissante de 1 s, sur 50 acquire', async () => {
  const c = creer()
  expect(pireFenetre(await emettre(c, 50))).toBeLessThanOrEqual(2)
})

test('deux emissions sont espacees d au moins 0,55 s', async () => {
  const ts = await emettre(creer(), 5)
  for (let i = 1; i < ts.length; i++) expect(ts[i]! - ts[i - 1]!).toBeGreaterThanOrEqual(0.55 - 1e-9)
})

test('la premiere requete part sans attendre', async () => {
  const c = creer()
  await c.lim.acquire()
  expect(c.dormis).toEqual([])
})

test('apres un long silence, pas de credit : la 2e requete attend 0,55 s', async () => {
  const c = creer()
  await c.lim.acquire()
  c.avancer(300)
  await c.lim.acquire()
  expect(c.dormis).toEqual([])
  await c.lim.acquire()
  expect(c.dormis).toHaveLength(1)
  expect(c.dormis[0]!).toBeCloseTo(0.55, 9)
})

test('decompte horaire a chaque acquisition', async () => {
  const c = creer()
  await emettre(c, 5)
  expect(c.lim.hourlyRemaining).toBe(1195)
})

test('observe() ne remonte jamais remaining dans une fenetre, sauf si la limite change', () => {
  const { lim } = creer()
  lim.observe({ 'x-hourly-ratelimit-remaining': '100' })
  expect(lim.hourlyRemaining).toBe(100)
  lim.observe({ 'x-hourly-ratelimit-remaining': '500' })
  expect(lim.hourlyRemaining).toBe(100)
  lim.observe({ 'x-hourly-ratelimit-remaining': '40' })
  expect(lim.hourlyRemaining).toBe(40)
  lim.observe({ 'x-hourly-ratelimit-limit': '2400', 'x-hourly-ratelimit-remaining': '2350' })
  expect(lim.hourlyRemaining).toBe(2350)
  expect(lim.remainingRatio()).toBeCloseTo(2350 / 2400)
})

test('observe() accepte Headers, ignore casse, absents et invalides', () => {
  const { lim } = creer()
  lim.observe(new Headers({ 'X-Hourly-RateLimit-Remaining': '7' }))
  expect(lim.hourlyRemaining).toBe(7)
  const invalides: Record<string, string>[] = [{}, { 'x-hourly-ratelimit-remaining': 'abc' }, { 'x-hourly-ratelimit-remaining': '' }, { 'X-RateLimit-Remaining': '10' }]
  for (const h of invalides) {
    lim.observe(h)
    expect(lim.hourlyRemaining).toBe(7)
  }
})

test('remainingRatio : plein, puis borne a zero', () => {
  const { lim } = creer()
  expect(lim.remainingRatio()).toBe(1)
  lim.observe({ 'x-hourly-ratelimit-remaining': '0' })
  expect(lim.remainingRatio()).toBe(0)
})

test('noteQuotaExceeded puis acquire leve QuotaExhausted sans dormir', async () => {
  const c = creer()
  await c.lim.acquire()
  c.lim.noteQuotaExceeded()
  expect(c.lim.hourlyRemaining).toBe(0)
  expect(c.lim.remainingRatio()).toBe(0)
  await expect(c.lim.acquire()).rejects.toBeInstanceOf(QuotaExhausted)
  expect(c.dormis).toEqual([])
})

test('epuisement du seau horaire leve QuotaExhausted', async () => {
  const c = creer({ perSecond: 1000, perHour: 3 })
  await emettre(c, 3)
  await expect(c.lim.acquire()).rejects.toBeInstanceOf(QuotaExhausted)
})

test('la fenetre roule apres 3600 + 60 s, pas avant', async () => {
  const c = creer({ perSecond: 1000, perHour: 2 })
  c.lim.observe({ 'x-hourly-ratelimit-remaining': '1' })
  c.avancer(3600 + 30)
  expect(c.lim.hourlyRemaining).toBe(1)
  await c.lim.acquire()
  c.avancer(30)
  expect(c.lim.hourlyRemaining).toBe(2)
  await c.lim.acquire()
  expect(c.lim.hourlyRemaining).toBe(1)
})

test('10 acquire concurrents sont serialises (lock) et espaces', async () => {
  const c = creer()
  const ts: number[] = []
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      await c.lim.acquire()
      ts.push(c.now())
    }),
  )
  expect(ts).toHaveLength(10)
  expect(pireFenetre(ts)).toBeLessThanOrEqual(2)
  for (let i = 1; i < ts.length; i++) expect(ts[i]! - ts[i - 1]!).toBeGreaterThanOrEqual(0.55 - 1e-9)
})

test('le mutex se libere apres un echec : une emission rejetee ne bloque pas la suivante', async () => {
  const c = creer()
  c.lim.noteQuotaExceeded()
  await expect(c.lim.acquire()).rejects.toBeInstanceOf(QuotaExhausted)
  c.lim.observe({ 'x-hourly-ratelimit-limit': '1300', 'x-hourly-ratelimit-remaining': '1000' })
  await expect(c.lim.acquire()).resolves.toBeUndefined()
})
