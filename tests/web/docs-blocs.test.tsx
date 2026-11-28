import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { BlocDoc } from '../../src/web/docs/Blocs'
import { Texte } from '../../src/web/docs/Texte'
import type { Bloc } from '../../src/partage/docs'

afterEach(cleanup)

const pred: Bloc = {
  type: 'prediction', id: 'p1', terminal: 'bash', commande: 'ls -l /proc/$$/fd', placeholder: 'Nombre de fd',
  sortie: 'lrwx 0 -> /dev/pts/1', surligner: ['0'], explication: 'stdin pointe vers ton `terminal`.', verif: null,
}

test('Texte : code et strong', () => {
  const { container } = render(<Texte texte={'voir `pipefd[0]` et **EOF**'} />)
  expect(container.querySelector('code')?.textContent).toBe('pipefd[0]')
  expect(container.querySelector('strong')?.textContent).toBe('EOF')
  expect(container.querySelector('[style]')).toBeNull()
})

test('Texte : seules les URL https deviennent des liens', () => {
  const a = render(<Texte texte="[man](javascript:alert(1))" />)
  expect(a.container.querySelector('a')).toBeNull()
  cleanup()
  const b = render(<Texte texte="[man](https://man7.org)" />)
  const l = b.container.querySelector('a')!
  expect(l.getAttribute('href')).toBe('https://man7.org')
  expect(l.getAttribute('target')).toBe('_blank')
  expect(l.getAttribute('rel')).toBe('noopener noreferrer')
})

test('Texte : lien interne /comprendre/ en Link, externe inchange, autre cible en texte', () => {
  const { container } = render(<MemoryRouter><Texte texte="[fork](/comprendre/minishell/processes), [man](https://man7.org) et [x](/autre/page)" /></MemoryRouter>)
  const liens = container.querySelectorAll('a')
  expect(liens).toHaveLength(2)
  expect(liens[0].getAttribute('href')).toBe('/comprendre/minishell/processes')
  expect(liens[0].getAttribute('target')).toBeNull()
  expect(liens[0].className).toBe(liens[1].className)
  expect(liens[1].getAttribute('href')).toBe('https://man7.org')
  expect(liens[1].getAttribute('target')).toBe('_blank')
  expect(container.textContent).toContain('et x')
})

test('BlocPrediction : revele a Entree', () => {
  const { container } = render(<BlocDoc bloc={pred} />)
  expect(container.querySelector('[style]')).toBeNull()
  expect(screen.queryByText(/lrwx/)).toBeNull()
  const champ = screen.getByPlaceholderText('Nombre de fd')
  fireEvent.change(champ, { target: { value: '3 fd' } })
  fireEvent.keyDown(champ, { key: 'Enter' })
  expect(container.textContent).toContain('Ta prédiction\u00A0: «\u00A03 fd\u00A0»')
  expect(container.textContent).toContain('lrwx')
  expect((screen.getByRole('button', { name: 'Réponse affichée' }) as HTMLButtonElement).disabled).toBe(true)
  expect(container.querySelector('[style]')).toBeNull()
})

test('BlocPrediction : sans saisie, pas de ligne prediction', () => {
  const { container } = render(<BlocDoc bloc={pred} />)
  fireEvent.click(screen.getByRole('button', { name: "J'ai testé" }))
  expect(container.textContent).not.toContain('Ta prédiction')
  expect(container.textContent).toContain('lrwx')
})

test('BlocCommande : Copier', () => {
  vi.useFakeTimers()
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.assign(navigator, { clipboard: { writeText } })
  const { container } = render(<BlocDoc bloc={{ type: 'commande', terminal: 'bash', commande: 'man 2 pipe' }} />)
  fireEvent.click(screen.getByRole('button', { name: /Copier/ }))
  expect(writeText).toHaveBeenCalledWith('man 2 pipe')
  expect(container.textContent).toContain('Copié')
  expect(container.querySelector('[style]')).toBeNull()
  vi.useRealTimers()
})

test('Etapes, encadre, titre, atelier : pas de style, etape faite apres revelation', () => {
  const { container } = render(
    <>
      <BlocDoc bloc={{ type: 'etapes', etapes: [{ titre: 'Un', texte: 'x', prediction: pred as never }] }} />
      <BlocDoc bloc={{ type: 'encadre', ton: 'astuce', texte: '**ok**' }} />
      <BlocDoc bloc={{ type: 'titre', id: 't', texte: 'Titre' }} />
      <BlocDoc bloc={{ type: 'atelier', atelier: 'pipes' }} />
    </>,
  )
  fireEvent.click(screen.getByRole('button', { name: "J'ai testé" }))
  expect(container.querySelector('[data-fait="true"]')).not.toBeNull()
  expect(container.querySelector('h2#t')).not.toBeNull()
  expect(container.querySelector('[style]')).toBeNull()
})
