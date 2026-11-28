// Point d'entree : un seul process, configuration validee avant tout, puis ecoute HTTP.
import { serve } from '@hono/node-server'
import { Api42 } from './api42/client.js'
import { creerApp, type Deps } from './app.js'
import { TtlCache } from './cache.js'
import { type Config, lireConfig } from './config.js'
import { RateLimiter } from './limiteur.js'
import { creerJournal, verifierProcessUnique } from './observabilite.js'
import { rechaufferCatalogue } from './routes/ecrans.js'
import { CodecSession, NoncesUtilises, SessionsFermees } from './session.js'

let config: Config
try {
  verifierProcessUnique(process.env.WEB_CONCURRENCY)
  config = lireConfig(process.env)
} catch (e) {
  // Erreur d'exploitation, pas un bug : le message seul, sans pile.
  process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`)
  process.exit(1)
}

const journal = creerJournal((ligne) => process.stdout.write(`${ligne}\n`), config.logLevel)
const deps: Deps = {
  config,
  api: new Api42({ config, limiteur: new RateLimiter(), journal }),
  cache: new TtlCache({ ttl: config.cacheTtlSeconds }),
  codec: new CodecSession(config.sessionKey),
  nonces: new NoncesUtilises(),
  fermees: new SessionsFermees(),
  journal,
  now: () => Date.now() / 1000,
}
const { cache } = deps
const app = creerApp(deps)

// Promesse « puis disparaissent » : la purge ne depend pas du trafic.
setInterval(() => cache.purger(), 10_000).unref()

// Catalogue (non personnel) lu au demarrage puis chaque heure avec le token applicatif : le
// premier visiteur ne l'attend plus. Hors de creerApp pour que les tests restent deterministes.
void rechaufferCatalogue(deps)
setInterval(() => void rechaufferCatalogue(deps), 3600_000).unref()

serve({ fetch: app.fetch, port: config.port, hostname: config.host })
journal.info('web', `demarrage sur ${config.host}:${config.port}`, { evenement: 'demarrage', port: config.port, host: config.host })
