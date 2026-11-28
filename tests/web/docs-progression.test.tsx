import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { DocsProjet } from '../../src/partage/docs'
import { lireEtats, marquer, progressionProjet } from '../../src/web/docs/progression'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

test('marquer lu puis lireEtats renvoie lu', () => {
  marquer('a', 'minishell/pipes', 'lu')
  expect(lireEtats('a')['minishell/pipes']).toBe('lu')
})

test('compris ne redescend jamais a lu', () => {
  marquer('a', 'minishell/pipes', 'compris')
  marquer('a', 'minishell/pipes', 'lu')
  expect(lireEtats('a')['minishell/pipes']).toBe('compris')
})

test('deux logins ne se voient pas', () => {
  marquer('a', 'minishell/pipes', 'lu')
  expect(lireEtats('b')).toEqual({})
})

test('stockage sous la clef horizon:docs:<login> au format { lus, compris }', () => {
  marquer('a', 'minishell/pipes', 'lu')
  marquer('a', 'minishell/fork', 'compris')
  expect(JSON.parse(localStorage.getItem('horizon:docs:a')!)).toEqual({ lus: ['minishell/pipes'], compris: ['minishell/fork'] })
})

test('JSON corrompu : lireEtats renvoie {}', () => {
  localStorage.setItem('horizon:docs:a', '{pas du json')
  expect(lireEtats('a')).toEqual({})
})

test('getItem qui leve : lireEtats renvoie {}', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error() })
  expect(lireEtats('a')).toEqual({})
})

test('setItem qui leve : marquer ne leve pas', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error() })
  expect(() => marquer('a', 'minishell/pipes', 'lu')).not.toThrow()
})

test('getItem qui leve : marquer n\'ecrit pas (pas d\'ecrasement)', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error() })
  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  marquer('a', 'minishell/pipes', 'lu')
  expect(setItem).not.toHaveBeenCalled()
})

test('entrees non textuelles ignorees a la lecture', () => {
  localStorage.setItem('horizon:docs:a', JSON.stringify({ lus: [1, 'minishell/pipes', {}], compris: [] }))
  expect(lireEtats('a')).toEqual({ 'minishell/pipes': 'lu' })
})

const projet: DocsProjet = {
  projet: 'minishell',
  titre: 'minishell',
  concepts: [
    { slug: 'vue-ensemble', titre: 'Vue d’ensemble', disponible: true },
    { slug: 'pipes', titre: 'File descriptors et pipes', disponible: true },
    { slug: 'redirections', titre: 'Redirections', disponible: false },
  ],
  outils: [],
}

test('progressionProjet : etats vides', () => {
  expect(progressionProjet(projet, {})).toEqual({ compris: 0, total: 2, reprendre: { slug: 'pipes', titre: 'File descriptors et pipes' }, toutCompris: false })
})

test('progressionProjet : tout le disponible compris', () => {
  expect(progressionProjet(projet, { 'minishell/pipes': 'compris' })).toEqual({ compris: 1, total: 2, reprendre: null, toutCompris: true })
})
