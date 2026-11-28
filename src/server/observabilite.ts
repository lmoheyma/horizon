// Journal JSON sur stdout, pseudonymisation des logins, garde de process.
// Meme contrat que la v1 (observability.py) pour que la console de monitoring
// lise les deux : ts UTC, level en majuscules, logger, message, puis extras.
import { createHmac } from 'node:crypto'
import type { MiddlewareHandler } from 'hono'
import { routePath } from 'hono/route'
import type { Config } from './config.js'

export interface Journal {
  debug(logger: string, message: string, extras?: Record<string, unknown>): void
  info(logger: string, message: string, extras?: Record<string, unknown>): void
  warn(logger: string, message: string, extras?: Record<string, unknown>): void
  error(logger: string, message: string, extras?: Record<string, unknown>): void
}

type Niveau = Config['logLevel']

const RANG: Record<Niveau, number> = { debug: 10, info: 20, warn: 30, error: 40 }
const LIBELLE: Record<Niveau, string> = { debug: 'DEBUG', info: 'INFO', warn: 'WARNING', error: 'ERROR' }

// Un extra portant un de ces noms ne doit jamais ecraser la valeur reelle :
// on prefixe la cle (extra_ts, ...) plutot que de la perdre. `exception` n'en fait
// pas partie : le champ est celui du format, un appelant (app.onError) le renseigne.
const CLES_RESERVEES = new Set(['ts', 'level', 'logger', 'message'])

export function creerJournal(
  sortie: (ligne: string) => void,
  niveau: Niveau,
  horloge: () => number = () => Date.now(),
): Journal {
  const ecrire = (n: Niveau, logger: string, message: string, extras: Record<string, unknown> = {}): void => {
    if (RANG[n] < RANG[niveau]) return
    const base = {
      ts: new Date(horloge()).toISOString().slice(0, 19),
      level: LIBELLE[n],
      logger,
      message,
    }
    const charge: Record<string, unknown> = { ...base }
    for (const [cle, valeur] of Object.entries(extras)) {
      charge[CLES_RESERVEES.has(cle) ? `extra_${cle}` : cle] = valeur
    }
    let ligne: string
    try {
      ligne = JSON.stringify(charge)
    } catch {
      // Reference circulaire ou BigInt : on perd les extras, jamais la ligne
      // ni le code appelant.
      ligne = JSON.stringify({
        ...base,
        log_error: 'extras non serialisables (reference circulaire ou objet incompatible)',
      })
    }
    sortie(ligne)
  }
  return {
    debug: (l, m, e) => ecrire('debug', l, m, e),
    info: (l, m, e) => ecrire('info', l, m, e),
    warn: (l, m, e) => ecrire('warn', l, m, e),
    error: (l, m, e) => ecrire('error', l, m, e),
  }
}

/** Pseudonyme stable et non reversible : HMAC-SHA256 du login, 12 hex. */
export function hashLogin(login: string, cle: Buffer): string {
  return createHmac('sha256', cle).update(login).digest('hex').slice(0, 12)
}

/** Interdit le multi-process : le seau du rate limiter et le cache vivent dans le process. */
export function verifierProcessUnique(raw: string | undefined): void {
  if (raw === undefined || raw.trim() === '') return
  const texte = raw.trim()
  const accepte = 'Valeur attendue : un entier >= 1 (par defaut 1 si absent ou vide).'
  if (!/^[+-]?\d+$/.test(texte)) {
    throw new Error(`WEB_CONCURRENCY invalide : '${raw}' n'est pas un entier. ${accepte}`)
  }
  const n = Number(texte)
  if (n < 1) {
    throw new Error(`WEB_CONCURRENCY invalide : '${raw}' n'est pas dans l'intervalle accepte. ${accepte}`)
  }
  if (n > 1) {
    throw new Error(
      `Refus de demarrer avec WEB_CONCURRENCY='${raw}'. Le quota de l'API 42 est applique par ` +
        'application, mais le rate limiter et le cache vivent dans le process : chaque process aurait ' +
        `son propre seau et le quota serait depasse d'un facteur ${n}. Utiliser 1 process, ou deplacer ` +
        `le seau et le cache vers un etat partage AVANT d'en ajouter. ${accepte}`,
    )
  }
}

// Jamais suivis : bruit des fichiers statiques et des sondes de supervision.
const NON_TRACES = ['/assets/', '/favicon.ico', '/healthz']

/**
 * Un evenement par requete servie : gabarit de route, statut, duree. Ni IP, ni query (le code
 * OAuth de /auth/callback y passe), ni pseudonyme : aucune ligne ne permet de reconstituer la
 * navigation d'une personne. Le gabarit, jamais le chemin reel : un parametre de chemin y
 * serait revele. Une URL sans route (404) est regroupee, pour ne pas journaliser ce qu'un
 * robot a tape.
 */
export function journalRequetes(journal: Journal): MiddlewareHandler {
  return async (c, next) => {
    if (NON_TRACES.some((p) => c.req.path.startsWith(p))) return next()
    const debut = performance.now()
    await next()
    const statut = c.res.status
    const route = statut === 404 ? '(inconnue)' : routePath(c) || '(inconnue)'
    journal.info('web', `requete servie : ${c.req.method} ${route} -> ${statut}`, {
      evenement: 'requete_servie',
      methode: c.req.method,
      route,
      statut,
      duree_ms: Math.round(performance.now() - debut),
    })
  }
}
