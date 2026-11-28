// Index du projet minishell : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { bonus } from './bonus.js'
import { builtins } from './builtins.js'
import { execve } from './execve.js'
import { exitStatus } from './exit-status.js'
import { heredoc } from './heredoc.js'
import { parsing } from './parsing.js'
import { pipes } from './pipes.js'
import { processes } from './processes.js'
import { redirections } from './redirections.js'
import { signals } from './signals.js'
import { vueEnsemble } from './vue-ensemble.js'

export const pagesMinishell: Record<string, DocsPage> = { 'vue-ensemble': vueEnsemble, processes, execve, pipes, redirections, heredoc, signals, parsing, builtins, 'exit-status': exitStatus, bonus }

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['processes', 'Processes, fork et wait'],
  ['execve', 'execve et la recherche dans le PATH'],
  ['pipes', 'File descriptors et pipes'],
  ['redirections', 'Redirections et dup2'],
  ['heredoc', 'Heredoc'],
  ['signals', 'Signals et le terminal'],
  ['parsing', 'Parsing\u00a0: lexer, quotes et expansion'],
  ['builtins', 'Builtins et l\'environnement'],
  ['exit-status', 'Exit status'],
  ['bonus', 'Bonus\u00a0: &&, || et wildcard'],
]

export const indexMinishell: DocsProjet = {
  projet: 'minishell',
  titre: 'minishell',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesMinishell })),
  outils: [
    { titre: 'tester LeaYeh', url: 'https://github.com/LeaYeh/42_minishell_tester' },
    { titre: 'feuille de correction (copie)', url: 'https://wormav.github.io/42_eval/Cursus/Minishell/index.html' },
    { titre: 'man7.org bash(1)', url: 'https://man7.org/linux/man-pages/man1/bash.1.html' },
    { titre: 'POSIX Shell Command Language', url: 'https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html' },
    { titre: 'GNU Bash, Shell Operation', url: 'https://www.gnu.org/software/bash/manual/html_node/Shell-Operation.html' },
    { titre: 'GNU Readline manual', url: 'https://tiswww.case.edu/php/chet/readline/readline.html' },
  ],
}
