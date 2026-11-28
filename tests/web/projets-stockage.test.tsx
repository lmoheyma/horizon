import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ecrireObjectif, ecrirePlan, lireObjectif, lirePlan } from '../../src/web/projets/stockage'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

test('objectif et plan font l aller-retour pour un login', () => {
  ecrireObjectif('lmoheyma', 'rncp7-data')
  ecrirePlan('lmoheyma', { 'libft': 125, 'minishell': 80 })
  expect(lireObjectif('lmoheyma')).toBe('rncp7-data')
  expect(lirePlan('lmoheyma')).toEqual({ libft: 125, minishell: 80 })
  expect(localStorage.getItem('horizon:objectif:lmoheyma')).toBe('rncp7-data')
  expect(JSON.parse(localStorage.getItem('horizon:plan:lmoheyma')!)).toEqual({ libft: 125, minishell: 80 })
})

test('deux logins sont isoles', () => {
  ecrireObjectif('alice', 'rncp6-web')
  ecrirePlan('alice', { libft: 80 })
  ecrireObjectif('bob', 'rncp7-sys')
  expect(lireObjectif('alice')).toBe('rncp6-web')
  expect(lirePlan('alice')).toEqual({ libft: 80 })
  expect(lireObjectif('bob')).toBe('rncp7-sys')
  expect(lirePlan('bob')).toEqual({})
})

test('rien d enregistre : objectif null, plan vide', () => {
  expect(lireObjectif('nobody')).toBeNull()
  expect(lirePlan('nobody')).toEqual({})
})

test('objectif hors des quatre options : null', () => {
  localStorage.setItem('horizon:objectif:lmoheyma', 'rncp5-truc')
  expect(lireObjectif('lmoheyma')).toBeNull()
  localStorage.setItem('horizon:objectif:lmoheyma', '"rncp6-web"')
  expect(lireObjectif('lmoheyma')).toBeNull()
})

test('notes hors 80, 100, 125 et clefs vides ecartees a la lecture', () => {
  localStorage.setItem(
    'horizon:plan:lmoheyma',
    JSON.stringify({ libft: 100, minishell: 90, 'cub3d': 0, '': 125, 'push_swap': '100', 'so_long': null, 'fdf': 80 }),
  )
  expect(lirePlan('lmoheyma')).toEqual({ libft: 100, fdf: 80 })
})

test('plan qui n est pas un objet : vide', () => {
  localStorage.setItem('horizon:plan:lmoheyma', JSON.stringify([125, 100]))
  expect(lirePlan('lmoheyma')).toEqual({})
  localStorage.setItem('horizon:plan:lmoheyma', 'null')
  expect(lirePlan('lmoheyma')).toEqual({})
})

test('JSON corrompu : plan vide', () => {
  localStorage.setItem('horizon:plan:lmoheyma', '{pas du json')
  expect(lirePlan('lmoheyma')).toEqual({})
})

test('lecture qui leve : valeurs vides et aucune ecriture ensuite', () => {
  ecrirePlan('lmoheyma', { libft: 80 })
  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('denied')
  })
  expect(lireObjectif('lmoheyma')).toBeNull()
  expect(lirePlan('lmoheyma')).toEqual({})
  ecrirePlan('lmoheyma', { fdf: 100 })
  ecrireObjectif('lmoheyma', 'rncp6-app')
  expect(setItem).not.toHaveBeenCalled()
})

test('ecriture qui leve : pas de plantage', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })
  expect(() => ecrireObjectif('lmoheyma', 'rncp6-web')).not.toThrow()
  expect(() => ecrirePlan('lmoheyma', { libft: 100 })).not.toThrow()
})
