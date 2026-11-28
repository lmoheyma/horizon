import { randomBytes } from 'node:crypto'
import { expect, test, vi } from 'vitest'
import { TokenExpired, UpstreamUnavailable } from '../../src/server/api42/erreurs.js'
import { hashLogin } from '../../src/server/observabilite.js'
import { exigerSession } from '../../src/server/routes/session.js'
import { encoderState } from '../../src/server/session.js'
import { cookieDe, cookies, ME, monter, NOW, sessionCookie, type Monte } from './aide.js'

async function demarrer(m: Monte, next = '/x') {
  const r = await m.app.request(`/login?next=${encodeURIComponent(next)}`)
  const loc = new URL(r.headers.get('location')!)
  const nonce = cookieDe(r, 'horizon_oauth')!.split(';')[0]!.split('=')[1]!
  return { r, loc, state: loc.searchParams.get('state')!, nonce }
}

const rappel = (m: Monte, q: Record<string, string>, nonce?: string) =>
  m.app.request(`/auth/callback?${new URLSearchParams(q)}`, {
    headers: nonce === undefined ? {} : { cookie: `horizon_oauth=${nonce}` },
  })

function refuse(r: Response) {
  expect(r.status).toBe(400)
  expect(cookieDe(r, 'horizon_session')).toBeUndefined()
}

test('/login redirige vers /oauth/authorize avec un state et pose horizon_oauth', async () => {
  const m = monter()
  const { r, loc, state } = await demarrer(m)
  expect(r.status).toBe(307)
  expect(`${loc.origin}${loc.pathname}`).toBe('https://api.test/oauth/authorize')
  expect(loc.searchParams.get('client_id')).toBe('uid-app')
  expect(loc.searchParams.get('redirect_uri')).toBe('https://h.test/auth/callback')
  expect(loc.searchParams.get('response_type')).toBe('code')
  expect(state).toBeTruthy()
  const c = cookieDe(r, 'horizon_oauth')!
  expect(c).toMatch(/HttpOnly/)
  expect(c).toMatch(/Secure/)
  expect(c).toMatch(/SameSite=Lax/)
  expect(c).toMatch(/Max-Age=600/)
  expect(c).toMatch(/Path=\//)
})

test('callback sans cookie nonce -> 400 sans cookie de session', async () => {
  const m = monter()
  const { state } = await demarrer(m)
  refuse(await rappel(m, { code: 'c', state }))
  expect(m.appels.echangerCode).toEqual([])
  const warn = m.lignes.find((l) => l.evenement === 'refus_oauth')!
  expect(warn.level).toBe('WARNING')
  expect(warn.logger).toBe('oauth')
  expect(String(warn.message)).toMatch(/^callback OAuth refuse : /)
})

test('callback avec un nonce different -> 400', async () => {
  const m = monter()
  const { state } = await demarrer(m)
  refuse(await rappel(m, { code: 'c', state }, 'autre-nonce'))
})

test("state chiffre avec une autre cle -> 400", async () => {
  const m = monter()
  const { nonce } = await demarrer(m)
  const etranger = encoderState(randomBytes(32), nonce, '/x')
  refuse(await rappel(m, { code: 'c', state: etranger }, nonce))
})

test('code absent -> 400 et le nonce reste utilisable', async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m)
  refuse(await rappel(m, { state }, nonce))
  expect(m.nonces.estUtilise(nonce)).toBe(false)
})

test('nonce rejoue apres un succes -> 400', async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m)
  expect((await rappel(m, { code: 'c', state }, nonce)).status).toBe(307)
  refuse(await rappel(m, { code: 'c', state }, nonce))
})

test('echangerCode leve TokenExpired -> 400', async () => {
  const m = monter({ echangerCode: async () => { throw new TokenExpired('refuse') } })
  const { state, nonce } = await demarrer(m)
  refuse(await rappel(m, { code: 'c', state }, nonce))
})

test('echangerCode leve UpstreamUnavailable -> 503', async () => {
  const m = monter({ echangerCode: async () => { throw new UpstreamUnavailable('panne') } })
  const { state, nonce } = await demarrer(m)
  const r = await rappel(m, { code: 'c', state }, nonce)
  expect(r.status).toBe(503)
  expect(cookieDe(r, 'horizon_session')).toBeUndefined()
})

