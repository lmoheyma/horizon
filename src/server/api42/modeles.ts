// Validation des reponses de l'API 42 a la frontiere : toute donnee amont est
// validee ici et nulle part ailleurs. La v0 indexait user.image.versions.small
// a nu et levait sur les comptes anonymises. Les champs inconnus sont ignores.
import { z } from 'zod'

const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/

/**
 * Jour calendaire UTC (Date a 00:00:00Z) d'une valeur amont, ou null. Ne leve
 * jamais : elle tourne dans la validation du /v2/me du visiteur lui-meme, ou
 * une exception bloquerait l'acces pour une seule date malformee. Une date
 * absente est un etat de premiere classe (pas de cohorte), rien n'est fabrique.
 *
 * Les horodatages avec fuseau sont ramenes en UTC AVANT de prendre le jour :
 * 2024-08-01T01:30:00+02:00 vaut 2024-07-31T23:30Z, donc une autre cohorte.
 * Les horodatages naifs sont pris tels quels (aucun fuseau a respecter).
 */
export function versDate(v: unknown): Date | null {
  if (v instanceof Date) {
    return Number.isNaN(v.getTime()) ? null : new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()))
  }
  if (typeof v !== 'string') return null
  const m = ISO.exec(v)
  if (!m) return null
  const [an, mois, jour, h = 0, mi = 0, s = 0] = m.slice(1, 7).map((x) => (x === undefined ? undefined : Number(x)))
  if (h! > 23 || mi! > 59 || s! > 59) return null
  const civil = new Date(Date.UTC(an!, mois! - 1, jour!))
  // Date.UTC deborde en silence (30 fevrier -> 1er mars) : on le refuse.
  if (civil.getUTCMonth() !== mois! - 1 || civil.getUTCDate() !== jour!) return null
  const fuseau = m[7]
  if (fuseau === undefined || fuseau === 'Z') return civil
  const signe = fuseau[0] === '-' ? -1 : 1
  const hh = Number(fuseau.slice(1, 3))
  const mm = Number(fuseau.slice(-2))
  if (hh > 23 || mm > 59) return null
  const instant = Date.UTC(an!, mois! - 1, jour!, h, mi, s) - signe * (hh * 60 + mm) * 60_000
  const d = new Date(instant)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

const dateAmont = z.unknown().transform(versDate).default(null)

const CursusUserSchema = z.object({
  cursus_id: z.number().int(),
  level: z.number().default(0),
  begin_at: dateAmont,
  blackholed_at: dateAmont,
  grade: z.unknown().optional().transform((v) => (typeof v === 'string' ? v : null)), // un grade non texte (42 change de forme) ne casse pas le login ; « Transcender », etc. ; null avant le premier grade
})
export type CursusUser = z.output<typeof CursusUserSchema>

// La photo vient du /v2/me deja demande au login : la remonter evite un second
// appel par affichage sur un quota partage. Un visiteur sans photo, ou un
// changement de forme cote 42, donne null -- jamais un echec de validation,
// qui empecherait la connexion.
function imageUrl(image: unknown): string | null {
  const small = (image as { versions?: { small?: unknown } } | null)?.versions?.small
  return typeof small === 'string' && small !== '' ? small : null
}

/**
 * Instant exact (Date) d'un horodatage amont, ou null. versDate tronque au jour :
 * une correction, un evenement ou une session ont besoin de l'heure. On reutilise
 * sa validation du format, puis on lit l'instant (l'API 42 emet du Z).
 */
export function versInstant(v: unknown): Date | null {
  if (versDate(v) === null) return null
  const t = Date.parse(v as string)
  return Number.isNaN(t) ? null : new Date(t)
}
const instantAmont = z.unknown().transform(versInstant).default(null)

// Projet du visiteur (projects_users[] de /v2/me). cursus_ids sert plus tard a
// ne garder que le cursus 21.
const ProjetUserSchema = z
  .object({
    project: z.object({ id: z.number().int() }),
    status: z.string().default(''),
    final_mark: z.number().nullable().default(null),
    'validated?': z.boolean().nullable().default(null),
    retriable_at: instantAmont,
    marked_at: instantAmont,
    created_at: instantAmont,
    cursus_ids: z.array(z.number().int()).default([]),
  })
  .transform((p) => ({
    projetId: p.project.id,
    statut: p.status,
    noteFinale: p.final_mark,
    valide: p['validated?'],
    retriableA: p.retriable_at,
    marqueA: p.marked_at,
    creeA: p.created_at,
    cursusIds: p.cursus_ids,
  }))
export type ProjetUser = z.output<typeof ProjetUserSchema>

// Une ligne sans project (ou illisible) est ignoree : elle ne doit pas bloquer
// le login du visiteur.
const projetsUsers = z
  .array(z.unknown())
  .default([])
  .transform((l) => l.flatMap((x) => {
    const r = ProjetUserSchema.safeParse(x)
    return r.success ? [r.data] : []
  }))

