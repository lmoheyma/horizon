// Index du projet miniRT : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { bonus } from './bonus.js'
import { cameraEtRayons } from './camera-et-rayons.js'
import { lireUneSceneRt } from './lire-une-scene-rt.js'
import { lumiereEtCouleurs } from './lumiere-et-couleurs.js'
import { ombresEtEpsilon } from './ombres-et-epsilon.js'
import { rayonCylindre } from './rayon-cylindre.js'
import { rayonPlan } from './rayon-plan.js'
import { rayonSphere } from './rayon-sphere.js'
import { vecteursEnC } from './vecteurs-en-c.js'
import { vueDEnsemble } from './vue-ensemble.js'

export const pagesMiniRT: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'lire-une-scene-rt': lireUneSceneRt, 'vecteurs-en-c': vecteursEnC, 'camera-et-rayons': cameraEtRayons, 'rayon-sphere': rayonSphere, 'rayon-plan': rayonPlan, 'rayon-cylindre': rayonCylindre, 'lumiere-et-couleurs': lumiereEtCouleurs, 'ombres-et-epsilon': ombresEtEpsilon, 'bonus': bonus }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['lire-une-scene-rt', 'Lire une scène .rt'],
  ['vecteurs-en-c', 'Vecteurs'],
  ['camera-et-rayons', `La caméra${N}: du pixel au rayon`],
  ['rayon-sphere', 'Rayon-sphère'],
  ['rayon-plan', 'Rayon-plan'],
  ['rayon-cylindre', 'Rayon-cylindre'],
  ['lumiere-et-couleurs', 'Lumière et couleurs'],
  ['ombres-et-epsilon', 'Ombres et epsilon'],
  ['bonus', 'Bonus'],
]

export const indexMiniRT: DocsProjet = {
  projet: 'minirt',
  titre: 'miniRT',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesMiniRT })),
  outils: [
    { titre: 'feuille de correction (transcription wormav)', url: 'https://github.com/wormav/42_eval/tree/main/Cursus/MiniRT' },
    { titre: 'MiniLibX Linux (42Paris)', url: 'https://github.com/42Paris/minilibx-linux' },
    { titre: 'Wikipedia, Line–sphere intersection', url: 'https://en.wikipedia.org/wiki/Line%E2%80%93sphere_intersection' },
    { titre: 'Wikipedia, Line–plane intersection', url: 'https://en.wikipedia.org/wiki/Line%E2%80%93plane_intersection' },
    { titre: 'Wikipedia, Lambertian reflectance', url: 'https://en.wikipedia.org/wiki/Lambertian_reflectance' },
    { titre: 'BetterExplained, produit scalaire', url: 'https://betterexplained.com/articles/vector-calculus-understanding-the-dot-product/' },
  ],
}
