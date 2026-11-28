import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Api42, gabarit } from '../../src/server/api42/client.js'
import {
  QuotaExhausted,
  TokenExpired,
  UpstreamMalformed,
  UpstreamUnavailable,
} from '../../src/server/api42/erreurs.js'
import type { Config } from '../../src/server/config.js'
import { RateLimiter } from '../../src/server/limiteur.js'
import { creerJournal } from '../../src/server/observabilite.js'

const config = {
  ftUid: 'uid-app',
  ftSecret: 'secret-app',
  redirectUri: 'https://horizon.test/auth/callback',
  ftApiBase: 'https://api.test',
  userAgent: 'horizon/test',
} as Config

type Reponse = Response | Error | (() => Response)
const QUOTA = { 'x-hourly-ratelimit-limit': '1200', 'x-hourly-ratelimit-remaining': '1187' }
const json = (corps: unknown, status = 200, headers: Record<string, string> = QUOTA) =>
  new Response(JSON.stringify(corps), { status, headers: { 'content-type': 'application/json', ...headers } })
const abort = () => Object.assign(new Error('trop long'), { name: 'TimeoutError' })

// fetch factice : rend la file dans l'ordre, puis rejoue la derniere entree.
function creer(file: Reponse[], opts: { perHour?: number } = {}) {
  const appels: { url: URL; init: RequestInit }[] = []
  const dormis: number[] = []
  const lignes: string[] = []
  const limiteur = new RateLimiter({ perHour: opts.perHour ?? 1200, now: () => 0, sleep: async () => {} })
  let acquis = 0
  let quotaNote = 0
  const acquire = limiteur.acquire.bind(limiteur)
  limiteur.acquire = () => {
    acquis++
    return acquire()
  }
  const note = limiteur.noteQuotaExceeded.bind(limiteur)
  limiteur.noteQuotaExceeded = () => {
    quotaNote++
    note()
  }
  let i = 0
  const fetch = (async (url: string | URL, init: RequestInit = {}) => {
    appels.push({ url: new URL(String(url)), init })
    const r = file[Math.min(i++, file.length - 1)]!
    if (r instanceof Error) throw r
    return typeof r === 'function' ? r() : r.clone()
  }) as typeof globalThis.fetch
  let t = 0
  const api = new Api42({
    config,
    limiteur,
    journal: creerJournal((l) => lignes.push(l), 'debug'),
    fetch,
    sleep: async (s) => {
      dormis.push(s)
    },
    now: () => (t += 7),
  })
  const evts = (nom: string) => lignes.map((l) => JSON.parse(l)).filter((l) => l.evenement === nom)
  return { api, appels, dormis, lignes, evts, limiteur, acquis: () => acquis, quotaNote: () => quotaNote }
}

const ME = { id: 7, login: 'jdoe', cursus_users: [] }

test('429 puis 200 : un reessai INFO, puis requete_amont avec essais 2', async () => {
  const c = creer([new Response('', { status: 429, headers: { 'retry-after': '1' } }), json(ME)])
  await c.api.me('tok')
  const [r] = c.evts('reessai')
  expect(c.evts('reessai')).toHaveLength(1)
  expect(r).toMatchObject({ level: 'INFO', logger: 'api42', tentative: 1, motif: 'rafale_ou_quota', statut: 429 })
  expect(c.evts('requete_amont')[0]).toMatchObject({ level: 'INFO', essais: 2, statut: 200, methode: 'GET', chemin: '/v2/me' })
  expect(c.evts('echec_amont')).toHaveLength(0)
  expect(c.dormis).toEqual([1])
  expect(c.quotaNote()).toBe(0)
})

test('Retry-After borne a [0, 5], 1 par defaut', async () => {
  for (const [entete, attendu] of [['30', 5], ['-2', 0], ['abc', 1], [null, 1], ['0.5', 0.5]] as const) {
    const h: Record<string, string> = entete === null ? {} : { 'retry-after': entete }
    const c = creer([new Response('', { status: 429, headers: h }), json(ME)])
    await c.api.me('tok')
    expect(c.dormis).toEqual([attendu])
  }
})

test('429 x 3 : un seul echec_amont, QuotaExhausted, quota marque epuise', async () => {
  const c = creer([new Response('', { status: 429, headers: { 'retry-after': '1' } })])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(QuotaExhausted)
  expect(c.appels).toHaveLength(3)
  expect(c.evts('reessai').map((e) => e.tentative)).toEqual([1, 2])
  const echecs = c.evts('echec_amont')
  expect(echecs).toHaveLength(1)
  expect(echecs[0]).toMatchObject({ level: 'WARNING', essais: 3, statut: 429, motif: 'rafale_ou_quota' })
  expect(c.quotaNote()).toBe(1)
  expect(c.dormis).toEqual([1, 1])
})

