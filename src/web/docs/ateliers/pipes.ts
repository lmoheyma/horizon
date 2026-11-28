export type Bouts = { parentLecture: boolean; parentEcriture: boolean; childLecture: boolean; childEcriture: boolean }
export type Issue = 'inerte' | 'rien_ne_part' | 'sigpipe' | 'personne_ne_lit' | 'bloque' | 'eof'

export const APRES_FORK: Bouts = { parentLecture: true, parentEcriture: true, childLecture: true, childEcriture: true }
export const COMME_IL_FAUT: Bouts = { parentLecture: false, parentEcriture: true, childLecture: true, childEcriture: false }

const BLOQUE = 'blocked in read()'

// Le parent ecrit puis fait exit. Le reader ne recoit EOF que quand plus aucun write end n'est ouvert.
export function issue(b: Bouts): { issue: Issue; fuite: boolean; etatParent: string; etatChild: string } {
  const fuite = b.parentLecture
  if (!b.parentEcriture && !b.childLecture) return { issue: 'inerte', fuite, etatParent: 'exit 0', etatChild: 'exit 0' }
  if (!b.parentEcriture) return { issue: 'rien_ne_part', fuite, etatParent: 'exit 0', etatChild: b.childEcriture ? BLOQUE : 'exit 0' }
  if (!b.parentLecture && !b.childLecture) return { issue: 'sigpipe', fuite, etatParent: 'killed SIGPIPE', etatChild: 'exit 0' }
  if (!b.childLecture) return { issue: 'personne_ne_lit', fuite, etatParent: 'exit 0', etatChild: 'exit 0' }
  if (b.childEcriture) return { issue: 'bloque', fuite, etatParent: 'exit 0', etatChild: BLOQUE }
  return { issue: 'eof', fuite, etatParent: 'exit 0', etatChild: 'exit 0' }
}
