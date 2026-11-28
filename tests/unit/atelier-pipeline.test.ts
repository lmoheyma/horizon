import { expect, test } from 'vitest'
import { decouper } from '../../src/web/docs/ateliers/pipeline.js'

const SYNTAXE = "syntax error near unexpected token `|'"

test('decouper : trois commandes, nom et args', () => {
  const r = decouper('cat f | grep a | wc -l')
  expect(r).toEqual({ ok: true, commandes: [{ nom: 'cat', args: 'f' }, { nom: 'grep', args: 'a' }, { nom: 'wc', args: '-l' }] })
})

test('decouper : commande seule sans args', () => {
  expect(decouper('ls')).toEqual({ ok: true, commandes: [{ nom: 'ls', args: '' }] })
})

test.each(['ls |', '| ls', 'ls | | wc'])('decouper : commande vide (%s)', (l) => {
  expect(decouper(l)).toEqual({ ok: false, erreur: SYNTAXE })
})

test('decouper : || est du bonus', () => {
  expect(decouper('ls || wc')).toEqual({ ok: false, erreur: '|| est un opérateur du bonus, pas un pipe' })
})

test('decouper : && est du bonus', () => {
  expect(decouper('ls && wc')).toEqual({ ok: false, erreur: '&& est un opérateur du bonus, pas un pipe' })
})

test('decouper : ||| est une erreur de syntaxe comme bash', () => {
  expect(decouper('ls |||')).toEqual({ ok: false, erreur: SYNTAXE })
})

test('decouper : ligne vide', () => {
  expect(decouper('')).toEqual({ ok: true, commandes: [] })
  expect(decouper('   ')).toEqual({ ok: true, commandes: [] })
})
