import { act, cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Accueil as Donnees, Me } from '../../src/partage/ecrans'
import { Accueil } from '../../src/web/ecrans/Accueil'
import { SessionProvider } from '../../src/web/session'
import fixture from './fixtures/accueil.json'

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

// minishell (docs) le plus récent, puis Call Me Maybe (sans docs), puis un examen.
const donnees = fixture as unknown as Donnees
const [minishell, callMeMaybe, examen] = donnees.enCours as [Donnees['enCours'][number], Donnees['enCours'][number], Donnees['enCours'][number]]
const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }

// Monte l'écran sur un fetch déjà posé.
const rendre = (recharger = () => {}) =>
  render(
    <SessionProvider valeur={{ me, recharger }}>
      <MemoryRouter>
        <Accueil />
      </MemoryRouter>
    </SessionProvider>,
  )
// GET /api/accueil sert `d` ; rend le conteneur une fois l'écran chargé.
const monter = async (d: Donnees = donnees) => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(d))))
  const { container } = rendre()
  await screen.findByText('BLACKHOLE')
  return container
}
const lien = (nom: string) => screen.getByRole('link', { name: nom }).getAttribute('href')

test('gros bloc : le projet le plus récent, sa progression et le concept à reprendre ; aucun style', async () => {
  const container = await monter()
  expect(screen.getByRole('heading', { name: 'minishell' })).toBeTruthy()
  expect(screen.getByText('0 concept sur 2 compris')).toBeTruthy()
  expect(lien('Commencer : File descriptors et pipes →')).toBe('/comprendre/minishell/pipes')
  expect(container.querySelector('svg rect')).toBeTruthy()
  expect(container.querySelector('[style]')).toBeNull()
})

test('autres projets : Call Me Maybe mène à ses concepts, l’examen est listé sans lien', async () => {
  await monter()
  expect(lien('Call Me Maybe')).toBe('/comprendre/42cursus-call-me-maybe')
  expect(screen.getByText('Exam Rank 03')).toBeTruthy()
  expect(screen.getByText('Examen')).toBeTruthy()
  expect(screen.queryByRole('link', { name: /Exam Rank 03/ })).toBeNull()
})

test('projet principal sans docs : « Concepts en préparation », ni jauge ni Reprendre', async () => {
  await monter({ ...donnees, enCours: [callMeMaybe, examen] })
  expect(screen.getByRole('heading', { name: 'Call Me Maybe' })).toBeTruthy()
  expect(screen.getByText('Pas encore de fiches pour ce projet.')).toBeTruthy()
  expect(screen.queryByRole('link', { name: /^(Commencer|Reprendre)/ })).toBeNull()
  expect(screen.getByRole('link', { name: 'Voir les projets déjà expliqués →' }).getAttribute('href')).toBe('/comprendre')
})

test('tout compris : « Revoir les concepts → » vers la page du projet', async () => {
  localStorage.setItem('horizon:docs:lmoheyma', JSON.stringify({ lus: [], compris: ['minishell/pipes'] }))
  await monter()
  expect(screen.getByText('1 concept sur 2 compris')).toBeTruthy()
  expect(lien('Revoir les concepts →')).toBe('/comprendre/minishell')
})

test('ni en_cours hors examen : « Aucun projet en cours. », examen et projet en correction restent listés', async () => {
  await monter({ ...donnees, enCours: [examen, { ...minishell, statut: 'en_correction', detail: 'en correction' }] })
  expect(screen.getByText('Aucun projet en cours.')).toBeTruthy()
  expect(lien('Parcourir les concepts →')).toBe('/comprendre')
  expect(screen.getByText('Exam Rank 03')).toBeTruthy()
  expect(lien('minishell')).toBe('/comprendre/minishell')
})

test('objectif RNCP : sans choix, invitation vers /projets ; avec rncp7-data, le nom de l’option', async () => {
  await monter()
  expect(lien('Choisis ton objectif RNCP →')).toBe('/projets')
  cleanup()
  localStorage.setItem('horizon:objectif:lmoheyma', 'rncp7-data')
  await monter()
  expect(screen.getByText(/Data et bases de données/).textContent).toBe('RNCP 7 · Data et bases de données')
  expect(screen.queryByText('Choisis ton objectif RNCP →')).toBeNull()
})

test('blackhole : 46 jours en bone, 5 jours en rose, passé, ou absent', async () => {
  await monter()
  expect(screen.getByText('Dans 46 jours').className).not.toContain('text-rose')
  expect(screen.getByText('7 décembre')).toBeTruthy()
  cleanup()
  await monter({ ...donnees, blackhole: { ...donnees.blackhole!, joursRestants: 5 } })
  expect(screen.getByText('Dans 5 jours').className).toContain('text-rose')
  cleanup()
  await monter({ ...donnees, blackhole: { ...donnees.blackhole!, joursRestants: 1 } })
  expect(screen.getByText('Demain').className).toContain('text-rose')
  cleanup()
  await monter({ ...donnees, blackhole: { ...donnees.blackhole!, joursRestants: 0 } })
  expect(screen.getByText('Aujourd’hui').className).toContain('text-rose')
  expect(screen.queryByText(/Dans 0/)).toBeNull()
  cleanup()
  await monter({ ...donnees, blackhole: { ...donnees.blackhole!, joursRestants: -3, passe: true } })
  expect(screen.getByText('Passé le 7 décembre')).toBeTruthy()
  cleanup()
  await monter({ ...donnees, blackhole: null })
  expect(screen.getByText('Pas de blackhole')).toBeTruthy()
  cleanup()
  await monter({ ...donnees, sansCursus: true })
  expect(screen.getByText('Pas de blackhole')).toBeTruthy()
})

