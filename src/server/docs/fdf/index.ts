// Index du projet FdF : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { bonusTransformations } from './bonus-transformations.js'
import { couleursEtDegrades } from './couleurs-et-degrades.js'
import { grilleDeHauteurs } from './grille-de-hauteurs.js'
import { lireUneCarteFdf } from './lire-une-carte-fdf.js'
import { pixelsDansUneImage } from './pixels-dans-une-image.js'
import { projectionIsometrique } from './projection-isometrique.js'
import { reperesEtCoordonnees } from './reperes-et-coordonnees.js'
import { tracerUnSegment } from './tracer-un-segment.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesFdf: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'lire-une-carte-fdf': lireUneCarteFdf, 'grille-de-hauteurs': grilleDeHauteurs, 'reperes-et-coordonnees': reperesEtCoordonnees, 'projection-isometrique': projectionIsometrique, 'tracer-un-segment': tracerUnSegment, 'pixels-dans-une-image': pixelsDansUneImage, 'couleurs-et-degrades': couleursEtDegrades, 'bonus-transformations': bonusTransformations }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['lire-une-carte-fdf', 'Lire une carte .fdf'],
  ['grille-de-hauteurs', 'Une grille de hauteurs'],
  ['reperes-et-coordonnees', 'Repères et coordonnées'],
  ['projection-isometrique', 'La projection isométrique'],
  ['tracer-un-segment', 'Tracer un segment'],
  ['pixels-dans-une-image', 'Pixels dans une image'],
  ['couleurs-et-degrades', 'Couleurs et dégradés'],
  ['bonus-transformations', `Bonus${N}: transformations`],
]

export const indexFdf: DocsProjet = {
  projet: 'fdf',
  titre: 'FdF',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesFdf })),
  outils: [
    { titre: 'MiniLibX Linux (42Paris)', url: 'https://github.com/42Paris/minilibx-linux' },
    { titre: 'man mlx_new_image (MiniLibX)', url: 'https://github.com/42Paris/minilibx-linux/blob/master/man/man3/mlx_new_image.3' },
    { titre: 'Wikipedia, Isometric projection', url: 'https://en.wikipedia.org/wiki/Isometric_projection' },
    { titre: 'Wikipedia, Rotation matrix', url: 'https://en.wikipedia.org/wiki/Rotation_matrix' },
    { titre: 'man cos(3)', url: 'https://manpages.ubuntu.com/manpages/jammy/man3/cos.3.html' },
    { titre: 'manuel Valgrind, Memcheck', url: 'https://valgrind.org/docs/manual/mc-manual.html' },
  ],
}
