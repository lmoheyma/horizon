// Session portee par un cookie chiffre, sans stockage serveur : pas de table de sessions
// a purger ni a perdre, donc scalable sans magasin partage.
// AES-256-GCM, sortie base64url(iv || chiffre || tag). L'AAD differe entre session et
// state : un state (que le visiteur voit passer dans l'URL) ne peut jamais etre rejoue
// comme cookie de session, ni l'inverse.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { z } from 'zod'

// Marge avant expiration reelle : evite de servir une page avec un token qui expirerait
// pendant les appels amont.
export const REFRESH_MARGIN_SECONDS = 120
const DUREE_TOKEN_42 = 7200 // duree documentee d'un token 42
// Au-dela, plus de refresh : il faut se reconnecter. Borne aussi la vie d'une copie du cookie.
export const DUREE_MAX_SESSION = 7 * 86_400
const AAD_SESSION = 'horizon-session-v1'
const AAD_STATE = 'horizon-state-v1'
const IV = 12
const TAG = 16

export interface SessionData {
  accessToken: string
  refreshToken: string | null
  expiresAt: number // secondes epoch
  login: string
  // Id utilisateur 42 (/v2/me) : cle stable, le login pouvant changer.
  userId: number
  // Photo de profil donnee par /v2/me. Nullable : un compte 42 peut n'en avoir aucune.
  // Champs de ce cookie declares sur la page de confidentialite : id utilisateur 42, campus
  // principal, photo, sid, heure de connexion ; toute modification de ce type doit y etre reportee.
  imageUrl: string | null
  // Campus principal (/v2/me, campus_users[is_primary]) : plus lu par aucun ecran, garde pour
  // ne pas changer le format du cookie.
  campusId: number
  // Identifiant aleatoire de la session, garde a chaque refresh : la deconnexion le ferme cote serveur.
  sid: string
  // Heure de connexion (secondes epoch) : la session ne vit pas plus de DUREE_MAX_SESSION apres.
  debut: number
}

const schemaSession = z.object({
  accessToken: z.string(),
  refreshToken: z.string().nullable(),
  expiresAt: z.number().finite(),
  login: z.string(),
  userId: z.number().int().positive(),
  imageUrl: z.string().nullable(),
  campusId: z.number().int().positive(),
  sid: z.string().min(16),
  debut: z.number().finite(),
})
const schemaState = z.object({ n: z.string(), u: z.string() })

function chiffrer(cle: Buffer, aad: string, clair: string): string {
  const iv = randomBytes(IV)
  const c = createCipheriv('aes-256-gcm', cle, iv)
  c.setAAD(Buffer.from(aad))
  const chiffre = Buffer.concat([c.update(clair, 'utf8'), c.final()])
  return Buffer.concat([iv, chiffre, c.getAuthTag()]).toString('base64url')
}

// Jamais d'exception : un cookie illisible, altere, d'une autre cle ou d'un autre usage
// (AAD) est un visiteur non authentifie, pas une erreur serveur.
function dechiffrer(cle: Buffer, aad: string, brut: unknown): unknown {
  if (typeof brut !== 'string' || !brut) return null
  try {
    const buf = Buffer.from(brut, 'base64url')
    if (buf.length < IV + TAG) return null
    const d = createDecipheriv('aes-256-gcm', cle, buf.subarray(0, IV))
    d.setAAD(Buffer.from(aad))
    d.setAuthTag(buf.subarray(buf.length - TAG))
    const clair = Buffer.concat([d.update(buf.subarray(IV, buf.length - TAG)), d.final()])
    return JSON.parse(clair.toString('utf8'))
  } catch {
    return null
  }
}

export class CodecSession {
  constructor(private readonly cle: Buffer) {}

  encoder(d: SessionData): string {
    // NaN et +-inf ne doivent jamais produire une session immortelle : toute comparaison
    // avec NaN est fausse, et aucune date reelle ne depasse +inf. (JSON.stringify les
    // transformerait en null, mais mieux vaut echouer ici que decoder plus tard.)
    if (!Number.isFinite(d.expiresAt)) throw new Error('expiresAt doit etre un nombre fini')
    return chiffrer(this.cle, AAD_SESSION, JSON.stringify(d))
  }

  /**
   * null sur tout cookie illisible, altere ou de mauvaise forme.
   *
   * Un decodage reussi prouve l'authenticite et l'integrite du cookie, RIEN sur sa
   * fraicheur : aucune duree de vie n'est appliquee ici, expiresAt est l'unique source de
   * verite. Tout appelant DOIT verifier estExpiree() (et doitRafraichir()) avant de faire
   * confiance au resultat, sinon un token expire est accepte indefiniment.
   */
  decoder(brut: unknown): SessionData | null {
    const r = schemaSession.safeParse(dechiffrer(this.cle, AAD_SESSION, brut))
    return r.success ? r.data : null
  }
}

export function estExpiree(s: SessionData, now: number): boolean {
  return now > s.expiresAt
}

export const nouveauSid = () => randomBytes(16).toString('base64url')

export function estTropVieille(s: SessionData, now: number): boolean {
  return now - s.debut > DUREE_MAX_SESSION
}

export function doitRafraichir(s: SessionData, now: number): boolean {
  if (s.refreshToken === null) return false
  return now >= s.expiresAt - REFRESH_MARGIN_SECONDS
}