test('jeton sans access_token -> 400', async () => {
  const m = monter({ echangerCode: async () => ({ expires_in: 7200 }) })
  const { state, nonce } = await demarrer(m)
  refuse(await rappel(m, { code: 'c', state }, nonce))
})

test("me() leve UpstreamUnavailable -> 503, nonce non consomme, la meme URL reussit ensuite", async () => {
  let enPanne = true
  const m = monter({ me: async () => { if (enPanne) throw new UpstreamUnavailable('panne'); return ME } })
  const { state, nonce } = await demarrer(m)
  const r = await rappel(m, { code: 'c', state }, nonce)
  expect(r.status).toBe(503)
  expect(cookieDe(r, 'horizon_session')).toBeUndefined()
  expect(m.nonces.estUtilise(nonce)).toBe(false)
  enPanne = false
  expect((await rappel(m, { code: 'c', state }, nonce)).status).toBe(307)
})

test('succes : 307 vers next, cookie session pose, cookie nonce efface, connexion hachee', async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m, '/classement?p=2')
  const r = await rappel(m, { code: 'le-code', state }, nonce)
  expect(r.status).toBe(307)
  expect(r.headers.get('location')).toBe('/classement?p=2')
  expect(m.appels.echangerCode).toEqual(['le-code'])
  expect(m.appels.me).toEqual(['acc-1'])

  const s = cookieDe(r, 'horizon_session')!
  for (const f of [/HttpOnly/, /Secure/, /SameSite=Lax/, /Max-Age=7200/, /Path=\//]) expect(s).toMatch(f)
  const session = m.codec.decoder(s.split(';')[0]!.slice('horizon_session='.length))
  expect(session).toEqual({
    accessToken: 'acc-1',
    refreshToken: 'ref-1',
    expiresAt: NOW + 7200,
    login: 'jdupont',
    userId: ME.id,
    imageUrl: 'https://cdn.intra.42.fr/u/jdupont.jpg',
    campusId: 1,
    sid: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
    debut: NOW,
  })
  expect(cookieDe(r, 'horizon_oauth')).toMatch(/Max-Age=0/)
  expect(m.nonces.estUtilise(nonce)).toBe(true)

  const connexion = m.lignes.find((l) => l.evenement === 'connexion')!
  expect(connexion.logger).toBe('oauth')
  expect(connexion.user).toBe(hashLogin('jdupont', m.cle))
  expect(JSON.stringify(m.lignes)).not.toContain('jdupont')
})

test('next dangereux -> redirection vers /', async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m, '//evil.test/x')
  const r = await rappel(m, { code: 'c', state }, nonce)
  expect(r.headers.get('location')).toBe('/')
})

test('next avec tabulation (/%09/evil.test) -> redirection vers /', async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m, '/\t/evil.test')
  const r = await rappel(m, { code: 'c', state }, nonce)
  expect(r.status).toBe(307)
  expect(r.headers.get('location')).toBe('/')
})

test('me() leve TokenExpired -> 400 sans cookie de session', async () => {
  const m = monter({ me: async () => { throw new TokenExpired('401') } })
  const { state, nonce } = await demarrer(m)
  refuse(await rappel(m, { code: 'c', state }, nonce))
  expect(m.nonces.estUtilise(nonce)).toBe(false)
})

test('POST /logout -> 303 /, revoquer appele, deconnexion journalisee, cookies effaces', async () => {
  const m = monter()
  const r = await m.app.request('/logout', { method: 'POST', headers: { cookie: sessionCookie(m) } })
  expect(r.status).toBe(303)
  expect(r.headers.get('location')).toBe('/')
  // Le refresh token d'abord (le Bearer est encore valide), puis l'access token.
  expect(m.appels.revoquer).toEqual(['ref-0', 'acc-0'])
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
  expect(cookieDe(r, 'horizon_oauth')).toMatch(/Max-Age=0/)
  const d = m.lignes.find((l) => l.evenement === 'deconnexion')!
  expect(d.logger).toBe('oauth')
  expect(d.user).toBe(hashLogin('jdupont', m.cle))
  expect(JSON.stringify(m.lignes)).not.toContain('jdupont')
})

