// Index du projet fract-ol : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { argumentsEtAide } from './arguments-et-aide.js'
import { nombresComplexes } from './nombres-complexes.js'
import { iterationEtEchappement } from './iteration-et-echappement.js'
import { duPixelAuPlan } from './du-pixel-au-plan.js'
import { iterationsEtCouleurs } from './iterations-et-couleurs.js'
import { precisionDesDouble } from './precision-des-double.js'
import { sourisEtMolette } from './souris-et-molette.js'
import { imageEtRendu } from './image-et-rendu.js'
import { bonus } from './bonus.js'

export const pagesFractOl: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'arguments-et-aide': argumentsEtAide, 'nombres-complexes': nombresComplexes, 'iteration-et-echappement': iterationEtEchappement, 'du-pixel-au-plan': duPixelAuPlan, 'iterations-et-couleurs': iterationsEtCouleurs, 'precision-des-double': precisionDesDouble, 'souris-et-molette': sourisEtMolette, 'image-et-rendu': imageEtRendu, bonus }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['arguments-et-aide', 'Arguments et message d\'aide'],
  ['nombres-complexes', 'Nombres complexes'],
  ['iteration-et-echappement', 'Itérer et s\'échapper'],
  ['du-pixel-au-plan', 'Du pixel au plan complexe'],
  ['iterations-et-couleurs', 'Des itérations aux couleurs'],
  ['precision-des-double', 'Précision des double'],
  ['souris-et-molette', 'La souris et la molette'],
  ['image-et-rendu', 'Image et rendu'],
  ['bonus', 'Bonus'],
]

export const indexFractOl: DocsProjet = {
  projet: 'fract-ol',
  titre: 'fract-ol',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesFractOl })),
  outils: [
    { titre: 'MiniLibX Linux (42Paris)', url: 'https://github.com/42Paris/minilibx-linux' },
    { titre: '42 Docs, événements MiniLibX', url: 'https://harm-smits.github.io/42docs/libs/minilibx/events.html' },
    { titre: 'BetterExplained, nombres imaginaires', url: 'https://betterexplained.com/articles/a-visual-intuitive-guide-to-imaginary-numbers/' },
    { titre: 'The Floating-Point Guide', url: 'https://floating-point-gui.de/' },
    { titre: 'man complex(7)', url: 'https://manpages.ubuntu.com/manpages/jammy/man7/complex.7.html' },
    { titre: 'man strtod(3)', url: 'https://manpages.ubuntu.com/manpages/jammy/man3/strtod.3.html' },
  ],
}
