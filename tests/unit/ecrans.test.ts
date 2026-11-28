// Endpoints d'ecran sur les fixtures de l'API 42 : budgets de requetes amont, cache partage,
// degradation sur valeur perimee. Le catalogue est servi en une page courte (voir aide.ts) :
// une lecture du catalogue = une requete HTTP, les budgets se lisent litteralement.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { rechaufferCatalogue } from '../../src/server/routes/ecrans.js'
import { CATALOGUE as CATALOGUE_FIXTURE, cookieDe, ME_BRUT, monterFixtures } from './aide.js'

const CATALOGUE = '/v2/cursus/21/projects'
const degradations = (m: ReturnType<typeof monterFixtures>) => m.lignes.filter((l) => l.evenement === 'degradation')

test.each(['/api/accueil', '/api/projets', '/api/progression', '/api/cluster', '/api/cluster/pairs?projet=1324'])(
  '%s sans cookie -> 401, aucune requete amont',
  async (chemin) => {
    const m = monterFixtures()
    const r = await m.app.request(chemin)
    expect(r.status).toBe(401)
    expect(await r.json()).toEqual({ erreur: 'non_connecte' })
    expect(m.requetes).toEqual([])
  },
)

test.each([
  ['/api/accueil', 4], // me, catalogue, scale, evenements du visiteur
  ['/api/projets', 3], // me, catalogue, evenements du visiteur (RNCP)
  ['/api/progression', 3], // me, catalogue, locations du visiteur
  ['/api/cluster', 3], // me, catalogue, campusLocations
  ['/api/cluster/pairs?projet=1324', 3], // me, campusLocations, projetPairs
])('budget %s : <= %i requetes a froid, 0 au second appel dans la minute', async (chemin, budget) => {
  const m = monterFixtures()
  const r = await m.get(chemin)
  expect(r.status).toBe(200)
  expect(m.requetes.length).toBeLessThanOrEqual(budget)
  const froid = m.requetes.length
  m.avancer(30)
  expect((await m.get(chemin)).status).toBe(200)
  expect(m.requetes.length).toBe(froid)
})

test('catalogue partage entre deux visiteurs : une seule lecture', async () => {
  const m = monterFixtures()
  expect((await m.get('/api/projets')).status).toBe(200)
  expect((await m.get('/api/projets', m.cookie({ login: 'user_2', userId: 2 }))).status).toBe(200)
  expect(m.requetes.filter((c) => c === CATALOGUE)).toHaveLength(1)
  expect(m.requetes.filter((c) => c === '/v2/me')).toHaveLength(2)
})

test('catalogue de plus d une heure : servi tout de suite, une seule relecture en tache de fond', async () => {
  const m = monterFixtures()
  await m.get('/api/projets')
  m.avancer(3601)
  const [a, b] = await Promise.all([m.get('/api/projets'), m.get('/api/projets')])
  expect([a.status, b.status]).toEqual([200, 200])
  await new Promise((r) => setTimeout(r, 0))
  expect(m.requetes.filter((c) => c === CATALOGUE)).toHaveLength(2)
})

test('lecture fraiche -> perime null', async () => {
  const m = monterFixtures()
  expect((await (await m.get('/api/accueil')).json()).perime).toBeNull()
})

test('panne sans valeur prealable -> 503 intra_indisponible, cookie conserve', async () => {
  const m = monterFixtures()
  m.panne(() => true)
  const r = await m.get('/api/accueil')
  expect(r.status).toBe(503)
  expect(await r.json()).toEqual({ erreur: 'intra_indisponible' })
  expect(cookieDe(r, 'horizon_session')).toBeUndefined()
})

test('une panne totale donne 503, les données personnelles ne survivent pas à 60 s', async () => {
  const m = monterFixtures()
  expect((await m.get('/api/accueil')).status).toBe(200)
  m.avancer(61)
  m.panne(() => true)
  expect((await m.get('/api/accueil')).status).toBe(503)
})

test('/api/projets : file, sans champ simulation', async () => {
  const m = monterFixtures()
  const corps = await (await m.get('/api/projets')).json()
  expect('simulation' in corps).toBe(false)
  expect(corps.enCours.map((l: { nom: string }) => l.nom)).toContain('Call Me Maybe')
})

