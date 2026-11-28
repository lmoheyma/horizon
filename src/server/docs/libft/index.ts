// Index du projet libft : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { allocationEtPropriete } from './allocation-et-propriete.js'
import { fileDescriptorsEtWrite } from './file-descriptors-et-write.js'
import { makefileEtBibliotheque } from './makefile-et-bibliotheque.js'
import { memEtStr } from './mem-et-str.js'
import { memcpyEtMemmove } from './memcpy-et-memmove.js'
import { memoireEtPointeurs } from './memoire-et-pointeurs.js'
import { nombresEtTexte } from './nombres-et-texte.js'
import { octetsEtClassification } from './octets-et-classification.js'
import { pointeursDeFonctionEtListes } from './pointeurs-de-fonction-et-listes.js'
import { strlcpyEtStrlcat } from './strlcpy-et-strlcat.js'
import { tableauxDeChaines } from './tableaux-de-chaines.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesLibft: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'memoire-et-pointeurs': memoireEtPointeurs, 'makefile-et-bibliotheque': makefileEtBibliotheque, 'octets-et-classification': octetsEtClassification, 'mem-et-str': memEtStr, 'memcpy-et-memmove': memcpyEtMemmove, 'strlcpy-et-strlcat': strlcpyEtStrlcat, 'allocation-et-propriete': allocationEtPropriete, 'tableaux-de-chaines': tableauxDeChaines, 'nombres-et-texte': nombresEtTexte, 'file-descriptors-et-write': fileDescriptorsEtWrite, 'pointeurs-de-fonction-et-listes': pointeursDeFonctionEtListes }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['memoire-et-pointeurs', `Mémoire, pointeurs, void * et size_t`],
  ['makefile-et-bibliotheque', 'Makefile, ar et bibliothèque statique'],
  ['octets-et-classification', 'Octets, unsigned char et is*'],
  ['mem-et-str', 'La famille mem* et la famille str*'],
  ['memcpy-et-memmove', 'memcpy, memmove et le chevauchement'],
  ['strlcpy-et-strlcat', `Copie bornée${N}: strlcpy et strlcat`],
  ['allocation-et-propriete', 'malloc, calloc et à qui appartient la mémoire'],
  ['tableaux-de-chaines', 'char ** et ft_split'],
  ['nombres-et-texte', `Nombres et texte${N}: atoi, itoa, putnbr_fd`],
  ['file-descriptors-et-write', 'File descriptors et write'],
  ['pointeurs-de-fonction-et-listes', 'Pointeurs de fonction et listes chaînées'],
]

export const indexLibft: DocsProjet = {
  projet: 'libft',
  titre: 'libft',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesLibft })),
  outils: [
    { titre: 'tester Tripouille', url: 'https://github.com/Tripouille/libftTester' },
    { titre: 'feuille de correction (copie)', url: 'https://wormav.github.io/42_eval/Cursus/Libft/index.html' },
    { titre: 'man7.org string_copying(7)', url: 'https://man7.org/linux/man-pages/man7/string_copying.7.html' },
    { titre: 'cppreference, Undefined behavior', url: 'https://en.cppreference.com/w/c/language/behavior' },
    { titre: 'codequoi, malloc en C', url: 'https://www.codequoi.com/malloc-allouer-memoire-en-c/' },
    { titre: 'Valgrind Quick Start', url: 'https://valgrind.org/docs/manual/quick-start.html' },
  ],
}
