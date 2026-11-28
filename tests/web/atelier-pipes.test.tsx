import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BlocDoc } from '../../src/web/docs/Blocs'

const reduire = (reduit: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduit }) as unknown as typeof window.matchMedia
}
const original = window.matchMedia
beforeEach(() => reduire(true))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.matchMedia = original
  const proto = SVGElement.prototype as unknown as Record<string, unknown>
  delete proto.getPointAtLength
  delete proto.getTotalLength
})

const atelier = () => render(<BlocDoc bloc={{ type: 'atelier', atelier: 'pipes' }} />)
const envoyer = () => screen.getByRole('button', { name: /Le parent écrit puis exit/ })
const compteurs = (c: HTMLElement) => c.querySelector('[data-compteurs]')!.textContent

test('etat initial : juste apres fork, 2 / 2, sans style', () => {
  const { container } = atelier()
  expect(container.querySelector('[style]')).toBeNull()
  expect(screen.getByRole('button', { name: 'Juste après fork()' }).getAttribute('aria-pressed')).toBe('true')
  expect(compteurs(container)).toContain('write ends ouverts 2')
  expect(compteurs(container)).toContain('read ends ouverts 2')
  expect(screen.getAllByRole('switch')).toHaveLength(4)
})

test('apres fork, le child reste bloque pour toujours', () => {
  const { container } = atelier()
  fireEvent.click(envoyer())
  expect(container.textContent).toContain('pour toujours')
  expect(container.querySelector('[data-etat="child"]')!.textContent).toContain('blocked in read()')
  expect(container.textContent).toContain('fd leak')
})

test('comme il faut : EOF', () => {
  const { container } = atelier()
  fireEvent.click(screen.getByRole('button', { name: 'Comme il faut' }))
  fireEvent.click(envoyer())
  expect(screen.getByText('EOF')).toBeTruthy()
  expect(container.textContent).not.toContain('fd leak')
})

test("interrupteur write end du child : aria-checked et compteur", () => {
  const { container } = atelier()
  const sw = screen.getByRole('switch', { name: 'write end du child' })
  fireEvent.click(sw)
  expect(sw.getAttribute('aria-checked')).toBe('false')
  expect(compteurs(container)).toContain('write ends ouverts 1')
  expect(screen.getByRole('button', { name: 'Juste après fork()' }).getAttribute('aria-pressed')).toBe('false')
})

test('deux clics rapides : un seul message recu', () => {
  reduire(false)
  const proto = SVGElement.prototype as unknown as Record<string, unknown>
  proto.getTotalLength = () => 100
  proto.getPointAtLength = (l: number) => ({ x: l, y: 0 })
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout'] })
  const { container } = atelier()
  fireEvent.click(envoyer())
  fireEvent.click(envoyer())
  expect(envoyer().getAttribute('aria-disabled')).toBe('true')
  expect(container.querySelectorAll('[data-jeton]')).toHaveLength(7)
  fireEvent.click(screen.getByRole('switch', { name: 'write end du child' }))
  expect(screen.getByRole('switch', { name: 'write end du child' }).getAttribute('aria-checked')).toBe('true')
  act(() => { vi.advanceTimersByTime(3000) })
  expect(container.querySelector('[data-recu]')!.textContent).toBe('bonjour')
  expect(envoyer().getAttribute('aria-disabled')).toBeNull()
  expect(container.textContent).toContain('pour toujours')
})

test('reduced motion avec getPointAtLength disponible : resultat immediat, aucun jeton', () => {
  const proto = SVGElement.prototype as unknown as Record<string, unknown>
  proto.getTotalLength = () => 100
  proto.getPointAtLength = (l: number) => ({ x: l, y: 0 })
  const { container } = atelier()
  fireEvent.click(envoyer())
  expect(container.querySelector('[data-recu]')!.textContent).toBe('bonjour')
  expect(container.textContent).toContain('pour toujours')
  expect(container.querySelector('[data-jeton]')).toBeNull()
  expect(envoyer().getAttribute('aria-disabled')).toBeNull()
})
