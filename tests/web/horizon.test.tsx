import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { dateCourte, Horizon } from '../../src/web/composants/Horizon'

afterEach(cleanup)

const cxSoleil = (c: HTMLElement) => Number(c.querySelector('circle[fill="url(#soleil)"]')!.getAttribute('cx'))

test('Horizon : libellé de fin au format court', () => {
  render(<Horizon fraction={0.5} dateFin="2026-12-07" />)
  expect(screen.getByText('7 DÉC.')).toBeTruthy()
})

test('Horizon : le soleil suit l’arc selon la fraction', () => {
  const debut = render(<Horizon fraction={0} dateFin={null} />)
  expect(cxSoleil(debut.container)).toBe(40)
  cleanup()
  const fin = render(<Horizon fraction={1} dateFin={null} />)
  expect(cxSoleil(fin.container)).toBe(700)
})

test('Horizon : sans date de fin, ni trou noir ni libellé', () => {
  const { container } = render(<Horizon fraction={0.5} dateFin={null} />)
  expect(container.querySelector('circle[fill="#07080D"]')).toBeNull()
  expect(container.textContent).toBe("AUJOURD'HUI")
})

test('Horizon : fraction hors bornes ou NaN restent sur l’arc', () => {
  for (const [fraction, x] of [[2, 700], [-1, 40], [Number.NaN, 40]] as const) {
    const { container } = render(<Horizon fraction={fraction} dateFin={null} />)
    expect(cxSoleil(container)).toBe(x)
    cleanup()
  }
})

test('dateCourte : date invalide -> tiret', () => {
  expect(dateCourte('n/a')).toBe('—')
  expect(dateCourte('2026-12-07')).toBe('7 DÉC.')
})

test('Horizon : soleil collé au trou noir, « AUJOURD’HUI » s’efface au profit de la date', () => {
  render(<Horizon fraction={0.95} dateFin="2026-10-27" />)
  expect(screen.queryByText("AUJOURD'HUI")).toBeNull()
  expect(screen.getByText('27 OCT.')).toBeTruthy()
  cleanup()
  render(<Horizon fraction={0.5} dateFin="2026-12-07" />)
  expect(screen.getByText("AUJOURD'HUI")).toBeTruthy()
})