test.each([
  ['503, 503, 429', [new Response('', { status: 503 }), new Response('', { status: 503 }), new Response('', { status: 429 })]],
  ['timeout, timeout, 429', [abort(), abort(), new Response('', { status: 429 })]],
  ['429, 503, 429', [new Response('', { status: 429 }), new Response('', { status: 503 }), new Response('', { status: 429 })]],
])('%s : un 429 non consecutif ne marque pas le quota epuise', async (_, file) => {
  const c = creer(file)
  await expect(c.api.me('tok')).rejects.toThrow()
  expect(c.appels).toHaveLength(3)
  expect(c.quotaNote()).toBe(0)
  expect(c.limiteur.hourlyRemaining).toBeGreaterThan(0)
})

test('403 : echec_amont immediat motif refuse, UpstreamUnavailable, aucun reessai', async () => {
  const c = creer([json({ error: 'Forbidden' }, 403)])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(UpstreamUnavailable)
  expect(c.appels).toHaveLength(1)
  expect(c.evts('reessai')).toHaveLength(0)
  expect(c.evts('echec_amont')).toEqual([
    expect.objectContaining({ level: 'WARNING', motif: 'refuse', essais: 1, statut: 403, corps: '{"error":"Forbidden"}' }),
  ])
})

test('401 : TokenExpired, journalise token_mort', async () => {
  const c = creer([json({}, 401)])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(TokenExpired)
  expect(c.appels).toHaveLength(1)
  expect(c.evts('echec_amont')[0]).toMatchObject({ motif: 'token_mort', statut: 401, essais: 1 })
})

test.each([400, 422])('%i : UpstreamMalformed, parametres_refuses, non rejoue', async (statut) => {
  const c = creer([json({ error: 'Filter Error' }, statut)])
  await expect(c.api.requete('GET', '/v2/cursus_users', 'tok', { 'filter[x]': '1' })).rejects.toBeInstanceOf(
    UpstreamMalformed,
  )
  expect(c.appels).toHaveLength(1)
  expect(c.evts('echec_amont')[0]).toMatchObject({ motif: 'parametres_refuses', statut })
})

test('500 puis 200 : rejoue apres un backoff 0,25 x 2^n + alea', async () => {
  const c = creer([new Response('panne', { status: 500 }), json(ME)])
  await c.api.me('tok')
  expect(c.evts('reessai')[0]).toMatchObject({ motif: 'reessayable', statut: 500, corps: 'panne' })
  expect(c.dormis).toHaveLength(1)
  expect(c.dormis[0]).toBeGreaterThanOrEqual(0.25)
  expect(c.dormis[0]).toBeLessThan(0.35)
})

test('503 persistant : backoffs croissants, UpstreamUnavailable', async () => {
  const c = creer([new Response('indisponible', { status: 503 })])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(UpstreamUnavailable)
  // Pas d'attente apres le dernier essai : l'abandon est immediat.
  expect(c.dormis).toHaveLength(2)
  expect(c.dormis[1]).toBeGreaterThanOrEqual(0.5)
  expect(c.dormis[1]).toBeLessThan(0.6)
  expect(c.evts('echec_amont')).toEqual([expect.objectContaining({ motif: 'reessayable', statut: 503, essais: 3 })])
  expect(c.quotaNote()).toBe(0)
})

test('timeout : reessai motif timeout, puis UpstreamUnavailable apres 3 essais', async () => {
  const c = creer([abort()])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(UpstreamUnavailable)
  expect(c.appels).toHaveLength(3)
  expect(c.evts('reessai')).toEqual([
    expect.objectContaining({ motif: 'timeout', tentative: 1, statut: null }),
    expect.objectContaining({ motif: 'timeout', tentative: 2 }),
  ])
  expect(c.evts('echec_amont')).toEqual([expect.objectContaining({ motif: 'timeout', essais: 3 })])
})

test('AbortError compte aussi comme timeout ; une autre rejection est reseau', async () => {
  const a = creer([Object.assign(new Error('x'), { name: 'AbortError' }), json(ME)])
  await a.api.me('tok')
  expect(a.evts('reessai')[0]).toMatchObject({ motif: 'timeout' })

  const r = creer([new TypeError('fetch failed')])
  await expect(r.api.me('tok')).rejects.toBeInstanceOf(UpstreamUnavailable)
  expect(r.evts('reessai')[0]).toMatchObject({ motif: 'reseau', tentative: 1, corps: 'TypeError' })
  expect(r.evts('echec_amont')).toEqual([expect.objectContaining({ motif: 'reseau', essais: 3 })])
})

