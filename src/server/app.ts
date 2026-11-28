// Assemblage de l'application : en-tetes, journal, throttle de connexion, OAuth, API, front.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import type { Context } from 'hono'
import { Hono } from 'hono'
import type { Api42 } from './api42/client.js'
import type { TtlCache } from './cache.js'
import type { Config } from './config.js'
import { journalRequetes, type Journal } from './observabilite.js'
import { api } from './routes/api.js'
import { docs } from './routes/docs.js'
import { ecrans } from './routes/ecrans.js'
import { oauth } from './routes/oauth.js'
import { enTetesSecurite, throttleConnexion } from './securite.js'
import type { CodecSession, NoncesUtilises, SessionsFermees } from './session.js'

export type Deps = {
  config: Config
  api: Api42
  cache: TtlCache
  codec: CodecSession
  nonces: NoncesUtilises
  fermees: SessionsFermees
  journal: Journal
  now: () => number // secondes epoch ; l'unique horloge du serveur (fixe dans les tests)
  peer?: (c: Context) => string | undefined // pair TCP ; par defaut celui de @hono/node-server
  webDir?: string // repertoire du front compile, 'dist/web' par defaut
}

export type Env = { Variables: { deps: Deps } }

const PROVENANCES = new Set(['42ranking-encart', '42ranking-ligne'])

export function creerApp(deps: Deps): Hono<Env> {
  const app = new Hono<Env>()
  // En premier : les 429 et les 404 recoivent eux aussi les en-tetes.
  app.use('*', enTetesSecurite())
  app.use('*', journalRequetes(deps.journal))
  app.use('*', async (c, next) => {
    c.set('deps', deps)
    await next()
  })
  // Une seule instance pour les deux routes : elles partagent le meme seau.
  const throttle = throttleConnexion({
    limite: 10,
    fenetre: 60,
    now: deps.now,
    pair: deps.peer,
  })
  app.use('/login', throttle)
  app.use('/auth/callback', throttle)
  // Une exception non geree reste une ligne JSON (journald) : jamais la pile brute sur stderr.
  app.onError((err, c) => {
    deps.journal.error('web', 'erreur non gérée', { evenement: 'erreur', exception: String(err instanceof Error ? (err.stack ?? err) : err) })
    return c.text('Erreur interne.', 500)
  })
  app.get('/healthz', (c) => c.text('ok'))
  app.route('/', oauth)
  // Avant `api` : son catch-all 404 masquerait les ecrans et les docs.
  app.route('/api', ecrans)
  app.route('/api', docs)
  app.route('/api', api)

  // Sans front compile (tests, dev API seule) : pas de statique, les routes SPA tombent en 404.
  const webDir = deps.webDir ?? 'dist/web'
  if (!existsSync(webDir)) {
    deps.journal.warn('web', 'dist/web absent', { chemin: webDir })
    return app
  }
  app.use('/assets/*', serveStatic({ root: webDir }))
  app.use('/favicon.ico', serveStatic({ root: webDir }))
  let index: string | null | undefined
  app.get('*', (c) => {
    // Un asset absent reste un 404 : servir index.html a sa place casserait le chargement du module.
    if (c.req.path.startsWith('/assets/') || c.req.path === '/favicon.ico') return c.notFound()
    if (index === undefined) {
      try {
        index = readFileSync(join(webDir, 'index.html'), 'utf8')
      } catch {
        index = null
      }
    }
    if (index === null) return c.notFound()
    // Arrivee par un lien de 42ranking (encart ou ligne du classement) : une ligne de journal, ni login ni IP.
    // Liste fermee : une valeur libre de l'URL n'entre jamais dans les journaux.
    const from = c.req.query('from')
    if (from !== undefined && PROVENANCES.has(from)) deps.journal.info('web', `arrivee depuis ${from}`, { evenement: 'arrivee_externe', from })
    return c.body(index, 200, { 'Content-Type': 'text/html; charset=utf-8' })
  })
  return app
}
