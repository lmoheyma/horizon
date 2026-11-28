import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Me, Projets as Donnees } from '../../src/partage/ecrans'
import { joursPourOption } from '../../src/partage/rncp/chemin'
import { OPTIONS, PISCINES, SUITE } from '../../src/partage/rncp/regles'
import { semaines } from '../../src/web/projets/Chemin'
import { Projets } from '../../src/web/ecrans/Projets'
import { SessionProvider } from '../../src/web/session'
import fixture from './fixtures/projets.json'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const donnees = fixture as Donnees
const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }
// GET /api/projets sert `d`.
const monter = (d: Donnees = donnees, url = '/projets') => {
  const fetchMock = vi.fn((_chemin: string, _init?: RequestInit) => Promise.resolve(Response.json(d)))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={[url]}>
        <Projets />
      </MemoryRouter>
    </SessionProvider>,
  )
  return fetchMock
}
// monter() rend le faux fetch ; ici on veut le conteneur rendu.
const render_ = (f: () => unknown) => (f(), { container: document.body })

test('groupes : retry inscriptible, « Ensuite » avec cadenas, aucune case, aucun attribut style', async () => {
  monter()
  expect(await screen.findByText('Échoué à 12 · retry ouvert')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'En cours' }).className).toContain('uppercase')
  expect(screen.getByRole('heading', { name: 'Inscriptible maintenant · 3' }).className).toContain('uppercase')
  expect(screen.getByText('Après Minishell')).toBeTruthy()
  expect(screen.getAllByText(/^débloque/).map((e) => e.textContent)).toEqual(['débloque\u00A0: minirt', 'débloque\u00A0: minirt, webserv'])
  expect(screen.getAllByText("repousse l'horizon").length).toBe(2)
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  expect(screen.getByLabelText('Verrouillé')).toBeTruthy()
  expect(document.querySelectorAll('[style]').length).toBe(0)
})

test('rien à inscrire : on dit pourquoi et ce qui ouvrira la suite, aucun style', async () => {
  const { container } = render_(() => monter({ ...donnees, inscriptibles: [], enCours: [{ ...donnees.enCours[0]!, debloque: ['cub3D', 'miniRT', 'CPP Module 00'] }] }))
  expect(await screen.findByText('Rien à inscrire pour le moment.')).toBeTruthy()
  expect(screen.getByText('Tout ce qui est ouvert est déjà en cours. Valider Minishell ouvrira cub3D, miniRT et CPP Module 00.')).toBeTruthy()
  expect(container.querySelector('[style]')).toBeNull()
})

test('rien à inscrire et rien à débloquer : seulement « Tout ce qui est ouvert est déjà en cours. »', async () => {
  monter({ ...donnees, inscriptibles: [], enCours: [{ ...donnees.enCours[0]!, debloque: [] }] })
  expect(await screen.findByText('Tout ce qui est ouvert est déjà en cours.')).toBeTruthy()
})