// Audit run-2 : un formulaire d'un autre site ne doit pas pouvoir deconnecter le visiteur.
test.each([
  [{ 'sec-fetch-site': 'cross-site' }],
  [{ 'sec-fetch-site': 'same-site' }],
  [{ origin: 'https://evil.test' }],
])('POST /logout depuis un autre site (%o) -> 403, rien revoque ni efface', async (entetes) => {
  const m = monter()
  const r = await m.app.request('/logout', { method: 'POST', headers: { cookie: sessionCookie(m), ...entetes } })
  expect(r.status).toBe(403)
  expect(m.appels.revoquer).toEqual([])
  expect(r.headers.get('set-cookie')).toBeNull()
})

test('POST /logout depuis l origine du site -> 303', async () => {
  const m = monter()
  const r = await m.app.request('/logout', { method: 'POST', headers: { cookie: sessionCookie(m), origin: 'https://h.test', 'sec-fetch-site': 'same-origin' } })
  expect(r.status).toBe(303)
})

test('POST /logout : revocation du refresh token refusee -> l access token est quand meme revoque', async () => {
  const m = monter({ revoquer: async (t) => t !== 'ref-0' })
  const r = await m.app.request('/logout', { method: 'POST', headers: { cookie: sessionCookie(m) } })
  expect(r.status).toBe(303)
  expect(m.appels.revoquer).toEqual(['ref-0', 'acc-0'])
})

test('POST /logout sans session -> 303 sans revocation', async () => {
  const m = monter()
  const r = await m.app.request('/logout', { method: 'POST' })
  expect(r.status).toBe(303)
  expect(m.appels.revoquer).toEqual([])
})

// --- exigerSession, via une route de test greffee sur l'app ---

function avecRoute(m: Monte) {
  m.app.get('/t', async (c) => c.json(await exigerSession(c)))
  return (cookie?: string) => m.app.request('/t', { headers: cookie ? { cookie } : {} })
}

test('exigerSession : session fraiche rendue telle quelle, sans Set-Cookie', async () => {
  const m = monter()
  const r = await avecRoute(m)(sessionCookie(m))
  expect((await r.json()).accessToken).toBe('acc-0')
  expect(cookies(r)).toEqual([])
  expect(m.appels.rafraichir).toEqual([])
})

test('exigerSession : proche de l expiration -> rafraichie et reecrite', async () => {
  const m = monter({ rafraichir: async () => ({ access_token: 'acc-2', expires_in: 7200 }) })
  const r = await avecRoute(m)(sessionCookie(m, { expiresAt: NOW + 60 }))
  const s = await r.json()
  expect(m.appels.rafraichir).toEqual(['ref-0'])
  expect(s).toMatchObject({ accessToken: 'acc-2', refreshToken: 'ref-0', expiresAt: NOW + 7200 })
  const c = cookieDe(r, 'horizon_session')!
  expect(m.codec.decoder(c.split(';')[0]!.slice('horizon_session='.length))).toEqual(s)
})

test('exigerSession : refresh refuse -> null et cookie efface', async () => {
  const m = monter({ rafraichir: async () => { throw new TokenExpired('mort') } })
  const r = await avecRoute(m)(sessionCookie(m, { expiresAt: NOW + 60 }))
  expect(await r.json()).toBeNull()
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
})

test('exigerSession : refresh en panne -> null et cookie efface', async () => {
  const m = monter({ rafraichir: async () => { throw new UpstreamUnavailable('panne') } })
  const r = await avecRoute(m)(sessionCookie(m, { expiresAt: NOW + 60 }))
  expect(await r.json()).toBeNull()
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
})

test('exigerSession : expiree sans refresh token -> null et cookie efface', async () => {
  const m = monter()
  const r = await avecRoute(m)(sessionCookie(m, { expiresAt: NOW - 1, refreshToken: null }))
  expect(await r.json()).toBeNull()
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
})

test('exigerSession : cookie illisible -> null et efface ; absent -> null sans Set-Cookie', async () => {
  const m = monter()
  const get = avecRoute(m)
  const r = await get('horizon_session=n-importe-quoi')
  expect(await r.json()).toBeNull()
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
  const r2 = await get()
  expect(await r2.json()).toBeNull()
  expect(cookies(r2)).toEqual([])
})

test('une route qui leve : 500 texte et une ligne JSON erreur avec exception, rien en brut sur stderr', async () => {
  const m = monter()
  m.app.get('/boom', () => {
    throw new Error('kaboom')
  })
  const stderr = vi.spyOn(process.stderr, 'write')
  const r = await m.app.request('/boom')
  expect(stderr).not.toHaveBeenCalled()
  stderr.mockRestore()
  expect(r.status).toBe(500)
  expect(await r.text()).toBe('Erreur interne.')
  const l = m.lignes.find((x) => x.evenement === 'erreur')!
  expect(l.level).toBe('ERROR')
  expect(l.exception).toContain('kaboom')
})

