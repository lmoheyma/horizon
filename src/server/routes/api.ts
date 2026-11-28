// API JSON consommee par le front. Toute reponse amont passe par le cache : le quota est partage.
import { Hono } from 'hono'
import type { Blackhole } from '../../partage/ecrans.js'
import { TokenExpired, UpstreamError } from '../api42/erreurs.js'
import { cursusDe, type Me } from '../api42/modeles.js'
import type { Env } from '../app.js'
import { hashLogin } from '../observabilite.js'
import { effacerSession, exigerSession } from './session.js'

const JOUR = 86400
const isoJour = (d: Date) => d.toISOString().slice(0, 10)

export const api = new Hono<Env>()

/** Blackhole du cursus, ou null (pas de cursus, pas de blackholed_at). `now` en secondes epoch. */
export function blackholeDe(me: Me, cursusId: number, now: number): Blackhole | null {
  const cursus = cursusDe(me, cursusId)
  const bh = cursus?.blackholed_at ?? null
  if (bh === null) return null
  return {
    date: isoJour(bh),
    joursRestants: Math.ceil((bh.getTime() / 1000 - now) / JOUR),
    debut: cursus!.begin_at === null ? null : isoJour(cursus!.begin_at),
  }
}

api.get('/me', async (c) => {
  const { config, api: api42, cache } = c.var.deps
  const s = await exigerSession(c)
  if (s === null) return c.json({ erreur: 'non_connecte' }, 401)

  const cle = `me:${hashLogin(s.login, config.sessionKey)}`
  let me: Me
  try {
    // Purge reelle a expiration : aucun texte public n'annonce une conservation du profil au-dela du TTL.
    me = await cache.getOrSet(cle, () => api42.me(s.accessToken), { purgeOnExpiry: true })
  } catch (e) {
    if (e instanceof TokenExpired) {
      effacerSession(c)
      return c.json({ erreur: 'non_connecte' }, 401)
    }
    if (e instanceof UpstreamError) return c.json({ erreur: 'intra_indisponible' }, 503)
    throw e
  }

  const now = (c.var.deps.now ?? (() => Date.now() / 1000))()
  return c.json({
    login: me.login,
    imageUrl: me.image_url,
    level: cursusDe(me, config.cursus42Id)?.level ?? null,
    blackhole: blackholeDe(me, config.cursus42Id, now),
    luIlYA: Math.round(cache.staleAge(cle) ?? 0),
  })
})

function urlAvatarValide(brut: string): URL | null {
  try {
    const u = new URL(brut)
    if (u.protocol !== 'https:' || u.hostname !== 'cdn.intra.42.fr' || u.port !== '') return null
    if (!u.pathname.startsWith('/users/') || u.pathname.includes('..') || u.search !== '' || u.hash !== '') return null
    return u
  } catch {
    return null
  }
}

// Relais a la volee des photos de profil (cdn.intra.42.fr exige le Bearer OAuth 42).
// Rien n'est stocke sur le serveur ; le navigateur garde l'image en cache prive 5 min.
api.get('/avatar', async (c) => {
  const s = await exigerSession(c)
  if (s === null) return c.json({ erreur: 'non_connecte' }, 401)
  const u = urlAvatarValide(c.req.query('u') ?? '')
  if (u === null) return c.json({ erreur: 'url_invalide' }, 400)
  const res = await c.var.deps.api.avatar(s.accessToken, u)
  // no-store : un refus passager (file pleine) ne doit pas rester 5 min dans le navigateur.
  if (res === null) return c.body(null, 404, { 'Cache-Control': 'no-store' })
  return c.body(res.corps, 200, { 'Content-Type': res.type, 'Cache-Control': 'private, max-age=300' })
})

api.all('*', (c) => c.json({ erreur: 'inconnue' }, 404))