test('périmé : le bandeau s’affiche', async () => {
  monter({ ...donnees, perime: { age: 600 } })
  expect((await screen.findByText(/^L'intra est saturé\. Ce que tu vois date/)).textContent).toBe("L'intra est saturé. Ce que tu vois date d'il y a 10\u00A0min.")
})

// Huit inscriptibles : cinq visibles, trois repliés (de 3 000 à 0 XP).
const longue: Donnees = {
  ...donnees,
  inscriptibles: [50_000, 40_000, 30_000, 20_000, 10_000, 3000, 1000, 0].map((xp, i) => ({
    ...donnees.inscriptibles[0]!,
    projetId: 101 + i,
    nom: i === 0 ? 'FR - Alternance - RNCP7 - 2 ans, un nom très long qui déborde' : `Projet ${i + 1}`,
    xp,
    equipe: i % 2 ? 'equipe' : 'seul',
  })),
}

test('file longue : en-tête compté, cinq lignes puis « Voir les 3 autres » ; se déplie et se replie sur place, aucun style', async () => {
  const { container } = render_(() => monter(longue))
  expect(await screen.findByRole('heading', { name: 'Inscriptible maintenant · 8' })).toBeTruthy()
  expect(screen.queryByText('Projet 6')).toBeNull()
  const voir = screen.getByRole('button', { name: /^Voir les 3 autres/ })
  const xp = new Intl.NumberFormat('fr-FR')
  // La fourchette ignore les projets a 0 XP.
  expect(voir.lastElementChild!.textContent).toBe(`de ${xp.format(3000)} à ${xp.format(1000)}\u00A0XP`)
  expect(voir.getAttribute('aria-expanded')).toBe('false')
  expect(container.querySelector('[style]')).toBeNull()
  fireEvent.click(voir)
  expect(screen.getByText('Projet 8')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Replier' }).getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'Replier' }))
  expect(screen.queryByText('Projet 8')).toBeNull()
})

test('file longue sans XP dans la partie repliée : pas de fourchette', async () => {
  monter({ ...longue, inscriptibles: longue.inscriptibles.map((l, i) => (i >= 5 ? { ...l, xp: 0 } : l)) })
  const voir = await screen.findByRole('button', { name: /^Voir les 3 autres/ })
  expect(voir.lastElementChild!.textContent).toBe('')
})

test('ligne : nom et détail sur une ligne, colonnes fixes « seul/équipe » (64 px) et XP (80 px, à droite)', async () => {
  monter(longue)
  const nom = await screen.findByText(/^FR - Alternance/)
  expect(nom.className).toContain('truncate')
  expect(nom.parentElement!.className).toContain('min-w-0')
  expect(nom.nextElementSibling!.className).toContain('truncate')
  const ligne = nom.parentElement!.parentElement!
  const [equipe, xp] = [...ligne.children].slice(-2)
  expect(equipe!.textContent).toBe('seul')
  expect(equipe!.className).toContain('w-16')
  expect(xp!.className).toContain('w-20')
  expect(xp!.className).toContain('text-right')
})

test('lecture en cours : groupes réels et lignes grises, « Lecture de l’intra… », aucun chiffre', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  const { container } = render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter>
        <Projets />
      </MemoryRouter>
    </SessionProvider>,
  )
  const statut = screen.getByRole('status')
  expect(statut.textContent).toBe("Lecture de l'intra…")
  expect(statut.className).not.toContain('sr-only')
  expect(screen.getByRole('heading', { name: 'En cours' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Inscriptible maintenant' })).toBeTruthy()
  expect(container.querySelectorAll('.bg-night').length).toBeGreaterThan(3)
  expect(container.textContent).not.toMatch(/\d/)
  expect(container.querySelector('[style]')).toBeNull()
})

test('lien Comprendre : seules les lignes des projets documentés (42cursus-minishell, netpractice, philosophers, cub3d, webserv) pointent vers /comprendre/<projet>', async () => {
  monter()
  await screen.findByText('Minishell')
  // La navigation a son propre lien « Comprendre » vers /comprendre : on ne regarde que les liens vers /comprendre/<slug>.
  const docs = [...document.querySelectorAll<HTMLAnchorElement>('a[href^="/comprendre/"]')]
  expect(docs.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
    ['Comprendre', '/comprendre/minishell'],
    ['Comprendre', '/comprendre/netpractice'],
    ['Comprendre', '/comprendre/philosophers'],
    ['Comprendre', '/comprendre/cub3d'],
    ['Comprendre', '/comprendre/webserv'],
  ])
  expect(docs[0]!.closest('.min-w-0')!.textContent).toContain('Minishell')
  expect(docs[4]!.closest('.min-w-0')!.textContent).toContain('Webserv')
  expect(document.querySelector('[style]')).toBeNull()
})

// --- Objectif RNCP, conditions communes et blocs ---
const cleObjectif = 'horizon:objectif:lmoheyma'

test('sans objectif : quatre options ; « Viser ce titre » enregistre et affiche l’en-tête', async () => {
  localStorage.clear()
  const { container } = render_(() => monter())
  fireEvent.click((await screen.findAllByRole('button', { name: 'Viser ce titre' }))[0]!)
  expect(localStorage.getItem(cleObjectif)).toBe('rncp6-web')
  expect(screen.getByRole('heading', { level: 1, name: 'RNCP 6 · Web et mobile' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: /^Conditions communes 0 sur 6 remplies$/ })).toBeTruthy()
  expect(screen.getAllByText('(non remplie)').length).toBeGreaterThan(0)
  expect(container.querySelector('[style]')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: "Changer d’objectif" }))
  expect(screen.getAllByRole('button', { name: 'Viser ce titre' })).toHaveLength(4)
  expect(screen.getAllByText('RNCP 7 · master')).toHaveLength(2)
})

test('objectif choisi : condition à vérifier, bloc complet et bloc à compléter, aucun style', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const { container } = render_(() => monter())
  expect((await screen.findAllByText('à vérifier sur gcc.42.fr')).length).toBeGreaterThan(0)
  expect(screen.getByRole('heading', { name: 'Les 2 blocs de l’option' })).toBeTruthy()
  expect(screen.getByText('Bloc complet.')).toBeTruthy()
  expect(container.querySelectorAll('svg[role="img"][aria-label^="XP"]').length).toBe(0)
  expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBeGreaterThanOrEqual(4)
  expect(screen.getByText('avec ton plan')).toBeTruthy()
  expect(screen.getByText(/^Il manque 2 projets et 10\s000\sXP\.$/)).toBeTruthy()
  expect(container.querySelector('[style]')).toBeNull()
})

test('blocs : projets déjà validés nommés sous la phrase, jauges lisibles avec la part validée et la part du plan', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  localStorage.setItem(clePlan, JSON.stringify({ '42cursus-ft_hangouts': 100 }))
  monter()
  const web = (await screen.findByRole('heading', { name: 'Web' })).closest('div')!
  expect(within(web).getByText('Camagru, Matcha')).toBeTruthy()
  expect(within(web).getByText(/^18\s000 validés, 18\s000 avec ton plan \/ 15\s000 XP$/)).toBeTruthy()
  expect(within(web).getByText(/^2 validés, 2 avec ton plan \/ 2 projets$/)).toBeTruthy()
  const mobile = screen.getByRole('heading', { name: 'Mobile' }).closest('div')!
  expect(within(mobile).queryByText(/Camagru/)).toBeNull()
  expect(within(mobile).getByText(/^0 validés, 4\s000 avec ton plan \/ 10\s000 XP$/)).toBeTruthy()
})

