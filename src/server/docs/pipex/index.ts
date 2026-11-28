// Index du projet pipex : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { bonusHereDoc } from './bonus-here-doc.js'
import { bonusPlusieursPipes } from './bonus-plusieurs-pipes.js'
import { comparerABash } from './comparer-a-bash.js'
import { dup2EtFichiers } from './dup2-et-fichiers.js'
import { erreursEtExitStatus } from './erreurs-et-exit-status.js'
import { execveArgvEtPath } from './execve-argv-et-path.js'
import { pipeEtFdAFermer } from './pipe-et-fd-a-fermer.js'
import { processesEtWaitpid } from './processes-et-waitpid.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesPipex: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'comparer-a-bash': comparerABash, 'processes-et-waitpid': processesEtWaitpid, 'pipe-et-fd-a-fermer': pipeEtFdAFermer, 'dup2-et-fichiers': dup2EtFichiers, 'execve-argv-et-path': execveArgvEtPath, 'erreurs-et-exit-status': erreursEtExitStatus, 'bonus-plusieurs-pipes': bonusPlusieursPipes, 'bonus-here-doc': bonusHereDoc }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['comparer-a-bash', 'Bash comme référence'],
  ['processes-et-waitpid', 'fork et waitpid'],
  ['pipe-et-fd-a-fermer', 'Le pipe et les fd à fermer'],
  ['dup2-et-fichiers', 'dup2, file1 et file2'],
  ['execve-argv-et-path', 'execve, argv et PATH'],
  ['erreurs-et-exit-status', 'Erreurs et exit status'],
  ['bonus-plusieurs-pipes', `Bonus${N}: plusieurs pipes`],
  ['bonus-here-doc', `Bonus${N}: here_doc`],
]

export const indexPipex: DocsProjet = {
  projet: 'pipex',
  titre: 'pipex',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesPipex })),
  outils: [
    { titre: 'tester michmos', url: 'https://github.com/michmos/42_pipex_tester' },
    { titre: 'tester vfurmane', url: 'https://github.com/vfurmane/pipex-tester' },
    { titre: 'man bash(1)', url: 'https://manpages.ubuntu.com/manpages/jammy/man1/bash.1.html' },
    { titre: 'man pipe(7)', url: 'https://manpages.ubuntu.com/manpages/jammy/man7/pipe.7.html' },
    { titre: 'codequoi, processus fils', url: 'https://www.codequoi.com/creer-et-tuer-des-processus-fils-en-c/' },
    { titre: 'codequoi, pipe', url: 'https://www.codequoi.com/pipe-une-methode-de-communication-inter-processus/' },
  ],
}