test("le login ensemence le cache : GET /api/me ne rappelle pas /v2/me", async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m)
  const r = await rappel(m, { code: 'c', state }, nonce)
  const cookie = cookieDe(r, 'horizon_session')!.split(';')[0]!
  expect(m.appels.me).toHaveLength(1)
  const api = await m.app.request('/api/me', { headers: { cookie } })
  expect(api.status).toBe(200)
  expect(((await api.json()) as { login: string }).login).toBe('jdupont')
  expect(m.appels.me).toHaveLength(1)
})

test('annulation cote 42 (error=access_denied) -> 303 vers /, sans session, annulation_oauth en INFO', async () => {
  const m = monter()
  const { state, nonce } = await demarrer(m)
  const r = await rappel(m, { error: 'access_denied', state }, nonce)
  expect(r.status).toBe(303)
  expect(r.headers.get('location')).toBe('/')
  expect(cookieDe(r, 'horizon_session')).toBeUndefined()
  expect(m.appels.echangerCode).toEqual([])
  expect(m.lignes.find((x) => x.evenement === 'refus_oauth')).toBeUndefined()
  const l = m.lignes.find((x) => x.evenement === 'annulation_oauth')!
  expect(l.level).toBe('INFO')
  expect(JSON.stringify(l)).not.toContain('access_denied')
})

test('succes : le campus principal du profil passe en session (1 si absent)', async () => {
  for (const [campusPrincipalId, attendu] of [[9, 9], [null, 1]] as const) {
    const m = monter({ me: async () => ({ ...ME, campusPrincipalId }) })
    const { state, nonce } = await demarrer(m)
    const r = await rappel(m, { code: 'c', state }, nonce)
    const s = cookieDe(r, 'horizon_session')!
    expect(m.codec.decoder(s.split(';')[0]!.slice('horizon_session='.length))!.campusId).toBe(attendu)
  }
})

// --- Audit run-2 : une copie du cookie ne survit pas a la deconnexion, ni a la duree maximale ---

test('apres POST /logout, une copie du cookie est refusee (et effacee), meme encore fraiche', async () => {
  const m = monter()
  const copie = sessionCookie(m)
  const route = avecRoute(m)
  expect((await (await route(copie)).json()).accessToken).toBe('acc-0')
  expect((await m.app.request('/logout', { method: 'POST', headers: { cookie: copie } })).status).toBe(303)
  const r = await route(copie)
  expect(await r.json()).toBeNull()
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
})

test('exigerSession : session de plus de 7 jours -> refusee sans appel de refresh', async () => {
  const m = monter()
  const r = await avecRoute(m)(sessionCookie(m, { expiresAt: NOW + 60, debut: NOW - 7 * 86_400 - 1 }))
  expect(await r.json()).toBeNull()
  expect(m.appels.rafraichir).toEqual([])
  expect(cookieDe(r, 'horizon_session')).toMatch(/Max-Age=0/)
})

test('exigerSession : le refresh garde sid et debut', async () => {
  const m = monter({ rafraichir: async () => ({ access_token: 'acc-2', refresh_token: 'ref-2', expires_in: 7200 }) })
  const s = await (await avecRoute(m)(sessionCookie(m, { expiresAt: NOW + 60 }))).json()
  expect(s).toMatchObject({ accessToken: 'acc-2', sid: 'sid-de-test-0000000', debut: NOW - 60 })
})

test('exigerSession : requetes paralleles a rafraichir -> un seul appel a 42', async () => {
  let ouvrir!: () => void
  const porte = new Promise<void>((r) => (ouvrir = r))
  const m = monter({ rafraichir: async () => (await porte, { access_token: 'acc-2', expires_in: 7200 }) })
  const route = avecRoute(m)
  const cookie = sessionCookie(m, { expiresAt: NOW + 60 })
  const reponses = Array.from({ length: 5 }, () => route(cookie))
  await new Promise((r) => setTimeout(r, 0))
  ouvrir()
  const corps = await Promise.all((await Promise.all(reponses)).map((r) => r.json()))
  expect(m.appels.rafraichir).toEqual(['ref-0'])
  expect(corps.every((s) => s.accessToken === 'acc-2')).toBe(true)
})
