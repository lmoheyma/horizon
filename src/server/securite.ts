// En-tetes de securite et limitation des routes de connexion.
//
// La CSP peut etre stricte parce que rien n'est charge depuis un CDN : tout est servi
// localement, ce qui rend `default-src 'self'` tenable. Seules exceptions : les photos de
// profil (cdn.intra.42.fr) et le formulaire d'autorisation de 42 (api.intra.42.fr).
//
// Etat en memoire du process (comme le limiteur, le cache et les nonces) : l'application
// tourne en un seul process ; un second aurait son propre compteur et doublerait la limite.
import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context, MiddlewareHandler } from 'hono'

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' https://cdn.intra.42.fr data:",
  "connect-src 'self'",
  "font-src 'self'",
  "form-action 'self' https://api.intra.42.fr",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ')

const EN_TETES: Record<string, string> = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

// nginx tourne sur le meme hote : seul un pair loopback est un proxy de confiance. Une
// socket liee en double pile (::) voit nginx comme ::ffff:127.0.0.1 ; sans cette forme,
// tous les visiteurs partageraient un seul seau.
const PROXIES_DE_CONFIANCE = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

export function enTetesSecurite(): MiddlewareHandler {
  return async (c, next) => {
    await next()
    const h = c.res.headers
    for (const [k, v] of Object.entries(EN_TETES)) if (!h.has(k)) h.set(k, v)
    if (c.req.path.startsWith('/assets/')) {
      if (!h.has('Cache-Control')) h.set('Cache-Control', 'public, max-age=3600')
    } else if (c.req.path === '/api/avatar') {
      if (!h.has('Cache-Control')) h.set('Cache-Control', 'private, max-age=300')
    } else {
      // Les pages portent le classement d'un student identifie : aucun cache partage ne
      // doit les conserver. Force, meme si une route en a pose un autre.
      h.set('Cache-Control', 'no-store, private')
    }
  }
}

/** Pair TCP immediat sous @hono/node-server ; undefined hors de ce serveur (tests). */
export function pairNode(c: Context): string | undefined {
  try {
    return getConnInfo(c).remote.address
  } catch {
    return undefined
  }
}

/**
 * Cle de limitation stable derriere le reverse proxy.
 *
 * Les en-tetes de forwarding ne sont lus que si le pair TCP est loopback : sinon un client
 * distant les forgerait pour usurper la cle d'un autre visiteur ou s'en fabriquer une neuve.
 *
 * X-Real-IP d'abord : nginx le pose via `$remote_addr`, qui REMPLACE toute valeur du client.
 * A defaut, la DERNIERE entree de X-Forwarded-For -- jamais la premiere :
 * `$proxy_add_x_forwarded_for` AJOUTE le pair reel a la fin de ce que le client a envoye,
 * donc seule la derniere entree echappe au client. Prendre la premiere (erreur du premier
 * jet en v1) rendait la limitation contournable en faisant tourner l'en-tete.
 */
export function cleClient(c: Context, pair: (c: Context) => string | undefined = pairNode): string {
  const p = pair(c)
  if (p !== undefined && PROXIES_DE_CONFIANCE.has(p)) {
    const reelle = c.req.header('x-real-ip')?.trim()
    if (reelle) return reelle
    const derniere = c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim()
    if (derniere) return derniere
  }
  return p ?? 'inconnu'
}

const MAX_CLES = 10_000

/**
 * /login et /auth/callback declenchent chacune un appel amont sans authentification : sans
 * limite, un seul client epuiserait le quota applicatif partage. Une seule instance doit
 * etre montee sur les deux routes, pour qu'elles partagent le meme seau.
 */
export function throttleConnexion(opts: {
  limite: number
  fenetre: number // secondes
  now: () => number // secondes
  pair?: (c: Context) => string | undefined
}): MiddlewareHandler {
  const coups = new Map<string, number[]>()
  return async (c, next) => {
    const cle = cleClient(c, opts.pair)
    const t = opts.now()
    const seau = (coups.get(cle) ?? []).filter((x) => t - x <= opts.fenetre)
    if (seau.length >= opts.limite) {
      coups.set(cle, seau)
      c.header('Retry-After', String(opts.fenetre))
      return c.text('Trop de tentatives de connexion. Reessaie dans une minute.', 429)
    }
    seau.push(t)
    coups.set(cle, seau)
    if (coups.size > MAX_CLES) coups.clear() // borne memoire, filet de securite
    await next()
  }
}