const CampusUserSchema = z.object({ campus_id: z.number().int(), is_primary: z.boolean().default(false) })
const campusPrincipal = (l: unknown[]): number | null =>
  l.flatMap((x) => {
    const r = CampusUserSchema.safeParse(x)
    return r.success && r.data.is_primary ? [r.data.campus_id] : []
  })[0] ?? null

const MeSchema = z
  .object({
    id: z.number().int(),
    login: z.string(),
    image: z.unknown().optional(),
    cursus_users: z.array(CursusUserSchema).default([]),
    projects_users: projetsUsers,
    // Seul le campus principal sert (evenements, session `solo`) ; une ligne illisible est ignoree.
    campus_users: z.array(z.unknown()).default([]),
  })
  .transform(({ image, ...me }) => ({
    id: me.id,
    login: me.login,
    image_url: imageUrl(image),
    cursus_users: me.cursus_users,
    projects_users: me.projects_users,
    campusPrincipalId: campusPrincipal(me.campus_users),
  }))
export type Me = z.output<typeof MeSchema>

/** Me valide, ou null si le payload n'est pas un objet conforme. */
export function parserMe(brut: unknown): Me | null {
  const r = MeSchema.safeParse(brut)
  return r.success ? r.data : null
}

/**
 * Cursus par identifiant, jamais par indice (l'ordre n'est pas contractuel).
 * Doublons (cursus recommence : tentative morte + tentative en cours) : le
 * begin_at le plus recent, c'est la tentative vivante ; sans aucun begin_at,
 * la premiere rencontree plutot qu'un choix arbitraire.
 */
export function cursusDe(me: Me, id: number): CursusUser | null {
  const candidats = me.cursus_users.filter((c) => c.cursus_id === id)
  const dates = candidats.filter((c) => c.begin_at !== null)
  if (dates.length === 0) return candidats[0] ?? null
  return dates.reduce((a, b) => (b.begin_at!.getTime() > a.begin_at!.getTime() ? b : a))
}

export function projetsDe(me: Me): ProjetUser[] {
  return me.projects_users
}

// --- Catalogue du cursus 21 (/v2/cursus/21/projects) ---

const IdRef = z.object({ id: z.number().int() })

const SessionSchema = z.object({
  campus_id: z.number().int().nullable().default(null),
  solo: z.boolean().nullable().default(null),
  created_at: instantAmont,
  estimate_time: z.string().nullable().default(null),
  description: z.string().nullable().default(null),
  max_people: z.number().int().nullable().default(null),
})

const ProjetSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  slug: z.string(),
  difficulty: z.number().nullable().default(null), // null sur 53 projets de la fixture
  parent: IdRef.nullable().default(null),
  children: z.array(IdRef).default([]),
  exam: z.boolean().default(false),
  project_sessions: z.array(z.unknown()).default([]),
})
export type Projet = {
  id: number
  nom: string
  slug: string
  difficulte: number | null
  parentId: number | null
  enfantsIds: number[]
  examen: boolean
  solo: boolean | null
  jours: number | null
  equipeMax: number | null
  sujet: string | null
}

/** « 14 days » -> 14, « 3 weeks » -> 15 (semaines de 5 jours), « 70 hours » -> 10 (journees de 7 h, 1 au moins) ; 0 ou toute autre unite -> null. */
function joursDe(estimation: string | null): number | null {
  const m = /^(\d+)\s+(hour|day|week)s?$/.exec(estimation?.trim() ?? '')
  if (!m) return null
  const n = Number(m[1])
  if (n === 0) return null
  return m[2] === 'hour' ? Math.max(1, Math.round(n / 7)) : m[2] === 'week' ? n * 5 : n
}

/** Premiere phrase (jusqu'au premier point suivi d'un blanc ou de la fin), 200 caracteres max. */
function sujetDe(description: string | null): string | null {
  const d = description?.trim() ?? ''
  if (d === '') return null
  return (/^[\s\S]*?\.(?=\s|$)/.exec(d)?.[0] ?? d).slice(0, 200)
}

/**
 * Projet valide, ou null. `solo` vit dans project_sessions[] (une session par
 * campus, plus des sessions sans campus) : on prend celle du campus du visiteur
 * si elle porte un solo, sinon la premiere session qui en porte un, sinon null.
 */
export function parserProjet(brut: unknown, campusId: number | null): Projet | null {
  const r = ProjetSchema.safeParse(brut)
  if (!r.success) return null
  const p = r.data
  const sessions = p.project_sessions.flatMap((x) => {
    const s = SessionSchema.safeParse(x)
    return s.success && s.data.solo !== null ? [s.data] : []
  })
  const session = (campusId !== null ? sessions.find((s) => s.campus_id === campusId) : undefined) ?? sessions[0]
  // Duree, sujet et equipe : session du campus, a defaut la plus recente sans campus.
  const toutes = p.project_sessions.flatMap((x) => {
    const s = SessionSchema.safeParse(x)
    return s.success ? [s.data] : []
  })
  const recent = (l: typeof toutes) => l.reduce<(typeof toutes)[number] | undefined>((a, b) => (a === undefined || (b.created_at?.getTime() ?? 0) > (a.created_at?.getTime() ?? 0) ? b : a), undefined)
  const choisie = (campusId !== null ? recent(toutes.filter((s) => s.campus_id === campusId)) : undefined) ?? recent(toutes.filter((s) => s.campus_id === null))
  return {
    id: p.id,
    nom: p.name,
    slug: p.slug,
    difficulte: p.difficulty,
    parentId: p.parent?.id ?? null,
    enfantsIds: p.children.map((c) => c.id),
    examen: p.exam,
    solo: session?.solo ?? null,
    jours: joursDe(choisie?.estimate_time ?? null),
    equipeMax: choisie?.max_people ?? null,
    sujet: sujetDe(choisie?.description ?? null),
  }
}

