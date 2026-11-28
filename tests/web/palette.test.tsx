import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Accueil as Accueil_, Me, Projets as Projets_ } from '../../src/partage/ecrans'
import { App } from '../../src/web/app'
import accueil from './fixtures/accueil.json'
import fixtureProjets from './fixtures/projets.json'

// jsdom n'implemente pas showModal / close.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  history.pushState({}, '', '/')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }
// ft_hangouts : inscriptible et au catalogue RNCP, le seul que « ajouter à mon plan » propose.
const base = fixtureProjets as Projets_
const projets: Projets_ = {
  ...base,
  inscriptibles: [...base.inscriptibles, { ...base.inscriptibles[0]!, projetId: 99, nom: 'ft_hangouts', slug: '42cursus-ft_hangouts' }],
}

const monter = () => {
  const f = vi.fn((url: string) =>
    Promise.resolve(
      url === '/api/me'
        ? Response.json(me)
        : url === '/api/projets'
          ? Response.json(projets)
          : Response.json(accueil as unknown as Accueil_),
    ),
  )
  vi.stubGlobal('fetch', f)
  render(<App />)
  return f
}
const dans = () => within(document.querySelector('dialog')!)
const ouvrir = async () => {
  await screen.findByText('Dans 46 jours')
  fireEvent.keyDown(window, { key: 'k', metaKey: true })
  await screen.findByRole('combobox')
  return document.querySelector('dialog')!
}

test('⌘K ouvre la palette ; Ctrl+K aussi ; aucun style inline, palette ouverte', async () => {
  monter()
  const dialog = await ouvrir()
  expect(dialog.open).toBe(true)
  expect(await dans().findByText('Minishell')).toBeTruthy()
  expect(screen.getByText('NAVIGATION')).toBeTruthy()
  expect(document.querySelectorAll('[style]').length).toBe(0)
  expect(document.querySelectorAll('style').length).toBe(0)
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(document.querySelector('dialog')).toBeNull()
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
  await screen.findByRole('combobox')
  expect(document.querySelector('dialog')!.open).toBe(true)
})

test('« minish » filtre sur Minishell', async () => {
  monter()
  await ouvrir()
  await dans().findByText('Minishell')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'minish' } })
  expect(dans().getByText('Minishell')).toBeTruthy()
  expect(dans().queryByText('Philosophers')).toBeNull()
  expect(dans().queryByText('NAVIGATION')).toBeNull()
})

test('« Classement » ouvre 42ranking dans un nouvel onglet et ferme la palette', async () => {
  const ouvrirFenetre = vi.fn()
  vi.stubGlobal('open', ouvrirFenetre)
  monter()
  await ouvrir()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'classement' } })
  fireEvent.click(screen.getByRole('option', { name: /Classement.*42ranking\.fr/ }))
  expect(ouvrirFenetre).toHaveBeenCalledWith('https://42ranking.fr/', '_blank', 'noopener')
  expect(document.querySelector('dialog')).toBeNull()
})

test('↵ sur l’item Objectif RNCP navigue vers /projets et ferme', async () => {
  monter()
  await ouvrir()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'objectif' } })
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
  await vi.waitFor(() => expect(location.pathname).toBe('/projets'))
  expect(document.querySelector('dialog')).toBeNull()
})

test('« ajouter à mon plan » : navigue vers /projets avec l’état { ajouter: <slug> }', async () => {
  monter()
  await ouvrir()
  await dans().findAllByText('NetPractice')
  // NetPractice est hors du catalogue RNCP : le simulateur l'ignorerait, la palette ne le propose pas.
  expect(screen.queryByRole('option', { name: /NetPractice.*ajouter à mon plan/ })).toBeNull()
  fireEvent.click(screen.getByRole('option', { name: /ft_hangouts.*ajouter à mon plan/ }))
  await vi.waitFor(() => expect(location.pathname + location.search).toBe('/projets'))
  expect((history.state as { usr?: unknown }).usr).toEqual({ ajouter: '42cursus-ft_hangouts' })
})

test('choisir un projet navigue vers /comprendre/<slug> ; plus d’« ouvrir ↗ »', async () => {
  monter()
  await ouvrir()
  await dans().findByText('Minishell')
  expect(screen.queryByText('ouvrir ↗')).toBeNull()
  fireEvent.click(screen.getByRole('option', { name: /Minishell.*comprendre/ }))
  await vi.waitFor(() => expect(location.pathname).toBe('/comprendre/42cursus-minishell'))
  expect(document.querySelector('dialog')).toBeNull()
})