test('les parametres journalises sont les noms tries, jamais les valeurs', async () => {
  const c = creer([json([], 403)])
  const params = { 'filter[user_id]': '111,222', 'page[size]': '100', 'filter[campus_id]': '1' }
  await expect(c.api.requete('GET', '/v2/cursus_users', 'tok-secret', params)).rejects.toThrow()
  expect(c.evts('echec_amont')[0].parametres).toEqual(['filter[campus_id]', 'filter[user_id]', 'page[size]'])
  for (const l of c.lignes) {
    expect(l).not.toContain('111,222')
    expect(l).not.toContain('tok-secret')
  }
  // Les valeurs partent bien vers 42, elles.
  expect(c.appels[0]!.url.searchParams.get('filter[user_id]')).toBe('111,222')
})

test('le corps journalise est tronque a 200 caracteres', async () => {
  const c = creer([new Response('x'.repeat(500), { status: 403 })])
  await expect(c.api.me('tok')).rejects.toThrow()
  expect(c.evts('echec_amont')[0].corps).toBe('x'.repeat(200))
})

test('un succes journalise duree, quota_restant et noms de parametres', async () => {
  const c = creer([json(ME)])
  await c.api.requete('GET', '/v2/me', 'tok', { b: '2', a: '1' })
  expect(c.evts('requete_amont')).toEqual([
    expect.objectContaining({
      level: 'INFO',
      logger: 'api42',
      methode: 'GET',
      chemin: '/v2/me',
      statut: 200,
      duree_ms: 7,
      parametres: ['a', 'b'],
      quota_restant: 1187,
      essais: 1,
    }),
  ])
  expect(c.limiteur.hourlyRemaining).toBe(1187)
})

test('quota_restant absent ou non numerique : null', async () => {
  const c = creer([json(ME, 200, { 'x-hourly-ratelimit-remaining': 'abc' })])
  await c.api.me('tok')
  expect(c.evts('requete_amont')[0].quota_restant).toBeNull()
})

test('User-Agent et Authorization Bearer sur chaque requete /v2, via le limiteur', async () => {
  const c = creer([json([])])
  await c.api.requete('GET', '/v2/cursus_users', 'tok', {})
  const h = new Headers(c.appels[0]!.init.headers)
  expect(h.get('user-agent')).toBe('horizon/test')
  expect(h.get('authorization')).toBe('Bearer tok')
  expect(c.appels[0]!.init.method).toBe('GET')
  expect(c.appels[0]!.url.href).toBe('https://api.test/v2/cursus_users')
  expect(c.appels[0]!.init.signal).toBeInstanceOf(AbortSignal)
  expect(c.acquis()).toBe(1)
})

test('quota local epuise : court-circuite sans appel reseau', async () => {
  const c = creer([json(ME)], { perHour: 0 })
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(QuotaExhausted)
  expect(c.appels).toHaveLength(0)
})

test('me : parse la reponse', async () => {
  const c = creer([json({ ...ME, image: { versions: { small: 'https://img/s.jpg' } } })])
  expect(await c.api.me('tok')).toEqual({ id: 7, login: 'jdoe', image_url: 'https://img/s.jpg', cursus_users: [], projects_users: [], campusPrincipalId: null })
})

test.each([[[1, 2]], ['texte'], [{ login: 'sans-id' }]])('me : payload %j inexploitable -> UpstreamMalformed', async (p) => {
  const c = creer([json(p)])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(UpstreamMalformed)
})

test('me : corps HTML sur 200 -> UpstreamMalformed', async () => {
  const c = creer([new Response('<html>', { status: 200 })])
  await expect(c.api.me('tok')).rejects.toBeInstanceOf(UpstreamMalformed)
})

test('echangerCode : POST /oauth/token form-encode, hors limiteur', async () => {
  const c = creer([json({ access_token: 'a', refresh_token: 'r', expires_in: 7200 })])
  expect(await c.api.echangerCode('le-code')).toEqual({ access_token: 'a', refresh_token: 'r', expires_in: 7200 })
  const { url, init } = c.appels[0]!
  expect(url.href).toBe('https://api.test/oauth/token')
  expect(init.method).toBe('POST')
  expect(Object.fromEntries(new URLSearchParams(String(init.body)))).toEqual({
    grant_type: 'authorization_code',
    client_id: 'uid-app',
    client_secret: 'secret-app',
    code: 'le-code',
    redirect_uri: 'https://horizon.test/auth/callback',
  })
  expect(new Headers(init.headers).get('user-agent')).toBe('horizon/test')
  expect(c.acquis()).toBe(0)
})

