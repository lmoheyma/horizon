import { cleanup, render } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { Itineraire } from '../../src/web/app'
import { SessionProvider } from '../../src/web/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const me = { login: 'jdupont', imageUrl: null, level: null, blackhole: null, luIlYA: 0 }

function Chemin() {
  return <p data-testid="chemin">{(({ pathname, search, hash }) => pathname + search + hash)(useLocation())}</p>
}

// Les ecrans de destination font leurs appels reseau : on les laisse sans reponse.
const aller = (depart: string) => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  const { getByTestId } = render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={[depart]}>
        <Itineraire />
        <Chemin />
      </MemoryRouter>
    </SessionProvider>,
  )
  return getByTestId('chemin').textContent
}

test.each([
  ['/docs/minishell/pipes', '/comprendre/minishell/pipes'],
  ['/docs/minishell/pipes#fork', '/comprendre/minishell/pipes#fork'],
  ['/docs/minishell?x=1#a', '/comprendre/minishell?x=1#a'],
  ['/docs/minishell', '/comprendre/minishell'],
  ['/docs', '/comprendre'],
  // Un segment decode ne doit ni ajouter une query ni remonter d'un dossier.
  ['/docs/a%3Fajouter%3Dx', '/comprendre/a%3Fajouter%3Dx'],
  ['/docs/..%2Fprojets', '/comprendre/..%2Fprojets'],
  ['/agenda', '/'],
  ['/progression', '/progression'],
  ['/cluster', '/cluster'],
  ['/classement', '/'],
  ['/aide', '/comprendre'],
])('%s mène à %s', (depart, arrivee) => {
  expect(aller(depart)).toBe(arrivee)
})

test.each([
  ['/cluster', 'Cluster · Horizon'],
  ['/projets', 'Objectif RNCP · Horizon'],
  ['/comprendre/minishell', 'Horizon'],
])('titre de l’onglet du navigateur sur %s : « %s »', (depart, titre) => {
  aller(depart)
  expect(document.title).toBe(titre)
})
