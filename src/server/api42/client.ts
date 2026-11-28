// Client de l'API 42 : transport, reprises, journal amont, OAuth.
// Le rang s'obtient par HEAD (204 sans corps, X-Total = position) : aucun
// octet de donnee personnelle ne traverse le reseau pour un rang.
import type { Config } from '../config.js'
import type { RateLimiter } from '../limiteur.js'
import type { Journal } from '../observabilite.js'
import { QuotaExhausted, TokenExpired, UpstreamMalformed, UpstreamUnavailable } from './erreurs.js'
import {
  type CampusLocation,
  type Location,
  type Me,
  type Projet,
  type ProjetPair,
  type ScaleTeam,
  parserCampusLocation,
  parserLocation,
  parserMe,
  parserProjet,
  parserProjetPair,
  parserScaleTeam,
  versInstant,
} from './modeles.js'

export const MAX_ATTEMPTS = 3
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504])
// fetch n'a qu'un delai total : on borne l'ensemble par le delai de lecture
// (connexion + lecture), pas de delai de connexion separe.
const READ_TIMEOUT_S = 10
const LOGGER = 'api42'
const AVATAR_OCTETS_MAX = 1024 * 1024
const AVATAR_EN_VOL_MAX = 16
const AVATAR_ATTENTE_MAX = 256
const AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])

export type JetonBrut = { access_token?: unknown; refresh_token?: unknown; expires_in?: unknown; secret_valid_until?: unknown }

type Motif = 'rafale_ou_quota' | 'reessayable' | 'timeout' | 'reseau' | 'token_mort' | 'parametres_refuses' | 'refuse'
type Echec = { statut: number | null; motif: Motif; corps: string }

export interface DepsApi42 {
  config: Config
  limiteur: RateLimiter
  journal: Journal
  fetch?: typeof fetch
  sleep?: (s: number) => Promise<void>
  now?: () => number // millisecondes
  readTimeoutS?: number // delai de lecture par requete (defaut READ_TIMEOUT_S)
}

const estTimeout = (e: unknown) => e instanceof Error && (e.name === 'AbortError' || e.name === 'TimeoutError')

export class Api42 {
  private readonly config: Config
  private readonly limiteur: RateLimiter
  private readonly journal: Journal
  private readonly fetch: typeof fetch
  private readonly sleep: (s: number) => Promise<void>
  private readonly now: () => number
  private readonly readTimeoutS: number
  // Token applicatif (client_credentials) : en memoire seulement, une seule demande en vol.
  private app: { token: string; expire: number } | null = null
  private appEnVol: Promise<string> | null = null
  private avatarsEnVol = 0
  private readonly avatarsEnAttente: (() => void)[] = []

  constructor(deps: DepsApi42) {
    this.config = deps.config
    this.limiteur = deps.limiteur
    this.journal = deps.journal
    this.fetch = deps.fetch ?? globalThis.fetch
    this.sleep = deps.sleep ?? ((s) => new Promise((r) => setTimeout(r, s * 1000)))
    this.now = deps.now ?? (() => performance.now())
    this.readTimeoutS = deps.readTimeoutS ?? READ_TIMEOUT_S
  }

  // --- OAuth : hors du quota /v2/*, donc hors du limiteur ---

  echangerCode(code: string): Promise<JetonBrut> {
    return this.jeton({
      grant_type: 'authorization_code',
      client_id: this.config.ftUid,
      client_secret: this.config.ftSecret,
      code,
      redirect_uri: this.config.redirectUri,
    })
  }

  rafraichir(refreshToken: string): Promise<JetonBrut> {
    return this.jeton({
      grant_type: 'refresh_token',
      client_id: this.config.ftUid,
      client_secret: this.config.ftSecret,
      refresh_token: refreshToken,
    })
  }

