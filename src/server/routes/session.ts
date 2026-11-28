// Cookie de session HTTP : lecture, fraicheur, ecriture, effacement.
import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { TokenExpired, UpstreamError } from '../api42/erreurs.js'
import type { Env } from '../app.js'
import type { Api42, JetonBrut } from '../api42/client.js'
import { doitRafraichir, estExpiree, estTropVieille, expiresAtDepuis, type SessionData } from '../session.js'

export const COOKIE_SESSION = 'horizon_session'
export const COOKIE_OAUTH = 'horizon_oauth'

export const OPTIONS_COOKIE = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const

const maintenant = (c: Context<Env>) => (c.var.deps.now ?? (() => Date.now() / 1000))()

/**
 * Decodage brut, SANS controle de fraicheur : un cookie expire depuis un an decode aussi
 * bien qu'un frais. Reserve au logout (qui veut revoquer meme un token perime) ; toute
 * route protegee passe par exigerSession.
 */
export function lireSession(c: Context<Env>): SessionData | null {
  return c.var.deps.codec.decoder(getCookie(c, COOKIE_SESSION))
}

/**
 * Session valide ET fraiche, rafraichie aupres de 42 si besoin. La duree de vie n'est
 * appliquee qu'ici, pour ne pas la reimplementer (et l'oublier) route par route.
 *
 * Sur toute impasse, le cookie est efface SI un cookie etait present : sinon le visiteur
 * presenterait un token mort a chaque requete, et chaque route relancerait un refresh
 * voue a l'echec, sur le quota partage.
 */
// Refresh en vol par refresh token : les requetes paralleles d'un meme visiteur (les avatars du
// Cluster) attendent le meme appel a 42 au lieu d'en lancer un chacune, sur un token qui tourne.
const refreshEnVol = new Map<string, Promise<JetonBrut>>()
function rafraichirUneFois(api: Api42, refreshToken: string): Promise<JetonBrut> {
  let p = refreshEnVol.get(refreshToken)
  if (p === undefined) {
    p = api.rafraichir(refreshToken).finally(() => refreshEnVol.delete(refreshToken))
    refreshEnVol.set(refreshToken, p)
  }
  return p
}

export async function exigerSession(c: Context<Env>): Promise<SessionData | null> {
  const present = getCookie(c, COOKIE_SESSION) !== undefined
  const rejeter = () => {
    if (present) effacerSession(c)
    return null
  }
  const s = lireSession(c)
  if (s === null) return rejeter()
  const now = maintenant(c)
  // Session fermee par une deconnexion (copie du cookie) ou plus vieille que la duree maximale.
  if (c.var.deps.fermees.estFermee(s.sid) || estTropVieille(s, now)) return rejeter()

  if (doitRafraichir(s, now)) {
    let t
    try {
      t = await rafraichirUneFois(c.var.deps.api, s.refreshToken!)
    } catch (e) {
      // Refresh token mort ou 42 muet : dans les deux cas, reauthentification.
      if (e instanceof TokenExpired || e instanceof UpstreamError) return rejeter()
      throw e
    }
    if (typeof t.access_token !== 'string' || !t.access_token) return rejeter()
    const neuve: SessionData = {
      ...s,
      accessToken: t.access_token,
      refreshToken: typeof t.refresh_token === 'string' && t.refresh_token ? t.refresh_token : s.refreshToken,
      expiresAt: expiresAtDepuis(now, t.expires_in),
    }
    poserSession(c, neuve)
    return neuve
  }
  if (estExpiree(s, now)) return rejeter()
  return s
}

export function poserSession(c: Context<Env>, s: SessionData): void {
  setCookie(c, COOKIE_SESSION, c.var.deps.codec.encoder(s), { ...OPTIONS_COOKIE, maxAge: 7200 })
}

export function effacerSession(c: Context<Env>): void {
  deleteCookie(c, COOKIE_SESSION, OPTIONS_COOKIE)
}
