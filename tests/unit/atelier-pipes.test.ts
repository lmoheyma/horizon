import { expect, test } from 'vitest'
import { APRES_FORK, COMME_IL_FAUT, issue } from '../../src/web/docs/ateliers/pipes.js'

const b = (parentLecture: boolean, parentEcriture: boolean, childLecture: boolean, childEcriture: boolean) =>
  ({ parentLecture, parentEcriture, childLecture, childEcriture })

test('parent sans write end : rien ne part', () => {
  expect(issue(b(false, false, true, true))).toEqual({ issue: 'rien_ne_part', fuite: false, etatParent: 'exit 0', etatChild: 'blocked in read()' })
  expect(issue(b(true, false, true, false))).toEqual({ issue: 'rien_ne_part', fuite: true, etatParent: 'exit 0', etatChild: 'exit 0' })
})

test('plus aucun read end : SIGPIPE', () => {
  expect(issue(b(false, true, false, true))).toEqual({ issue: 'sigpipe', fuite: false, etatParent: 'killed SIGPIPE', etatChild: 'exit 0' })
})

test('seul le parent garde un read end : personne ne lit', () => {
  expect(issue(b(true, true, false, false))).toEqual({ issue: 'personne_ne_lit', fuite: true, etatParent: 'exit 0', etatChild: 'exit 0' })
})

test('le child garde son write end : bloque', () => {
  expect(issue(b(false, true, true, true))).toEqual({ issue: 'bloque', fuite: false, etatParent: 'exit 0', etatChild: 'blocked in read()' })
})

test('sinon EOF', () => {
  expect(issue(b(true, true, true, false))).toEqual({ issue: 'eof', fuite: true, etatParent: 'exit 0', etatChild: 'exit 0' })
})

test('presets', () => {
  expect(APRES_FORK).toEqual(b(true, true, true, true))
  expect(COMME_IL_FAUT).toEqual(b(false, true, true, false))
  expect(issue(APRES_FORK)).toMatchObject({ issue: 'bloque', fuite: true })
  expect(issue(COMME_IL_FAUT)).toMatchObject({ issue: 'eof', fuite: false })
})

test('ni write end parent ni read end child : inerte', () => {
  expect(issue(b(true, false, false, true))).toEqual({ issue: 'inerte', fuite: true, etatParent: 'exit 0', etatChild: 'exit 0' })
  expect(issue(b(false, false, false, false))).toEqual({ issue: 'inerte', fuite: false, etatParent: 'exit 0', etatChild: 'exit 0' })
})
