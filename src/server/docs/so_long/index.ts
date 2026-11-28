// Index du projet so_long : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { lireLeFichierBer } from './lire-le-fichier-ber.js'
import { grilleEnMemoire } from './grille-en-memoire.js'
import { validerUneCarte } from './valider-une-carte.js'
import { cheminValide } from './chemin-valide.js'
import { minilibxCompilerEtOuvrir } from './minilibx-compiler-et-ouvrir.js'
import { imagesEtTuiles } from './images-et-tuiles.js'
import { evenementsEtBoucle } from './evenements-et-boucle.js'
import { fermerProprement } from './fermer-proprement.js'
import { bonusEnnemisAnimation } from './bonus-ennemis-animation.js'

export const pagesSoLong: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'lire-le-fichier-ber': lireLeFichierBer, 'grille-en-memoire': grilleEnMemoire, 'valider-une-carte': validerUneCarte, 'chemin-valide': cheminValide, 'minilibx-compiler-et-ouvrir': minilibxCompilerEtOuvrir, 'images-et-tuiles': imagesEtTuiles, 'evenements-et-boucle': evenementsEtBoucle, 'fermer-proprement': fermerProprement, 'bonus-ennemis-animation': bonusEnnemisAnimation }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['lire-le-fichier-ber', 'Lire le fichier .ber'],
  ['grille-en-memoire', 'Une carte en mémoire'],
  ['valider-une-carte', 'Les règles d\'une carte valide'],
  ['chemin-valide', `Chemin valide${N}: parcourir une grille`],
  ['minilibx-compiler-et-ouvrir', `MiniLibX${N}: compiler et ouvrir`],
  ['images-et-tuiles', 'Images et tuiles'],
  ['evenements-et-boucle', 'Événements et boucle'],
  ['fermer-proprement', 'Fermer proprement'],
  ['bonus-ennemis-animation', `Bonus${N}: ennemis et animation`],
]

export const indexSoLong: DocsProjet = {
  projet: 'so_long',
  titre: 'so_long',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesSoLong })),
  outils: [
    { titre: 'MiniLibX Linux (42Paris)', url: 'https://github.com/42Paris/minilibx-linux' },
    { titre: '42 Docs, MiniLibX', url: 'https://harm-smits.github.io/42docs/libs/minilibx' },
    { titre: 'Xlib, les événements (Tronche)', url: 'https://tronche.com/gui/x/xlib/events/' },
    { titre: 'tester gemartin99', url: 'https://github.com/gemartin99/So_long-Tester' },
    { titre: 'manuel GNU make, cibles .PHONY', url: 'https://www.gnu.org/software/make/manual/make.html#Phony-Targets' },
    { titre: 'manuel Valgrind, Memcheck', url: 'https://valgrind.org/docs/manual/mc-manual.html' },
  ],
}