test('un titre sauvegardé illisible ou inconnu retombe sur le choix', async () => {
  localStorage.setItem(cleObjectif, 'nimporte-quoi')
  monter()
  expect((await screen.findAllByRole('button', { name: 'Viser ce titre' })).length).toBe(4)
})

// Phrase d'ecart de la premiere carte (RNCP 6 · Web et mobile : level 17, blocs web et mobile).
const avecEtudiant = (e: Partial<Donnees['rncp']['etudiant']>, valides: Record<string, number> = donnees.rncp.etudiant.valides): Donnees => ({
  ...donnees,
  rncp: {
    ...donnees.rncp,
    catalogue: [...donnees.rncp.catalogue.filter((p) => p.slug !== '42cursus-ft_hangouts'), ...['42cursus-ft_hangouts', '42cursus-swifty-companion'].map((slug) => ({ ...donnees.rncp.catalogue[0]!, slug, xp: 6000 }))],
    etudiant: { ...donnees.rncp.etudiant, ...e, valides },
  },
})
const tousBlocs = { ...donnees.rncp.etudiant.valides, '42cursus-ft_hangouts': 100, '42cursus-swifty-companion': 100 }

test.each([
  ['écart de level seul', avecEtudiant({}, tousBlocs), 'Il te manque 9.58 de level.'],
  ['level atteint, un bloc manque', avecEtudiant({ level: 17.5 }), 'Level atteint, il te manque encore 1 bloc sur 2.'],
  ['level et blocs atteints, condition à vérifier', avecEtudiant({ level: 17.5 }, tousBlocs), 'Level et blocs atteints, certaines conditions restent à vérifier sur gcc.42.fr.'],
  ['level et blocs atteints, rien à vérifier', avecEtudiant({ level: 17.5, grade: 'Member' }, tousBlocs), 'Level et blocs atteints, vérifie les autres conditions.'],
])('phrase d’écart : %s', async (_nom, d, phrase) => {
  monter(d)
  expect((await screen.findAllByText(phrase)).length).toBeGreaterThan(0)
})