test('bandeau : la correction du jour avec son lien intra, sinon « Aucune correction prévue aujourd’hui. »', async () => {
  await monter()
  expect(screen.getByText('Tu corriges Camille sur minishell')).toBeTruthy()
  // 12:30Z le 25/10/2026 : l'heure d'hiver est deja la a Paris (changement a 01:00Z), donc 13:30.
  expect(screen.getByText('13:30 · Salle E1, poste 12')).toBeTruthy()
  expect(lien('Ouvrir dans l’intra')).toBe('https://projects.intra.42.fr/projects/minishell')
  cleanup()
  await monter({ ...donnees, correction: null })
  expect(screen.getByText('Aucune correction prévue aujourd’hui.')).toBeTruthy()
})

test('rien de l’ancien écran : ni héros, ni Ensuite, ni Agenda, ni LEVEL', async () => {
  const container = await monter()
  const ecran = container.querySelector('main')!.parentElement!.textContent
  for (const t of ["Plus d'horizon", 'Ensuite', 'Agenda', 'LEVEL']) expect(ecran).not.toContain(t)
})

test('pluriel : « 2 concepts sur 2 compris »', async () => {
  localStorage.setItem('horizon:docs:lmoheyma', JSON.stringify({ lus: [], compris: ['minishell/pipes', 'minishell/signaux'] }))
  await monter()
  expect(screen.getByText('2 concepts sur 2 compris')).toBeTruthy()
})

// --- Chargement, données périmées, incident : repris de l'ancien écran ---

test('périmé : le bandeau dit l’âge en minutes, point mist, mention masquée sous md', async () => {
  const container = await monter({ ...donnees, perime: { age: 600 } })
  const phrase = screen.getByText(/^L'intra est saturé\. Ce que tu vois date/)
  expect(phrase.textContent).toBe("L'intra est saturé. Ce que tu vois date d'il y a 10\u00A0min.")
  const bandeau = phrase.parentElement!
  expect(within(bandeau).getByRole('status').textContent).toBe("L'intra est saturé. Ce que tu vois est une lecture récente.")
  expect(bandeau.querySelector('.bg-mist')).toBeTruthy()
  expect(bandeau.querySelector('.bg-rose')).toBeNull()
  const mention = screen.getByText('On réessaie tout seuls · Les chiffres restent fiables, juste pas frais.')
  expect(mention.className).toContain('hidden')
  expect(mention.className).toContain('md:block')
  expect(container.querySelector('[style]')).toBeNull()
})

test('périmé : l’écran relit /api/accueil toutes les 30 s, sans repasser par le squelette ; frais, il s’arrête', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  const f = vi.fn().mockResolvedValueOnce(Response.json({ ...donnees, perime: { age: 600 } })).mockResolvedValue(Response.json(donnees))
  vi.stubGlobal('fetch', f)
  rendre()
  await screen.findByText(/^L'intra est saturé\. Ce que tu vois date/)
  await act(async () => void vi.advanceTimersByTime(29_999))
  expect(f).toHaveBeenCalledTimes(1)
  await act(async () => void vi.advanceTimersByTime(1))
  expect(f).toHaveBeenCalledTimes(2)
  expect(f).toHaveBeenLastCalledWith('/api/accueil', expect.anything())
  // La relecture se termine en plusieurs taches (lecture du JSON, rendu) : on attend son effet.
  await vi.waitFor(() => expect(screen.queryByText(/^L'intra est saturé\. Ce que tu vois date/)).toBeNull())
  expect(screen.queryByText("Lecture de l’intra…")).toBeNull()
  expect(screen.getByText('Dans 46 jours')).toBeTruthy()
  await act(async () => void vi.advanceTimersByTime(60_000))
  expect(f).toHaveBeenCalledTimes(2)
})

test('401 : recharge la session ; 503 : écran incident', async () => {
  const recharger = vi.fn()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })))
  rendre(recharger)
  await vi.waitFor(() => expect(recharger).toHaveBeenCalled())
  cleanup()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))
  rendre()
  expect(await screen.findByText('L’intra ne répond pas.')).toBeTruthy()
})

test('lecture en cours : squelette, « Lecture de l’intra… » visible, aucun chiffre, aucun style', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  const { container } = rendre()
  const statut = screen.getByRole('status')
  expect(statut.textContent).toBe('Lecture de l’intra…')
  expect(statut.className).toContain('uppercase')
  expect(statut.className).not.toContain('sr-only')
  expect(container.querySelector('.motion-safe\\:animate-pulse')).toBeTruthy()
  expect(container.querySelector('main')!.textContent).not.toMatch(/\d/)
  expect(container.querySelector('[style]')).toBeNull()
})
