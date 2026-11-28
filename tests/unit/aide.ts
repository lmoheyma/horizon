// Montage commun des tests de routes : une vraie app, un faux Api42, un vrai cache et un vrai codec.
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Api42, type JetonBrut } from '../../src/server/api42/client.js'
import type { Me } from '../../src/server/api42/modeles.js'
import { creerApp, type Deps } from '../../src/server/app.js'
import { TtlCache } from '../../src/server/cache.js'
import type { Config } from '../../src/server/config.js'
import { RateLimiter } from '../../src/server/limiteur.js'
import { creerJournal } from '../../src/server/observabilite.js'
import { CodecSession, NoncesUtilises, SessionsFermees, type SessionData } from '../../src/server/session.js'

export const NOW = 1_000_000
export const ME: Me = { id: 1, login: 'jdupont', image_url: 'https://cdn.intra.42.fr/u/jdupont.jpg', cursus_users: [], projects_users: [], campusPrincipalId: null }
export const JETON: JetonBrut = { access_token: 'acc-1', refresh_token: 'ref-1', expires_in: 7200 }

export type Faux = {
  echangerCode?: (code: string) => Promise<JetonBrut>
  me?: (token: string) => Promise<Me>
  rafraichir?: (r: string) => Promise<JetonBrut>
  avatar?: (token: string, url: URL) => Promise<{ corps: ArrayBuffer; type: string } | null>
  revoquer?: (token: string) => Promise<boolean>
}

export function monter(faux: Faux = {}, surcharge: Partial<Deps> = {}) {
  const cle = randomBytes(32)
  const lignes: Record<string, unknown>[] = []
  const appels = { echangerCode: [] as string[], me: [] as string[], revoquer: [] as string[], rafraichir: [] as string[], avatar: [] as string[] }
  const api = {
    echangerCode: async (code: string) => (appels.echangerCode.push(code), (faux.echangerCode ?? (async () => JETON))(code)),
    me: async (t: string) => (appels.me.push(t), (faux.me ?? (async () => ME))(t)),
    rafraichir: async (r: string) => (appels.rafraichir.push(r), (faux.rafraichir ?? (async () => JETON))(r)),
    revoquer: async (bearer: string, token = bearer) => (appels.revoquer.push(token), (faux.revoquer ?? (async () => true))(token)),
    avatar: async (t: string, u: URL) => (
      appels.avatar.push(u.toString()),
      (faux.avatar ?? (async () => ({ corps: new Uint8Array([1, 2, 3]).buffer, type: 'image/jpeg' })))(t, u)
    ),
  } as unknown as Api42
  const config = {
    ftUid: 'uid-app',
    sessionKey: cle,
    redirectUri: 'https://h.test/auth/callback',
    ftApiBase: 'https://api.test',
    cacheTtlSeconds: 60,
    cursus42Id: 21,
    campusId: 1,
  } as Config
  const codec = new CodecSession(cle)
  const nonces = new NoncesUtilises({ now: () => NOW })
  const deps: Deps = {
    config,
    api,
    cache: new TtlCache({ ttl: 60 }),
    codec,
    nonces,
    fermees: new SessionsFermees({ now: () => NOW }),
    journal: creerJournal((l) => lignes.push(JSON.parse(l)), 'debug'),
    now: () => NOW,
    peer: () => '127.0.0.1',
    // jamais le dist/web d'un build local : le repli SPA masquerait les routes greffees par les tests
    webDir: join(tmpdir(), `horizon-inexistant-${process.pid}`),
    ...surcharge,
  }
  return { app: creerApp(deps), deps, cle, codec, nonces, lignes, appels }
}

export type Monte = ReturnType<typeof monter>
export const cookies = (r: Response) => r.headers.getSetCookie()
export const cookieDe = (r: Response, nom: string) => cookies(r).find((c) => c.startsWith(`${nom}=`))

export const sessionCookie = (m: Monte, s: Partial<SessionData> = {}) =>
  `horizon_session=${m.codec.encoder({ accessToken: 'acc-0', refreshToken: 'ref-0', expiresAt: NOW + 3600, login: 'jdupont', userId: 1, imageUrl: null, campusId: 1, sid: 'sid-de-test-0000000', debut: NOW - 60, ...s })}`

// --- Montage sur fixtures : un vrai Api42, un fetch factice qui compte et sert tests/fixtures/api42 ---

