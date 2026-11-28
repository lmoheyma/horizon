// Index du projet push_swap : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { pilesEtOperations } from './piles-et-operations.js'
import { argumentsEtErreurs } from './arguments-et-erreurs.js'
import { mesurerEtVerifier } from './mesurer-et-verifier.js'
import { petitsCas } from './petits-cas.js'
import { complexiteEtBornes } from './complexite-et-bornes.js'
import { famillesDAlgorithmes } from './familles-d-algorithmes.js'
import { representerUnePile } from './representer-une-pile.js'
import { memoireEtSorties } from './memoire-et-sorties.js'
import { bonusChecker } from './bonus-checker.js'

export const pagesPushSwap: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'piles-et-operations': pilesEtOperations, 'arguments-et-erreurs': argumentsEtErreurs, 'mesurer-et-verifier': mesurerEtVerifier, 'petits-cas': petitsCas, 'complexite-et-bornes': complexiteEtBornes, 'familles-d-algorithmes': famillesDAlgorithmes, 'representer-une-pile': representerUnePile, 'memoire-et-sorties': memoireEtSorties, 'bonus-checker': bonusChecker }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['piles-et-operations', 'Deux piles, onze opérations'],
  ['arguments-et-erreurs', 'Lire les arguments'],
  ['mesurer-et-verifier', 'Mesurer et vérifier'],
  ['petits-cas', `Petites piles${N}: 2, 3 et 5 nombres`],
  ['complexite-et-bornes', `Combien d'opérations attendre${N}?`],
  ['familles-d-algorithmes', 'Familles d\'idées et compromis'],
  ['representer-une-pile', 'Représenter une pile'],
  ['memoire-et-sorties', 'Mémoire et sorties'],
  ['bonus-checker', `Bonus${N}: le checker`],
]

export const indexPushSwap: DocsProjet = {
  projet: 'push_swap',
  titre: 'push_swap',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesPushSwap })),
  outils: [
    { titre: 'feuille de correction (copie publique)', url: 'https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap' },
    { titre: 'man strtol(3), pour comparer', url: 'https://manpages.ubuntu.com/manpages/jammy/man3/strtol.3.html' },
    { titre: 'man shuf(1)', url: 'https://manpages.ubuntu.com/manpages/jammy/man1/shuf.1.html' },
    { titre: 'Wikipedia, Comparison sort', url: 'https://en.wikipedia.org/wiki/Comparison_sort' },
    { titre: 'VisuAlgo, tris animés', url: 'https://visualgo.net/en/sorting' },
    { titre: 'manuel Valgrind, Memcheck', url: 'https://valgrind.org/docs/manual/mc-manual.html' },
  ],
}
