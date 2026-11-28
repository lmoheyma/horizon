import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { DocsPage, DocsProjet } from '../../src/partage/docs'
import type { Me } from '../../src/partage/ecrans'
import { BarreHaute } from '../../src/web/composants/BarreHaute'
import { lireEtats } from '../../src/web/docs/progression'
import { ComprendreIndexEcran, ComprendrePageEcran, ComprendreProjetEcran } from '../../src/web/ecrans/Comprendre'
import { SessionProvider } from '../../src/web/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
beforeEach(() => {
  localStorage.clear()
  projets = liste
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }
const projet: DocsProjet = {
  projet: 'minishell',
  titre: 'minishell',
  concepts: [
    { slug: 'pipes', titre: 'File descriptors et pipes', disponible: true },
    { slug: 'redirections', titre: 'Redirections et dup2', disponible: false },
    { slug: 'vue-ensemble', titre: "Vue d'ensemble", disponible: true },
  ],
  outils: [{ titre: 'Sujet', url: 'https://example.com/sujet' }],
}
const page: DocsPage = {
  projet: 'minishell',
  slug: 'pipes',
  titre: 'File descriptors et pipes',
  intro: 'Un `pipe` relie deux processus.',
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man 2 pipe'],
  comprendre: [
    { type: 'titre', id: 'fd', texte: 'Les file descriptors' },
    { type: 'prediction', id: 'p1', terminal: 'bash', commande: 'ls /proc/$$/fd', placeholder: 'Nombre', sortie: 'SORTIE-REVELEE', surligner: [], explication: 'e', verif: null },
    { type: 'texte', texte: 'Un fd est un entier.' },
  ],
  essaie: [{ type: 'texte', texte: 'Teste dans ton terminal.' }],
  verifie: [
    { question: 'Q1 ?', options: ['a', 'b'], bonne: 0, explication: 'x', revoir: null },
    { question: 'Q2 ?', options: ['a', 'b'], bonne: 1, explication: 'y', revoir: 'fd' },
  ],
  defi: 'Ajoute un pipe.',
  precedent: null,
  suivant: { slug: 'redirections', titre: 'Redirections et dup2' },
}

// GET /api/docs : l'index de chaque projet (10 concepts comptes + « Vue d'ensemble »).
const liste = [{ projet: 'minishell', titre: 'minishell', concepts: [...Array.from({ length: 10 }, (_, i) => ({ slug: `c${i}`, titre: `Concept ${i}`, disponible: i === 0 })), { slug: 'vue-ensemble', titre: "Vue d'ensemble", disponible: true }] }]
let projets = liste
const monter = (url: string, recharger = () => {}) => {
  vi.stubGlobal('fetch', vi.fn((chemin: string) => {
    if (chemin === '/api/docs') return Promise.resolve(Response.json({ projets }))
    if (chemin === '/api/docs/minishell' || chemin === '/api/docs/42cursus-minishell') return Promise.resolve(Response.json(projet))
    if (chemin === '/api/docs/minishell/pipes') return Promise.resolve(Response.json(page))
    if (chemin === '/api/docs/minishell/401') return Promise.resolve(Response.json({ erreur: 'non_connecte' }, { status: 401 }))
    return Promise.resolve(Response.json({ erreur: 'introuvable' }, { status: 404 }))
  }))
  return render(
    <SessionProvider valeur={{ me, recharger }}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/comprendre" element={<ComprendreIndexEcran />} />
          <Route path="/comprendre/:projet" element={<ComprendreProjetEcran />} />
          <Route path="/comprendre/:projet/:slug" element={<ComprendrePageEcran />} />
        </Routes>
      </MemoryRouter>
    </SessionProvider>,
  )
}

test('page : h1, trois onglets, Comprendre sélectionné, clic sur Essaie', async () => {
  const { container } = monter('/comprendre/minishell/pipes')
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('File descriptors et pipes')
  expect(document.title).toMatch(/^File descriptors et pipes · .+ · Horizon$/)
  expect(container.querySelector('[style]')).toBeNull()
  const onglets = screen.getAllByRole('tab')
  expect(onglets.length).toBe(3)
  expect(screen.getByRole('tab', { name: /Comprendre/ }).getAttribute('aria-selected')).toBe('true')
  expect(screen.getByRole('tabpanel').textContent).toContain('Un fd est un entier.')
  expect(screen.getByRole('tab', { name: /Vérifie/ }).textContent).toContain('0/2')
  fireEvent.click(screen.getByRole('tab', { name: /Essaie/ }))
  expect(screen.getByRole('tab', { name: /Essaie/ }).getAttribute('aria-selected')).toBe('true')
  expect(screen.getByRole('tab', { name: /Comprendre/ }).getAttribute('aria-selected')).toBe('false')
  expect(screen.getByRole('tabpanel').textContent).toContain('Teste dans ton terminal.')
  expect(screen.getByText((_, el) => el?.textContent === 'Défi\u00A0: modification en correction' && el.tagName === 'P')).toBeTruthy()
})

test('la page marque minishell/pipes comme lu', async () => {
  monter('/comprendre/minishell/pipes')
  await screen.findByRole('heading', { level: 1 })
  expect(lireEtats('lmoheyma')['minishell/pipes']).toBe('lu')
})

test('nav : un concept non disponible n’est pas un lien et porte « bientôt »', async () => {
  monter('/comprendre/minishell/pipes')
  await screen.findByRole('heading', { level: 1 })
  expect(screen.queryByRole('link', { name: /Redirections et dup2/ })).toBeNull()
  const el = screen.getAllByText('Redirections et dup2')[0]!
  expect(el.closest('li')!.textContent).toContain('bientôt')
  expect(screen.getAllByRole('link', { name: /File descriptors et pipes/ }).length).toBeGreaterThan(0)
})

test('401 : recharger appelé une fois', async () => {
  const recharger = vi.fn()
  monter('/comprendre/minishell/401', recharger)
  await waitFor(() => expect(recharger).toHaveBeenCalledTimes(1))
})

test('404 : page introuvable et retour vers /comprendre/minishell', async () => {
  monter('/comprendre/minishell/zzz')
  await screen.findByText('Page introuvable.')
  expect(screen.getByRole('link', { name: 'Retour aux concepts de minishell' }).getAttribute('href')).toBe('/comprendre/minishell')
})

test('/comprendre liste minishell avec un lien', async () => {
  const { container } = monter('/comprendre')
  const lien = await screen.findByRole('link', { name: /minishell/ })
  expect(lien.getAttribute('href')).toBe('/comprendre/minishell')
  expect(container.querySelector('[style]')).toBeNull()
})

test('projet absent du registre : concepts en préparation, jamais « Page introuvable »', async () => {
  const { container } = monter('/comprendre/42cursus-call-me-maybe')
  await screen.findByText('Pas encore de fiches pour ce projet.')
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('call-me-maybe')
  expect(screen.getByRole('link', { name: 'Voir les projets disponibles' }).getAttribute('href')).toBe('/comprendre')
  expect(container.textContent).not.toContain('Page introuvable')
})

test('/comprendre/42cursus-minishell affiche l’index de minishell', async () => {
  const { container } = monter('/comprendre/42cursus-minishell')
  await screen.findByRole('link', { name: /^Commencer/ })
  expect(container.querySelector('main')!.textContent).not.toContain('Docs')
  expect(container.querySelector('[style]')).toBeNull()
})

test('page : fil d’Ariane « Comprendre », aucun « Docs »', async () => {
  const { container } = monter('/comprendre/minishell/pipes')
  await screen.findByRole('heading', { level: 1 })
  expect(screen.getAllByRole('link', { name: 'Comprendre' })[0]!.getAttribute('href')).toBe('/comprendre')
  expect(container.querySelector('main')!.textContent).not.toContain('Docs')
})

test('BarreHaute : Comprendre actif sur /comprendre/minishell/pipes, plus d’Aide', () => {
  render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/comprendre/minishell/pipes']}>
        <BarreHaute />
      </MemoryRouter>
    </SessionProvider>,
  )
  const lien = screen.getByRole('link', { name: 'Comprendre' })
  expect(lien.getAttribute('href')).toBe('/comprendre')
  expect(lien.getAttribute('aria-current')).toBe('page')
  expect(screen.queryByRole('link', { name: 'Aide' })).toBeNull()
})

