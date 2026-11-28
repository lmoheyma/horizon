// Endpoints d'ecran : une reponse par ecran, composee du domaine pur. Toute lecture amont passe
// par Lecture.lire : cache (quota partage), puis repli sur la valeur perimee si 42 est muet.
import type { Context } from 'hono'
import { Hono } from 'hono'
import type * as Json from '../../partage/ecrans.js'
import { QuotaExhausted, TokenExpired, UpstreamError, UpstreamUnavailable } from '../api42/erreurs.js'
import { type CampusLocation, cursusDe, evenementsPedago, type Location, type Me, type Projet, type ProjetPair, projetsDe, type ScaleTeam } from '../api42/modeles.js'
import type { Deps, Env } from '../app.js'
import { alerteDuJour, composerAgenda, type Entree } from '../domaine/agenda.js'
import { composerCluster, composerPairs } from '../domaine/cluster.js'
import { courbeDeNiveau } from '../domaine/courbe.js'
import { xpDepuisNiveau } from '../../partage/niveau.js'
import { estEnCours, type FileDeProjets, fileDeProjets, type LigneProjet } from '../domaine/projets.js'
import { heuresParSemaine, serieDeJours } from '../domaine/serie.js'
import { EXPERIENCES_PRO, OPTIONS, PISCINES, PREDECESSEURS, REGLES_DU, SUITE, TRONC_COMMUN } from '../../partage/rncp/regles.js'
import { docsDuSlugIntra } from '../docs/registre.js'
import { hashLogin } from '../observabilite.js'
import type { SessionData } from '../session.js'
import { blackholeDe } from './api.js'
import { cleMe, PURGE_PERSONNELLE } from '../cachePersonnel.js'
import { effacerSession, exigerSession } from './session.js'
import { CURSUS_42 } from '../config.js'

type Quoi = 'accueil' | 'projets' | 'progression' | 'cluster' | 'pairs'
type Cohorte = 'me' | 'catalogue' | 'scale' | 'evenements' | 'locations' | 'cluster' | 'pairs'
// Donnee de reference, non personnelle : gardee perimee pour degrader, absente de « lu il y a ».
// Toute autre cohorte, y compris une nouvelle, est personnelle et purgee a 60 s.
const estReference = (cohorte: Cohorte) => cohorte === 'catalogue'

const FUSEAU = 'Europe/Paris' as const
const JOUR_MS = 86_400_000

// Non personnel, partage entre visiteurs, jamais purge : relu au plus une fois par heure.
const CATALOGUE = `catalogue:${CURSUS_42}`
const AGE_CATALOGUE = 3600
// Marque de la derniere relecture du catalogue en echec : la suivante attend 300 s.
const PAUSE_CATALOGUE = `catalogue:${CURSUS_42}:pause`
const PAUSE_APRES_ECHEC = 300

const mettreCatalogueEnPause = (cache: Deps['cache']) => cache.set(PAUSE_CATALOGUE, true)
const catalogueEnPause = (cache: Deps['cache']) => {
  const age = cache.staleAge(PAUSE_CATALOGUE)
  return age !== undefined && age < PAUSE_APRES_ECHEC
}

const entreeJson = (e: Entree): Json.Entree => ({ ...e, debut: e.debut.toISOString(), fin: e.fin?.toISOString() ?? null })

// Cle partagee : le token du visiteur qui la lit n'engage pas les autres. Sa mort en vol devient une
// indisponibilite (valeur perimee ou 503 pour les suiveurs), pas un 401 qui effacerait leur cookie.
const sansSession = <T>(f: () => Promise<T>) => async () => {
  try {
    return await f()
  } catch (e) {
    if (e instanceof TokenExpired) throw new UpstreamUnavailable('token du visiteur mort pendant une lecture partagee')
    throw e
  }
}

/** File de projets du visiteur ; sans horizon (aucun blackhole, ou deja passe), rien ne le repousse. */
function fileDe(catalogue: Projet[], me: Me, t: Date, cursusId: number): FileDeProjets {
  const f = fileDeProjets(catalogue, me.projects_users, t)
  const bh = blackholeDe(me, cursusId, t.getTime() / 1000)
  if (bh !== null && bh.joursRestants >= 0) return f
  const sans = (l: LigneProjet) => ({ ...l, repousseHorizon: false })
  return { enCours: f.enCours.map(sans), inscriptibles: f.inscriptibles.map(sans), ensuite: f.ensuite.map(sans) }
}