test('↓ déplace la sélection d’une entrée, ↑ revient', async () => {
  monter()
  await ouvrir()
  const champ = screen.getByRole('combobox')
  const actif = () => dans().getAllByRole('option').findIndex((o) => o.getAttribute('aria-selected') === 'true')
  expect(actif()).toBe(0)
  fireEvent.keyDown(champ, { key: 'ArrowDown' })
  expect(actif()).toBe(1)
  fireEvent.keyDown(champ, { key: 'ArrowUp' })
  expect(actif()).toBe(0)
})

// Recette : la liste defile pour garder visible l'entree choisie au clavier.
test('↓ fait défiler la liste jusqu’à l’entrée choisie', async () => {
  const vus: string[] = []
  const origine = Element.prototype.scrollIntoView
  Element.prototype.scrollIntoView = function (this: Element) {
    vus.push(this.id)
  }
  try {
    monter()
    await ouvrir()
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
    const deuxieme = dans().getAllByRole('option')[1]!
    expect(vus).toEqual([deuxieme.id])
  } finally {
    Element.prototype.scrollIntoView = origine
  }
})

test('un clic hors du panneau ferme', async () => {
  monter()
  const dialog = await ouvrir()
  fireEvent.click(dialog)
  expect(document.querySelector('dialog')).toBeNull()
})

test('le bouton de la barre haute ouvre la palette', async () => {
  monter()
  await screen.findByText('Dans 46 jours')
  fireEvent.click(screen.getByRole('button', { name: 'Chercher un projet' }))
  await screen.findByRole('combobox')
})

test('esc rend le focus au bouton qui avait ouvert la palette', async () => {
  monter()
  await screen.findByText('Dans 46 jours')
  const bouton = screen.getByRole('button', { name: 'Chercher un projet' })
  bouton.focus()
  fireEvent.click(bouton)
  const dialog = await screen.findByRole('combobox').then(() => document.querySelector('dialog')!)
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(document.querySelector('dialog')).toBeNull()
  expect(document.activeElement).toBe(bouton)
})

test('⌘K sans session (Connexion) : pas de palette, pas de preventDefault', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('', { status: 401 }))))
  render(<App />)
  await screen.findByText('Continuer avec 42')
  const evt = new KeyboardEvent('keydown', { key: 'k', metaKey: true, cancelable: true })
  window.dispatchEvent(evt)
  expect(evt.defaultPrevented).toBe(false)
  expect(document.querySelector('dialog')).toBeNull()
})

test('App : /api/accueil en 401 et /api/me en 401 ramènent à Connexion', async () => {
  let n = 0
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/me' ? (n++ === 0 ? Response.json(me) : new Response('', { status: 401 })) : new Response('', { status: 401 }),
      ),
    ),
  )
  render(<App />)
  expect(await screen.findByText('Continuer avec 42')).toBeTruthy()
  await act(async () => {})
})

// --- États : projets en lecture, aucun résultat, projets en échec ---

const monterAvec = (projetsReponse: () => Promise<Response>) => {
  const f = vi.fn((url: string) =>
    url === '/api/projets' ? projetsReponse() : Promise.resolve(url === '/api/me' ? Response.json(me) : Response.json(accueil as unknown as Accueil_)),
  )
  vi.stubGlobal('fetch', f)
  render(<App />)
  return f
}

test('projets en lecture : deux barres sous « PROJETS », la navigation reste utilisable, aucun style', async () => {
  monterAvec(() => new Promise(() => {}))
  const dialog = await ouvrir()
  expect(dans().getByText('PROJETS')).toBeTruthy()
  expect(dialog.querySelectorAll('.bg-rule.h-3')).toHaveLength(2)
  expect(document.querySelectorAll('[style]').length).toBe(0)
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'comprendre' } })
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
  await vi.waitFor(() => expect(location.pathname).toBe('/comprendre'))
})

test('aucun résultat : « Rien pour « q ». » et ce sur quoi porte la recherche', async () => {
  monter()
  await ouvrir()
  await dans().findByText('Minishell')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'transcendance' } })
  const rien = dans().getByText(/^Rien pour/)
  expect(rien.textContent).toBe('Rien pour «\u00A0transcendance\u00A0».')
  expect(rien.className).toContain('break-words')
  expect(rien.closest('[role="listbox"]')).toBeNull()
  expect(dans().getByText('La recherche porte sur tes projets, les concepts de Comprendre et les pages d’Horizon.')).toBeTruthy()
  expect(dans().queryByText('Rien ne correspond.')).toBeNull()
  expect(document.querySelectorAll('[style]').length).toBe(0)
})