  /**
   * Token applicatif pour les lectures non personnelles (catalogue). Garde en memoire
   * jusqu'a expires_in - 120 s ; des appels concurrents partagent la meme demande.
   * ponytail: il consomme le meme quota horaire que les visiteurs (le quota est par
   * application) ; un token revoque avant son expiration reste servi jusqu'a elle.
   */
  jetonApplication(): Promise<string> {
    if (this.app !== null && this.now() < this.app.expire) return Promise.resolve(this.app.token)
    this.appEnVol ??= this.jeton({ grant_type: 'client_credentials', client_id: this.config.ftUid, client_secret: this.config.ftSecret })
      .then((j) => {
        if (typeof j.access_token !== 'string' || typeof j.expires_in !== 'number') {
          throw new UpstreamMalformed('/oauth/token inexploitable : access_token ou expires_in absent')
        }
        this.app = { token: j.access_token, expire: this.now() + (j.expires_in - 120) * 1000 }
        return j.access_token
      })
      .finally(() => {
        this.appEnVol = null
      })
    return this.appEnVol
  }

  /**
   * Revoque un token pour le logout. S'authentifie par le TOKEN lui-meme en
   * Authorization : mesure du 2026-08-22, la forme client_id + client_secret +
   * token dans le corps recevait 403 et ne revoquait rien (403 meme sans
   * parametre, Basic aussi) ; celle-ci repond 200 et /v2/cursus passe a 401.
   * La page de confidentialite promet cette revocation : sans elle un token
   * survivait deux heures a la deconnexion. Ne leve jamais : la deconnexion
   * locale doit toujours reussir, quel que soit l'etat de l'amont.
   * `token` peut etre le refresh token, `bearer` restant l'access token : forme
   * non mesuree contre 42 (RFC 7009), a verifier en production.
   */
  async revoquer(bearer: string, token = bearer): Promise<boolean> {
    try {
      const r = await this.envoyer('/oauth/revoke', {
        method: 'POST',
        headers: { Authorization: `Bearer ${bearer}` },
        body: new URLSearchParams({ token }),
      })
      await r.text() // libere la connexion
      return r.ok
    } catch {
      return false
    }
  }

  private async jeton(donnees: Record<string, string>): Promise<JetonBrut> {
    let r: Response
    try {
      r = await this.envoyer('/oauth/token', { method: 'POST', body: new URLSearchParams(donnees) })
    } catch (e) {
      throw new UpstreamUnavailable(estTimeout(e) ? 'timeout sur /oauth/token' : `erreur reseau sur /oauth/token : ${e}`)
    }
    if (r.status === 400 || r.status === 401) {
      throw new TokenExpired(`echange de token refuse : ${(await r.text()).slice(0, 200)}`)
    }
    if (r.status !== 200) {
      await r.text() // libere la connexion
      throw new UpstreamUnavailable(`/oauth/token a repondu ${r.status}`)
    }
    try {
      return (await r.json()) as JetonBrut
    } catch (e) {
      throw new UpstreamMalformed(`/oauth/token inexploitable : ${e}`)
    }
  }

  // --- Donnees ---

  async me(token: string): Promise<Me> {
    const r = await this.requete('GET', '/v2/me', token, {})
    let brut: unknown
    try {
      brut = await r.json()
    } catch (e) {
      throw new UpstreamMalformed(`/v2/me inexploitable : ${e}`)
    }
    const me = parserMe(brut)
    if (me === null) throw new UpstreamMalformed('/v2/me inexploitable : payload non conforme')
    return me
  }

  /**
   * Catalogue du cursus 21. Pages de 50 (100 mesurees a 5-15 s, au-dela du delai
   * de lecture), 20 pages max, lues deux a la fois : le limiteur espace les emissions,
   * pas les reponses, et une page met 3 a 9 s a venir. campusId choisit la session
   * dont on lit `solo`. `compte.pages` recoit le nombre de requetes de pages.
   */
  async catalogueProjets(token: string, campusId: number | null = null, compte: { pages: number } = { pages: 0 }): Promise<Projet[]> {
    const brut = await this.pages('/v2/cursus/21/projects', token, {}, 50, 20, 'erreur', 2, compte)
    return brut.flatMap((b) => parserProjet(b, campusId) ?? [])
  }

