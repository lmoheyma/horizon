// Page « Distance et fisheye » : matiere dans docs/ressources/cub3d-carte.md, concept 6, §2.3 (effet fisheye, distance presque nulle), §2.1 (« perspective »),
// §3.1 (R3 lodev cite sans lien, R4 Permadi cite sans lien), §5.B.1 et §5.B.2, annexe A (fisheye.awk, hauteur.awk, flottants.c).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c`.
// Regle anti-corrigé (carte §5, relecture stricte) : les deux distances sont calculees sur UN rayon, celui de la page precedente (t = 3, point (4,5 ; 1)),
// avec les nombres en dur ; la distance perpendiculaire est ecrite 4.5 - 1.5 (ce que le point avance dans le regard, ici l'axe x), sans produit scalaire
// ecrit en code ni formule tiree de sideDist ou deltaDist : son lien avec le DDA de l'etudiant n'est ni donne ni pose (relecture finale : plus de « Coincidence ? », seul l'essai du rayon ramene a 1). Le fisheye compare les deux distances de
// deux rayons sur le meme mur plat ; leurs hauteurs sont une question. La hauteur est UN nombre (480 / 3) : ni debut ni fin de colonne, ni clamp, ni
// enchainement distance -> hauteur -> lignes ; le mur trop proche et le clamp sont des questions. Le C jouet ne fait qu'une conversion (int), sans rayon.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEUX_DISTANCES = `awk 'BEGIN { printf "euclidienne %.3f ; perpendiculaire %g\\n", sqrt(3 * 3 + 1.5 * 1.5), 4.5 - 1.5 }'`
const SORTIE_DEUX_DISTANCES = 'euclidienne 3.354 ; perpendiculaire 3'

const MUR_PLAT = `awk 'BEGIN { printf "rayon (1 ; 0)     : euclidienne %.3f ; perpendiculaire %.3f\\n", sqrt(3.5 * 3.5 + 0 * 0), 5 - 1.5
printf "rayon (1 ; 0.33)  : euclidienne %.3f ; perpendiculaire %.3f\\n", sqrt(3.5 * 3.5 + 1.155 * 1.155), 5 - 1.5 }'`
const SORTIE_MUR_PLAT = 'rayon (1 ; 0)     : euclidienne 3.500 ; perpendiculaire 3.500\nrayon (1 ; 0.33)  : euclidienne 3.686 ; perpendiculaire 3.500'

const HAUTEUR = `awk 'BEGIN { printf "distance 3, ecran de 480 : %g px\\n", 480 / 3 }'`
const SORTIE_HAUTEUR = 'distance 3, ecran de 480 : 160 px'

const PROCHE = `cd "$(mktemp -d)"
cat > proche.c <<'EOF'
#include <stdio.h>

int\tmain(void)
{
\tdouble\td;
\tdouble\th;

\td = 1e-9;
\th = 480.0 / d;
\tprintf("480 / %g = %g ; INT_MAX = %d ; (int)h = %d\\n", d, h, 2147483647, (int)h);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror proche.c -o a && ./a`
const SORTIE_PROCHE = '480 / 1e-09 = 4.8e+11 ; INT_MAX = 2147483647 ; (int)h = -2147483648'

const COSINUS = `awk 'BEGIN { printf "%.3f\\n", 3.68565 * cos(atan2(0.33, 1)) }'`

// Sortie exacte, du debut a la fin : la sortie affichee et la regex ne peuvent pas diverger.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\n') + '\\s*(?![\\s\\S])'

