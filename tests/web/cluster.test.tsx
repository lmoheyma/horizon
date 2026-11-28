import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Cluster as Donnees, Me, PairsProjet } from '../../src/partage/ecrans'
import { Cluster } from '../../src/web/ecrans/Cluster'
import { SessionProvider } from '../../src/web/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 17.42, blackhole: null, luIlYA: 0 }
const cluster: Donnees = {
  perime: null,
  luIlYA: 0,
  campusId: 1,
  enLigne: [
    { userId: 201, login: 'camille', imageUrl: null, poste: 'f2r4s6', zone: 'f2', debut: '2026-10-22T08:00:00Z' },
    { userId: 202, login: 'tdupont', imageUrl: null, poste: 'f2r1s11', zone: 'f2', debut: '2026-10-22T09:00:00Z' },
    { userId: 203, login: 'knguyen', imageUrl: null, poste: 'f1r3s9', zone: 'f1', debut: '2026-10-22T09:30:00Z' },
  ],
  zones: [
    { nom: 'f1', compte: 1 },
    { nom: 'f2', compte: 2 },
  ],
  projetsEnCours: [
    { projetId: 1331, slug: '42cursus-minishell', nom: 'minishell' },
    { projetId: 1326, slug: 'cub3d', nom: 'cub3d' },
  ],
}
const pairs: PairsProjet = {
  perime: null,
  luIlYA: 0,
  projetId: 1331,
  pairs: [
    { userId: 202, login: 'tdupont', imageUrl: null, poste: 'f2r1s11', zone: 'f2', debut: '2026-10-22T09:00:00Z', etat: 'en_cours', note: null },
    { userId: 201, login: 'camille', imageUrl: null, poste: 'f2r4s6', zone: 'f2', debut: '2026-10-22T08:00:00Z', etat: 'valide', note: 125 },
  ],
}

const monter = () => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => Promise.resolve(Response.json(url.startsWith('/api/cluster/pairs') ? pairs : cluster))),
  )
  return render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/cluster']}>
        <Cluster />
      </MemoryRouter>
    </SessionProvider>,
  )
}

test('Cluster : pairs en cours et valides, filtres statut/zone, recherche login/poste, aucun style', async () => {
  const { container } = monter()
  expect(await screen.findByRole('heading', { level: 1, name: 'Cluster' })).toBeTruthy()
  expect(await screen.findByText('1 en cours et 1 déjà validé au cluster en ce moment.')).toBeTruthy()
  expect(screen.getByText('en cours')).toBeTruthy()
  expect(screen.getByText('validé à 125')).toBeTruthy()

  // Filtre En cours uniquement dans le bloc peer-to-peer
  fireEvent.click(screen.getByRole('button', { name: 'En cours · 1' }))
  expect(screen.queryByText('validé à 125')).toBeNull()
  expect(screen.getByText('en cours')).toBeTruthy()

  // Filtre par zone f1
  fireEvent.click(screen.getByRole('tab', { name: /f1/ }))
  expect(screen.getByText('knguyen')).toBeTruthy()
  expect(screen.getByText('1 étudiant affiché dans f1 · triés par rangée et poste')).toBeTruthy()

  // Recherche par poste
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'f2r4' } })
  expect(screen.getByText('1 étudiant affiché · triés par rangée et poste')).toBeTruthy()
  expect(container.querySelectorAll('[style]').length).toBe(0)
})
