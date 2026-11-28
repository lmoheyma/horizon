import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import { BarreHaute } from '../../src/web/composants/BarreHaute'
import { Onglets } from '../../src/web/composants/Onglets'
import { SessionProvider } from '../../src/web/session'

afterEach(cleanup)

test('BarreHaute : un bouton Déconnexion poste sur /logout, l’initiale vient de la session', () => {
  const me = { login: 'jdupont', imageUrl: null, level: null, blackhole: null, luIlYA: 0 }
  render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter>
        <BarreHaute />
      </MemoryRouter>
    </SessionProvider>,
  )
  const form = screen.getByRole('button', { name: 'Déconnexion' }).closest('form')!
  expect(form.getAttribute('method')).toBe('post')
  expect(form.getAttribute('action')).toBe('/logout')
  expect(screen.getByText('j')).toBeTruthy()
})

test('BarreHaute et Onglets : exactement Accueil, Comprendre, Objectif RNCP, Progression, Cluster', () => {
  const me = { login: 'jdupont', imageUrl: null, level: null, blackhole: null, luIlYA: 0 }
  const { container } = render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter>
        <BarreHaute />
        <Onglets />
      </MemoryRouter>
    </SessionProvider>,
  )
  for (const nav of container.querySelectorAll('nav')) {
    const noms = [...nav.querySelectorAll('a')].map((a) => a.textContent)
    expect(noms).toEqual(['Accueil', 'Comprendre', 'Objectif RNCP', 'Progression', 'Cluster'])
  }
  expect(screen.queryByText(/Agenda|Docs|Classement/)).toBeNull()
})
