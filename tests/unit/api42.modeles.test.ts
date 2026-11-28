import { expect, test } from 'vitest'
import { cursusDe, evenementsPedago, parserMe, parserScaleTeam, versDate } from '../../src/server/api42/modeles.js'

const jour = (s: string) => new Date(`${s}T00:00:00Z`)

test('versDate : Z explicite', () => {
  expect(versDate('2024-08-01T01:30:00Z')).toEqual(jour('2024-08-01'))
  expect(versDate('2024-08-01T07:00:00.000Z')).toEqual(jour('2024-08-01'))
})

test('versDate : un decalage non UTC est normalise avant de prendre le jour', () => {
  expect(versDate('2024-08-01T01:30:00+02:00')).toEqual(jour('2024-07-31'))
  expect(versDate('2024-07-31T23:30:00-02:00')).toEqual(jour('2024-08-01'))
})

test('versDate : une date naive est laissee telle quelle', () => {
  expect(versDate('2024-08-01T01:30:00')).toEqual(jour('2024-08-01'))
  expect(versDate('2024-08-01')).toEqual(jour('2024-08-01'))
})

test.each([null, undefined, '', 'pas une date', '2024-02-30', '2024-13-01', 'T', 20240801, 1.5, {}, []])(
  'versDate(%j) -> null sans lever',
  (v) => {
    expect(versDate(v)).toBeNull()
  },
)

const CU = { cursus_id: 21, level: 7.5, begin_at: '2023-10-02T07:00:00.000Z', blackholed_at: null }

test('Me : parse, champs inconnus ignores, image_url depuis image.versions.small', () => {
  const me = parserMe({ id: 1, login: 'jdoe', email: 'x@y', image: { versions: { small: 'https://s' } }, cursus_users: [CU] })
  expect(me).toEqual({
    id: 1,
    login: 'jdoe',
    image_url: 'https://s',
    cursus_users: [{ cursus_id: 21, level: 7.5, begin_at: jour('2023-10-02'), blackholed_at: null, grade: null }],
    projects_users: [],
    campusPrincipalId: null,
  })
})

test.each([undefined, null, 'x', { versions: null }, { versions: { small: '' } }, { versions: { small: 3 } }])(
  'Me : image %j -> image_url null',
  (image) => {
    expect(parserMe({ id: 1, login: 'a', image })?.image_url).toBeNull()
  },
)

test('Me : cursus_users absent -> [], level absent -> 0, dates absentes ou malformees -> null', () => {
  expect(parserMe({ id: 1, login: 'a' })?.cursus_users).toEqual([])
  expect(parserMe({ id: 1, login: 'a', cursus_users: [{ cursus_id: 9, begin_at: 'n/a' }] })?.cursus_users).toEqual([
    { cursus_id: 9, level: 0, begin_at: null, blackholed_at: null, grade: null },
  ])
})

test.each([[[1, 2]], ['texte'], [null], [42], [{ login: 'sans-id' }], [{ id: 1 }]])('Me : %j -> null', (p) => {
  expect(parserMe(p)).toBeNull()
})

test('cursusDe : par identifiant, pas par indice ; absent -> null', () => {
  const me = parserMe({ id: 1, login: 'a', cursus_users: [{ cursus_id: 9 }, CU] })!
  expect(cursusDe(me, 21)?.level).toBe(7.5)
  expect(cursusDe(me, 3)).toBeNull()
})

test('cursusDe : doublons -> begin_at le plus recent', () => {
  const me = parserMe({
    id: 1,
    login: 'a',
    cursus_users: [
      { cursus_id: 21, level: 2, begin_at: '2021-10-04T07:00:00Z' },
      { cursus_id: 21, level: 1, begin_at: '2024-10-01T07:00:00Z' },
      { cursus_id: 21, level: 3, begin_at: null },
    ],
  })!
  expect(cursusDe(me, 21)?.level).toBe(1)
})

test('cursusDe : doublons sans aucun begin_at -> le premier', () => {
  const me = parserMe({ id: 1, login: 'a', cursus_users: [{ cursus_id: 21, level: 4 }, { cursus_id: 21, level: 5 }] })!
  expect(cursusDe(me, 21)?.level).toBe(4)
})

// --- Projets, projects_users (tache 2) : schemas definis sur tests/fixtures/api42 ---
import { readFileSync } from 'node:fs'
import { parserProjet, projetsDe } from '../../src/server/api42/modeles.js'