  async scaleTeams(token: string, monLogin: string): Promise<ScaleTeam[]> {
    const brut = await this.pages('/v2/me/scale_teams', token, { 'filter[future]': 'true' }, 100, 3, 'tronque')
    return brut.flatMap((b) => parserScaleTeam(b, monLogin) ?? [])
  }

  async mesEvenements(token: string, userId: number): Promise<{ id: number; kind: string; debut: Date }[]> {
    const brut = await this.pages(`/v2/users/${userId}/events`, token, {}, 100, 3, 'tronque')
    return brut.flatMap((b) => {
      const e = b as { id?: unknown; kind?: unknown; begin_at?: unknown } | null
      const debut = versInstant(e?.begin_at)
      return typeof e?.id === 'number' && debut !== null ? [{ id: e.id, kind: typeof e.kind === 'string' ? e.kind : '', debut }] : []
    })
  }

  async locations(token: string, userId: number, depuis: Date, jusquA: Date = new Date()): Promise<Location[]> {
    const range = `${depuis.toISOString()},${jusquA.toISOString()}`
    const brut = await this.pages(`/v2/users/${userId}/locations`, token, { 'range[begin_at]': range }, 100, 5, 'tronque')
    return brut.flatMap((b) => parserLocation(b) ?? [])
  }

  async campusLocations(token: string, campusId: number): Promise<CampusLocation[]> {
    const brut = await this.pages(`/v2/campus/${campusId}/locations`, token, { 'filter[active]': 'true' }, 100, 6, 'tronque', 2)
    return brut.flatMap((b) => parserCampusLocation(b) ?? [])
  }

  /**
   * Statut d'un projet pour un lot d'etudiants presents au cluster. Decoupe par lots de 100
   * (plafonne a 5 lots = 500 etudiants) pour preserver le quota.
   */
  async projetPairs(token: string, projetId: number, userIds: number[]): Promise<ProjetPair[]> {
    const uniques = [...new Set(userIds)].slice(0, 500)
    if (uniques.length === 0) return []
    const res: ProjetPair[] = []
    for (let i = 0; i < uniques.length; i += 100) {
      const lot = uniques.slice(i, i + 100)
      const brut = await this.pages(`/v2/projects/${projetId}/projects_users`, token, { 'filter[user_id]': lot.join(',') }, 100, 2, 'tronque')
      for (const b of brut) {
        const p = parserProjetPair(b)
        if (p !== null) res.push(p)
      }
    }
    return res
  }

  /**
   * Relaye une photo de profil depuis cdn.intra.42.fr avec le token OAuth du visiteur
   * (le CDN de 42 repond 403 sans Bearer). Hors du limiteur api.intra.42.fr, donc borne ici :
   * 1 Mio par image, types raster seulement (jamais de SVG), 16 relais en vol pour tout le
   * process (512 Mio partages par tous les visiteurs), 256 en attente au plus.
   */
  async avatar(token: string, url: URL): Promise<{ corps: ArrayBuffer; type: string } | null> {
    if (url.protocol !== 'https:' || url.hostname !== 'cdn.intra.42.fr' || !url.pathname.startsWith('/users/') || url.pathname.includes('..')) {
      return null
    }
    if (!(await this.creneauAvatar())) return null
    try {
      const r = await this.fetch(url.toString(), {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, 'User-Agent': this.config.userAgent },
        redirect: 'manual',
        signal: AbortSignal.timeout(this.readTimeoutS * 1000),
      })
      const type = (r.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase()
      const annonce = Number(r.headers.get('content-length') ?? 0)
      if (!r.ok || !AVATAR_TYPES.has(type) || annonce > AVATAR_OCTETS_MAX || r.body === null) {
        await r.body?.cancel()
        return null
      }
      const morceaux: Uint8Array[] = []
      let total = 0
      for await (const m of r.body) {
        total += m.byteLength
        if (total > AVATAR_OCTETS_MAX) return null // la boucle interrompue annule le flux
        morceaux.push(m)
      }
      const corps = new Uint8Array(total)
      let i = 0
      for (const m of morceaux) {
        corps.set(m, i)
        i += m.byteLength
      }
      return { corps: corps.buffer, type }
    } catch {
      return null
    } finally {
      const suivant = this.avatarsEnAttente.shift()
      if (suivant) suivant() // le creneau passe directement au suivant
      else this.avatarsEnVol--
    }
  }

