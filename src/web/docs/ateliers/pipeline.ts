export type Decoupe = { ok: true; commandes: { nom: string; args: string }[] } | { ok: false; erreur: string }

export const ERREUR_SYNTAXE = "syntax error near unexpected token `|'"
export const ERREUR_BONUS = (op: string) => `${op} est un opérateur du bonus, pas un pipe`

// ponytail: les quotes ne sont pas interpretees, "a|b" est coupe comme le reste.
export function decouper(ligne: string): Decoupe {
  if (ligne.includes('|||')) return { ok: false, erreur: ERREUR_SYNTAXE } // bash : le 3e | est le token fautif
  const op = ['||', '&&'].find((o) => ligne.includes(o))
  if (op) return { ok: false, erreur: ERREUR_BONUS(op) }
  if (!ligne.trim()) return { ok: true, commandes: [] }
  const morceaux = ligne.split('|').map((s) => s.trim())
  if (morceaux.some((s) => !s)) return { ok: false, erreur: ERREUR_SYNTAXE }
  return {
    ok: true,
    commandes: morceaux.map((s) => {
      const [nom, ...args] = s.split(/\s+/)
      return { nom, args: args.join(' ') }
    }),
  }
}