function journaliserDegradation(deps: Deps, quoi: Quoi | 'rechauffe', cohorte: Cohorte, e: Error): void {
  deps.journal.warn('web', `degradation : ${quoi} (${cohorte}) -- ${e.name}`, {
    evenement: 'degradation',
    degradation: quoi,
    cohorte,
    erreur: e.name,
    detail: e.message.slice(0, 200),
  })
}

/**
 * Relecture du catalogue (getOrSet : une seule en vol). Rend true si elle a abouti. Son echec
 * garde l'ancienne valeur et pose la pause de 300 s ; un token mort (TokenExpired) n'est pas
 * une panne de 42 : pause posee, rien a journaliser.
 */
async function relireCatalogue(deps: Deps, quoi: Quoi | 'rechauffe', lire: () => Promise<Projet[]>): Promise<boolean> {
  try {
    await deps.cache.getOrSet(CATALOGUE, lire)
    return true
  } catch (e) {
    mettreCatalogueEnPause(deps.cache)
    if (e instanceof UpstreamError) journaliserDegradation(deps, quoi, 'catalogue', e)
    return false
  }
}

/**
 * Lecture du catalogue avec le token applicatif, sans visiteur : appelee par main.ts au
 * demarrage puis chaque heure, pour que le premier visiteur ne paie pas ses ~10 pages.
 * Respecte la pause posee par un echec recent. Journalise `catalogue_rechauffe` (aucun login).
 */
export async function rechaufferCatalogue(deps: Deps): Promise<void> {
  if (catalogueEnPause(deps.cache)) return
  const debut = performance.now()
  const compte = { pages: 0 }
  const lire = async () => deps.api.catalogueProjets(await deps.api.jetonApplication(), deps.config.campusId, compte)
  if (await relireCatalogue(deps, 'rechauffe', sansSession(lire))) {
    deps.journal.info('web', `catalogue rechauffe : ${compte.pages} pages`, {
      evenement: 'catalogue_rechauffe',
      pages: compte.pages,
      duree_ms: Math.round(performance.now() - debut),
    })
  }
}

/** Lectures amont d'une requete d'ecran : retient l'age des valeurs servies et les degradations. */
class Lecture {
  readonly maintenant: Date
  private readonly hash: string
  private ages: number[] = []
  private perime: number | null = null

  constructor(
    private readonly deps: Deps,
    private readonly s: SessionData,
    private readonly quoi: Quoi,
  ) {
    this.maintenant = new Date((deps.now ?? (() => Date.now() / 1000))() * 1000)
    this.hash = hashLogin(s.login, deps.config.sessionKey)
  }

  /**
   * getOrSet ; sur 42 indisponible ou quota epuise, valeur perimee + evenement degradation.
   * Sans elle, l'erreur remonte (503). Seul le catalogue (non personnel) garde une valeur perimee : toute
   * autre cohorte est stockee en purgeOnExpiry, effacee a 60 s comme l'annonce la page de confidentialite,
   * donc une panne totale de 42 au-dela de 60 s donne 503. C'est voulu : aucune donnee personnelle ne
   * survit au TTL pour servir de repli.
   */
  private async lire<T>(cohorte: Cohorte, cle: string, fabrique: () => Promise<T>): Promise<T> {
    const { cache } = this.deps
    let valeur: T
    try {
      valeur = await cache.getOrSet(cle, fabrique, estReference(cohorte) ? {} : PURGE_PERSONNELLE)
    } catch (e) {
      const perimee = cache.getStale<T>(cle)
      if (!(e instanceof UpstreamUnavailable || e instanceof QuotaExhausted) || perimee === undefined) throw e
      this.degradation(cohorte, e)
      this.perime = Math.max(this.perime ?? 0, cache.staleAge(cle)!)
      valeur = perimee
    }
    if (!estReference(cohorte)) this.ages.push(cache.staleAge(cle) ?? 0)
    return valeur
  }

  private degradation(cohorte: Cohorte, e: Error): void {
    journaliserDegradation(this.deps, this.quoi, cohorte, e)
  }

  fraicheur(): Json.Fraicheur {
    return { perime: this.perime === null ? null : { age: Math.round(this.perime) }, luIlYA: Math.round(Math.max(0, ...this.ages)) }
  }

  me(): Promise<Me> {
    return this.lire('me', cleMe(this.deps.config, this.s.login), () => this.deps.api.me(this.s.accessToken))
  }

