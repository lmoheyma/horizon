import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Incident } from '../../src/web/ecrans/Incident'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const texte = (t: string) => screen.getByText((_, e) => e?.textContent === t && e.children.length === 0)

test('incident : étiquette, titre, texte exacts (espaces insécables), aucun style', () => {
  const { container } = render(<Incident reessayer={() => {}} />)
  expect(texte('API.INTRA.42.FR · AUCUNE RÉPONSE')).toBeTruthy()
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('L’intra ne répond pas.')
  expect(
    [...container.querySelectorAll('p')].some(
      (p) => p.textContent === 'Rien n’est perdu : tes données restent sur l’intra 42. Horizon réessaie automatiquement toutes les 30 secondes.',
    ),
  ).toBe(true)
  expect(screen.getByText(/prochain essai/).textContent).toBe('prochain essai dans 30 s')
  expect(screen.getByText("SOUS L'HORIZON").closest('[aria-hidden="true"]')).toBeTruthy()
  expect(container.querySelector('[style]')).toBeNull()
})

test('compte à rebours réel : réessai automatique à 0, puis repart à 30', () => {
  const reessayer = vi.fn()
  render(<Incident reessayer={reessayer} />)
  act(() => void vi.advanceTimersByTime(1000))
  expect(screen.getByText(/prochain essai/).textContent).toBe('prochain essai dans 29 s')
  act(() => void vi.advanceTimersByTime(29_000))
  expect(reessayer).toHaveBeenCalledTimes(1)
  expect(screen.getByText(/prochain essai/).textContent).toBe('prochain essai dans 30 s')
  act(() => void vi.advanceTimersByTime(30_000))
  expect(reessayer).toHaveBeenCalledTimes(2)
})

test('« Réessayer maintenant » relance tout de suite ; démonté, plus aucun réessai', () => {
  const reessayer = vi.fn()
  const { unmount } = render(<Incident reessayer={reessayer} />)
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer maintenant' }))
  expect(reessayer).toHaveBeenCalledTimes(1)
  unmount()
  act(() => void vi.advanceTimersByTime(60_000))
  expect(reessayer).toHaveBeenCalledTimes(1)
})