test('relecture du catalogue en echec : la suivante attend 300 s', async () => {
  const m = monterFixtures()
  await m.get('/api/projets')
  m.avancer(3601)
  m.panne((c) => c === CATALOGUE)
  const n = () => m.requetes.filter((c) => c === CATALOGUE).length
  expect((await m.get('/api/projets')).status).toBe(200) // ancienne valeur servie
  await new Promise((r) => setTimeout(r, 0))
  const apresEchec = n()
  expect(apresEchec).toBe(1 + 3) // lecture a froid + 3 essais de la relecture en echec
  expect(degradations(m)).toMatchObject([{ degradation: 'projets', cohorte: 'catalogue' }])
  m.avancer(299)
  await m.get('/api/projets')
  await new Promise((r) => setTimeout(r, 0))
  expect(n()).toBe(apresEchec)
  m.panne(() => false)
  m.avancer(1)
  await m.get('/api/projets')
  await new Promise((r) => setTimeout(r, 0))
  expect(n()).toBe(apresEchec + 1)
})

test('token mort en vol sur une cle partagee : le suiveur ne recoit jamais 401', async () => {
  const m = monterFixtures()
  m.tuer('mort')
  const [a, b] = await Promise.all([
    m.get('/api/accueil', m.cookie({ accessToken: 'mort', login: 'user_1' })),
    m.get('/api/accueil', m.cookie({ accessToken: 'vivant', login: 'user_2', userId: 2 })),
  ])
  expect([401, 503]).toContain(a.status) // le meneur : sa propre session est morte
  expect(b.status).not.toBe(401)
  expect(cookieDe(b, 'horizon_session')).toBeUndefined()
})

test('relecture de fond avec un token mort : pause 300 s posee, aucune degradation du catalogue journalisee', async () => {
  const m = monterFixtures()
  await m.get('/api/accueil')
  m.avancer(3601)
  m.tuer('mort')
  const n = () => m.requetes.filter((c) => c === CATALOGUE).length
  const avant = n()
  await m.get('/api/accueil', m.cookie({ accessToken: 'mort' }))
  await new Promise((r) => setTimeout(r, 0))
  expect(n()).toBe(avant + 1)
  expect(degradations(m).filter((d) => d.cohorte === 'catalogue')).toEqual([])
  await m.get('/api/accueil')
  await new Promise((r) => setTimeout(r, 0))
  expect(n()).toBe(avant + 1)
})

test('/api/accueil : un token mort sur /v2/me -> 401', async () => {
  const m = monterFixtures()
  m.tuer('mort')
  expect((await m.get('/api/accueil', m.cookie({ accessToken: 'mort' }))).status).toBe(401)
})

test('budget du second visiteur sur /api/accueil : 4 requetes puis 3 (me, scale, evenements perso ; catalogue partage)', async () => {
  const m = monterFixtures()
  await m.get('/api/accueil')
  expect(m.requetes.length).toBe(4)
  await m.get('/api/accueil', m.cookie({ login: 'user_2', userId: 2 }))
  expect(m.requetes.length - 4).toBe(3)
})

test('rechauffe : catalogue lu avec le token applicatif (<= 20 requetes, une fois), puis /api/projets a froid = /v2/me et mes evenements', async () => {
  const m = monterFixtures()
  await rechaufferCatalogue(m.deps)
  expect(m.requetes.length).toBeLessThanOrEqual(20)
  expect(m.requetes).toEqual(['/oauth/token', CATALOGUE])
  expect(m.lignes.filter((l) => l.evenement === 'catalogue_rechauffe')).toMatchObject([{ level: 'INFO', pages: 1 }])
  expect(JSON.stringify(m.lignes)).not.toContain('user_1')
  await rechaufferCatalogue(m.deps) // dans la minute : servi du cache, aucune requete
  expect(m.requetes).toHaveLength(2)
  const avant = m.requetes.length
  expect((await m.get('/api/projets')).status).toBe(200)
  expect(m.requetes.slice(avant)).toEqual(['/v2/me', '/v2/users/424242/events'])
})