  /**
   * Premiere lecture : a froid, avec le token du visiteur courant. Ensuite la valeur en cache
   * est servie telle quelle ; passee une heure, elle l'est encore, et une relecture part en
   * tache de fond (getOrSet : une seule en vol a la fois). Son echec garde l'ancienne valeur
   * et espace la tentative suivante de 5 minutes : sans cela, chaque requete relancerait
   * jusqu'a 20 pages tant que l'echec dure.
   */
  async catalogue(): Promise<Projet[]> {
    const { cache, api, config } = this.deps
    // Cle commune a tous les visiteurs : `solo` y est lu pour le campus de la configuration.
    const lire = () => api.catalogueProjets(this.s.accessToken, config.campusId)
    const age = cache.staleAge(CATALOGUE)
    if (age === undefined) {
      // Pause active apres un echec : pas de relecture a froid de 11 pages, 503 tout de suite.
      if (catalogueEnPause(cache)) throw new UpstreamUnavailable('catalogue en pause apres un echec recent')
      try {
        return await this.lire('catalogue', CATALOGUE, sansSession(lire))
      } catch (e) {
        // Un echec a froid espace aussi la tentative suivante.
        mettreCatalogueEnPause(cache)
        throw e
      }
    }
    if (age >= AGE_CATALOGUE && !catalogueEnPause(cache)) {
      void relireCatalogue(this.deps, this.quoi, lire)
    }
    return cache.getStale<Projet[]>(CATALOGUE)!
  }

  scaleTeams(): Promise<ScaleTeam[]> {
    return this.lire('scale', `scale:${this.hash}`, () => this.deps.api.scaleTeams(this.s.accessToken, this.s.login))
  }

  // Meme cle pour Accueil et Projets : une seule lecture amont pour les deux ecrans.
  mesEvenements(): Promise<{ id: number; kind: string; debut: Date }[]> {
    return this.lire('evenements', `evenements:v2:${this.hash}`, () => this.deps.api.mesEvenements(this.s.accessToken, this.s.userId))
  }

  locations(): Promise<Location[]> {
    const depuis = new Date(this.maintenant.getTime() - 35 * JOUR_MS)
    return this.lire('locations', `locations:${this.hash}`, () => this.deps.api.locations(this.s.accessToken, this.s.userId, depuis, this.maintenant))
  }

  // Cle partagee par campus, purgee a 60 s (donnees d'etudiants en direct, jamais conservees au-dela).
  campusLocations(campusId: number): Promise<CampusLocation[]> {
    return this.lire('cluster', `cluster:${campusId}`, sansSession(() => this.deps.api.campusLocations(this.s.accessToken, campusId)))
  }

  projetPairs(campusId: number, projetId: number, userIds: number[]): Promise<ProjetPair[]> {
    return this.lire('pairs', `pairs:${campusId}:${projetId}`, sansSession(() => this.deps.api.projetPairs(this.s.accessToken, projetId, userIds)))
  }
}

/** Session, lectures, erreurs et fraicheur : commun aux ecrans. `construire` peut rendre une Response (400). */
function ecran<T extends Json.Fraicheur>(quoi: Quoi, construire: (l: Lecture, c: Context<Env>) => Promise<Omit<T, keyof Json.Fraicheur> | Response>) {
  return async (c: Context<Env>) => {
    const s = await exigerSession(c)
    if (s === null) return c.json({ erreur: 'non_connecte' }, 401)
    const l = new Lecture(c.var.deps, s, quoi)
    try {
      const corps = await construire(l, c)
      return corps instanceof Response ? corps : c.json({ ...corps, ...l.fraicheur() } as T)
    } catch (e) {
      if (e instanceof TokenExpired) {
        effacerSession(c)
        return c.json({ erreur: 'non_connecte' }, 401)
      }
      if (e instanceof UpstreamError) return c.json({ erreur: 'intra_indisponible' }, 503)
      throw e
    }
  }
}

export const ecrans = new Hono<Env>()

// Slugs que les tables RNCP citent ; l'ecran Projets RNCP lit aussi les projets de premier niveau (voir faitsRncp).
const SLUGS_RNCP = new Set([
  ...OPTIONS.flatMap((o) => o.blocs.flatMap((b) => b.projets)),
  ...SUITE,
  ...Object.entries(PISCINES).flatMap(([s, p]) => [s, ...p.sousProjets, p.dernier]),
  ...Object.entries(PREDECESSEURS).flatMap(([s, p]) => [s, ...p]),
  ...TRONC_COMMUN,
  ...EXPERIENCES_PRO,
])