const fixture = (nom: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/api42/${nom}.json`, import.meta.url), 'utf8'))
export const ME_BRUT = fixture('me') as { projects_users: { project: { id: number }; cursus_ids: number[] }[] }

// Le budget reel du catalogue (11 pages) est porte par le rechauffage au demarrage, mesure a part.
// Catalogue servi en UNE page courte (< 50) : `pages()` s'arrete sur une page courte, donc
// une lecture du catalogue = une requete HTTP, et les budgets se lisent litteralement. Le vrai
// catalogue (495 projets, 10 pages de 50) compterait pour une seule lecture logique.
// Extrait : les projets du visiteur au cursus 21 et leurs enfants, dans l'ordre de me.json.
export const CATALOGUE = (() => {
  const tout = fixture('cursus-projets') as { id: number; children: { id: number }[] }[]
  const parId = new Map(tout.map((p) => [p.id, p]))
  const ids = new Set<number>()
  for (const pu of ME_BRUT.projects_users) {
    const p = parId.get(pu.project.id)
    if (!pu.cursus_ids.includes(21) || !p) continue
    ids.add(p.id)
    for (const c of p.children) if (parId.has(c.id)) ids.add(c.id)
  }
  // Day 00 (parent valide, aucune ligne du visiteur) : une ligne « inscriptible » au moins.
  return [...[...ids].slice(0, 48), 1787].map((id) => parId.get(id))
})()

const ROUTES: [RegExp, unknown][] = [
  [/^\/oauth\/token$/, { access_token: 'jeton-app', expires_in: 7200 }],
  [/^\/v2\/me$/, ME_BRUT],
  [/^\/v2\/cursus\/21\/projects$/, CATALOGUE],
  [/^\/v2\/me\/scale_teams$/, fixture('scale-teams')],
  [/^\/v2\/users\/\d+\/events$/, fixture('events-me')],
  [/^\/v2\/users\/\d+\/locations$/, []],
  [
    /^\/v2\/campus\/\d+\/locations$/,
    [
      { begin_at: '2026-10-22T08:00:00Z', host: 'f2r4s6', user: { id: 201, login: 'camille', image: null } },
      { begin_at: '2026-10-22T09:00:00Z', host: 'f1r2s3', user: { id: 202, login: 'tdupont', image: null } },
    ],
  ],
  [
    /^\/v2\/projects\/\d+\/projects_users$/,
    [
      { user: { id: 201 }, status: 'finished', 'validated?': true, final_mark: 125 },
      { user: { id: 202 }, status: 'in_progress', 'validated?': null, final_mark: null },
    ],
  ],
]

// 2026-10-22 12:00 Paris, jour de la capture : les fenetres du domaine (14 j, 35 j) tombent sur les fixtures.
export const NOW_FIXTURES = Date.parse('2026-10-22T10:00:00Z') / 1000

/**
 * `requetes` liste les chemins demandes a l'amont, dans l'ordre. `panne(chemin)` vrai : 503.
 * Le cache a une horloge pilotable (`avancer(s)`), comme Deps.now.
 */
export function monterFixtures(opts: { me?: unknown; scaleTeams?: unknown; catalogue?: unknown } = {}) {
  const requetes: string[] = []
  const etat = { t: 0, panne: (_chemin: string) => false, morts: new Set<string>() }
  const fetch = (async (url: string | URL, init?: RequestInit) => {
    const chemin = new URL(url).pathname
    requetes.push(chemin)
    // Token mort (liste `morts`) : 401, comme l'intra apres revocation.
    if (etat.morts.has(new Headers(init?.headers).get('Authorization')?.slice(7) ?? '')) return new Response('{}', { status: 401 })
    if (etat.panne(chemin)) return new Response('indisponible', { status: 503 })
    // Surcharges du test : profil, corrections, catalogue.
    const surcharge =
      chemin === '/v2/me' ? opts.me : chemin === '/v2/me/scale_teams' ? opts.scaleTeams : chemin === '/v2/cursus/21/projects' ? opts.catalogue : undefined
    const corps = surcharge ?? ROUTES.find(([re]) => re.test(chemin))?.[1]
    if (corps === undefined) return new Response('{}', { status: 404 })
    return new Response(JSON.stringify(corps), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }) as typeof globalThis.fetch
  const config = { ftApiBase: 'https://api.test', userAgent: 'horizon/test' } as Config
  const api = new Api42({
    config,
    limiteur: new RateLimiter({ perHour: 1200, now: () => 0, sleep: async () => {} }),
    journal: creerJournal(() => {}, 'error'),
    fetch,
    sleep: async () => {},
  })
  const m = monter({}, { api, cache: new TtlCache({ ttl: 60, now: () => etat.t }), now: () => NOW_FIXTURES + etat.t })
  const cookie = (s: Partial<SessionData> = {}) => sessionCookie(m, { expiresAt: NOW_FIXTURES + 86400, debut: NOW_FIXTURES - 60, login: 'user_1', userId: 424242, ...s })
  return {
    ...m,
    requetes,
    cookie,
    avancer: (s: number) => void (etat.t += s),
    panne: (f: (chemin: string) => boolean) => void (etat.panne = f),
    tuer: (token: string) => void etat.morts.add(token),
    get: (chemin: string, c = cookie()) => m.app.request(chemin, { headers: { cookie: c } }),
  }
}
