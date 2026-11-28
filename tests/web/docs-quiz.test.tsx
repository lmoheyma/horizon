import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { DocsPage, DocsProjet, Question } from '../../src/partage/docs'
import type { Me } from '../../src/partage/ecrans'
import { Quiz } from '../../src/web/docs/Quiz'
import { lireEtats } from '../../src/web/docs/progression'
import { ComprendrePageEcran } from '../../src/web/ecrans/Comprendre'
import { SessionProvider } from '../../src/web/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
beforeEach(() => localStorage.clear())

const questions: Question[] = [
  { question: 'Q1 ?', options: ['a', 'b'], bonne: 0, explication: 'x', revoir: null },
  { question: 'Q2 ?', options: ['a', 'b'], bonne: 1, explication: 'y', revoir: 'fork' },
]

test('quiz : touche 2 répond, faux, revoir, fin avec une erreur et recommencer', () => {
  const surFin = vi.fn()
  const revoir = vi.fn()
  const { container } = render(<Quiz questions={questions} surFin={surFin} revoir={revoir} />)
  expect(container.querySelector('[style]')).toBeNull()
  expect(screen.getByText('Question 1 sur 2')).toBeTruthy()
  fireEvent.keyDown(window, { key: '2' })
  expect(screen.getByText(/Pas tout à fait\./)).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /^[12]/ }).every((b) => (b as HTMLButtonElement).disabled)).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }))
  fireEvent.keyDown(window, { key: '1' })
  fireEvent.click(screen.getByRole('button', { name: 'Revoir la section' }))
  expect(revoir).toHaveBeenCalledWith('fork')
  fireEvent.click(screen.getByRole('button', { name: 'Voir le résultat' }))
  expect(surFin).toHaveBeenCalledWith(0)
  expect(screen.getByText('0 bonnes réponses sur 2.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Recommencer' }))
  expect(screen.getByText('Question 1 sur 2')).toBeTruthy()
})

test('quiz : tout juste', () => {
  const surFin = vi.fn()
  render(<Quiz questions={questions} surFin={surFin} revoir={() => {}} />)
  fireEvent.keyDown(window, { key: '1' })
  expect(screen.getByText(/Oui\./)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }))
  fireEvent.keyDown(window, { key: '2' })
  fireEvent.click(screen.getByRole('button', { name: 'Voir le résultat' }))
  expect(surFin).toHaveBeenCalledWith(2)
  expect(screen.getByText('Concept compris.')).toBeTruthy()
})

test('quiz : les touches sont ignorées dans un champ', () => {
  render(<><input aria-label="champ" /><Quiz questions={questions} surFin={() => {}} revoir={() => {}} /></>)
  fireEvent.keyDown(screen.getByLabelText('champ'), { key: '1' })
  expect(screen.queryByText(/Oui\./)).toBeNull()
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }
const projet: DocsProjet = { projet: 'minishell', titre: 'minishell', concepts: [{ slug: 'pipes', titre: 'Pipes', disponible: true }], outils: [] }
const page: DocsPage = {
  projet: 'minishell', slug: 'pipes', titre: 'Pipes', intro: 'i', duree: '1 min', prerequis: null, mans: [],
  comprendre: [{ type: 'titre', id: 'fork', texte: 'Fork' }], essaie: [], verifie: questions, defi: 'd', precedent: null, suivant: null,
}

test('écran : tout juste marque compris, le label montre le score', async () => {
  vi.stubGlobal('fetch', vi.fn((c: string) => Promise.resolve(c === '/api/docs/minishell' ? Response.json(projet) : Response.json(page))))
  render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/comprendre/minishell/pipes']}>
        <Routes><Route path="/comprendre/:projet/:slug" element={<ComprendrePageEcran />} /></Routes>
      </MemoryRouter>
    </SessionProvider>,
  )
  fireEvent.click(await screen.findByRole('tab', { name: /Vérifie/ }))
  fireEvent.keyDown(window, { key: '1' })
  expect(screen.getByRole('tab', { name: /Vérifie/ }).textContent).toContain('1/2')
  fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }))
  fireEvent.keyDown(window, { key: '2' })
  fireEvent.click(screen.getByRole('button', { name: 'Voir le résultat' }))
  await waitFor(() => expect(lireEtats('lmoheyma')['minishell/pipes']).toBe('compris'))
  expect(screen.getByRole('tab', { name: /Vérifie/ }).textContent).toContain('2/2')
})
