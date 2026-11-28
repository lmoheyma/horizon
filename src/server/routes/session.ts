// Cookie de session HTTP : lecture, fraicheur, ecriture, effacement.
import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { TokenExpired, UpstreamError } from '../api42/erreurs.js'
import type { Env } from '../app.js'
import type { Config } from '../config.js'
import { hashLogin } from '../observabilite.js'
import { doitRafraichir, estExpiree, expiresAtDepuis, type SessionData } from '../session.js'

export const COOKIE_SESSION = 'horizon_session'
export const COOKIE_OAUTH = 'horizon_oauth'

export const OPTIONS_COOKIE = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const

/** Cle du profil /v2/me en cache : la meme pour /api/me, le login et les ecrans. */
export const cleMe = (config: Pick<Config, 'sessionKey'>, login: string) => `me:${hashLogin(login, config.sessionKey)}`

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
export async function exigerSession(c: Context<Env>): Promise<SessionData | null> {
  const present = getCookie(c, COOKIE_SESSION) !== undefined
  const rejeter = () => {
    if (present) effacerSession(c)
    return null
  }
  const s = lireSession(c)
  if (s === null) return rejeter()
  const now = maintenant(c)

  if (doitRafraichir(s, now)) {
    let t
    try {
      t = await c.var.deps.api.rafraichir(s.refreshToken!)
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
