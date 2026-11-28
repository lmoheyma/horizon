import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Me } from '../../src/partage/ecrans'
import { pageDocs, projetDocs } from '../../src/server/docs/registre'
import { ComprendrePageEcran } from '../../src/web/ecrans/Comprendre'
import { SessionProvider } from '../../src/web/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
beforeEach(() => localStorage.clear())

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }
const page = pageDocs('minishell', 'pipes')!

test('la vraie page pipes se rend : titres des trois onglets, ateliers, quiz, défi', async () => {
  vi.stubGlobal('fetch', vi.fn((chemin: string) => {
    if (chemin === '/api/docs/minishell') return Promise.resolve(Response.json(projetDocs('minishell')))
    if (chemin === '/api/docs/minishell/pipes') return Promise.resolve(Response.json(page))
    return Promise.resolve(Response.json({ erreur: 'introuvable' }, { status: 404 }))
  }))
  const { container } = render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/comprendre/minishell/pipes']}>
        <Routes><Route path="/comprendre/:projet/:slug" element={<ComprendrePageEcran />} /></Routes>
      </MemoryRouter>
    </SessionProvider>,
  )
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('File descriptors et pipes')
  expect(container.querySelector('[style]')).toBeNull()

  const titres = (blocs: typeof page.comprendre) => blocs.flatMap((b) => (b.type === 'titre' ? [b.texte] : []))
  const h2 = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
  expect(titres(page.comprendre)).toHaveLength(5)
  for (const t of titres(page.comprendre)) expect(h2()).toContain(t)
  expect(screen.getAllByRole('switch').length).toBeGreaterThan(0)

  fireEvent.click(screen.getByRole('tab', { name: /Essaie/ }))
  for (const t of titres(page.essaie)) expect(h2()).toContain(t)
  expect(screen.getByRole('textbox', { name: /Commande/ })).toBeTruthy()

  fireEvent.click(screen.getByRole('tab', { name: /Vérifie/ }))
  expect(screen.getByText('Question 1 sur 4')).toBeTruthy()
  expect(screen.getByRole('tab', { name: /Vérifie/ }).textContent).toContain('0/4')

  expect(container.textContent).toContain('Ton correcteur te demande d\'afficher, après chaque pipeline')
})