test('rechauffe en echec : pause posee, degradation journalisee, rien ne leve', async () => {
  const m = monterFixtures()
  m.panne((c) => c === CATALOGUE)
  await rechaufferCatalogue(m.deps)
  expect(degradations(m)).toMatchObject([{ degradation: 'rechauffe', cohorte: 'catalogue', erreur: 'UpstreamUnavailable' }])
  const n = m.requetes.length
  await rechaufferCatalogue(m.deps) // pause de 300 s : aucune requete
  expect(m.requetes).toHaveLength(n)
})

test('sans horizon (me sans blackholed_at) : aucune ligne ne « repousse l horizon »', async () => {
  const m = monterFixtures()
  const projets = await (await m.get('/api/projets')).json()
  const accueil = await (await m.get('/api/accueil')).json()
  expect(accueil.blackhole).toBeNull()
  const lignes = [...projets.enCours, ...projets.inscriptibles, ...projets.ensuite, ...accueil.enCours]
  expect(lignes.length).toBeGreaterThan(0)
  expect(lignes.filter((l: { repousseHorizon: boolean }) => l.repousseHorizon)).toEqual([])
})

test('horizon a venir : « repousse l horizon » ; horizon passe : plus rien ne le repousse', async () => {
  const avec = (bh: string) => ({ ...ME_BRUT, cursus_users: (ME_BRUT as unknown as { cursus_users: { cursus_id: number }[] }).cursus_users.map((c) => (c.cursus_id === 21 ? { ...c, blackholed_at: bh } : c)) })
  const repousse = async (bh: string) => {
    const m = monterFixtures({ me: avec(bh) })
    const p = await (await m.get('/api/projets')).json()
    return [...p.enCours, ...p.inscriptibles, ...p.ensuite].filter((l: { repousseHorizon: boolean }) => l.repousseHorizon).map((l: { projetId: number }) => l.projetId)
  }
  expect(await repousse('2026-12-01T00:00:00.000Z')).toContain(1787)
  expect(await repousse('2026-09-01T00:00:00.000Z')).toEqual([])
})

test('blackhole passe : passe vrai, la correction du jour reste null', async () => {
  const me = { ...ME_BRUT, cursus_users: (ME_BRUT as unknown as { cursus_users: { cursus_id: number }[] }).cursus_users.map((c) => (c.cursus_id === 21 ? { ...c, blackholed_at: '2026-10-20T00:00:00.000Z' } : c)) }
  const m = monterFixtures({ me })
  const corps = await (await m.get('/api/accueil')).json()
  expect(corps.blackhole.passe).toBe(true)
  expect(corps.correction).toBeNull()
})

test('pause de catalogue active et cache vide : 503 tout de suite, aucune requete de catalogue', async () => {
  const m = monterFixtures()
  m.panne((c) => c === CATALOGUE)
  await rechaufferCatalogue(m.deps) // echec : pause de 300 s
  m.panne(() => false)
  const avant = m.requetes.filter((c) => c === CATALOGUE).length
  expect((await m.get('/api/projets')).status).toBe(503)
  expect(m.requetes.filter((c) => c === CATALOGUE).length).toBe(avant)
})

test('rechauffe avec un jeton applicatif refuse : degradation journalisee, rien ne leve', async () => {
  const m = monterFixtures()
  m.tuer('jeton-app')
  await expect(rechaufferCatalogue(m.deps)).resolves.toBeUndefined()
  expect(degradations(m)).toMatchObject([{ degradation: 'rechauffe', cohorte: 'catalogue' }])
})

// --- Etats de l'interface : champs que le front affiche tels quels ---

const correction = (id: number, debut: string, jeCorrige = true) => ({
  id,
  begin_at: debut,
  corrector: jeCorrige ? { login: 'user_1' } : 'invisible',
  correcteds: jeCorrige ? [{ login: 'camille' }] : [{ login: 'user_1' }],
  team: { project_id: 1787, name: 'equipe' },
})
const sansCursus21 = () => ({
  ...ME_BRUT,
  cursus_users: (ME_BRUT as unknown as { cursus_users: { cursus_id: number }[] }).cursus_users.filter((c) => c.cursus_id !== 21),
})