test('rafraichir : grant refresh_token, hors limiteur', async () => {
  const c = creer([json({ access_token: 'a2' })])
  await c.api.rafraichir('le-refresh')
  expect(Object.fromEntries(new URLSearchParams(String(c.appels[0]!.init.body)))).toEqual({
    grant_type: 'refresh_token',
    client_id: 'uid-app',
    client_secret: 'secret-app',
    refresh_token: 'le-refresh',
  })
  expect(c.acquis()).toBe(0)
})

test.each([400, 401])('/oauth/token %i -> TokenExpired', async (statut) => {
  const c = creer([json({ error: 'invalid_grant' }, statut)])
  await expect(c.api.echangerCode('x')).rejects.toBeInstanceOf(TokenExpired)
})

test('/oauth/token : autre statut -> UpstreamUnavailable, JSON illisible -> UpstreamMalformed', async () => {
  await expect(creer([json({}, 503)]).api.echangerCode('x')).rejects.toBeInstanceOf(UpstreamUnavailable)
  await expect(creer([new Response('<html>', { status: 200 })]).api.echangerCode('x')).rejects.toBeInstanceOf(
    UpstreamMalformed,
  )
  await expect(creer([abort()]).api.echangerCode('x')).rejects.toBeInstanceOf(UpstreamUnavailable)
  await expect(creer([new TypeError('fetch failed')]).api.rafraichir('x')).rejects.toBeInstanceOf(UpstreamUnavailable)
})

test('revoquer : Bearer + corps token=, hors limiteur, true sur succes', async () => {
  const c = creer([new Response('{}', { status: 200 })])
  expect(await c.api.revoquer('tok')).toBe(true)
  const { url, init } = c.appels[0]!
  expect(url.href).toBe('https://api.test/oauth/revoke')
  expect(init.method).toBe('POST')
  expect(new Headers(init.headers).get('authorization')).toBe('Bearer tok')
  expect(String(init.body)).toBe('token=tok')
  expect(c.acquis()).toBe(0)
})

test('revoquer ne leve jamais : refus, timeout, reseau -> false', async () => {
  expect(await creer([new Response('', { status: 403 })]).api.revoquer('t')).toBe(false)
  expect(await creer([abort()]).api.revoquer('t')).toBe(false)
  expect(await creer([new TypeError('fetch failed')]).api.revoquer('t')).toBe(false)
})

test('readTimeoutS injecte : une requete qui ne repond pas est coupee apres ce delai', async () => {
  const delais: number[] = []
  const debut = Date.now()
  const suspendu: typeof fetch = (_u, init) =>
    new Promise((_r, rej) => init!.signal!.addEventListener('abort', () => {
      delais.push(Date.now() - debut)
      rej(init!.signal!.reason)
    }))
  const limiteur = new RateLimiter({ perHour: 1200, now: () => 0, sleep: async () => {} })
  const api = new Api42({ config, limiteur, journal: creerJournal(() => {}, 'info'), fetch: suspendu, sleep: async () => {}, readTimeoutS: 0.2 })
  await expect(api.requete('GET', '/v2/me', 'tok', {})).rejects.toBeInstanceOf(UpstreamUnavailable)
  expect(delais[0]).toBeGreaterThanOrEqual(150)
  expect(delais[0]).toBeLessThan(1500)
})

// Horloge pilotable (ms) : creer() avance de 7 ms a chaque lecture, inutilisable ici.
function creerHorloge(reponses: Response[]) {
  const appels: RequestInit[] = []
  let i = 0
  const horloge = { t: 0 }
  const api = new Api42({
    config,
    limiteur: new RateLimiter({ perHour: 1200, now: () => 0, sleep: async () => {} }),
    journal: creerJournal(() => {}, 'error'),
    fetch: (async (_u: string | URL, init: RequestInit = {}) => (appels.push(init), reponses[Math.min(i++, reponses.length - 1)]!.clone())) as typeof fetch,
    sleep: async () => {},
    now: () => horloge.t,
  })
  return { api, appels, horloge }
}

test('jetonApplication : client_credentials, reutilise avant expires_in - 120 s, redemande apres', async () => {
  const c = creerHorloge([json({ access_token: 'app-1', expires_in: 7200 }), json({ access_token: 'app-2', expires_in: 7200 })])
  expect(await c.api.jetonApplication()).toBe('app-1')
  expect(Object.fromEntries(new URLSearchParams(String(c.appels[0]!.body)))).toEqual({
    grant_type: 'client_credentials',
    client_id: 'uid-app',
    client_secret: 'secret-app',
  })
  expect(new Headers(c.appels[0]!.headers).get('user-agent')).toBe('horizon/test')
  c.horloge.t = (7200 - 121) * 1000
  expect(await c.api.jetonApplication()).toBe('app-1')
  expect(c.appels).toHaveLength(1)
  c.horloge.t = (7200 - 120) * 1000
  expect(await c.api.jetonApplication()).toBe('app-2')
  expect(c.appels).toHaveLength(2)
})

