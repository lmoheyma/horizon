// Contrat contre l'API 42 reelle, sous un token student. Opt-in : saute sans
// FT_VISITOR_ACCESS_TOKEN (voir scripts/token-visiteur.md). Le token n'est
// jamais affiche ni journalise.
import { beforeAll, describe, expect, it } from 'vitest'
import { jetonVisiteur } from '../../scripts/jeton-visiteur.js'
import { Api42 } from '../../src/server/api42/client.js'
import { UpstreamUnavailable } from '../../src/server/api42/erreurs.js'
import { lireConfig } from '../../src/server/config.js'
import { RateLimiter } from '../../src/server/limiteur.js'
import { creerJournal } from '../../src/server/observabilite.js'

const env = process.env
const pret = Boolean(env.FT_VISITOR_ACCESS_TOKEN && env.FT_UID && env.FT_SECRET && env.SESSION_KEY && env.PUBLIC_BASE_URL)

describe.skipIf(!pret)('contrat API 42 (token student)', { timeout: 30_000 }, () => {
  let api: Api42
  let token: string
  let lignes: string[]
  const evenements = () => lignes.map((l) => JSON.parse(l) as Record<string, unknown>)

  beforeAll(async () => {
    lignes = []
    // Reel : vrai limiteur (0,55 s d'espacement), vrai fetch.
    api = new Api42({ config: lireConfig(env), limiteur: new RateLimiter(), journal: creerJournal((l) => lignes.push(l), 'info') })
    token = jetonVisiteur(env)
    expect(typeof token).toBe('string')
  })

  it('me() valide le payload', async () => {
    const me = await api.me(token)
    expect(me.id).toBeGreaterThan(0)
    expect(me.login).not.toBe('')
  })

  it('/v2/me porte cursus_users[].blackholed_at', async () => {
    const brut = (await (await api.requete('GET', '/v2/me', token, {})).json()) as { cursus_users: object[] }
    expect(brut.cursus_users.length).toBeGreaterThan(0)
    for (const c of brut.cursus_users) expect(c).toHaveProperty('blackholed_at')
  })

  it('5 requetes espacees : aucun 429', async () => {
    lignes.length = 0
    for (let i = 0; i < 5; i++) expect((await api.requete('GET', '/v2/me', token, {})).status).toBe(200)
    const ev = evenements()
    expect(ev.filter((e) => e.evenement === 'reessai' && e.motif === 'rafale_ou_quota')).toEqual([])
  })

  it('endpoint interdit au student : UpstreamUnavailable, motif refuse', async () => {
    lignes.length = 0
    await expect(api.requete('GET', '/v2/campus/1/exams', token, {})).rejects.toBeInstanceOf(UpstreamUnavailable)
    expect(evenements()).toContainEqual(expect.objectContaining({ evenement: 'echec_amont', motif: 'refuse', statut: 403 }))
  })
})
