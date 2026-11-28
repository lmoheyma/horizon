// Index du projet get_next_line : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { bonusPlusieursFd } from './bonus-plusieurs-fd.js'
import { bufferSize } from './buffer-size.js'
import { erreursEtFdInvalides } from './erreurs-et-fd-invalides.js'
import { fdEtRead } from './fd-et-read.js'
import { ligneEtFinDeFichier } from './ligne-et-fin-de-fichier.js'
import { lireSansRevenirEnArriere } from './lire-sans-revenir-en-arriere.js'
import { memoireEtFuites } from './memoire-et-fuites.js'
import { variablesStatic } from './variables-static.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesGetNextLine: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'fd-et-read': fdEtRead, 'ligne-et-fin-de-fichier': ligneEtFinDeFichier, 'lire-sans-revenir-en-arriere': lireSansRevenirEnArriere, 'variables-static': variablesStatic, 'buffer-size': bufferSize, 'memoire-et-fuites': memoireEtFuites, 'erreurs-et-fd-invalides': erreursEtFdInvalides, 'bonus-plusieurs-fd': bonusPlusieursFd }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['fd-et-read', 'File descriptors et read'],
  ['ligne-et-fin-de-fichier', 'Ligne, dernière ligne et fichier vide'],
  ['lire-sans-revenir-en-arriere', 'Lire peu, sans revenir en arrière'],
  ['variables-static', 'Les variables static'],
  ['buffer-size', 'BUFFER_SIZE'],
  ['memoire-et-fuites', 'Mémoire et fuites'],
  ['erreurs-et-fd-invalides', 'Erreurs et fd invalides'],
  ['bonus-plusieurs-fd', `Bonus${N}: plusieurs fd`],
]

export const indexGetNextLine: DocsProjet = {
  projet: 'get_next_line',
  titre: 'get_next_line',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesGetNextLine })),
  outils: [
    { titre: 'tester Tripouille', url: 'https://github.com/Tripouille/gnlTester' },
    { titre: 'man read(2)', url: 'https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html' },
    { titre: 'man open(2)', url: 'https://manpages.ubuntu.com/manpages/jammy/man2/open.2.html' },
    { titre: 'codequoi, variables static', url: 'https://www.codequoi.com/variables-locales-globales-statiques-en-c/' },
    { titre: 'codequoi, descripteurs de fichier', url: 'https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/' },
    { titre: 'manuel Valgrind, Memcheck', url: 'https://valgrind.org/docs/manual/mc-manual.html' },
  ],
}