  /** 16 relais en vol ; au-dela, on attend son tour (l'ecran Cluster en charge des dizaines), et une file pleine refuse. */
  private async creneauAvatar(): Promise<boolean> {
    if (this.avatarsEnVol < AVATAR_EN_VOL_MAX) {
      this.avatarsEnVol++
      return true
    }
    if (this.avatarsEnAttente.length >= AVATAR_ATTENTE_MAX) return false
    await new Promise<void>((r) => this.avatarsEnAttente.push(r))
    return true
  }

  /**
   * Lit des pages jusqu'a une page plus courte que `taille` : la premiere seule, puis
   * `lot` a la fois (une page de trop au pire). A `max` pages pleines : 'erreur' leve UpstreamMalformed (un
   * catalogue tronque en silence serait faux), 'tronque' rend ce qu'on a (une fenetre
   * recente suffit).
   */
  private async pages(
    chemin: string,
    token: string,
    params: Record<string, string>,
    taille: number,
    max: number,
    depasse: 'erreur' | 'tronque',
    lot = 1,
    compte = { pages: 0 },
  ): Promise<unknown[]> {
    const lire = async (n: number): Promise<unknown[]> => {
      compte.pages++
      const r = await this.requete('GET', chemin, token, { ...params, 'page[size]': String(taille), 'page[number]': String(n) })
      let page: unknown
      try {
        page = await r.json()
      } catch (e) {
        throw new UpstreamMalformed(`${gabarit(chemin)} inexploitable : ${e}`)
      }
      if (!Array.isArray(page)) throw new UpstreamMalformed(`${gabarit(chemin)} inexploitable : un tableau etait attendu`)
      return page
    }
    // La premiere page seule : une liste courte (le cas courant hors catalogue) coute une requete.
    const tout = await lire(1)
    if (tout.length < taille) return tout
    for (let n = 2; n <= max; n += lot) {
      const numeros = Array.from({ length: Math.min(lot, max - n + 1) }, (_, i) => n + i)
      // Dans l'ordre : l'echec d'une page au-dela de la derniere ne compte pas.
      for (const lue of await Promise.allSettled(numeros.map(lire))) {
        if (lue.status === 'rejected') throw lue.reason
        tout.push(...lue.value)
        if (lue.value.length < taille) return tout
      }
    }
    if (depasse === 'erreur') throw new UpstreamMalformed(`${gabarit(chemin)} : plus de ${max} pages`)
    return tout
  }

