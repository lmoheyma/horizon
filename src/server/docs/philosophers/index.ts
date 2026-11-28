// Index du projet Philosophers : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { afficherSansMelanger } from './afficher-sans-melanger.js'
import { bonusProcessusSemaphores } from './bonus-processus-semaphores.js'
import { dataRaces } from './data-races.js'
import { deadlock } from './deadlock.js'
import { mutex } from './mutex.js'
import { outilsDataRaces } from './outils-data-races.js'
import { surveillerLaMort } from './surveiller-la-mort.js'
import { tempsEtUsleep } from './temps-et-usleep.js'
import { threads } from './threads.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesPhilosophers: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, threads, 'data-races': dataRaces, mutex, deadlock, 'temps-et-usleep': tempsEtUsleep, 'surveiller-la-mort': surveillerLaMort, 'afficher-sans-melanger': afficherSansMelanger, 'outils-data-races': outilsDataRaces, 'bonus-processus-semaphores': bonusProcessusSemaphores }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['threads', 'Threads'],
  ['data-races', 'Mémoire partagée et data race'],
  ['mutex', 'Mutex'],
  ['deadlock', 'Deadlock et famine'],
  ['temps-et-usleep', 'Mesurer le temps et dormir'],
  ['surveiller-la-mort', 'Surveiller la mort'],
  ['afficher-sans-melanger', 'Afficher sans mélanger les lignes'],
  ['outils-data-races', `Les outils${N}: helgrind, drd, ThreadSanitizer`],
  ['bonus-processus-semaphores', `Bonus${N}: processus et sémaphores`],
]

export const indexPhilosophers: DocsProjet = {
  projet: 'philosophers',
  titre: 'Philosophers',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesPhilosophers })),
  outils: [
    { titre: 'man pthreads(7)', url: 'https://manpages.ubuntu.com/manpages/jammy/man7/pthreads.7.html' },
    { titre: 'man pthread_mutex_lock(3posix)', url: 'https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3posix.html' },
    { titre: 'man usleep(3)', url: 'https://manpages.ubuntu.com/manpages/jammy/man3/usleep.3.html' },
    { titre: 'man sem_overview(7)', url: 'https://manpages.ubuntu.com/manpages/jammy/man7/sem_overview.7.html' },
    { titre: 'manuel Valgrind, Helgrind', url: 'https://valgrind.org/docs/manual/hg-manual.html#hg-manual.data-races' },
    { titre: 'LLNL, POSIX Threads Programming', url: 'https://hpc-tutorials.llnl.gov/posix/' },
  ],
}