export const distanceEtFisheye: DocsPage = {
  projet: 'cub3d',
  slug: 'distance-et-fisheye',
  titre: 'Distance et fisheye',
  intro: `Après cette page, tu sauras pourquoi un mur lointain paraît plus petit, quelles sont les deux distances qu'on peut mesurer le long d'un rayon, laquelle donne un mur droit **bombé** (l'effet fisheye) et laquelle le garde droit, et quelle hauteur prend à l'écran le mur trouvé par le rayon de la page précédente. Tout est calculé sur **un** rayon, puis sur deux rayons d'un même mur. Relier la bonne distance à ton parcours de grille, et transformer une hauteur en colonne de pixels, c'est à toi.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'lancer-un-rayon', titre: 'Lancer un rayon' },
  mans: ['man 3 sqrt', 'man 3 cos'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit de la distance' },
    {
      type: 'texte',
      texte: `Rien, directement. Il demande «${N}a "realistic" 3D graphical representation${N}», et que ton programme puisse «${N}set the floor and ceiling colors to two different ones${N}». La fiche de correction est plus précise${N}: «${N}Check that the textures on the walls and perspective are visible and correct.${N}» La **perspective**, c'est ce que règle cette page${N}: un mur loin doit paraître petit, un mur proche grand, et un mur droit doit rester droit à l'écran. Le dernier point est la question de soutenance la plus fréquente sur cub3D.`,
    },

    { type: 'titre', id: 'plus-loin', texte: 'Plus loin, plus petit' },
    {
      type: 'texte',
      texte: `Dans la page [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan), l'écran est un segment posé à la distance 1 devant le joueur. Imagine-le aussi en hauteur${N}: une fenêtre verticale à 1 du joueur. Un mur d'une case de haut, à la distance \`d\`, se voit à travers cette fenêtre sous une hauteur \`1 / d\`${N}: c'est Thalès, deux triangles semblables qui partent de l'œil. À distance 2, le mur paraît deux fois plus petit qu'à distance 1${N}; à distance 4, quatre fois.`,
    },
    {
      type: 'texte',
      texte: `Reste à passer en pixels. Une convention courante, celle des tutoriels de Lode Vandevenne et de F. Permadi${N}: un mur à distance 1 remplit exactement la hauteur de l'écran. Pour un écran de \`H\` pixels de haut, un mur à la distance \`d\` mesure alors \`H / d\` pixels. Ce n'est pas une loi${N}: un facteur devant \`H\` donne des murs plus hauts ou plus bas, comme un FOV vertical. Le sujet n'impose rien${N}; garde \`H / d\` et sache dire d'où il vient. Toute la question est ce que vaut \`d\`.`,
    },

    { type: 'titre', id: 'deux-distances', texte: 'Deux distances pour un même rayon' },
    {
      type: 'texte',
      texte: `Reprends l'exemple de [Lancer un rayon](/comprendre/cub3d/lancer-un-rayon)${N}: la grille jouet, le joueur en \`(1,5${N}; 2,5)\` tourné vers l'est (direction \`(1${N}; 0)\`), le rayon \`(1${N}; −0,5)\`. Il trouve son mur en \`(4,5${N}; 1)\`, à \`t = 3\`, par la ligne horizontale \`y = 1\`. Du joueur au point touché, le déplacement est \`(4,5 − 1,5${N}; 1 − 2,5) = (3${N}; −1,5)\`. Deux façons de dire «${N}à quelle distance est ce mur${N}»${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La distance euclidienne', texte: `La longueur réelle du rayon, du joueur au mur. Pythagore${N}: \`√(3² + 1,5²) = √(9 + 2,25) = √11,25 ≈ 3,354\`. C'est ce que mesurerait une ficelle tendue entre le joueur et le point touché.` },
        { titre: 'La distance perpendiculaire', texte: `De combien le point touché est en avant du joueur, **dans la direction du regard**. Le regard est ici l'axe \`x\`${N}: on garde seulement l'avancée en \`x\`, \`4,5 − 1,5 = 3\`. C'est aussi la distance du point au **plan caméra** qui passe par le joueur, la droite perpendiculaire au regard${N}: d'où le nom. On dit aussi la **profondeur**.` },
      ],
    },
    {
      type: 'prediction',
      id: 'deux-distances-awk',
      terminal: 'bash',
      commande: DEUX_DISTANCES,
      placeholder: `Les deux distances du point (4,5${N}; 1), vu depuis (1,5${N}; 2,5)`,
      sortie: SORTIE_DEUX_DISTANCES,
      surligner: ['euclidienne 3.354', 'perpendiculaire 3'],
      explication: `L'\`awk\` refait les deux calculs à la main, nombres en dur${N}: \`sqrt(3 * 3 + 1.5 * 1.5)\` et \`4.5 - 1.5\`. Il ne connaît ni la grille ni le rayon. La perpendiculaire est toujours la plus courte des deux, ou égale${N}: dans quel cas seulement sont-elles égales${N}? Et pour un joueur tourné vers le nord, quelle coordonnée garderais-tu, avec quel signe${N}?`,
      verif: { commande: DEUX_DISTANCES, attendu: exacte(SORTIE_DEUX_DISTANCES) },
    },
    {
      type: 'texte',
      texte: `La page précédente laissait une question en suspens${N}: le rayon \`(1${N}; −0,33)\` n'est pas de longueur 1, faut-il le ramener à 1${N}? Fais l'essai avec \`(1${N}; −0,5)\`, de longueur \`√1,25 ≈ 1,118\`${N}: ramené à 1, il devient environ \`(0,894${N}; −0,447)\`. À quel \`t\` touche-t-il alors la ligne \`y = 1\`${N}? Compare ce \`t\` aux deux distances.`,
    },

    { type: 'titre', id: 'fisheye', texte: 'Un mur droit, deux rayons' },
    {
      type: 'texte',
      texte: `Laquelle des deux distances mettre dans \`H / d\`${N}? Un mur **plat** répond. Dans la grille jouet, le mur du côté est suit la ligne \`x = 5\`${N}: une face droite, vue de face par le joueur. Prends deux rayons qui la touchent${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le rayon du milieu', texte: `\`(1${N}; 0)\`. Il touche \`x = 5\` à \`t = 3,5\`, au point \`(5${N}; 2,5)\`. Déplacement \`(3,5${N}; 0)\`${N}: euclidienne 3,5, perpendiculaire \`5 − 1,5 = 3,5\`.` },
        { titre: 'Le rayon de la colonne aux trois quarts', texte: `Le symétrique du rayon \`(1${N}; −0,33)\` de la colonne au quart, par rapport au regard, du côté du bout droit${N}: \`(1${N}; 0,33)\`, celui du point \`(2,5${N}; 2,83)\` de l'écran. Il touche \`x = 5\` à \`t = 3,5\`, avant la ligne \`y = 4\` (\`t = 1,5 / 0,33 ≈ 4,55\`). Le point touché est \`(5${N}; 2,5 + 3,5 × 0,33) = (5${N}; 3,655)\`. Déplacement \`(3,5${N}; 1,155)\`${N}: euclidienne \`√(12,25 + 1,334) ≈ 3,686\`, perpendiculaire \`5 − 1,5 = 3,5\`.` },
      ],
    },
    {
      type: 'prediction',
      id: 'mur-plat',
      terminal: 'bash',
      commande: MUR_PLAT,
      placeholder: 'Les deux distances de chaque rayon, et celle qui change de l\'un à l\'autre',
      sortie: SORTIE_MUR_PLAT,
      surligner: ['euclidienne 3.686', 'perpendiculaire 3.500'],
      explication: `Les deux points sont sur la **même** face plate, à la même profondeur${N}: la perpendiculaire vaut 3,5 pour les deux. L'euclidienne, elle, est plus longue pour le rayon de côté, parce qu'il part en biais. Avec l'euclidienne dans \`H / d\`, la colonne des trois quarts serait plus courte que celle du milieu${N}: d'une colonne à l'autre, le mur rapetisse vers les bords de l'écran et paraît **bombé**, plus haut au centre. C'est l'effet **fisheye** («${N}fishbowl${N}» chez Permadi).`,
      verif: { commande: MUR_PLAT, attendu: exacte(SORTIE_MUR_PLAT) },
    },
    {
      type: 'texte',
      texte: `Pourquoi la perpendiculaire est la bonne${N}? Ton écran est **plat**, comme le plan caméra${N}: ce qui fixe la taille d'un objet sur un écran plat, c'est sa profondeur, pas la longueur du rayon qui y mène. Un œil, lui, est rond${N}; un objectif fisheye aussi, d'où le nom. Lode Vandevenne le résume${N}: «${N}The fisheye effect is an effect you see if you use the real distance${N}». Permadi propose une autre route vers le même nombre${N}: multiplier l'euclidienne par le cosinus de l'angle entre le rayon et le regard. «${N}Essaie${N}» te le fait vérifier.`,
    },

    { type: 'titre', id: 'hauteur', texte: 'La hauteur d\'une colonne' },
    {
      type: 'texte',
      texte: `Retour au rayon \`(1${N}; −0,5)\`, avec la distance perpendiculaire 3, et un écran de 480 pixels de haut. 480 est un choix d'exemple${N}: le sujet ne fixe pas la taille de la fenêtre.`,
    },
    {
      type: 'prediction',
      id: 'hauteur-awk',
      terminal: 'bash',
      commande: HAUTEUR,
      placeholder: 'La hauteur, en pixels, du mur à distance 3 sur un écran de 480',
      sortie: SORTIE_HAUTEUR,
      surligner: ['160 px'],
      explication: `\`480 / 3 = 160\`${N}: le mur occupe le tiers de la hauteur de l'écran. Avec l'euclidienne 3,354, combien de pixels aurais-tu eu${N}? La différence est-elle visible${N}? Le regard est horizontal et l'œil à mi-hauteur du mur (la convention de Permadi)${N}: où tombe alors le milieu du mur sur l'écran${N}? À toi d'en tirer où il commence et où il finit, et ce que le sujet met au-dessus (le plafond, \`C\`) et en dessous (le sol, \`F\`).`,
      verif: { commande: HAUTEUR, attendu: exacte(SORTIE_HAUTEUR) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Un mur plus proche que 1 est plus haut que l'écran.** À la distance 0,5, sur un écran de 480, combien mesure le mur${N}? Ses premières lignes seraient au-dessus de la ligne 0 de ton image, ses dernières sous la ligne 479. Que se passe-t-il si ton programme écrit ces pixels dans le buffer de l'image tels quels${N}? Ce que tu fais avant d'écrire, et où, c'est à toi${N}; le buffer lui-même est expliqué dans [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image).`,
    },

    { type: 'titre', id: 'distance-nulle', texte: 'Une distance presque nulle' },
    {
      type: 'texte',
      texte: `Un joueur collé au mur, sans marge, peut produire une distance minuscule. \`480 / 1e-9\` vaut \`4,8 × 10¹¹\`, bien plus que le plus grand \`int\`. Que donne sa conversion en \`int\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'proche',
      terminal: 'bash',
      commande: PROCHE,
      placeholder: 'Ce que vaut (int)h quand h dépasse INT_MAX',
      sortie: SORTIE_PROCHE,
      surligner: ['(int)h = -2147483648'],
      explication: `Une hauteur **négative**${N}: \`INT_MIN\`. Convertir en \`int\` un \`double\` qui ne tient pas dans un \`int\` est un **comportement indéfini** (C11, 6.3.1.4)${N}: ce banc donne \`INT_MIN\`, une autre machine peut donner autre chose, et rien ne t'avertit. Une division par une distance nulle donnerait \`inf\`, dont la conversion est tout aussi indéfinie. Où, dans ton programme, empêches-tu ce cas${N}: sur la distance, sur la hauteur, ou en gardant le joueur loin des murs (voir [Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation))${N}?`,
      verif: { commande: PROCHE, attendu: exacte(SORTIE_PROCHE) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page a chiffré deux distances sur un rayon, deux rayons sur un mur plat et une hauteur. Elle ne dit pas comment ton parcours de grille donne la distance perpendiculaire, ni comment une hauteur devient une colonne de pixels (première ligne, dernière ligne, bords de l'écran). Ce sont tes choix, et ce sont eux qu'on te demandera d'expliquer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'hauteurs-bombees', texte: 'Les hauteurs du mur bombé' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux colonnes', texte: `Écran de 480. Pour le rayon du milieu et celui de la colonne aux trois quarts, calcule la hauteur avec l'euclidienne, puis avec la perpendiculaire. Combien de pixels d'écart entre les deux colonnes, dans chaque cas${N}?` },
        { titre: 'Le bord', texte: `Imagine une salle assez haute pour que le mur \`x = 5\` continue au-delà de la grille jouet. Le rayon du bout droit de l'écran est \`(1${N}; 0,66)\`, celui du point \`(2,5${N}; 3,16)\`. Où touche-t-il \`x = 5\`, avec quelle euclidienne, quelle perpendiculaire et quelle hauteur${N}? Dessine les trois colonnes (milieu, trois quarts, bord droit) avec les deux distances${N}: lequel des deux dessins est bombé${N}?` },
        { titre: 'Une diagonale', texte: `Un mur plat vu de biais, par exemple la face \`y = 1\` pour le joueur tourné vers l'est${N}: avec la perpendiculaire, doit-il paraître droit, ou penché${N}? Pourquoi «${N}droit à l'écran${N}» veut-il dire «${N}les bords haut et bas sont des segments${N}», pas «${N}toutes les colonnes ont la même hauteur${N}»${N}?` },
      ],
    },

    { type: 'titre', id: 'cosinus', texte: 'Le cosinus de Permadi' },
    {
      type: 'texte',
      texte: `L'angle entre le rayon \`(1${N}; 0,33)\` et le regard \`(1${N}; 0)\` est celui dont la tangente vaut 0,33${N}: \`atan2(0.33, 1)\`. Prédis le résultat avant de lancer${N}: l'euclidienne 3,686 multipliée par son cosinus.`,
    },
    { type: 'commande', terminal: 'bash', commande: COSINUS },
    {
      type: 'texte',
      texte: `Sur ton dessin, où est le triangle rectangle dont l'euclidienne est l'hypoténuse et la perpendiculaire le côté adjacent${N}? Le calcul a-t-il besoin d'un \`cos\` à chaque rayon${N}? Et que devient-il si le rayon a été ramené à la longueur 1${N}?`,
    },

    { type: 'titre', id: 'dans-ton-cub3d', texte: 'Dans ton cub3D' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Face à un long mur', texte: `Fais une carte avec un couloir large et un mur droit au bout. Place le joueur face au mur, au centre de sa case. Le haut et le bas du mur sont-ils des droites horizontales${N}? Avance vers le mur${N}: restent-ils droits${N}?` },
        { titre: 'Contre le mur', texte: `Avance jusqu'à toucher le mur, puis tourne. Le programme continue-t-il sans dessiner hors de l'image${N}? Si ton cub3D a des collisions, retire-les le temps de l'essai et colle le joueur au mur.` },
        { titre: 'Une colonne au terminal', texte: `Pour le rayon du milieu, affiche la distance utilisée et la hauteur obtenue. Place le joueur à 3 cases d'un mur, face à lui, avec une fenêtre de 480 de haut${N}: retrouves-tu 160${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Joueur en \`(1,5${N}; 2,5)\` tourné vers l'est, mur touché en \`(4,5${N}; 1)\`${N}: quelle distance perpendiculaire${N}?`,
      options: ['1,5', '3', '3,354', '4,5'],
      bonne: 1,
      explication: `Le regard est l'axe \`x\`${N}: \`4,5 − 1,5 = 3\`. 3,354 est l'euclidienne, \`√(3² + 1,5²)\`.`,
      revoir: 'deux-distances',
    },
    {
      question: `Pourquoi un mur droit paraît-il bombé avec la distance euclidienne${N}?`,
      options: [
        `Parce que les rayons des bords sont plus longs que celui du milieu, pour une même profondeur`,
        `Parce que le FOV est trop grand`,
        `Parce que les rayons ne sont pas de longueur 1`,
        `Parce que le plan caméra n'est pas perpendiculaire`,
      ],
      bonne: 0,
      explication: `Sur le mur \`x = 5\`, le rayon du milieu mesure 3,5 et celui des trois quarts 3,686, à la même profondeur 3,5. Plus long, donc plus petit à l'écran${N}: le mur rapetisse vers les bords.`,
      revoir: 'fisheye',
    },
    {
      question: `Mur à la distance perpendiculaire 3, écran de 480 pixels de haut${N}: hauteur du mur${N}?`,
      options: ['143 px', '160 px', '240 px', '1 440 px'],
      bonne: 1,
      explication: `\`480 / 3 = 160\`. 143 est ce que donnerait l'euclidienne 3,354.`,
      revoir: 'hauteur',
    },
    {
      question: `Que donne \`(int)\` d'un \`double\` plus grand que \`INT_MAX\`${N}?`,
      options: [
        `\`INT_MAX\`, toujours`,
        `Un comportement indéfini${N}: \`INT_MIN\` sur ce banc, autre chose ailleurs`,
        `Une erreur à la compilation`,
      ],
      bonne: 1,
      explication: `C11, 6.3.1.4${N}: la valeur doit tenir dans le type d'arrivée, sinon le comportement est indéfini. Le banc donne -2147483648, une hauteur négative.`,
      revoir: 'distance-nulle',
    },
    {
      question: `Deux points du même mur plat, vus de face, ont la même…`,
      options: [`distance euclidienne`, `distance perpendiculaire`, `hauteur de colonne avec la distance euclidienne`],
      bonne: 1,
      explication: `Ils sont à la même profondeur${N}: 3,5 pour les deux rayons du mur \`x = 5\`. Leurs euclidiennes diffèrent (3,5 et 3,686).`,
      revoir: 'fisheye',
    },
  ],
  defi: `Ton correcteur te demande une touche qui bascule entre la distance euclidienne et la distance perpendiculaire, pour montrer le fisheye en direct face à un mur droit, puis de dire ce qui change à l'écran et pourquoi. Fais-le dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de lignes as-tu ajoutées, et sais-tu dire laquelle des deux ton programme utilise d'habitude${N}?`,
  precedent: { slug: 'lancer-un-rayon', titre: 'Lancer un rayon' },
  suivant: { slug: 'textures-des-murs', titre: 'Textures des murs' },
}