test('onglets : une prédiction révélée reste révélée après Essaie puis Comprendre', async () => {
  monter('/comprendre/minishell/pipes')
  await screen.findByRole('heading', { level: 1 })
  fireEvent.click(screen.getByRole('button', { name: "J'ai testé" }))
  expect(screen.getByText(/SORTIE-REVELEE/).closest('[hidden]')).toBeNull()
  fireEvent.click(screen.getByRole('tab', { name: /Essaie/ }))
  fireEvent.click(screen.getByRole('tab', { name: /Comprendre/ }))
  expect(screen.getByText(/SORTIE-REVELEE/).closest('[hidden]')).toBeNull()
})

test('nav : « Vue d’ensemble » ne compte pas dans « n sur total compris »', async () => {
  monter('/comprendre/minishell/pipes')
  await screen.findByRole('heading', { level: 1 })
  expect(screen.getAllByText('0 sur 2 compris').length).toBeGreaterThan(0)
})

test('projet sans pages : le nom passé en state devient le titre', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json({ erreur: 'introuvable' }, { status: 404 }))))
  render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={[{ pathname: '/comprendre/42cursus-call-me-maybe', state: { nom: 'Call Me Maybe' } }]}>
        <Routes>
          <Route path="/comprendre/:projet" element={<ComprendreProjetEcran />} />
        </Routes>
      </MemoryRouter>
    </SessionProvider>,
  )
  await screen.findByText('Pas encore de fiches pour ce projet.')
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Call Me Maybe')
})