test('jetonApplication : appels concurrents -> une seule demande', async () => {
  const c = creerHorloge([json({ access_token: 'app-1', expires_in: 7200 })])
  expect(await Promise.all([c.api.jetonApplication(), c.api.jetonApplication()])).toEqual(['app-1', 'app-1'])
  expect(c.appels).toHaveLength(1)
})

test('jetonApplication : 401 -> TokenExpired, puis une nouvelle demande au prochain appel ; reponse sans token -> UpstreamMalformed', async () => {
  const c = creerHorloge([json({ error: 'invalid_client' }, 401), json({ access_token: 'app-1', expires_in: 7200 })])
  await expect(c.api.jetonApplication()).rejects.toBeInstanceOf(TokenExpired)
  expect(await c.api.jetonApplication()).toBe('app-1')
  await expect(creerHorloge([json({ expires_in: 7200 })]).api.jetonApplication()).rejects.toBeInstanceOf(UpstreamMalformed)
})

test('un chemin /users/<id>/... est journalise en gabarit, jamais avec l\'id 42', async () => {
  const c = creer([json([])])
  await c.api.mesEvenements('tok', 123)
  const l = c.evts('requete_amont')[0]
  expect(l.chemin).toBe('/v2/users/:id/events')
  expect(c.lignes.join('')).not.toContain('/users/123')
})

// Audit run-2 : le relais d'avatar borne la memoire (taille, type, requetes en vol).
const AVATAR = new URL('https://cdn.intra.42.fr/users/abc/a.jpg')
const image = (octets: number, type = 'image/jpeg', headers: Record<string, string> = {}) =>
  () => new Response(new Uint8Array(octets), { status: 200, headers: { 'content-type': type, ...headers } })

test('avatar : image sous le plafond relayee, au-dessus refusee (annoncee ou en flux), SVG refuse', async () => {
  expect((await creer([image(1000)]).api.avatar('t', AVATAR))?.corps.byteLength).toBe(1000)
  expect(await creer([image(10, 'image/jpeg', { 'content-length': String(5 * 1024 * 1024) })]).api.avatar('t', AVATAR)).toBeNull()
  expect(await creer([image(2 * 1024 * 1024)]).api.avatar('t', AVATAR)).toBeNull()
  expect(await creer([image(100, 'image/svg+xml')]).api.avatar('t', AVATAR)).toBeNull()
})

test('avatar : 16 relais en vol, les suivants attendent leur tour, une file pleine (256) refuse sans requete', async () => {
  let liberer!: () => void
  const bloque = new Promise<void>((r) => (liberer = r))
  const c = creer([])
  const appels: string[] = []
  ;(c.api as unknown as { fetch: typeof fetch }).fetch = (async (u: string) => {
    appels.push(u)
    await bloque
    return image(10)()
  }) as typeof fetch
  const lances = Array.from({ length: 16 + 256 }, () => c.api.avatar('t', AVATAR))
  await new Promise((r) => setTimeout(r, 0))
  expect(appels).toHaveLength(16) // les 256 autres attendent
  expect(await c.api.avatar('t', AVATAR)).toBeNull() // file pleine
  liberer()
  expect((await Promise.all(lances)).every((r) => r !== null)).toBe(true)
  expect(appels).toHaveLength(16 + 256)
})

// Chaque chemin d'Api42 qui porte un identifiant (visiteur, campus, projet) doit etre masque dans
// les journaux : un nouvel endpoint oublie dans gabarit fait echouer ce test.
test('gabarit masque l identifiant de chaque chemin construit par Api42', () => {
  const source = readFileSync(new URL('../../src/server/api42/client.ts', import.meta.url), 'utf8')
  const chemins = [...source.matchAll(/`(\/v2\/[^`\s]*\$\{[^`\s]*)`/g)].map((m) => m[1]!)
  expect(chemins.length).toBeGreaterThanOrEqual(4)
  for (const c of chemins) {
    // L'id du cursus 42 est public et constant : il reste en clair.
    const rempli = c.replace('${CURSUS_42}', '21').replace(/\$\{[^}]+\}/g, '987654')
    expect(gabarit(rempli), c).not.toContain('987654')
  }
})