test('/api/accueil : projets en cours triés du plus récent, examens validés exclus, examens non validés marqués', async () => {
  const corps = await (await monterFixtures().get('/api/accueil')).json()
  const enCours = corps.enCours as { slug: string; examen: boolean; docs: unknown; debut: string | null }[]
  // Exam Rank 05 et 06 sont validés dans me.json malgré status=in_progress : ils ne doivent plus apparaître.
  expect(enCours.map((p) => p.slug)).toEqual(['42cursus-call-me-maybe', '42cursus-computorv2', '42cursus-total-perspective-vortex'])
  expect(enCours[0]).toMatchObject({ docs: null, debut: '2026-09-09T16:47:03.773Z' })

  // Un examen en cours non validé apparaît marqué examen=true et docs=null.
  const brut = ME_BRUT as unknown as { projects_users: Record<string, unknown>[] }
  const meAvecExam = {
    ...ME_BRUT,
    projects_users: brut.projects_users.map((p) =>
      (p.project as { id: number }).id === 1324 ? { ...p, 'validated?': null, final_mark: null } : p,
    ),
  } as typeof ME_BRUT
  const corpsExam = await (await monterFixtures({ me: meAvecExam }).get('/api/accueil')).json()
  expect(corpsExam.enCours.find((p: { slug: string }) => p.slug === 'exam-rank-06')).toMatchObject({ examen: true, docs: null })
})

test('/api/accueil : la correction du jour n est jamais un evenement ni une alerte blackhole', async () => {
  const { correction: sur } = await (await monterFixtures().get('/api/accueil')).json()
  expect(sur === null || ['je_corrige', 'on_me_corrige'].includes(sur.genre)).toBe(true)
  // Une correction aujourd'hui : elle sort telle quelle.
  const avec = await (await monterFixtures({ scaleTeams: [correction(1, '2026-10-22T13:00:00.000Z')] }).get('/api/accueil')).json()
  expect(avec.correction).toMatchObject({ genre: 'je_corrige', debut: '2026-10-22T13:00:00.000Z' })
  // Un blackhole a 3 jours sans correction : l'alerte du jour serait un blackhole, la correction reste null.
  const brut = ME_BRUT as unknown as { cursus_users: { cursus_id: number }[] }
  const me = { ...ME_BRUT, cursus_users: brut.cursus_users.map((c) => (c.cursus_id === 21 ? { ...c, blackholed_at: '2026-10-25T00:00:00.000Z' } : c)) }
  const seul = await (await monterFixtures({ me, scaleTeams: [] }).get('/api/accueil')).json()
  expect(seul.blackhole).toMatchObject({ passe: false })
  expect(seul.correction).toBeNull()
})

test('/api/accueil : sans cursus 21 -> 200, blackhole null, enCours vide, rncp present', async () => {
  const r = await monterFixtures({ me: sansCursus21() }).get('/api/accueil')
  expect(r.status).toBe(200)
  const corps = await r.json()
  expect(corps).toMatchObject({ sansCursus: true, blackhole: null, enCours: [] })
  expect(corps.rncp).toBeDefined()
})

// --- /api/projets : faits RNCP ---

const SLUGS_CITES = (async () => {
  const r = await import('../../src/partage/rncp/regles.js')
  return new Set([
    ...r.OPTIONS.flatMap((o) => o.blocs.flatMap((b) => b.projets)),
    ...r.SUITE,
    ...Object.entries(r.PISCINES).flatMap(([s, p]) => [s, ...p.sousProjets, p.dernier]),
    ...Object.entries(r.PREDECESSEURS).flatMap(([s, p]) => [s, ...p]),
    ...r.TRONC_COMMUN,
    ...r.EXPERIENCES_PRO,
  ])
})()

// Projets de premier niveau (aucun parent), hors examens, avec de l'XP : « Tout le cursus » du simulateur.
// L'extrait de catalogue des fixtures n'en porte pas hors tables : on y ajoute ft_vox (15750 XP) et un examen.
const RACINES = (async () => {
  const c = CATALOGUE_FIXTURE as unknown as { id: number; slug: string; difficulty: number | null; exam: boolean; children: { id: number }[] }[]
  const enfants = new Set(c.flatMap((p) => p.children.map((e) => e.id)))
  return new Set(c.filter((p) => !enfants.has(p.id) && !p.exam && (p.difficulty ?? 0) > 0).map((p) => p.slug))
})()