const fixtureJson = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/api42/${n}.json`, import.meta.url), 'utf8'))

test('Me : la fixture me.json donne ses 84 projects_users, tous avec projetId et cursusIds', () => {
  const brut = fixtureJson('me')
  const me = parserMe(brut)!
  expect(projetsDe(me)).toHaveLength(brut.projects_users.length)
  expect(me.projects_users[0]).toEqual({
    projetId: 2745,
    statut: 'in_progress',
    noteFinale: null,
    valide: null,
    retriableA: null,
    marqueA: null,
    creeA: new Date('2026-09-09T16:47:03.773Z'),
    cursusIds: [21],
  })
})

test('Me : un projects_users sans project est ignore, pas fatal ; dates de marquage en instants', () => {
  const me = parserMe({
    id: 1,
    login: 'a',
    projects_users: [
      { status: 'finished', final_mark: 100 },
      { project: { id: 5 }, status: 'finished', final_mark: 100, 'validated?': true, marked_at: '2026-01-02T10:30:00.000Z', retriable_at: '2026-01-05T10:30:00.000Z' },
    ],
  })!
  expect(me.projects_users).toEqual([
    {
      projetId: 5,
      statut: 'finished',
      noteFinale: 100,
      valide: true,
      retriableA: new Date('2026-01-05T10:30:00.000Z'),
      marqueA: new Date('2026-01-02T10:30:00.000Z'),
      creeA: null,
      cursusIds: [],
    },
  ])
})

test('Projet : la fixture cursus-projets passe le schema en entier', () => {
  const brut = fixtureJson('cursus-projets') as unknown[]
  const projets = brut.map((b) => parserProjet(b, 1))
  expect(projets.every((p) => p !== null)).toBe(true)
  expect(projets.some((p) => p!.parentId !== null)).toBe(true)
  expect(projets.some((p) => p!.enfantsIds.length > 0)).toBe(true)
})

test('Projet : champs, parent et enfants par id, difficulte null conservee', () => {
  const p = parserProjet({ id: 1, name: 'N', slug: 's', difficulty: null, parent: { id: 9 }, children: [{ id: 3 }, { id: 4 }], exam: true, attachments: [] }, null)
  expect(p).toEqual({ id: 1, nom: 'N', slug: 's', difficulte: null, parentId: 9, enfantsIds: [3, 4], examen: true, solo: null, jours: null, equipeMax: null, sujet: null })
})

test('Projet : solo vient de la session du campus, sinon de la premiere session non nulle, sinon null', () => {
  const base = { id: 1, name: 'N', slug: 's', difficulty: 0, parent: null, children: [], exam: false }
  const sessions = [{ campus_id: null, solo: null }, { campus_id: 9, solo: false }, { campus_id: 1, solo: true }]
  expect(parserProjet({ ...base, project_sessions: sessions }, 1)!.solo).toBe(true)
  expect(parserProjet({ ...base, project_sessions: sessions }, 9)!.solo).toBe(false)
  expect(parserProjet({ ...base, project_sessions: sessions }, 77)!.solo).toBe(false)
  expect(parserProjet({ ...base, project_sessions: sessions }, null)!.solo).toBe(false)
  expect(parserProjet({ ...base, project_sessions: [{ campus_id: 1, solo: null }] }, 1)!.solo).toBeNull()
  expect(parserProjet(base, 1)!.solo).toBeNull()
})

test('Projet : sans id -> null', () => {
  expect(parserProjet({ name: 'x' }, null)).toBeNull()
})

test('Me : campus principal depuis campus_users[is_primary], null sinon', () => {
  const cu = (campus_id: number, is_primary: boolean) => ({ campus_id, is_primary })
  expect(parserMe({ id: 1, login: 'a', campus_users: [cu(9, false), cu(1, true)] })!.campusPrincipalId).toBe(1)
  expect(parserMe({ id: 1, login: 'a', campus_users: [cu(9, false), 'x'] })!.campusPrincipalId).toBeNull()
  expect(parserMe({ id: 1, login: 'a' })!.campusPrincipalId).toBeNull()
})

test('scale_teams : correcteur masque ("invisible") -> entree gardee, correcteurLogin null', () => {
  const brut = { id: 1, begin_at: '2026-10-23T10:00:00.000Z', corrector: 'invisible', correcteds: ['invisible', { login: 'abc' }, null], team: null }
  expect(parserScaleTeam(brut, 'moi')).toMatchObject({ id: 1, correcteurLogin: null, corrigesLogins: ['abc'], jeCorrige: false })
  expect(parserScaleTeam({ ...brut, corrector: { login: 'moi' } }, 'moi')).toMatchObject({ correcteurLogin: 'moi', jeCorrige: true })
})

const session = (extra: Record<string, unknown>) => ({ campus_id: 1, solo: true, ...extra })
const projetAvec = (project_sessions: unknown[], campus: number | null = 1) =>
  parserProjet({ id: 1, name: 'N', slug: 's', difficulty: 0, parent: null, children: [], exam: false, project_sessions }, campus)!

test.each([
  ['14 days', 14],
  ['1 day', 1],
  ['3 weeks', 15],
  ['0 days', null],
  ['70 hours', 10],
  ['98 hours', 14],
  ['49 hours', 7],
  ['3 hours', 1],
  ['0 hours', null],
  ['2 years', null],
  ['', null],
])('Projet : estimate_time %j -> %j jours', (estimate_time, jours) => {
  expect(projetAvec([session({ estimate_time })]).jours).toBe(jours)
})

test('Projet : sujet = premiere phrase de la description (200 caracteres max), null si vide', () => {
  const sujet = (description: unknown) => projetAvec([session({ description })]).sujet
  expect(sujet(' First sentence here. Second one. Third.')).toBe('First sentence here.')
  expect(sujet('Use v1.2 of the tool.\nNext line.')).toBe('Use v1.2 of the tool.')
  expect(sujet('No final dot')).toBe('No final dot')
  expect(sujet('a'.repeat(300))).toHaveLength(200)
  expect(sujet('   ')).toBeNull()
  expect(sujet(null)).toBeNull()
})

test('Projet : session du campus, a defaut la plus recente sans campus ; equipeMax = max_people', () => {
  const sessions = [
    session({ campus_id: null, created_at: '2019-01-01T00:00:00.000Z', estimate_time: '1 day', max_people: 2 }),
    session({ campus_id: null, created_at: '2021-01-01T00:00:00.000Z', estimate_time: '2 days', max_people: 3 }),
    session({ campus_id: 1, created_at: '2020-01-01T00:00:00.000Z', estimate_time: '7 days', max_people: 4 }),
    session({ campus_id: 9, created_at: '2022-01-01T00:00:00.000Z', estimate_time: '9 days', max_people: 5 }),
  ]
  expect(projetAvec(sessions, 1)).toMatchObject({ jours: 7, equipeMax: 4 })
  expect(projetAvec(sessions, 77)).toMatchObject({ jours: 2, equipeMax: 3 })
  expect(projetAvec(sessions, null)).toMatchObject({ jours: 2, equipeMax: 3 })
  expect(projetAvec([], 1)).toMatchObject({ jours: null, equipeMax: null, sujet: null })
})

test('Projet : libft de la fixture, 70 hours -> 10 jours de 7 h, sujet en une phrase', () => {
  const brut = (fixtureJson('cursus-projets') as { slug: string }[]).find((p) => p.slug === '42cursus-libft')
  const p = parserProjet(brut, 1)!
  expect(p.jours).toBe(10)
  expect(p.sujet).toMatch(/^This project is your very first project as a learner at 42\.$/)
})

test('Me : un grade qui n’est pas une chaîne ne casse pas le parsing', () => {
  const me = parserMe({ id: 1, login: 'a', cursus_users: [{ cursus_id: 21, grade: 3 }] })
  expect(me).not.toBeNull()
  expect(me!.cursus_users[0]!.grade).toBeNull()
})

test('Me : grade lu sur le cursus 21 de me.json', () => {
  const me = parserMe(fixtureJson('me'))!
  expect(cursusDe(me, 21)!.grade).toBe('Transcender')
  expect(parserMe({ id: 1, login: 'a', cursus_users: [{ cursus_id: 21 }] })!.cursus_users[0]!.grade).toBeNull()
})

test('evenementsPedago : passes seulement, hors extern et association', () => {
  const now = new Date('2026-06-01T00:00:00.000Z')
  const ev = (kind: string, debut: string) => ({ id: 1, kind, debut: new Date(debut) })
  const liste = [
    ev('event', '2026-01-01T10:00:00.000Z'),
    ev('pedago', '2026-02-01T10:00:00.000Z'),
    ev('extern', '2026-02-01T10:00:00.000Z'),
    ev('association', '2026-02-01T10:00:00.000Z'),
    ev('conference', '2026-10-01T10:00:00.000Z'),
  ]
  expect(evenementsPedago(liste, now)).toBe(2)
  expect(evenementsPedago([], now)).toBe(0)
})
