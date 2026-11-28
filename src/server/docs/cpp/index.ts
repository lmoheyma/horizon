// Index du projet Modules C++ : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { casts } from './casts.js'
import { classesEtEncapsulation } from './classes-et-encapsulation.js'
import { exceptions } from './exceptions.js'
import { formeCanoniqueEtOperateurs } from './forme-canonique-et-operateurs.js'
import { heritage } from './heritage.js'
import { memoireReferencesPointeurs } from './memoire-references-pointeurs.js'
import { polymorphisme } from './polymorphisme.js'
import { stl } from './stl.js'
import { templates } from './templates.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesCpp: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'classes-et-encapsulation': classesEtEncapsulation, 'memoire-references-pointeurs': memoireReferencesPointeurs, 'forme-canonique-et-operateurs': formeCanoniqueEtOperateurs, heritage, polymorphisme, exceptions, casts, templates, stl }

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['classes-et-encapsulation', 'Classes et encapsulation'],
  ['memoire-references-pointeurs', 'Mémoire, références et pointeurs'],
  ['forme-canonique-et-operateurs', 'Forme canonique et opérateurs'],
  ['heritage', 'Héritage'],
  ['polymorphisme', 'Polymorphisme et classes abstraites'],
  ['exceptions', 'Exceptions'],
  ['casts', 'Les quatre casts'],
  ['templates', 'Templates'],
  ['stl', 'Conteneurs, itérateurs et algorithmes'],
]

export const indexCpp: DocsProjet = {
  projet: 'cpp',
  titre: 'Modules C++',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesCpp })),
  // Carte §3.1 : ni la page stack de cppreference (section « Member objects », §5.B.4) ni Wikipedia Merge-insertion sort (§5.B.5).
  outils: [
    { titre: 'cppreference, bibliothèque des conteneurs', url: 'https://en.cppreference.com/w/cpp/container' },
    { titre: 'cppreference, règle de trois', url: 'https://en.cppreference.com/w/cpp/language/rule_of_three' },
    { titre: 'isocpp, Super-FAQ des constructeurs', url: 'https://isocpp.org/wiki/faq/ctors' },
    { titre: 'FAQ de Bjarne Stroustrup', url: 'https://www.stroustrup.com/bs_faq2.html' },
    { titre: 'manuel GCC 11.4, options du C++', url: 'https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/C_002b_002b-Dialect-Options.html' },
    { titre: 'manuel Valgrind, Memcheck', url: 'https://valgrind.org/docs/manual/mc-manual.html' },
  ],
}
