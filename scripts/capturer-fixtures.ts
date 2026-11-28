// Capture des reponses reelles de l'API 42 (token student) en fixtures anonymisees.
// Usage : npx tsx --env-file=.env scripts/capturer-fixtures.ts
// Ne journalise jamais le token ni les reponses : seulement chemin et taille des fichiers.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { jetonVisiteur } from './jeton-visiteur.js'
import { Api42 } from '../src/server/api42/client.js'
import { lireConfig } from '../src/server/config.js'
import { RateLimiter } from '../src/server/limiteur.js'
import { creerJournal } from '../src/server/observabilite.js'

const SORTIE = 'tests/fixtures/api42'
const EFFACES = new Set(['email', 'phone', 'first_name', 'last_name', 'usual_full_name', 'usual_first_name', 'displayname'])
const IMAGE = { link: 'https://example.test/u.jpg', versions: { small: 'https://example.test/u-small.jpg' } }
// L'id intra du visiteur le designe aussi surement que son login : remplace par un id fictif.
const ID_FICTIF = 424242
let idReel: number | null = null


// login reel -> user_<n>, en memoire uniquement.
const logins = new Map<string, string>()
const pseudo = (login: string) => {
  if (!logins.has(login)) logins.set(login, `user_${logins.size + 1}`)
  return logins.get(login)!
}

function anonymiser(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(anonymiser)
  if (typeof v === 'number') return v === idReel ? ID_FICTIF : v
  if (typeof v === 'string') return (idReel === null ? v : v.replaceAll(String(idReel), String(ID_FICTIF))).replace(/\S+@\S+\.\S+/g, 'contact@example.test').replace(/\/users\/([^/"?]+)/g, (m, seg: string) => (/^\d+$/.test(seg) ? m : `/users/${pseudo(seg)}`))
  if (v === null || typeof v !== 'object') return v
  const sortie: Record<string, unknown> = {}
  for (const [k, val] of Object.entries(v)) {
    if (EFFACES.has(k)) continue
    if (k === 'image' && val !== null) sortie[k] = IMAGE
    else if (k === 'login' && typeof val === 'string') sortie[k] = pseudo(val)
    else sortie[k] = anonymiser(val)
  }
  return sortie
}

const api = new Api42({ config: lireConfig(process.env), limiteur: new RateLimiter(), journal: creerJournal(() => {}, 'info'), readTimeoutS: 30 })
const token = jetonVisiteur()

async function lire(chemin: string, params: Record<string, string>): Promise<unknown> {
  const t0 = Date.now()
  try {
    const rep = await api.requete('GET', chemin, token, params)
    return await rep.json()
  } finally {
    console.log(`${chemin} ${Date.now() - t0} ms`)
  }
}

// Concatene les pages jusqu'a une page plus courte que la taille demandee (ou maxPages).
async function paginer(chemin: string, params: Record<string, string>, maxPages: number, taille = 100): Promise<unknown[]> {
  const tout: unknown[] = []
  for (let page = 1; page <= maxPages; page++) {
    const lot = (await lire(chemin, { ...params, 'page[size]': String(taille), 'page[number]': String(page) })) as unknown[]
    tout.push(...lot)
    if (lot.length < taille) break
  }
  return tout
}

function ecrire(nom: string, donnees: unknown) {
  const chemin = `${SORTIE}/${nom}.json`
  writeFileSync(chemin, JSON.stringify(anonymiser(donnees), null, 2) + '\n')
  console.log(`${chemin} ${statSync(chemin).size} octets`)
}

mkdirSync(SORTIE, { recursive: true })
const me = (await lire('/v2/me', {})) as { id: number; login: string; projects_users?: unknown }
pseudo(me.login) // le visiteur est toujours user_1
idReel = me.id

ecrire('me', me)
// Retraits a la capture : pas de `campus` (11 Mo) ; les sessions gardent leurs seuls scalaires.
const scalaires = (o: object) => Object.fromEntries(Object.entries(o).filter(([, x]) => x === null || typeof x !== 'object'))
const catalogue = (await paginer('/v2/cursus/21/projects', {}, 20, 50)).map((p) => {
  const { campus: _campus, project_sessions, ...reste } = p as Record<string, unknown>
  return { ...reste, ...(Array.isArray(project_sessions) ? { project_sessions: project_sessions.map((s) => scalaires(s as object)) } : {}) }
})
ecrire('cursus-projets', catalogue)
ecrire('scale-teams', await lire('/v2/me/scale_teams', { 'filter[future]': 'true', 'page[size]': '100' }))
// Descriptions videes : texte copie de l'intra (liens Discord, formulaires, profils de tiers), jamais lu par l'app.
const evenements = (await lire(`/v2/users/${me.id}/events`, { 'page[size]': '100' })) as Record<string, unknown>[]
ecrire('events-me', evenements.map((e) => ({ ...e, description: '' })))
if (!Array.isArray(me.projects_users)) console.log('ATTENTION : me.json sans projects_users (lecture mesProjets() a ajouter, budgets tache 7 a relever)')
