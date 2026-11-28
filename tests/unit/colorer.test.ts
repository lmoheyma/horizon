import { expect, test } from 'vitest'
import { colorer } from '../../src/web/docs/colorer.js'

test('colorer : ls -l /proc/$$/fd', () => {
  expect(colorer('ls -l /proc/$$/fd')).toEqual([
    { genre: 'texte', texte: 'ls ' },
    { genre: 'flag', texte: '-l' },
    { genre: 'texte', texte: ' /proc/' },
    { genre: 'var', texte: '$$' },
    { genre: 'texte', texte: '/fd' },
  ])
})

test('colorer : operateurs, flags, variables', () => {
  const s = colorer('yes | head -1; echo ${PIPESTATUS[0]}')
  expect(s).toContainEqual({ genre: 'op', texte: '|' })
  expect(s).toContainEqual({ genre: 'flag', texte: '-1' })
  expect(s).toContainEqual({ genre: 'op', texte: ';' })
  expect(s).toContainEqual({ genre: 'var', texte: '${PIPESTATUS[0]}' })
})

test('colorer : la concatenation redonne l entree', () => {
  for (const c of ['ls -l /proc/$(pgrep -n cat)/fd', 'a && b || c >> f', 'cat << EOF', 'echo $? $NOM', 'man 2 pipe'])
    expect(colorer(c).map((x) => x.texte).join('')).toBe(c)
})

test('colorer : rien n est colore apres un heredoc', () => {
  const c = "cd \"$(mktemp -d)\" && cat > t.c <<'EOF'\nint\tmain(void)\n{\n\tif (1 > 0)\n\t\treturn (0);\n}\nEOF\ncc t.c && ./a.out"
  const s = colorer(c)
  const i = s.findIndex((x) => x.genre === 'op' && x.texte === '<<')
  expect(i).toBeGreaterThan(-1)
  expect(s.slice(i + 1).filter((x) => x.genre !== 'texte')).toEqual([])
  expect(s.map((x) => x.texte).join('')).toBe(c)
})

test('colorer : la premiere ligne d un heredoc reste coloree', () => {
  const ops = (c: string) => colorer(c).filter((x) => x.genre === 'op').map((x) => x.texte)
  expect(ops('cat << EOF > out')).toEqual(['<<', '>'])
  expect(ops('cat << a << b')).toEqual(['<<', '<<'])
  const c = 'cat << EOF > out\n$HOME | x > y\nEOF'
  const s = colorer(c)
  expect(s.filter((x) => x.genre !== 'texte').map((x) => x.texte)).toEqual(['<<', '>'])
  expect(s.at(-1)).toEqual({ genre: 'texte', texte: ' out\n$HOME | x > y\nEOF' })
  expect(s.map((x) => x.texte).join('')).toBe(c)
})
