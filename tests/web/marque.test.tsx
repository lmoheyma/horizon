import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Marque } from '../../src/web/composants/Marque'

afterEach(cleanup)

test('Marque : les deux chemins du mark et le nom', () => {
  const { container } = render(<Marque />)
  const d = [...container.querySelectorAll('path')].map((p) => p.getAttribute('d'))
  expect(d).toEqual(['M6.11 26 A18 18 0 1 1 41.89 26 Z', 'M7.42 31 A18 18 0 0 0 40.58 31 Z'])
  expect(container.textContent).toContain('Horizon')
})
