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

test('BarreHaute et Onglets : les cinq sections ; la barre ajoute « Classement ↗ » vers 42ranking, pas les onglets mobiles', () => {
  const me = { login: 'jdupont', imageUrl: null, level: null, blackhole: null, luIlYA: 0 }
  const { container } = render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter>
        <BarreHaute />
        <Onglets />
      </MemoryRouter>
    </SessionProvider>,
  )
  const [barre, onglets] = [...container.querySelectorAll('nav')].map((nav) => [...nav.querySelectorAll('a')])
  const cinq = ['Accueil', 'Comprendre', 'Objectif RNCP', 'Progression', 'Cluster']
  expect(onglets!.map((a) => a.textContent)).toEqual(cinq)
  expect(barre!.slice(0, 5).map((a) => a.textContent)).toEqual(cinq)
  const classement = barre![5]!
  expect(barre).toHaveLength(6)
  expect(classement.textContent).toBe('Classement\u00A0↗ (nouvel onglet)')
  expect(classement.getAttribute('href')).toBe('https://42ranking.fr/')
  expect(classement.getAttribute('target')).toBe('_blank')
  expect(classement.getAttribute('rel')).toBe('noopener')
  expect(screen.queryByText(/Agenda|Docs/)).toBeNull()
})
