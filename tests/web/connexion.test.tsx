import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Me } from '../../src/partage/ecrans'
import { App } from '../../src/web/app'
import { Connexion } from '../../src/web/ecrans/Connexion'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  history.pushState({}, '', '/')
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }

test('Connexion : lien vers /login, titre, aucun attribut style ni balise style', () => {
  const { container } = render(<Connexion />)
  expect(screen.getByRole('link', { name: /Continuer avec 42/ }).getAttribute('href')).toBe('/login')
  expect(screen.getByRole('heading', { name: /horizon\s+ton copilote\s+pour chaque projet 42\./i })).toBeTruthy()
  expect(screen.getByText(/concepts à manipuler pour comprendre tes projets par toi-même, sans corrigé ni\s+IA.*peer-to-peer/i)).toBeTruthy()
  expect(screen.queryByText(/19\s+projets/)).toBeNull()
  expect(screen.getByText('Connexion avec ton compte Intra v2 · code open source')).toBeTruthy()
  // Open source : la barre, la section confiance et le pied de page pointent vers le depot public.
  const depot = screen.getAllByRole('link', { name: /GitHub|Open source · MIT/ }).map((a) => a.getAttribute('href'))
  expect(depot.length).toBe(3)
  expect(new Set(depot)).toEqual(new Set(['https://github.com/lmoheyma/horizon']))
  expect(screen.getByRole('heading', { name: 'Apprendre sans IA' })).toBeTruthy()
  expect(screen.queryByText(/Outil étudiant sans but lucratif/)).toBeNull()
  expect(screen.getByRole('link', { name: 'Confidentialité' }).getAttribute('href')).toBe('/confidentialite')
  expect(screen.queryByText('Ta session a expiré.')).toBeNull()
  expect(container.querySelectorAll('[style]').length).toBe(0)
  expect(document.querySelectorAll('style').length).toBe(0)
})

test('Connexion : démonstrations interactives (ateliers, cluster, simulateur RNCP, palette ⌘K) sans attribut style', () => {
  const { container } = render(<Connexion />)
  // Basculer sur l'interrupteur close(fd[1]) de l'atelier minishell
  const interrupteur = screen.getByRole('switch')
  expect(interrupteur.getAttribute('aria-checked')).toBe('true')
  fireEvent.click(interrupteur)
  expect(screen.getByText(/BLOQUÉ · attend EOF/)).toBeTruthy()
  // Basculer sur l'atelier philosophers et déclencher le deadlock
  fireEvent.click(screen.getByRole('button', { name: /philosophers/ }))
  expect(screen.getByText(/0 interblocage/)).toBeTruthy()
  fireEvent.click(screen.getByRole('switch'))
  expect(screen.getByText(/DEADLOCK · 5\/5 bloqués/)).toBeTruthy()
  // Filtrer les pairs du cluster
  fireEvent.click(screen.getByRole('button', { name: 'En cours' }))
  expect(screen.queryByText('camille')).toBeNull()
  expect(screen.getByText('tdupont')).toBeTruthy()
  // Décocher un projet dans la démo simulateur RNCP met à jour l'XP simulé
  const avant = screen.getByText(/XP simulés/).textContent
  fireEvent.click(screen.getByRole('checkbox', { name: /taskmaster/ }))
  expect(screen.getByText(/XP simulés/).textContent).not.toBe(avant)
  // Tester la démo palette ⌘K
  fireEvent.change(screen.getByRole('searchbox', { name: /palette/i }), { target: { value: 'poll' } })
  expect(screen.getByText('Multiplexage poll() / epoll')).toBeTruthy()
  expect(container.querySelectorAll('[style]').length).toBe(0)
  expect(document.querySelectorAll('style').length).toBe(0)
})

test('Connexion : prefers-reduced-motion respecté sans mutation inline', () => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
  const { container } = render(<Connexion />)
  expect(container.querySelectorAll('[style]').length).toBe(0)
  expect(document.querySelectorAll('style').length).toBe(0)
})

test('session expirée : avis, page de retour nommée, next= sur le lien, aucun style', () => {
  const { container } = render(<Connexion retour="/projets?ajouter=42cursus-taskmaster" />)
  expect(screen.getByText('Ta session a expiré.')).toBeTruthy()
  expect(screen.getByText(/^Elle dure/).textContent).toBe('Elle dure 2 h, puis on oublie tout. Reconnecte-toi : tu reviendras sur Objectif RNCP.')
  expect(screen.getByRole('link', { name: /Continuer avec 42/ }).getAttribute('href')).toBe('/login?next=%2Fprojets%3Fajouter%3D42cursus-taskmaster')
  expect(container.querySelectorAll('[style]').length).toBe(0)
})

test('App : 401 en cours de session -> avis « session expirée » et next= du chemin courant', async () => {
  history.pushState({}, '', '/comprendre/minishell')
  let n = 0
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(url === '/api/me' && n++ === 0 ? Response.json(me) : new Response('', { status: 401 })),
    ),
  )
  render(<App />)
  expect(await screen.findByText('Ta session a expiré.')).toBeTruthy()
  expect(screen.getByText(/^Elle dure/).textContent).toContain('tu reviendras sur Comprendre.')
  expect(screen.getByRole('link', { name: /Continuer avec 42/ }).getAttribute('href')).toBe('/login?next=%2Fcomprendre%2Fminishell')
  await act(async () => {})
})

test('App : 401 au premier chargement -> Connexion sans avis', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('', { status: 401 }))))
  render(<App />)
  expect(await screen.findByText('Continuer avec 42')).toBeTruthy()
  expect(screen.queryByText('Ta session a expiré.')).toBeNull()
  expect(screen.getByRole('link', { name: /Continuer avec 42/ }).getAttribute('href')).toBe('/login')
})
