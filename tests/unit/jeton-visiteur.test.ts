import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { ecrireVariableEnv, jetonVisiteur } from '../../scripts/jeton-visiteur.js'

const fichier = (contenu: string) => {
  const f = join(mkdtempSync(join(tmpdir(), 'jv-')), '.env')
  writeFileSync(f, contenu)
  return f
}

test('remplace la ligne existante, le reste intact, mode 600', () => {
  const f = fichier('A=1\nX=vieux\nB=deux=2\n')
  ecrireVariableEnv(f, 'X', 'neuf')
  expect(readFileSync(f, 'utf8')).toBe('A=1\nX=neuf\nB=deux=2\n')
  expect(statSync(f).mode & 0o777).toBe(0o600)
})

test('remplace la ligne commentee', () => {
  const f = fichier('A=1\n# X=\nB=2\n')
  ecrireVariableEnv(f, 'X', 'neuf')
  expect(readFileSync(f, 'utf8')).toBe('A=1\nX=neuf\nB=2\n')
})

test('ajoute quand absente', () => {
  const f = fichier('A=1\n')
  ecrireVariableEnv(f, 'X', 'neuf')
  expect(readFileSync(f, 'utf8')).toBe('A=1\nX=neuf\n')
})

test('jetonVisiteur : variable manquante leve une erreur claire', () => {
  expect(() => jetonVisiteur({})).toThrow(/FT_VISITOR_ACCESS_TOKEN/)
})