// --- Corrections a venir (/v2/me/scale_teams) ---
// Forme supposee d'apres la doc 42 : la fixture est un tableau vide.

const ScaleTeamSchema = z.object({
  id: z.number().int(),
  begin_at: instantAmont,
  // Correcteur masque : 42 renvoie la chaine "invisible" (ou null) au lieu d'un objet.
  corrector: z.unknown().default(null),
  correcteds: z.array(z.unknown()).default([]),
  team: z.object({ project_id: z.number().int().nullable().default(null), name: z.string().nullable().default(null) }).nullable().default(null),
})
export type ScaleTeam = {
  id: number
  debut: Date
  correcteurLogin: string | null
  corrigesLogins: string[]
  projetId: number | null
  nomEquipe: string | null
  jeCorrige: boolean
}

export function parserScaleTeam(brut: unknown, monLogin: string): ScaleTeam | null {
  const r = ScaleTeamSchema.safeParse(brut)
  if (!r.success) return null
  const s = r.data
  if (s.begin_at === null) return null
  const login = (u: unknown) => (typeof (u as { login?: unknown } | null)?.login === 'string' ? (u as { login: string }).login : null)
  const correcteur = login(s.corrector)
  return {
    id: s.id,
    debut: s.begin_at,
    correcteurLogin: correcteur,
    corrigesLogins: s.correcteds.flatMap((c) => login(c) ?? []),
    projetId: s.team?.project_id ?? null,
    nomEquipe: s.team?.name ?? null,
    jeCorrige: correcteur === monLogin,
  }
}

/** Evenements de l'etudiant deja commences a `now`, hors extern et association (compte pour les titres RNCP). */
export function evenementsPedago(evenements: { kind: string; debut: Date }[], now: Date): number {
  return evenements.filter((e) => e.kind !== 'extern' && e.kind !== 'association' && e.debut.getTime() <= now.getTime()).length
}

// --- Sessions en cluster (/v2/users/:id/locations) ---

const LocationSchema = z.object({ begin_at: instantAmont, end_at: instantAmont, host: z.string() })
export type Location = { debut: Date; fin: Date | null; hote: string }

export function parserLocation(brut: unknown): Location | null {
  const r = LocationSchema.safeParse(brut)
  if (!r.success) return null
  const l = r.data
  if (l.begin_at === null) return null
  return { debut: l.begin_at, fin: l.end_at, hote: l.host }
}

// --- Presences actives du campus (/v2/campus/:id/locations?filter[active]=true) ---

const CampusLocationSchema = z.object({
  begin_at: instantAmont,
  host: z.string(),
  user: z
    .object({
      id: z.number().int(),
      login: z.string(),
      image: z.unknown().optional(),
      'staff?': z.boolean().optional(),
      kind: z.string().optional(),
    })
    .nullable()
    .default(null),
})
export type CampusLocation = { userId: number; login: string; imageUrl: string | null; hote: string; debut: Date }

export function parserCampusLocation(brut: unknown): CampusLocation | null {
  const r = CampusLocationSchema.safeParse(brut)
  if (!r.success) return null
  const l = r.data
  if (l.begin_at === null || l.user === null || l.host === '' || l.user.login === '') return null
  // Comptes du staff / non-etudiants ecartes.
  if (l.user['staff?'] === true || (l.user.kind !== undefined && l.user.kind !== 'student')) return null
  return {
    userId: l.user.id,
    login: l.user.login,
    imageUrl: imageUrl(l.user.image),
    hote: l.host,
    debut: l.begin_at,
  }
}

// --- Pairs sur un projet (/v2/projects/:id/projects_users) ---

const ProjetPairSchema = z.object({
  user: z.object({ id: z.number().int() }),
  status: z.string().default(''),
  'validated?': z.boolean().nullable().default(null),
  final_mark: z.number().nullable().default(null),
})
export type ProjetPair = { userId: number; statut: string; valide: boolean | null; noteFinale: number | null }

export function parserProjetPair(brut: unknown): ProjetPair | null {
  const r = ProjetPairSchema.safeParse(brut)
  if (!r.success) return null
  const p = r.data
  return { userId: p.user.id, statut: p.status, valide: p['validated?'], noteFinale: p.final_mark }
}
