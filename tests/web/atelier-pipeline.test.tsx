import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { BlocDoc } from '../../src/web/docs/Blocs'

afterEach(cleanup)
const atelier = () => render(<BlocDoc bloc={{ type: 'atelier', atelier: 'pipeline' }} />)
const saisir = (v: string) => fireEvent.change(screen.getByRole('textbox', { name: /Commande/ }), { target: { value: v } })

test('premier rendu : sans style, exemple par defaut dessine', () => {
  const { container } = atelier()
  expect(container.querySelector('[style]')).toBeNull()
  expect(container.textContent).toContain('3 forks')
  expect(container.textContent).toContain('pipe 2')
})

test('ls -l | wc -l : 2 forks, 1 pipe, 2 fd', () => {
  const { container } = atelier()
  saisir('ls -l | wc -l')
  const t = container.textContent!
  expect(t).toContain('2 forks')
  expect(t).toContain('1 pipe')
  expect(t).not.toContain('1 pipes')
  expect(t).toContain('2 fd à fermer dans le parent')
})

test('ls : 1 fork, 0 pipe', () => {
  const { container } = atelier()
  saisir('ls')
  expect(container.textContent).toContain('1 fork')
  expect(container.textContent).not.toContain('1 forks')
  expect(container.textContent).toContain('0 pipe')
})

test('une puce remplit le champ', () => {
  atelier()
  fireEvent.click(screen.getByRole('button', { name: 'ls -l | wc -l' }))
  expect(screen.getByRole('textbox', { name: /Commande/ })).toHaveProperty('value', 'ls -l | wc -l')
})

test('erreur de syntaxe affichee comme bash, sans dessin', () => {
  const { container } = atelier()
  saisir('ls |')
  expect(screen.getByRole('alert').textContent).toContain("bash: syntax error near unexpected token `|'")
  expect(container.textContent).not.toContain('fork')
})

test('|| : message du bonus en francais', () => {
  atelier()
  saisir('ls || wc')
  expect(screen.getByRole('alert').textContent).toContain('|| est un opérateur du bonus, pas un pipe')
})

test('mention des quotes', () => {
  const { container } = atelier()
  expect(container.textContent).toContain('Les quotes ne sont pas interprétées ici.')
})
