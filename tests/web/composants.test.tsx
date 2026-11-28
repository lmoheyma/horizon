import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { Avatar } from '../../src/web/composants/Avatar'
import { BandeauDegrade, useRelecture } from '../../src/web/composants/BandeauDegrade'
import { Onglets } from '../../src/web/composants/Onglets'

afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

test('BandeauDegrade : l’annonce reste la même quand l’âge change (pas de nouvelle annonce par relecture)', () => {
  const { rerender } = render(<BandeauDegrade age={60} />)
  const annonce = screen.getByRole('status')
  rerender(<BandeauDegrade age={400} />)
  expect(screen.getByRole('status')).toBe(annonce)
  expect(annonce.textContent).toBe("L'intra est saturé. Ce que tu vois est une lecture récente.")
  expect(annonce.className).toContain('sr-only')
  expect(screen.getByText(/il y a/).textContent).toContain('7 min')
})

test('BandeauDegrade : au moins une minute', () => {
  render(<BandeauDegrade age={5} />)
  expect(screen.getByText(/^L'intra est saturé\. Ce que tu vois date/).textContent).toBe("L'intra est saturé. Ce que tu vois date d'il y a 1 min.")
})

test('useRelecture : un tour sauté tant que la relecture est en vol, et onglet caché', async () => {
  vi.useFakeTimers()
  let fin!: () => void
  const relire = vi.fn(() => new Promise<void>((r) => (fin = r)))
  const Sonde = () => (useRelecture(true, relire), null)
  const { unmount } = render(<Sonde />)
  await act(async () => void vi.advanceTimersByTime(30_000))
  expect(relire).toHaveBeenCalledTimes(1)
  await act(async () => void vi.advanceTimersByTime(60_000))
  expect(relire).toHaveBeenCalledTimes(1) // la premiere n'a pas abouti
  await act(async () => fin())
  const cache = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  await act(async () => void vi.advanceTimersByTime(30_000))
  expect(relire).toHaveBeenCalledTimes(1) // onglet cache
  cache.mockRestore()
  await act(async () => void vi.advanceTimersByTime(30_000))
  expect(relire).toHaveBeenCalledTimes(2)
  unmount()
})

test('Avatar : sans URL, hors CDN ou image en erreur, l’initiale ; cdn.intra.42.fr passe par /api/avatar', () => {
  const sans = render(<Avatar url={null} login="lmoheyma" />)
  expect(screen.getByText('l')).toBeTruthy()
  sans.unmount()
  const cdn = render(<Avatar url="https://cdn.intra.42.fr/users/abc/small_l.jpg" login="lmoheyma" />)
  expect(cdn.container.querySelector('img')!.getAttribute('src')).toBe(
    '/api/avatar?u=https%3A%2F%2Fcdn.intra.42.fr%2Fusers%2Fabc%2Fsmall_l.jpg',
  )
  fireEvent.error(cdn.container.querySelector('img')!)
  expect(cdn.container.querySelector('img')).toBeNull()
  expect(screen.getByText('l')).toBeTruthy()
  cdn.unmount()
  const ailleurs = render(<Avatar url="https://x/y.jpg" login="lmoheyma" />)
  expect(ailleurs.container.querySelector('img')).toBeNull()
  expect(screen.getByText('l')).toBeTruthy()
})

// Les libelles changent avec la navigation : on verifie le comportement, pas la liste.
test('Onglets : un seul lien actif, celui de la route, marqué aria-current ; masqués dès md', () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/projets']}>
      <Onglets />
    </MemoryRouter>,
  )
  const actifs = screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page')
  expect(actifs.map((l) => l.getAttribute('href'))).toEqual(['/projets'])
  expect(container.querySelector('nav')!.className).toContain('md:hidden')
})
