// Index du projet cub3D : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { lireLeFichierCub } from './lire-le-fichier-cub.js'
import { validerUneCarteFermee } from './valider-une-carte-fermee.js'
import { joueurDirectionEtPlan } from './joueur-direction-et-plan.js'
import { lancerUnRayon } from './lancer-un-rayon.js'
import { distanceEtFisheye } from './distance-et-fisheye.js'
import { texturesDesMurs } from './textures-des-murs.js'
import { deplacementEtRotation } from './deplacement-et-rotation.js'
import { imageEtRendu } from './image-et-rendu.js'
import { bonus } from './bonus.js'

export const pagesCub3d: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'lire-le-fichier-cub': lireLeFichierCub, 'valider-une-carte-fermee': validerUneCarteFermee, 'joueur-direction-et-plan': joueurDirectionEtPlan, 'lancer-un-rayon': lancerUnRayon, 'distance-et-fisheye': distanceEtFisheye, 'textures-des-murs': texturesDesMurs, 'deplacement-et-rotation': deplacementEtRotation, 'image-et-rendu': imageEtRendu, bonus }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['lire-le-fichier-cub', 'Lire le fichier .cub'],
  ['valider-une-carte-fermee', 'Valider une carte fermée'],
  ['joueur-direction-et-plan', 'Joueur, direction et plan caméra'],
  ['lancer-un-rayon', 'Lancer un rayon'],
  ['distance-et-fisheye', 'Distance et fisheye'],
  ['textures-des-murs', 'Textures des murs'],
  ['deplacement-et-rotation', 'Déplacement et rotation'],
  ['image-et-rendu', 'Image et rendu'],
  ['bonus', 'Bonus'],
]

export const indexCub3d: DocsProjet = {
  projet: 'cub3d',
  titre: 'cub3D',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesCub3d })),
  outils: [
    { titre: 'Cub3D_tester (VestaManuyko)', url: 'https://github.com/VestaManuyko/Cub3D_tester' },
    { titre: 'MiniLibX Linux (mlx.h, man3)', url: 'https://github.com/42Paris/minilibx-linux' },
    { titre: '42 Docs, MiniLibX', url: 'https://harm-smits.github.io/42docs/libs/minilibx' },
    { titre: 'Wikipedia, Ray casting', url: 'https://en.wikipedia.org/wiki/Ray_casting' },
    { titre: 'Wikipedia, Rotation matrix', url: 'https://en.wikipedia.org/wiki/Rotation_matrix' },
    { titre: 'manuel Valgrind, Memcheck', url: 'https://valgrind.org/docs/manual/mc-manual.html' },
  ],
}