test('/api/projets : un projet de premier niveau hors des tables est au catalogue RNCP, pas un examen', async () => {
  const tout = JSON.parse(readFileSync(new URL('../fixtures/api42/cursus-projets.json', import.meta.url), 'utf8')) as { slug: string; id: number; exam: boolean; difficulty: number | null }[]
  const vox = tout.find((p) => p.slug === '42cursus-ft_vox')!
  const examen = { ...vox, id: 999999, slug: 'exam-fictif', exam: true }
  const m = monterFixtures({ catalogue: [...CATALOGUE_FIXTURE.slice(0, 40), vox, examen] })
  const { rncp } = await (await m.get('/api/projets')).json()
  const slugs = rncp.catalogue.map((p: { slug: string }) => p.slug)
  expect((await SLUGS_CITES).has('42cursus-ft_vox')).toBe(false)
  expect(slugs).toContain('42cursus-ft_vox')
  expect((await SLUGS_CITES).has(examen.slug)).toBe(false)
  expect(slugs).not.toContain(examen.slug)
})

test('/api/projets : rncp.etudiant (grade, niveau, valides avec notes, evenements pedago) et date des regles', async () => {
  const m = monterFixtures()
  const { rncp } = await (await m.get('/api/projets')).json()
  expect(rncp.reglesDu).toBe('2026-10-24')
  expect(rncp.etudiant).toMatchObject({ grade: 'Transcender', level: 21.06 })
  expect(rncp.etudiant.valides).toMatchObject({ 'ft_transcendence': 125, 'work-experience-ii': 125 })
  expect(rncp.etudiant.valides['42cursus-call-me-maybe']).toBeUndefined() // en cours, non valide
  expect(rncp.etudiant.enCours).toContain('42cursus-call-me-maybe')
  expect(rncp.etudiant.evenementsPedago).toBe(23) // fixture : 23 passes au 22 oct., hors extern et association
})

test('/api/projets : rncp.catalogue ne contient que des projets cites par les tables, avec les faits du catalogue', async () => {
  const m = monterFixtures()
  const { rncp } = await (await m.get('/api/projets')).json()
  const cites = await SLUGS_CITES
  expect(rncp.catalogue.length).toBeGreaterThan(0)
  const racines = await RACINES
  for (const p of rncp.catalogue) expect(cites.has(p.slug) || racines.has(p.slug)).toBe(true)
  const slugs = rncp.catalogue.map((p: { slug: string }) => p.slug)
  expect(slugs).toContain('work-experience-ii') // EXPERIENCES_PRO
  const hors = (CATALOGUE_FIXTURE as unknown as { slug: string }[]).filter((p) => !cites.has(p.slug) && !racines.has(p.slug))
  expect(hors.length).toBeGreaterThan(0)
  for (const p of hors) expect(slugs).not.toContain(p.slug)
  const brut = (CATALOGUE_FIXTURE as unknown as { slug: string; difficulty: number }[]).find((p) => p.slug === 'ft_transcendence')!
  expect(rncp.catalogue.find((p: { slug: string }) => p.slug === 'ft_transcendence')).toMatchObject({ nom: 'ft_transcendence', xp: brut.difficulty })
})

test('/api/projets : une validation a 0 ou un echec ne sont pas dans valides', async () => {
  const me = structuredClone(ME_BRUT) as unknown as { projects_users: Record<string, unknown>[] }
  const lignes = me.projects_users.filter((u) => (u.cursus_ids as number[]).includes(21))
  const echec = lignes.find((u) => u['validated?'] === true && (u.final_mark as number) === 125)!
  Object.assign(echec, { 'validated?': false, final_mark: 50 })
  const zero = lignes.find((u) => u['validated?'] === true && (u.final_mark as number) === 100)!
  Object.assign(zero, { final_mark: 0 })
  const ids = new Map(CATALOGUE_FIXTURE.map((p) => [(p as unknown as { id: number }).id, (p as unknown as { slug: string }).slug]))
  const m = monterFixtures({ me })
  const { rncp } = await (await m.get('/api/projets')).json()
  expect(rncp.etudiant.valides[ids.get((echec.project as { id: number }).id)!]).toBeUndefined()
  expect(rncp.etudiant.valides[ids.get((zero.project as { id: number }).id)!]).toBeUndefined()
  expect(Object.values(rncp.etudiant.valides).every((n) => (n as number) > 0)).toBe(true)
})

