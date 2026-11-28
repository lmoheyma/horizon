import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Accueil as Accueil_, Me } from '../../src/partage/ecrans'
import { App } from '../../src/web/app'
import accueil from './fixtures/accueil.json'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  history.pushState({}, '', '/')
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }

test('/confidentialite sans session : la page s affiche, pas la Connexion', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('', { status: 401 }))))
  history.pushState({}, '', '/confidentialite')
  render(<App />)
  expect(await screen.findByRole('heading', { level: 1, name: 'Confidentialité' })).toBeTruthy()
  expect(screen.getByText(/Un cookie de session chiffré/)).toBeTruthy()
  expect(screen.queryByText('Continuer avec 42')).toBeNull()
})

test('/confidentialite avec session : la page s affiche dans l app', async () => {
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(url === '/api/me' ? Response.json(me) : Response.json(accueil as unknown as Accueil_))))
  history.pushState({}, '', '/confidentialite')
  render(<App />)
  expect(await screen.findByRole('heading', { level: 1, name: 'Confidentialité' })).toBeTruthy()
  expect(location.pathname).toBe('/confidentialite')
})