/** Faits RNCP du visiteur ; `evenements` null = lecture en panne (-1 : « a verifier », jamais « remplie »). */
function faitsRncp(me: Me, catalogue: Projet[], enCours: string[], evenements: { kind: string; debut: Date }[] | null, t: Date, cursusId: number) {
  const slugDe = new Map(catalogue.map((p) => [p.id, p.slug]))
  const valides: Record<string, number> = {}
  for (const m of me.projects_users) {
    const slug = slugDe.get(m.projetId)
    if (!m.cursusIds.includes(cursusId) || slug === undefined || m.valide !== true || m.noteFinale === null || m.noteFinale <= 0) continue
    valides[slug] = Math.max(valides[slug] ?? 0, m.noteFinale)
  }
  const cursus = cursusDe(me, cursusId)
  // « Tout le cursus » : aussi les projets de premier niveau (ni enfant d'un autre, ni examen, avec de l'XP).
  const enfants = new Set(catalogue.flatMap((p) => p.enfantsIds))
  const racine = (p: Projet) => !enfants.has(p.id) && !p.examen && (p.difficulte ?? 0) > 0
  return {
    etudiant: {
      level: cursus?.level ?? 0,
      grade: cursus?.grade ?? null,
      evenementsPedago: evenements === null ? -1 : evenementsPedago(evenements, t),
      valides,
      enCours,
    },
    catalogue: catalogue
      .filter((p) => SLUGS_RNCP.has(p.slug) || racine(p))
      .map((p) => ({ slug: p.slug, nom: p.nom, xp: p.difficulte ?? 0, jours: p.jours, seul: p.solo, equipeMax: p.equipeMax, sujet: p.sujet })),
    reglesDu: REGLES_DU,
  }
}

ecrans.get(
  '/projets',
  ecran<Json.Projets>('projets', async (l, c) => {
    const me = await l.me()
    const catalogue = await l.catalogue()
    const { cursus42Id } = c.var.deps.config
    // Une panne des evenements ne casse pas l'ecran ; un token mort (TokenExpired) remonte.
    const evenements = await l.mesEvenements().catch((e) => {
      if (e instanceof UpstreamError) return null
      throw e
    })
    const file = fileDe(catalogue, me, l.maintenant, cursus42Id)
    return {
      ...file,
      rncp: faitsRncp(me, catalogue, file.enCours.map((x) => x.slug), evenements, l.maintenant, cursus42Id),
    }
  }),
)

ecrans.get(
  '/accueil',
  ecran<Json.Accueil>('accueil', async (l, c) => {
    const { cursus42Id } = c.var.deps.config
    const [me, catalogue, scale, evenements] = await Promise.all([
      l.me(),
      l.catalogue(),
      l.scaleTeams(),
      // Une panne des evenements ne casse pas l'ecran ; un token mort (TokenExpired) remonte.
      l.mesEvenements().catch((e) => {
        if (e instanceof UpstreamError) return null
        throw e
      }),
    ])
    const t = l.maintenant
    const bh = blackholeDe(me, cursus42Id, t.getTime() / 1000)
    const file = fileDe(catalogue, me, t, cursus42Id)
    const parId = new Map(catalogue.map((p) => [p.id, p]))
    // Debut : la ligne projects_users la plus recente du projet dans le cursus 21.
    const debuts = new Map<number, Date>()
    for (const m of me.projects_users) {
      if (m.creeA !== null && m.cursusIds.includes(cursus42Id) && m.creeA > (debuts.get(m.projetId) ?? 0)) debuts.set(m.projetId, m.creeA)
    }
    const cursus = cursusDe(me, cursus42Id)
    // Sans cursus 21 (piscine, staff), les projets des autres cursus n'ont rien a faire ici.
    const enCours = (cursus === null ? [] : file.enCours)
      .map((p): Json.ProjetAccueil => {
        const examen = parId.get(p.projetId)?.examen ?? false
        return { ...p, debut: debuts.get(p.projetId)?.toISOString() ?? null, examen, docs: examen ? null : docsDuSlugIntra(p.slug) }
      })
      .sort((a, b) => (b.debut ?? '').localeCompare(a.debut ?? ''))
    // Sans blackhole (null) ni evenements, l'alerte ne peut etre qu'une correction.
    const correction = alerteDuJour(composerAgenda(scale, catalogue, t), null, t) as Entree | null
    return {
      blackhole: bh && { ...bh, passe: bh.joursRestants < 0 },
      correction: correction && entreeJson(correction),
      enCours,
      sansCursus: cursus === null,
      rncp: faitsRncp(me, catalogue, file.enCours.map((x) => x.slug), evenements, t, cursus42Id),
    }
  }),
)