  async requete(methode: 'GET' | 'HEAD', chemin: string, token: string, params: Record<string, string>): Promise<Response> {
    let dernier: Echec = { statut: null, motif: 'reessayable', corps: '' }
    let erreur: Error | null = null
    // 429 CONSECUTIFS : un 429 isole apres des 503 ou des timeouts est une
    // rafale, pas la preuve que le quota horaire est epuise.
    let n429 = 0

    for (let essai = 0; essai < MAX_ATTEMPTS; essai++) {
      await this.limiteur.acquire()

      const debut = this.now()
      let r: Response
      try {
        const q = new URLSearchParams(params).toString()
        r = await this.envoyer(q ? `${chemin}?${q}` : chemin, {
          method: methode,
          headers: { Authorization: `Bearer ${token}` },
        })
      } catch (e) {
        const motif = estTimeout(e) ? 'timeout' : 'reseau'
        // e.name seulement (TypeError...) : un message d'erreur peut reprendre
        // l'URL, donc les valeurs des parametres.
        dernier = { statut: null, motif, corps: motif === 'reseau' && e instanceof Error ? e.name : '' }
        n429 = 0
        this.reessai(methode, chemin, params, essai, dernier)
        erreur = new UpstreamUnavailable(`${motif} sur ${gabarit(chemin)}`)
        if (essai + 1 < MAX_ATTEMPTS) await this.backoff(essai)
        continue
      }

      // Les 429 ne portent pas d'en-tetes de quota.
      this.limiteur.observe(r.headers)

      if (r.ok) {
        this.succes(methode, chemin, params, r, this.now() - debut, essai + 1)
        return r
      }
      const corps = await r.text()

      if (r.status === 401) {
        this.echec(methode, chemin, params, essai + 1, { statut: 401, motif: 'token_mort', corps })
        throw new TokenExpired("le token du visiteur n'est plus valide")
      }
      if (r.status === 400 || r.status === 422) {
        // Un 400 est un bug de construction de requete : le rejouer ne ferait
        // que consommer du quota.
        this.echec(methode, chemin, params, essai + 1, { statut: r.status, motif: 'parametres_refuses', corps })
        throw new UpstreamMalformed(`${gabarit(chemin)} a repondu ${r.status} : ${corps.slice(0, 200)}`)
      }
      if (!RETRYABLE_STATUS.has(r.status)) {
        // 403 : un endpoint que le token du visiteur n'a pas le droit de lire
        // (le token applicatif, lui, le lit). Refaire la meme requete ne
        // changera rien : echec definitif des la premiere reponse. C'est le
        // cas qu'on a mis une heure a identifier sans journaux.
        this.echec(methode, chemin, params, essai + 1, { statut: r.status, motif: 'refuse', corps })
        throw new UpstreamUnavailable(`${gabarit(chemin)} a repondu ${r.status}`)
      }

      if (r.status === 429) {
        // 42 renvoie 429 pour deux causes : une rafale sur le seau par seconde
        // (« Spam Rate Limit Exceeded », retry-after: 1, recuperee en une
        // seconde) et l'epuisement reel du quota horaire. Marquer le quota
        // epuise des le premier 429 transformerait une condition d'une seconde
        // en panne d'une heure : on honore Retry-After et on retente, SANS
        // toucher au limiteur.
        dernier = { statut: 429, motif: 'rafale_ou_quota', corps: '' }
        this.reessai(methode, chemin, params, essai, dernier)
        erreur = new QuotaExhausted('429 : quota applicatif depasse')
        n429++
        if (essai + 1 < MAX_ATTEMPTS) await this.sleep(retryAfter(r))
      } else {
        dernier = { statut: r.status, motif: 'reessayable', corps }
        this.reessai(methode, chemin, params, essai, dernier)
        erreur = new UpstreamUnavailable(`${gabarit(chemin)} a repondu ${r.status}`)
        n429 = 0
        if (essai + 1 < MAX_ATTEMPTS) await this.backoff(essai)
      }
    }

    if (n429 === MAX_ATTEMPTS) {
      // Le limiteur nous cadence deja a 2/s : nous ne devrions jamais causer
      // nous-memes un 429 de rafale. Trois 429 de suite malgre ce cadencement
      // prouvent que le quota horaire est epuise (ou consomme par un autre
      // process) : arreter d'emettre des requetes vouees a l'echec.
      this.limiteur.noteQuotaExceeded()
    }
    // Seul avertissement d'une suite d'essais rates : l'abandon.
    this.echec(methode, chemin, params, MAX_ATTEMPTS, dernier)
    throw erreur ?? new UpstreamUnavailable(`${gabarit(chemin)} a echoue`)
  }