test('/api/projets : evenements en panne -> evenementsPedago = -1, l ecran reste 200', async () => {
  const m = monterFixtures()
  m.panne((c) => /\/events$/.test(c) && c.startsWith('/v2/users/'))
  const r = await m.get('/api/projets')
  expect(r.status).toBe(200)
  expect((await r.json()).rncp.etudiant.evenementsPedago).toBe(-1)
})

test('/api/projets : les evenements du visiteur sont lus une seule fois, partages avec /api/accueil', async () => {
  const m = monterFixtures()
  await m.get('/api/accueil')
  await m.get('/api/projets')
  expect(m.requetes.filter((c) => /^\/v2\/users\/\d+\/events$/.test(c))).toHaveLength(1)
})

test('cache des evenements du visiteur : Accueil puis Projets -> 200 et evenementsPedago juste', async () => {
  const m = monterFixtures()
  await m.get('/api/accueil')
  const r = await m.get('/api/projets')
  expect(r.status).toBe(200)
  expect((await r.json()).rncp.etudiant.evenementsPedago).toBe(23)
})

test('/api/projets : un projet apprentissage-* valide arrive dans rncp.etudiant.valides', async () => {
  const tout = JSON.parse(readFileSync(new URL('../fixtures/api42/cursus-projets.json', import.meta.url), 'utf8')) as { id: number; slug: string }[]
  const app = tout.find((p) => p.slug === 'apprentissage-1-an-contract-upload')!
  const me = structuredClone(ME_BRUT) as unknown as { projects_users: Record<string, unknown>[] }
  me.projects_users.push({ id: 999001, project: { id: app.id }, status: 'finished', final_mark: 100, 'validated?': true, cursus_ids: [21], marked_at: '2026-10-01T10:00:00.000Z' })
  const m = monterFixtures({ me, catalogue: [...CATALOGUE_FIXTURE.slice(0, 48), app] /* < 50 : une page */ })
  const r = await m.get('/api/projets')
  expect(r.status).toBe(200)
  const { rncp } = await r.json()
  expect(rncp.etudiant.valides['apprentissage-1-an-contract-upload']).toBe(100)
})

test('/api/accueil : le projet en cours le plus recent est minishell, ses concepts sont servis (docs non null)', async () => {
  const brut = ME_BRUT as unknown as { projects_users: Record<string, unknown>[] }
  const minishell = { id: 9999991, occurrence: 0, final_mark: null, status: 'in_progress', 'validated?': null, current_team_id: null, project: { id: 1331, name: 'minishell', slug: '42cursus-minishell', parent_id: null }, cursus_ids: [21], marked_at: null, marked: false, retriable_at: null, created_at: '2099-01-01T00:00:00.000Z', updated_at: '2099-01-01T00:00:00.000Z' }
  const m = monterFixtures({ me: { ...ME_BRUT, projects_users: [...brut.projects_users, minishell] } as typeof ME_BRUT })
  const corps = await (await m.get('/api/accueil')).json()
  expect(corps.enCours[0].slug).toBe('42cursus-minishell')
  expect(corps.enCours[0].docs?.projet).toBe('minishell')
})

// Audit run-2 : un id de projet arbitraire ne doit pas consommer le quota 42 partage.
test('/api/cluster/pairs : projet hors des projets en cours du visiteur -> 400, aucune requete projects_users', async () => {
  const m = monterFixtures()
  for (const projet of ['1331', '999999']) {
    const r = await m.get(`/api/cluster/pairs?projet=${projet}`)
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ erreur: 'projet_invalide' })
  }
  expect(m.requetes.filter((c) => c.endsWith('/projects_users'))).toEqual([])
})

// Audit run-2 : un echec de lecture a froid arme aussi la pause, sinon chaque visiteur relance la lecture.
test('echec du catalogue a froid : pause posee, la requete suivante ne relit pas le catalogue', async () => {
  const m = monterFixtures()
  m.panne((c) => c === CATALOGUE)
  await rechaufferCatalogue(m.deps)
  m.avancer(301) // pause du rechauffage expiree
  expect((await m.get('/api/projets')).status).toBe(503)
  const apres = m.requetes.filter((c) => c === CATALOGUE).length
  expect((await m.get('/api/projets')).status).toBe(503)
  expect(m.requetes.filter((c) => c === CATALOGUE).length).toBe(apres)
})