// --- Chemin le plus court et autres options ---
const projet = (slug: string, nom: string, xp: number, jours: number | null, extra: Partial<Donnees['rncp']['catalogue'][number]> = {}) => ({
  slug, nom, xp, jours, seul: true, equipeMax: null, sujet: null, ...extra,
})
const catalogueMobile = [
  ...donnees.rncp.catalogue,
  projet('42cursus-swifty-companion', 'Swifty Companion', 6000, 10, { seul: false, equipeMax: 3, sujet: 'Build a mobile app around the 42 API.' }),
  projet('42cursus-swifty-proteins', 'Swifty Proteins', 6000, 7),
  projet('42cursus-minirt', 'miniRT', 4000, 7), // validé : ouvre RT, la Suite
  projet('42cursus-rt', 'RT', 5000, 14, { sujet: 'A ray tracer.' }),
]
const valideMiniRT = { ...donnees.rncp.etudiant.valides, '42cursus-minirt': 100 }
const avecCatalogue = (catalogue: Donnees['rncp']['catalogue'], etudiant: Partial<Donnees['rncp']['etudiant']> = {}): Donnees => ({
  ...donnees,
  rncp: { ...donnees.rncp, catalogue, etudiant: { ...donnees.rncp.etudiant, ...etudiant } },
})
const clePlan = 'horizon:plan:lmoheyma'

test('chemin : lignes ordonnées, durée en j, total en semaines, sujet, équipe, blocs, XP, aucun style', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const { container } = render_(() => monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT })))
  expect(await screen.findByRole('heading', { name: 'Le chemin le plus court' })).toBeTruthy()
  expect(screen.getByText((_, n) => n!.tagName === 'P' && n!.textContent === '3 projets · environ 6 semaines d’après les durées de l’intra')).toBeTruthy()
  expect(screen.getByText((_, n) => n!.textContent === 'Durées de l’intra, en jours de travail de 7 h.')).toBeTruthy()
  const lignes = screen.getAllByRole('listitem').filter((l) => l.closest('ol'))
  const ligne = (nom: string) => lignes.find((l) => l.textContent!.includes(nom))!
  expect(lignes).toHaveLength(3)
  expect(ligne('Swifty Proteins').textContent).toContain('7 j')
  expect(ligne('Swifty Proteins').textContent).toContain('Seul')
  expect(ligne('Swifty Proteins').textContent).toContain('Mobile')
  expect(ligne('Swifty Companion').textContent).toContain('10 j')
  expect(ligne('Swifty Companion').textContent).toContain('Équipe jusqu’à 3')
  expect(ligne('Swifty Companion').textContent).toContain('Build a mobile app around the 42 API.')
  expect(ligne('Swifty Companion').textContent).toMatch(/6\s000/)
  expect(ligne('RT').textContent).toContain('Suite')
  expect(ligne('RT').textContent).toContain('A ray tracer.')
  expect(container.querySelector('[style]')).toBeNull()
})

test('chemin : un projet en cours affiche « en cours » au lieu de sa durée', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT, enCours: ['42cursus-swifty-proteins'] }))
  const ligne = (await screen.findAllByText('Swifty Proteins')).map((n) => n.closest('li')!).find((l) => l.closest('ol'))!
  expect(ligne.textContent).toContain('en cours')
  expect(ligne.textContent).not.toContain('7 j')
})

// Un catalogue où tous les projets de toutes les options existent ; les piscines durent 1 jour, les autres 10 + rang.
// Les sous-projets d'une piscine portent son XP : sans eux elle ne rapporte rien.
const toutLeCatalogue = [
  ...[...new Set([...OPTIONS.flatMap((o) => o.blocs.flatMap((b) => b.projets)), ...SUITE])].map((slug, i) =>
    projet(slug, slug.startsWith('piscine-') ? `Piscine ${slug.slice(8)}` : slug, slug in PISCINES ? 0 : 20000, slug.startsWith('piscine-') ? 1 : 10 + (i % 7)),
  ),
  ...Object.values(PISCINES).flatMap((p) => p.sousProjets.map((s) => projet(s, s, 10000, null))),
]