  private envoyer(chemin: string, init: RequestInit): Promise<Response> {
    const headers = new Headers(init.headers)
    headers.set('User-Agent', this.config.userAgent)
    return this.fetch(new URL(chemin, this.config.ftApiBase), {
      ...init,
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(this.readTimeoutS * 1000),
    })
  }

  // --- Journal amont ---
  // Seuls les NOMS des parametres sont journalises, jamais leurs valeurs :
  // filter[user_id] porte les identifiants de centaines de personnes, et ces
  // journaux sont declares publiquement comme ne contenant qu'un login
  // pseudonymise et un horodatage. Aucun token, IP ni login ici. Le corps
  // d'erreur, tronque, dit pourquoi (« Sort Error », « Forbidden ») et ne porte
  // qu'un message de l'API.

  private succes(methode: string, chemin: string, params: Record<string, string>, r: Response, dureeMs: number, essais: number) {
    const restant = r.headers.get('x-hourly-ratelimit-remaining')
    this.journal.info(LOGGER, `requete amont : ${methode} ${gabarit(chemin)} -> ${r.status}`, {
      evenement: 'requete_amont',
      methode,
      chemin: gabarit(chemin),
      statut: r.status,
      duree_ms: Math.round(dureeMs),
      parametres: Object.keys(params).sort(),
      quota_restant: restant !== null && /^\d+$/.test(restant) ? Number(restant) : null,
      // Au-dela de 1, la requete a ete rattrapee apres un refus : la duree est
      // celle du dernier essai seulement.
      essais,
    })
  }

  // Un essai rate qui VA etre retente : INFO, le visiteur ne verra rien si
  // l'essai suivant passe (constat du 2026-10-02 : des 429 rattrapes
  // s'affichaient en alerte). Rien au dernier essai : l'abandon qui suit est
  // journalise une fois, en echec.
  private reessai(methode: string, chemin: string, params: Record<string, string>, essai: number, e: Echec) {
    if (essai + 1 >= MAX_ATTEMPTS) return
    this.journal.info(LOGGER, `requete amont retentee : ${methode} ${gabarit(chemin)} -> ${e.statut ?? e.motif}`, {
      evenement: 'reessai',
      tentative: essai + 1,
      ...champs(methode, chemin, params, e),
    })
  }

  // Abandon apres le dernier essai, ou refus qu'aucun essai ne changerait.
  private echec(methode: string, chemin: string, params: Record<string, string>, essais: number, e: Echec) {
    this.journal.warn(LOGGER, `requete amont en echec : ${methode} ${gabarit(chemin)} -> ${e.statut ?? e.motif}`, {
      evenement: 'echec_amont',
      essais,
      ...champs(methode, chemin, params, e),
    })
  }

  private backoff(essai: number): Promise<void> {
    return this.sleep(2 ** essai * 0.25 + Math.random() * 0.1)
  }
}

/** Chemin journalise : un gabarit par route, jamais un id d'etudiant, de campus ou de projet (le monitor groupe par `chemin`). */
export const gabarit = (chemin: string) =>
  chemin
    .replace(/\/users\/\d+/, '/users/:id')
    .replace(/\/campus\/\d+/, '/campus/:id')
    .replace(/\/projects\/\d+/, '/projects/:id')

function champs(methode: string, chemin: string, params: Record<string, string>, e: Echec) {
  return {
    methode,
    chemin: gabarit(chemin),
    statut: e.statut,
    motif: e.motif,
    parametres: Object.keys(params).sort(),
    corps: e.corps.slice(0, 200),
  }
}

/** Respecte Retry-After, borne a [0, 5] s ; 42 renvoie 1, mais l'en-tete peut manquer. */
function retryAfter(r: Response): number {
  const brut = r.headers.get('retry-after')
  const n = brut === null || brut.trim() === '' ? Number.NaN : Number(brut)
  return Number.isFinite(n) ? Math.max(0, Math.min(5, n)) : 1
}