test('page de concept : le projet et la page sont demandés en même temps', async () => {
  const appels: string[] = []
  vi.stubGlobal('fetch', vi.fn((chemin: string) => {
    appels.push(chemin)
    return new Promise(() => {})
  }))
  render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={['/comprendre/minishell/pipes']}>
        <Routes>
          <Route path="/comprendre/:projet/:slug" element={<ComprendrePageEcran />} />
        </Routes>
      </MemoryRouter>
    </SessionProvider>,
  )
  await waitFor(() => expect(appels.sort()).toEqual(['/api/docs/minishell', '/api/docs/minishell/pipes']))
})

test('/comprendre : intro et une carte par projet avec sa progression', async () => {
  localStorage.setItem('horizon:docs:lmoheyma', JSON.stringify({ lus: [], compris: ['minishell/c0'] }))
  const { container } = monter('/comprendre')
  await screen.findByText('Choisis un projet pour travailler ses concepts, sans aucun corrigé.')
  const carte = screen.getByRole('link', { name: /minishell/ })
  expect(carte.getAttribute('href')).toBe('/comprendre/minishell')
  expect(carte.textContent).toContain('1 concept sur 10 compris')
  expect(container.querySelector('[style]')).toBeNull()
})

test('/comprendre : 0 concept sur 10 compris (singulier à zéro)', async () => {
  monter('/comprendre')
  expect((await screen.findByRole('link', { name: /minishell/ })).textContent).toContain('0 concept sur 10 compris')
})

test('/comprendre sans aucun projet : « Aucun projet n’a encore de pages. »', async () => {
  projets = []
  monter('/comprendre')
  await screen.findByText('Aucun projet n’a encore de pages.')
})

test('onglets de page : navigation clavier (ArrowRight / ArrowLeft / End) et ouverture directe via ?onglet=', async () => {
  monter('/comprendre/minishell/pipes?onglet=essaie')
  await screen.findByRole('heading', { level: 1 })
  expect(screen.getByRole('tab', { name: /Essaie/ }).getAttribute('aria-selected')).toBe('true')
  fireEvent.keyDown(screen.getByRole('tab', { name: /Essaie/ }), { key: 'ArrowRight' })
  expect(screen.getByRole('tab', { name: /Vérifie/ }).getAttribute('aria-selected')).toBe('true')
  fireEvent.keyDown(screen.getByRole('tab', { name: /Vérifie/ }), { key: 'Home' })
  expect(screen.getByRole('tab', { name: /Comprendre/ }).getAttribute('aria-selected')).toBe('true')
})

// Recette : « Revoir la section » change d'onglet PUIS fait defiler jusqu'a la section, visible, et y met le focus.
test('quiz : « Revoir la section » ouvre Comprendre, défile jusqu’à la section visible et y place le focus', async () => {
  const vus: { id: string; masque: boolean }[] = []
  const origine = Element.prototype.scrollIntoView
  Element.prototype.scrollIntoView = function (this: Element) {
    vus.push({ id: this.id, masque: this.closest('[hidden]') !== null })
  }
  try {
    monter('/comprendre/minishell/pipes?onglet=verifie')
    await screen.findByText('Question 1 sur 2')
    fireEvent.keyDown(window, { key: '1' })
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }))
    fireEvent.keyDown(window, { key: '1' })
    fireEvent.click(screen.getByRole('button', { name: 'Revoir la section' }))
    await vi.waitFor(() => expect(vus).toContainEqual({ id: 'fd', masque: false }))
    expect(document.activeElement?.id).toBe('fd')
    expect(screen.getByRole('tab', { name: 'Comprendre' }).getAttribute('aria-selected')).toBe('true')
  } finally {
    Element.prototype.scrollIntoView = origine
  }
})