ecrans.get(
  '/progression',
  ecran<Json.Progression>('progression', async (l, c) => {
    const { config } = c.var.deps
    const me = await l.me()
    const [catalogue, locations] = await Promise.all([l.catalogue(), l.locations()])
    const t = l.maintenant
    const noms = new Map(catalogue.map((p) => [p.id, p.nom]))
    const valides = me.projects_users
      .filter((p) => p.valide === true && p.marqueA !== null && p.cursusIds.includes(config.cursus42Id) && noms.has(p.projetId))
      .sort((a, b) => b.marqueA!.getTime() - a.marqueA!.getTime())
    const hebdo = heuresParSemaine(locations, t, FUSEAU)
    const serie = serieDeJours(locations, t, FUSEAU)
    const cursus = cursusDe(me, config.cursus42Id)
    const niveau = cursus?.level ?? 0
    const dernier = valides[0]
    const bh = blackholeDe(me, config.cursus42Id, t.getTime() / 1000)
    const celebration =
      dernier && t.getTime() - dernier.marqueA!.getTime() <= 7 * JOUR_MS
        ? `${noms.get(dernier.projetId)} validé${dernier.noteFinale === null ? '' : ` à ${dernier.noteFinale}`}${bh !== null && bh.joursRestants >= 0 ? '\u00A0: ton horizon a reculé' : '.'}`
        : null
    return {
      niveau,
      xp: Math.round(xpDepuisNiveau(niveau)),
      heuresCinqSemaines: Math.round(hebdo.reduce((a, b) => a + b, 0) * 10) / 10,
      heuresSemaineEnCours: hebdo[hebdo.length - 1] ?? 0,
      serieJours: serie.jours,
      record: serie.record,
      parJour: serie.parJour,
      sansCursus: cursus === null,
      nbValides: valides.length,
      validesRecents: valides.slice(0, 5).map((p) => ({ nom: noms.get(p.projetId)!, date: p.marqueA!.toISOString(), note: p.noteFinale })),
      heuresParSemaine: hebdo,
      celebration,
      courbe: courbeDeNiveau(catalogue, me.projects_users),
    }
  }),
)

ecrans.get(
  '/cluster',
  ecran<Json.Cluster>('cluster', async (l, c) => {
    const { config } = c.var.deps
    const me = await l.me()
    const campusId = me.campusPrincipalId ?? config.campusId
    const [catalogue, locations] = await Promise.all([l.catalogue(), l.campusLocations(campusId)])
    const { enLigne, zones } = composerCluster(locations)
    const cursus = cursusDe(me, config.cursus42Id)
    const parId = new Map(catalogue.map((p) => [p.id, p]))
    const file = cursus === null ? null : fileDe(catalogue, me, l.maintenant, config.cursus42Id)
    const projetsEnCours = (file?.enCours ?? [])
      .filter((p) => !(parId.get(p.projetId)?.examen ?? false))
      .map((p) => ({ projetId: p.projetId, slug: p.slug, nom: p.nom }))
    return { campusId, enLigne, zones, projetsEnCours }
  }),
)

ecrans.get(
  '/cluster/pairs',
  ecran<Json.PairsProjet>('pairs', async (l, c) => {
    const brut = c.req.query('projet') ?? ''
    if (!/^\d+$/.test(brut)) return c.json({ erreur: 'projet_invalide' }, 400)
    const projetId = Number(brut)
    if (!Number.isSafeInteger(projetId) || projetId <= 0) return c.json({ erreur: 'projet_invalide' }, 400)
    const me = await l.me()
    // Borne le cout amont par visiteur : un id arbitraire serait une cle de cache neuve,
    // donc jusqu'a 10 requetes sur le quota 42 partage par tous (audit securite run-2).
    if (!estEnCours(projetsDe(me), projetId)) return c.json({ erreur: 'projet_invalide' }, 400)
    const campusId = me.campusPrincipalId ?? c.var.deps.config.campusId
    const locations = await l.campusLocations(campusId)
    const { enLigne } = composerCluster(locations)
    const userIds = enLigne.map((p) => p.userId).filter((id) => id !== me.id)
    const pairsBruts = userIds.length === 0 ? [] : await l.projetPairs(campusId, projetId, userIds)
    return { projetId, pairs: composerPairs(enLigne, pairsBruts, me.id) }
  }),
)