/**
 * Neutralise les redirections ouvertes : seuls les chemins internes passent.
 * Un seul "/" initial reste sur l'origine quoi qu'il suive (un ":" plus loin ne fait pas
 * une URL absolue) ; seuls "//" (relatif au protocole), "\" (que certains navigateurs
 * normalisent en "/", recreant "//hote") ou un caractere de controle (retire par le
 * navigateur avant resolution) permettent d'en sortir.
 */
export function cheminSur(url: string): string {
  if (!url.startsWith('/') || url.startsWith('//')) return '/'
  if (url.includes('\\')) return '/'
  // Le navigateur retire tabulation, CR et LF d'une URL AVANT de la resoudre : "/\t/evil.test"
  // devient "//evil.test", donc une autre origine. Et un CR/LF ferait lever Headers.set (500).
  // Tout caractere de controle, espace ou DEL est donc refuse.
  if (/[\x00-\x20\x7f]/.test(url)) return '/'
  // Ceinture et bretelles : le chemin doit se resoudre sur l'origine courante.
  if (new URL(url, 'http://x').origin !== 'http://x') return '/'
  return url
}

export function encoderState(cle: Buffer, nonce: string, next: string): string {
  return chiffrer(cle, AAD_STATE, JSON.stringify({ n: nonce, u: cheminSur(next) }))
}

/** Comme CodecSession.decoder : jamais d'exception, null sur toute forme inattendue. */
export function decoderState(cle: Buffer, brut: unknown): { nonce: string; next: string } | null {
  const r = schemaState.safeParse(dechiffrer(cle, AAD_STATE, brut))
  return r.success ? { nonce: r.data.n, next: cheminSur(r.data.u) } : null
}

/** Convertit expires_in de l'API en horodatage absolu, avec repli. */
export function expiresAtDepuis(now: number, expiresIn: unknown): number {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0) return now + expiresIn
  return now + DUREE_TOKEN_42
}

const NONCE_TTL = 600
const NONCE_MAX = 10_000

/**
 * Nonces OAuth deja consommes par un callback ABOUTI. Sans cela, l'unicite d'un login ne
 * reposerait que sur l'hypothese, non verifiable, que 42 traite le `code` comme a usage
 * unique. estUtilise (controle, tot dans le callback) et marquerUtilise (enregistrement,
 * seulement une fois le login abouti) sont separes expres : les fusionner consommerait le
 * nonce sur un echec amont transitoire (503), interdisant de rejouer l'URL alors que le
 * code reste valide cote 42.
 * Etat en memoire du process : un seul worker, sinon l'etat devrait etre partage.
 */
export class NoncesUtilises {
  private readonly ttl: number
  private readonly maxEntries: number
  private readonly now: () => number
  // Map conserve l'ordre d'insertion et on ne reinsere jamais : la premiere cle est la plus ancienne.
  private readonly entrees = new Map<string, number>()

  constructor(opts: { ttl?: number; maxEntries?: number; now?: () => number } = {}) {
    this.ttl = opts.ttl ?? NONCE_TTL
    this.maxEntries = opts.maxEntries ?? NONCE_MAX
    this.now = opts.now ?? (() => Date.now() / 1000)
  }

  estUtilise(n: string): boolean {
    this.purger()
    return this.entrees.has(n)
  }

  marquerUtilise(n: string): void {
    this.purger()
    if (this.entrees.has(n)) return
    if (this.entrees.size >= this.maxEntries) this.entrees.delete(this.entrees.keys().next().value as string)
    this.entrees.set(n, this.now())
  }

  private purger(): void {
    const limite = this.now() - this.ttl
    for (const [n, t] of this.entrees) {
      if (t >= limite) break // ordre chronologique : le reste est plus recent
      this.entrees.delete(n)
    }
  }
}

/**
 * Sessions fermees par une deconnexion. Le cookie est sans etat : sans cette liste, une copie
 * faite avant la deconnexion resterait acceptee jusqu'a son expiration. Un sid y reste
 * DUREE_MAX_SESSION, au-dela de quoi le cookie est refuse de toute facon (estTropVieille).
 * Etat en memoire du process : perdu au redemarrage, ou la revocation aupres de 42 reste.
 * ponytail: au-dela de 10 000 deconnexions en 7 jours, les plus anciennes sont oubliees ;
 * un magasin partage si le volume l'exige.
 */
export class SessionsFermees {
  private readonly maxEntries: number
  private readonly now: () => number
  private readonly entrees = new Map<string, number>()

  constructor(opts: { maxEntries?: number; now?: () => number } = {}) {
    this.maxEntries = opts.maxEntries ?? 10_000
    this.now = opts.now ?? (() => Date.now() / 1000)
  }

  estFermee(sid: string): boolean {
    this.purger()
    return this.entrees.has(sid)
  }

  fermer(sid: string): void {
    this.purger()
    if (this.entrees.has(sid)) return
    if (this.entrees.size >= this.maxEntries) this.entrees.delete(this.entrees.keys().next().value as string)
    this.entrees.set(sid, this.now())
  }

  private purger(): void {
    const limite = this.now() - DUREE_MAX_SESSION
    for (const [sid, t] of this.entrees) {
      if (t >= limite) break
      this.entrees.delete(sid)
    }
  }
}
