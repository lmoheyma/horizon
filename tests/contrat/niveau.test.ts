// Gate de la table XP : le level calcule depuis les projets valides doit coller
// au level reel du cursus 21 (ecart <= 0,15). Opt-in : saute sans token.
import { beforeAll, describe, expect, it } from 'vitest'
import { jetonVisiteur } from '../../scripts/jeton-visiteur.js'
import { Api42 } from '../../src/server/api42/client.js'
import { lireConfig } from '../../src/server/config.js'
import { niveauDepuisXp } from '../../src/server/domaine/niveau.js'
import { RateLimiter } from '../../src/server/limiteur.js'
import { creerJournal } from '../../src/server/observabilite.js'

const env = process.env
const pret = Boolean(env.FT_VISITOR_ACCESS_TOKEN && env.FT_UID && env.FT_SECRET && env.SESSION_KEY && env.PUBLIC_BASE_URL)

type ProjetUser = { 'validated?': boolean | null; final_mark: number | null; cursus_ids: number[]; project: { id: number } }
type MeBrut = { projects_users: ProjetUser[]; cursus_users: { level: number; cursus_id: number }[] }
type ProjetCatalogue = { id: number; difficulty: number | null }

describe.skipIf(!pret)('contrat niveau (token student)', { timeout: 60_000 }, () => {
  let api: Api42
  let token: string

  beforeAll(async () => {
    api = new Api42({ config: lireConfig(env), limiteur: new RateLimiter(), journal: creerJournal(() => {}, 'info'), readTimeoutS: 30 })
    token = jetonVisiteur(env)
  })

  it('niveauDepuisXp colle au level du cursus 21 (ecart <= 0,15)', async () => {
    const me = (await (await api.requete('GET', '/v2/me', token, {})).json()) as MeBrut
    const catalogue = new Map<number, number>()
    for (let n = 1; n <= 20; n++) {
      const page = (await (await api.requete('GET', '/v2/cursus/21/projects', token, { 'page[size]': '50', 'page[number]': String(n) })).json()) as ProjetCatalogue[]
      for (const p of page) catalogue.set(p.id, p.difficulty ?? 0)
      if (page.length < 50) break
    }
    const xp = me.projects_users
      .filter((pu) => pu['validated?'] === true && pu.cursus_ids.includes(21))
      .reduce((s, pu) => s + (catalogue.get(pu.project.id) ?? 0) * ((pu.final_mark ?? 0) / 100), 0)
    const reel = me.cursus_users.find((c) => c.cursus_id === 21)?.level
    expect(reel).toBeDefined()
    const ecart = niveauDepuisXp(xp) - reel!
    console.log(`ecart niveau mesure : ${ecart.toFixed(3)} (xp=${Math.round(xp)}, calcule=${niveauDepuisXp(xp)}, reel=${reel})`)
    // Arrondi a 2 decimales : la table et le level de l'intra sont eux-memes a 2 decimales.
    expect(Math.round(Math.abs(ecart) * 100) / 100).toBeLessThanOrEqual(0.15)
  })
})