test('chemin : une piscine tient en une ligne au nom du catalogue', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-app')
  monter(avecCatalogue(toutLeCatalogue, { valides: {} }))
  await screen.findByRole('heading', { name: 'Le chemin le plus court' })
  const lignes = screen.getAllByRole('listitem').filter((l) => l.closest('ol'))
  expect(lignes.filter((l) => /Piscine /.test(l.textContent!)).length).toBeGreaterThanOrEqual(1)
  const piscine = lignes.find((l) => /Piscine /.test(l.textContent!))!
  expect(piscine.textContent).toContain('1\u00a0j')
  // La piscine est à 0 XP au catalogue : sa ligne affiche la somme de ses sous-projets.
  expect(piscine.textContent).toMatch(/(90|60)\s000\sXP$/)
})

test('chemin impossible : message sur le bloc', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  monter()
  expect(await screen.findByText('Impossible de compléter le bloc Mobile avec les projets proposés sur ton campus.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Mettre dans mon plan' })).toBeNull()
})

test('« Mettre dans mon plan » écrit le plan à 100 et fait monter la jauge ember', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  localStorage.setItem(clePlan, JSON.stringify({ 'autre-projet': 80 }))
  monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT }))
  expect(screen.queryByText('Bloc complet.')).toBeNull()
  expect(await screen.findByText(/^Il manque 2 projets et 10\s000\sXP\.$/)).toBeTruthy()
  fireEvent.click(screen.getAllByRole('button', { name: 'Mettre dans mon plan' })[0]!)
  expect(JSON.parse(localStorage.getItem(clePlan)!)).toEqual({
    'autre-projet': 80, '42cursus-swifty-proteins': 100, '42cursus-swifty-companion': 100, '42cursus-rt': 100,
  })
  expect(screen.getAllByText('Bloc complet.')).toHaveLength(2)
  expect(screen.getByText('Chemin ajouté à ton plan.').getAttribute('aria-live')).toBe('polite')
})

test('« Mettre dans mon plan » garde la note déjà choisie d’un projet du chemin', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  localStorage.setItem(clePlan, JSON.stringify({ '42cursus-swifty-proteins': 125 }))
  monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT }))
  fireEvent.click((await screen.findAllByRole('button', { name: 'Mettre dans mon plan' }))[0]!)
  expect(JSON.parse(localStorage.getItem(clePlan)!)).toMatchObject({ '42cursus-swifty-proteins': 125, '42cursus-swifty-companion': 100, '42cursus-rt': 100 })
})

test.each([
  [2, 'moins d’une semaine'],
  [5, 'environ 1 semaine'],
  [7, 'environ 1 semaine'],
  [85, 'environ 17 semaines'],
])('semaines(%i) : %s', (jours, texte) => expect(semaines(jours)).toBe(texte))

test('chemin vide : blocs déjà remplis, message et pas de bouton', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const valides = { ...valideMiniRT, '42cursus-swifty-proteins': 100, '42cursus-swifty-companion': 100, '42cursus-rt': 100 }
  monter(avecCatalogue(catalogueMobile, { valides }))
  expect(await screen.findByText((_, el) => el!.textContent === 'Rien à ajouter : tes blocs sont déjà remplis.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Mettre dans mon plan' })).toBeNull()
})

test('autres options : trois cartes, « la plus proche » sur le plus petit nombre de jours, choisir change d’objectif', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const d = avecCatalogue(toutLeCatalogue, { valides: {} })
  const { container } = render_(() => monter(d))
  await screen.findByRole('heading', { name: 'Les autres options' })
  const cartes = screen.getAllByRole('button', { name: 'Choisir cet objectif' }).map((b) => b.closest('li')!)
  expect(cartes).toHaveLength(3)
  expect(screen.getAllByText('la plus proche')).toHaveLength(1)
  const autres = OPTIONS.filter((o) => o.id !== 'rncp6-web').map((o) => ({ o, j: joursPourOption(o, d.rncp.etudiant, d.rncp.catalogue)! }))
  const proche = autres.sort((a, b) => a.j - b.j)[0]!.o
  expect(cartes.find((c) => c.textContent!.includes('la plus proche'))!.textContent).toContain(proche.nom)
  expect(container.querySelector('[style]')).toBeNull()
  fireEvent.click(screen.getAllByRole('button', { name: 'Choisir cet objectif' })[0]!)
  expect(localStorage.getItem(cleObjectif)).not.toBe('rncp6-web')
})