test('projets en échec : on le dit, « Réessayer » relit /api/projets, la navigation reste là', async () => {
  let n = 0
  const f = monterAvec(() => Promise.resolve(n++ === 0 ? new Response('', { status: 503 }) : Response.json(projets)))
  await ouvrir()
  expect(await dans().findByText('Impossible de charger tes projets.')).toBeTruthy()
  expect(dans().getByText('NAVIGATION')).toBeTruthy()
  expect(dans().getByRole('option', { name: 'Comprendre' })).toBeTruthy()
  expect(document.querySelectorAll('[style]').length).toBe(0)
  // Hors de la listbox : aucun bouton parmi les options.
  expect(dans().getByRole('listbox').querySelector('button')).toBeNull()
  fireEvent.click(dans().getByRole('button', { name: 'Réessayer' }))
  // Le bouton disparait pendant la lecture : le focus revient au champ.
  expect(document.activeElement).toBe(screen.getByRole('combobox'))
  expect(await dans().findByText('Minishell')).toBeTruthy()
  expect(f.mock.calls.filter(([u]) => u === '/api/projets')).toHaveLength(2)
  expect(dans().queryByText('Impossible de charger tes projets.')).toBeNull()
})

test('projets en 401 : la session a expiré, retour à la Connexion avec l’avis', async () => {
  let n = 0
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/me'
          ? n++ === 0
            ? Response.json(me)
            : new Response('', { status: 401 })
          : url === '/api/projets'
            ? new Response('', { status: 401 })
            : Response.json(accueil as unknown as Accueil_),
      ),
    ),
  )
  render(<App />)
  await ouvrir()
  expect(await screen.findByText('Ta session a expiré.')).toBeTruthy()
  expect(screen.queryByText('Impossible de charger tes projets.')).toBeNull()
})

test('« ajouter à mon plan » depuis /projets : remplace l’entrée d’historique', async () => {
  history.pushState({}, '', '/projets')
  const avant = history.length
  monter()
  await screen.findByText('Inscriptible maintenant · 4')
  fireEvent.keyDown(window, { key: 'k', metaKey: true })
  await screen.findByRole('combobox')
  await dans().findAllByText('ft_hangouts')
  fireEvent.click(screen.getByRole('option', { name: /ft_hangouts.*ajouter à mon plan/ }))
  await vi.waitFor(() => expect(document.querySelector('dialog')).toBeNull())
  expect(history.length).toBe(avant)
})

test('App : incident sur 503, puis Réessayer relit /api/me', async () => {
  const f = vi.fn((url: string) => Promise.resolve(url === '/api/me' ? Response.json(me) : Response.json(accueil as unknown as Accueil_)))
  f.mockResolvedValueOnce(new Response('', { status: 503 }))
  vi.stubGlobal('fetch', f)
  render(<App />)
  expect(await screen.findByText('L’intra ne répond pas.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer maintenant' }))
  expect(await screen.findByText('Dans 46 jours')).toBeTruthy()
})

// --- Concepts de Comprendre ---

const listeDocs = {
  projets: [
    {
      projet: 'get_next_line',
      titre: 'get_next_line',
      concepts: [
        { slug: 'vue-ensemble', titre: "Vue d'ensemble", disponible: true },
        { slug: 'variables-static', titre: 'Les variables static', disponible: true },
        { slug: 'bonus-plusieurs-fd', titre: 'Bonus : plusieurs fd', disponible: false },
      ],
    },
  ],
}
const monterDocs = () => {
  const f = vi.fn((url: string) =>
    Promise.resolve(
      url === '/api/me'
        ? Response.json(me)
        : url === '/api/projets'
          ? Response.json(projets)
          : url === '/api/docs'
            ? Response.json(listeDocs)
            : Response.json(accueil as unknown as Accueil_),
    ),
  )
  vi.stubGlobal('fetch', f)
  render(<App />)
}

test('« static » trouve le concept de get_next_line et y mène ; un concept indisponible n est pas proposé', async () => {
  monterDocs()
  await ouvrir()
  await dans().findByText('Minishell')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'static' } })
  expect(dans().getByText('CONCEPTS')).toBeTruthy()
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
  await vi.waitFor(() => expect(location.pathname).toBe('/comprendre/get_next_line/variables-static'))
})

test('le nom du projet trouve ses concepts ; les concepts ne s affichent pas sans recherche', async () => {
  monterDocs()
  await ouvrir()
  await dans().findByText('get_next_line')
  expect(dans().queryByText('Les variables static')).toBeNull()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'get_next' } })
  expect(dans().getByText('Les variables static')).toBeTruthy()
  expect(dans().queryByText('Bonus : plusieurs fd')).toBeNull()
})

test('l action n est pas cherchée : « comprendre » ne liste plus tous les projets', async () => {
  monterDocs()
  await ouvrir()
  await dans().findByText('Minishell')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'comprendre' } })
  expect(dans().queryByText('Minishell')).toBeNull()
  expect(dans().getByRole('option', { name: 'Comprendre' })).toBeTruthy()
})
