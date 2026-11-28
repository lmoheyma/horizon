// Flux OAuth authorization_code avec protection CSRF par state.
//
// La toute premiere version n'envoyait aucun state et acceptait n'importe quel code sur
// /auth/callback : une balise img sur un site tiers basculait la session d'une victime sur
// l'identite d'un attaquant. Le logout etait un GET, donc declenchable en drive-by.
import { randomBytes, timingSafeEqual } from 'node:crypto'
import type { Context } from 'hono'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { JetonBrut } from '../api42/client.js'
import { TokenExpired, UpstreamError } from '../api42/erreurs.js'
import type { Me } from '../api42/modeles.js'
import type { Env } from '../app.js'
import { hashLogin } from '../observabilite.js'
import { decoderState, encoderState, expiresAtDepuis, type SessionData } from '../session.js'
import { COOKIE_OAUTH, effacerSession, lireSession, OPTIONS_COOKIE, poserSession } from './session.js'

const LOGGER = 'oauth'
const INDISPONIBLE = "L'intra 42 ne repond pas. Reessaie dans un instant."

function egaux(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

// Chaque refus : 400 SANS jamais poser de cookie de session -- c'est exactement la faille
// (state absent, accepte de n'importe quelle origine) que ce flux corrige.
function refus(c: Context<Env>, raison: string) {
  c.var.deps.journal.warn(LOGGER, `callback OAuth refuse : ${raison}`, { evenement: 'refus_oauth' })
  return c.text("Requete d'authentification invalide.", 400)
}

export const oauth = new Hono<Env>()

oauth.get('/login', (c) => {
  const { config } = c.var.deps
  const nonce = randomBytes(24).toString('base64url')
  const params = new URLSearchParams({
    client_id: config.ftUid,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    state: encoderState(config.sessionKey, nonce, c.req.query('next') ?? '/'),
  })
  setCookie(c, COOKIE_OAUTH, nonce, { ...OPTIONS_COOKIE, maxAge: 600 })
  return c.redirect(`${config.ftApiBase}/oauth/authorize?${params}`, 307)
})

oauth.get('/auth/callback', async (c) => {
  const { config, api, nonces, journal, cache } = c.var.deps
  const decode = decoderState(config.sessionKey, c.req.query('state'))
  const attendu = getCookie(c, COOKIE_OAUTH)
  if (decode === null || !attendu) return refus(c, 'state absent ou illisible')
  if (!egaux(decode.nonce, attendu)) return refus(c, 'state ne correspond pas au nonce du navigateur')
  // Rejeu d'un callback deja ABOUTI : ne pas s'en remettre au seul usage unique du code
  // cote 42, que nous ne verifions pas. Le marquage n'a lieu que plus bas, une fois le
  // login reussi : une panne transitoire ne doit jamais consommer une tentative valide.
  if (nonces.estUtilise(decode.nonce)) return refus(c, 'state deja utilise')
  // Annulation cote 42 (ex. access_denied) : pas une requete invalide, retour a l'accueil.
  // Le motif de l'URL n'est jamais journalise (valeur fournie par le visiteur).
  if (c.req.query('error') !== undefined) {
    // INFO : une annulation volontaire n'est pas un incident (le monitor compte les refus_oauth).
    journal.info(LOGGER, 'callback OAuth annule cote 42', { evenement: 'annulation_oauth' })
    deleteCookie(c, COOKIE_OAUTH, OPTIONS_COOKIE)
    return c.redirect('/', 303)
  }
  const code = c.req.query('code')
  if (!code) return refus(c, "code d'autorisation absent")

  let jeton: JetonBrut
  try {
    jeton = await api.echangerCode(code)
  } catch (e) {
    if (e instanceof TokenExpired) return refus(c, "code d'autorisation refuse par 42")
    if (e instanceof UpstreamError) return c.text(INDISPONIBLE, 503)
    throw e
  }
  const access = jeton.access_token
  if (typeof access !== 'string' || !access) return refus(c, 'reponse de token inexploitable')

  let me: Me
  try {
    me = await api.me(access)
  } catch (e) {
    if (e instanceof TokenExpired) return refus(c, 'token refuse par 42 sur /v2/me')
    if (e instanceof UpstreamError) return c.text(INDISPONIBLE, 503)
    throw e
  }

  const now = (c.var.deps.now ?? (() => Date.now() / 1000))()
  const session: SessionData = {
    accessToken: access,
    refreshToken: typeof jeton.refresh_token === 'string' && jeton.refresh_token ? jeton.refresh_token : null,
    expiresAt: expiresAtDepuis(now, jeton.expires_in),
    login: me.login,
    userId: me.id,
    imageUrl: me.image_url,
    campusId: me.campusPrincipalId ?? 1,
  }

  // Le login vient d'aboutir (code echange, profil recupere) : marquer le nonce MAINTENANT,
  // pas avant. Deux callbacks identiques simultanes peuvent tous deux passer estUtilise()
  // avant le marquage ; au plus une session en sort, car 42 rejette le second echange du
  // meme code. Avancer ce marquage pour "durcir" reintroduirait le bug corrige en v1 : un
  // 503 consommait le nonce et interdisait de rejouer une URL encore valide.
  nonces.marquerUtilise(decode.nonce)

  // /api/me n'a pas a relire /v2/me juste apres le login : meme cle et meme valeur que routes/api.ts.
  cache.set(`me:${hashLogin(me.login, config.sessionKey)}`, me, { purgeOnExpiry: true })
  poserSession(c, session)
  deleteCookie(c, COOKIE_OAUTH, OPTIONS_COOKIE)
  // Jamais le login en clair dans les journaux : seulement son pseudonyme.
  journal.info(LOGGER, 'connexion reussie', { evenement: 'connexion', user: hashLogin(me.login, config.sessionKey) })
  return c.redirect(decode.next, 307)
})

oauth.post('/logout', async (c) => {
  const { config, api, journal } = c.var.deps
  // POST seul ne suffit pas : un formulaire d'un autre site sait en envoyer un. Sec-Fetch-Site
  // d'abord (il reste juste derriere le proxy Vite du dev, pas Origin) ; Origin pour les vieux navigateurs.
  const site = c.req.header('sec-fetch-site')
  const origine = c.req.header('origin')
  const etranger = site !== undefined ? site !== 'same-origin' && site !== 'none' : origine !== undefined && origine !== new URL(config.redirectUri).origin
  if (etranger) {
    return c.json({ erreur: 'origine_refusee' }, 403)
  }
  // Decodage brut : un token perime merite quand meme d'etre revoque.
  const s = lireSession(c)
  if (s !== null) {
    // Le refresh token d'abord, tant que le Bearer est valide : sinon une copie du cookie
    // pourrait encore obtenir un nouvel access token apres la deconnexion.
    // revoquer ne leve jamais : son echec n'empeche pas la deconnexion locale.
    const refresh = s.refreshToken === null || (await api.revoquer(s.accessToken, s.refreshToken))
    const acces = await api.revoquer(s.accessToken) // toujours : seule forme mesuree contre 42
    if (!refresh || !acces) journal.info(LOGGER, 'revocation du token indisponible, deconnexion locale seule')
    journal.info(LOGGER, 'deconnexion', { evenement: 'deconnexion', user: hashLogin(s.login, config.sessionKey) })
  }
  effacerSession(c)
  deleteCookie(c, COOKIE_OAUTH, OPTIONS_COOKIE)
  // 303, jamais 307 : le 307 conserve la methode, le navigateur referait un POST sur "/".
  // Apres une action qui modifie l'etat, la redirection doit basculer en GET.
  return c.redirect('/', 303)
})