test('projet de l’option absent du catalogue : grisé dans la liste, jamais dans le chemin', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT }))
  await screen.findByRole('heading', { name: 'Le chemin le plus court' })
  const absents = screen.getAllByText(/pas proposé sur ton campus$/)
  expect(absents.length).toBeGreaterThan(0)
  const chemin = screen.getAllByRole('listitem').filter((l) => l.closest('ol'))
  for (const l of chemin) expect(l.textContent).not.toContain('pas proposé')
  expect(screen.getByText(/^Voir les \d+ projets de l’option$/)).toBeTruthy()
})

// --- Tronc commun qui prépare l'objectif ---
const ligne = (projetId: number, slug: string, nom: string, statut: 'en_cours' | 'inscriptible' | 'ensuite') => ({
  projetId, slug, nom, xp: 1000, equipe: 'seul' as const, statut, detail: 'detail', repousseHorizon: false, debloque: [],
})
const cat = (slug: string, nom: string, jours: number | null) => ({ slug, nom, xp: 1000, jours, seul: true, equipeMax: 1, sujet: null })
const tronc = (grade: string | null): Donnees =>
  ({
    ...donnees,
    enCours: [ligne(91, '42cursus-minishell', 'Minishell', 'en_cours')],
    inscriptibles: [ligne(92, 'inception', 'Inception', 'inscriptible'), ligne(93, 'cub3d', 'Cub3d', 'inscriptible'), ligne(94, 'webserv', 'Webserv', 'inscriptible'), ligne(95, 'ft_irc', 'ft_irc', 'inscriptible'), ligne(96, 'minirt', 'MiniRT', 'inscriptible')],
    ensuite: [],
    rncp: {
      ...donnees.rncp,
      etudiant: { ...donnees.rncp.etudiant, grade },
      catalogue: [...donnees.rncp.catalogue, cat('inception', 'Inception', 14), cat('inception-of-things', 'Inception Of Things', 20), cat('42cursus-doom-nukem', 'Doom Nukem', 30)],
    },
  }) as Donnees

test('Learner : le tronc commun passe avant les blocs, inception ouvre Inception Of Things', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  const { container } = render_(() => monter(tronc('Learner')))
  const titre = await screen.findByRole('heading', { name: 'D’abord, finir le tronc commun' })
  const blocs = screen.getByRole('heading', { name: 'Les 3 blocs de l’option' })
  expect(titre.compareDocumentPosition(blocs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(screen.getByText('Ouvre Inception Of Things : Suite et System admin.')).toBeTruthy()
  expect(screen.getByText('Ouvre Doom Nukem : Suite')).toBeTruthy()
  expect(screen.getByText('en cours')).toBeTruthy()
  expect(screen.getByText('14 j')).toBeTruthy()
  expect(screen.getAllByText('Sans effet sur cette option')).toHaveLength(2)
  // Le tronc commun remplace la file d'inscription.
  expect(screen.queryByRole('heading', { name: /^Inscriptible maintenant/ })).toBeNull()
  expect(container.querySelector('[style]')).toBeNull()
})

test('étudiant passé le tronc commun : ni section tronc commun, ni ancienne file d’inscription', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  render_(() => monter(tronc('Transcender')))
  await screen.findByRole('heading', { name: 'Les 3 blocs de l’option' })
  expect(screen.queryByRole('heading', { name: 'D’abord, finir le tronc commun' })).toBeNull()
  expect(screen.queryByRole('heading', { name: /^Inscriptible maintenant/ })).toBeNull()
})

