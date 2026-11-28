import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Me, Progression as Donnees } from '../../src/partage/ecrans'
import { Progression } from '../../src/web/ecrans/Progression'
import { SessionProvider } from '../../src/web/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 17.42, blackhole: null, luIlYA: 0 }
const donnees: Donnees = {
  perime: null,
  luIlYA: 0,
  niveau: 17.42,
  xp: 268450,
  heuresCinqSemaines: 112.5,
  heuresSemaineEnCours: 24.2,
  serieJours: 6,
  record: 14,
  parJour: Array.from({ length: 14 }, (_, i) => ({ jour: `2026-10-${String(i + 9).padStart(2, '0')}`, heures: i >= 8 ? 4 : 0 })),
  sansCursus: false,
  nbValides: 18,
  validesRecents: [
    { nom: 'minishell', date: '2026-10-20T12:00:00Z', note: 125 },
    { nom: 'Philosophers', date: '2026-10-10T12:00:00Z', note: 100 },
  ],
  heuresParSemaine: [18, 26, 21, 23, 24.2],
  celebration: 'minishell validé à 125.',
  courbe: [
    { date: '2025-09-01T10:00:00Z', niveau: 0 },
    { date: '2026-10-20T12:00:00Z', niveau: 17.42 },
  ],
}

const monter = (d: Donnees = donnees) => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(d))))
  return render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/progression']}>
        <Progression />
      </MemoryRouter>
    </SessionProvider>,
  )
}

test('Progression : indicateurs, courbe, validations, ruban 14 jours, aucun attribut style', async () => {
  const { container } = monter()
  expect(await screen.findByRole('heading', { level: 1, name: 'Progression' })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('minishell validé à 125.')
  expect(screen.getAllByText('17.42').length).toBeGreaterThan(0)
  expect(screen.getByText('125/100')).toBeTruthy()
  expect(screen.getByText('Voir les 16 autres sur l’intra ↗')).toBeTruthy()
  expect(screen.getByRole('img', { name: 'Courbe du niveau' })).toBeTruthy()
  expect(screen.getByRole('img', { name: 'Heures par semaine' })).toBeTruthy()
  expect(screen.getByRole('img', { name: /14 derniers jours/ })).toBeTruthy()
  expect(container.querySelectorAll('[style]').length).toBe(0)
})

test('Progression : lecture en cours sans chiffres ni attribut style', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  const { container } = render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/progression']}>
        <Progression />
      </MemoryRouter>
    </SessionProvider>,
  )
  expect(screen.getByRole('status').textContent).toBe("Lecture de l'intra…")
  expect(container.textContent).not.toMatch(/\d/)
  expect(container.querySelectorAll('[style]').length).toBe(0)
})
