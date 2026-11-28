// Index du projet minitalk : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { handlerAsyncSignalSafe } from './handler-async-signal-safe.js'
import { octetsEtBits } from './octets-et-bits.js'
import { processusEtPid } from './processus-et-pid.js'
import { sigactionEtHandler } from './sigaction-et-handler.js'
import { signauxEtKill } from './signaux-et-kill.js'
import { signauxNonMisEnFile } from './signaux-non-mis-en-file.js'
import { synchronisationAccuseReception } from './synchronisation-accuse-reception.js'
import { unicodeUtf8 } from './unicode-utf8.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesMinitalk: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'processus-et-pid': processusEtPid, 'signaux-et-kill': signauxEtKill, 'sigaction-et-handler': sigactionEtHandler, 'handler-async-signal-safe': handlerAsyncSignalSafe, 'signaux-non-mis-en-file': signauxNonMisEnFile, 'octets-et-bits': octetsEtBits, 'synchronisation-accuse-reception': synchronisationAccuseReception, 'unicode-utf8': unicodeUtf8 }

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['processus-et-pid', 'Processus et PID'],
  ['signaux-et-kill', 'Les signaux et kill'],
  ['sigaction-et-handler', 'sigaction et handler'],
  ['handler-async-signal-safe', 'Ce qu\'un handler peut faire'],
  ['signaux-non-mis-en-file', 'Les signaux ne font pas la queue'],
  ['octets-et-bits', 'Octets et bits'],
  ['synchronisation-accuse-reception', 'Se synchroniser'],
  ['unicode-utf8', 'Unicode et UTF-8'],
]

export const indexMinitalk: DocsProjet = {
  projet: 'minitalk',
  titre: 'minitalk',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesMinitalk })),
  outils: [
    { titre: 'tester ThibaudM13', url: 'https://github.com/ThibaudM13/minitalk-Tester' },
    { titre: 'man signal(7)', url: 'https://manpages.ubuntu.com/manpages/jammy/man7/signal.7.html' },
    { titre: 'man sigaction(2)', url: 'https://manpages.ubuntu.com/manpages/jammy/man2/sigaction.2.html' },
    { titre: 'man signal-safety(7)', url: 'https://manpages.ubuntu.com/manpages/jammy/man7/signal-safety.7.html' },
    { titre: 'man kill(2)', url: 'https://manpages.ubuntu.com/manpages/jammy/man2/kill.2.html' },
    { titre: 'codequoi, envoyer et intercepter un signal', url: 'https://www.codequoi.com/envoyer-et-intercepter-un-signal-en-c/' },
  ],
}
