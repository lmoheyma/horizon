// Index du projet ft_printf : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { fonctionsVariadiques } from './fonctions-variadiques.js'
import { promotionsEtTypes } from './promotions-et-types.js'
import { ecrireEtCompter } from './ecrire-et-compter.js'
import { basesEtRepresentation } from './bases-et-representation.js'
import { pointeursChainesEtNull } from './pointeurs-chaines-et-null.js'
import { libftprintfEtMakefile } from './libftprintf-et-makefile.js'
import { bonusLargeurPrecision } from './bonus-largeur-precision.js'
import { bonusSignesEtDiese } from './bonus-signes-et-diese.js'

export const pagesFtPrintf: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'fonctions-variadiques': fonctionsVariadiques, 'promotions-et-types': promotionsEtTypes, 'ecrire-et-compter': ecrireEtCompter, 'bases-et-representation': basesEtRepresentation, 'pointeurs-chaines-et-null': pointeursChainesEtNull, 'libftprintf-et-makefile': libftprintfEtMakefile, 'bonus-largeur-precision': bonusLargeurPrecision, 'bonus-signes-et-diese': bonusSignesEtDiese }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['fonctions-variadiques', 'Fonctions variadiques et va_*'],
  ['promotions-et-types', `Ce qui arrive dans ...${N}: promotions et types`],
  ['ecrire-et-compter', 'Écrire avec write et compter'],
  ['bases-et-representation', `Bases et représentation${N}: %d %i %u %x %X`],
  ['pointeurs-chaines-et-null', '%p, %s et NULL'],
  ['libftprintf-et-makefile', 'libftprintf.a, la libft et le Makefile'],
  ['bonus-largeur-precision', `Bonus${N}: largeur, -, 0 et .`],
  ['bonus-signes-et-diese', `Bonus${N}: #, + et espace`],
]

export const indexFtPrintf: DocsProjet = {
  projet: 'ft_printf',
  titre: 'ft_printf',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesFtPrintf })),
  outils: [
    { titre: 'tester Tripouille', url: 'https://github.com/Tripouille/printfTester' },
    { titre: 'man7.org printf(3)', url: 'https://man7.org/linux/man-pages/man3/printf.3.html' },
    { titre: 'cppreference, printf', url: 'https://en.cppreference.com/w/c/io/fprintf' },
    { titre: 'Beej, fonctions variadiques', url: 'https://beej.us/guide/bgc/html/split/variadic-functions.html' },
    { titre: 'codequoi, compter en binaire', url: 'https://www.codequoi.com/binaire-001-compter-et-calculer-comme-un-ordinateur/' },
  ],
}