test('titre atteint : l’en-tête le dit, le chemin disparaît, les autres options restent', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const catalogue = [
    ...catalogueMobile.map((p) => (['42cursus-camagru', '42cursus-matcha'].includes(p.slug) ? { ...p, seul: false } : p)),
    projet('work-experience-i', 'Work Experience I', 0, null),
    projet('work-experience-ii', 'Work Experience II', 0, null),
  ]
  const valides = { ...valideMiniRT, '42cursus-swifty-proteins': 100, '42cursus-swifty-companion': 100, '42cursus-rt': 100, 'work-experience-i': 100, 'work-experience-ii': 100 }
  const { container } = render_(() => monter(avecCatalogue(catalogue, { valides, level: 17.5, grade: 'Transcender', evenementsPedago: 12 })))
  expect(await screen.findByText('Titre atteint')).toBeTruthy()
  expect(screen.queryByRole('heading', { name: 'Le chemin le plus court' })).toBeNull()
  expect(screen.getByRole('heading', { name: 'Les autres options' })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: /^Inscriptible maintenant/ })).toBeNull()
  expect(container.querySelector('[style]')).toBeNull()
  // Le choix d'objectif dit aussi « Titre atteint. » pour cette option.
  fireEvent.click(screen.getByRole('button', { name: 'Changer d’objectif' }))
  expect(screen.getByText('Titre atteint.')).toBeTruthy()
})

// --- Téléphone et finitions ---
const barreMobile = () => document.querySelector('.fixed.md\\:hidden')

test('ligne des règles : date de l’intra en français, l’intra et gcc.42.fr font foi', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const { container } = render_(() => monter())
  expect(await screen.findByText('Règles de l’intra du 24 octobre 2026 · l’intra et gcc.42.fr font foi')).toBeTruthy()
  expect(container.querySelector('[style]')).toBeNull()
})

test('téléphone : conditions communes repliées en une ligne « n / 6 », dépliable', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  monter()
  const resume = (await screen.findByText(/^Conditions communes \d \/ 6$/)).closest('summary')!
  expect(resume.closest('details')!.hasAttribute('open')).toBe(false)
  expect(resume.closest('details')!.querySelectorAll('li').length).toBe(6)
})

test('téléphone : barre « Mettre dans mon plan » collée au-dessus des onglets, avec le chemin', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const { container } = render_(() => monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT })))
  await screen.findByRole('heading', { name: 'Le chemin le plus court' })
  const barre = barreMobile() as HTMLElement
  expect(barre.className).toContain('bottom-[calc(76px+env(safe-area-inset-bottom))]')
  expect(barre.textContent).toContain('Avec ce chemin')
  expect(barre.textContent).toMatch(/Il te manque|Titre validé/)
  fireEvent.click(barre.querySelector('button')!)
  expect(Object.keys(JSON.parse(localStorage.getItem(clePlan)!)).length).toBe(3)
  expect(container.querySelector('[style]')).toBeNull()
})

test('téléphone : pas de barre quand le chemin est vide, impossible, ou le simulateur ouvert', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  const valides = { ...valideMiniRT, '42cursus-swifty-proteins': 100, '42cursus-swifty-companion': 100, '42cursus-rt': 100 }
  monter(avecCatalogue(catalogueMobile, { valides }))
  await screen.findByRole('heading', { name: 'Le chemin le plus court' })
  expect(barreMobile()).toBeNull()
  cleanup()
  monter() // chemin impossible
  await screen.findByText(/^Impossible de compléter/)
  expect(barreMobile()).toBeNull()
  cleanup()
  monter(avecCatalogue(catalogueMobile, { valides: valideMiniRT }))
  await screen.findByRole('heading', { name: 'Le chemin le plus court' })
  expect(barreMobile()).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le simulateur' }))
  expect(barreMobile()).toBeNull()
})

test('chemin : durée inconnue « — », total à 14 jours par projet inconnu et la mention', async () => {
  localStorage.setItem(cleObjectif, 'rncp6-web')
  monter(avecCatalogue(catalogueMobile.map((p) => (p.slug === '42cursus-swifty-proteins' ? { ...p, jours: null } : p)), { valides: valideMiniRT }))
  await screen.findByRole('heading', { name: 'Le chemin le plus court' })
  const ligne = screen.getAllByRole('listitem').filter((l) => l.closest('ol')).find((l) => l.textContent!.includes('ft_hangouts'))!
  expect(ligne.textContent).toContain('—')
  expect(ligne.textContent).not.toContain('14\u00A0j')
  expect(screen.getByText(/dont 1 projet sans durée connue/)).toBeTruthy()
})
