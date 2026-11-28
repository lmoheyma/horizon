// Page « Joueur, direction et plan caméra » : matiere dans docs/ressources/cub3d-carte.md, concept 4, §1.2, §2.1 (« test for each cardinal orientation »),
// §2.3 (nord et sud inverses, miroir), §5.B.1 et §5.B.2 (lodev cite sans lien), annexe A (fov.awk, flottants.c, t7.sh).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c`.
// Regle anti-corrigé (carte §5, relecture stricte) : aucune fonction d'initialisation du joueur, aucune struct joueur. UNE orientation est chiffree (E), N, S et W
// sont des questions, sans tableau de reponses. Le segment de l'ecran est montre par ses deux bouts, sur l'exemple ; le passage d'une colonne a la direction d'un
// rayon n'est ni ecrit ni esquisse (page suivante, qui ne le donne pas non plus en formule). La rotation renvoie a FdF `bonus-transformations`.
// L'awk de JOUEUR ne fait que montrer ou est la lettre (index et NR, comptes a partir de 1) ; case.c et l'awk de FOV calculent sur des valeurs en dur.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const JOUEUR = `cd "$(mktemp -d)"
printf '111111\\n1E0001\\n100101\\n111111\\n' > joueur.txt
cat joueur.txt
awk '{ i = index($0, "E") } i { print "ligne " NR ", caractère " i }' joueur.txt`

const CASE = `cd "$(mktemp -d)"
cat > case.c <<'EOF'
#include <math.h>
#include <stdio.h>

int\tmain(void)
{
\tconst double\tx[] = {1.5, 1.99, 0.3, -0.3, -1.5};
\tint\t\t\t\ti;

\ti = 0;
\twhile (i < 5)
\t{
\t\tprintf("x = %5.2f   (int)x = %2d   floor(x) = %4.1f\\n", x[i], (int)x[i], floor(x[i]));
\t\ti++;
\t}
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror case.c -o a -lm && ./a`

const FOV = `awk 'BEGIN { pi = atan2(0, -1); printf "plan 0.66 -> FOV %.2f degres\\n", 2 * atan2(0.66, 1) * 180 / pi }'`

const FOV_ESSAI = `for p in 1 0.577 0.5 1.32 0.33; do
  awk -v p=$p 'BEGIN { pi = atan2(0, -1); printf "plan %g -> FOV %.2f degres\\n", p, 2 * atan2(p, 1) * 180 / pi }'
done`

export const joueurDirectionEtPlan: DocsPage = {
  projet: 'cub3d',
  slug: 'joueur-direction-et-plan',
  titre: 'Joueur, direction et plan caméra',
  intro: `Après cette page, tu sauras placer le joueur dans le repère de la carte (et pourquoi au centre de sa case), écrire son vecteur direction en tenant compte d'un \`y\` qui descend, poser le plan caméra perpendiculaire du bon côté, et relier sa longueur au FOV par une tangente. Tout se fait sur **un** exemple chiffré, un joueur \`E\`${N}; les trois autres orientations sont à toi.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'valider-une-carte-fermee', titre: 'Valider une carte fermée' },
  mans: ['man 3 floor', 'man 3 atan2', 'man 3 cos', 'man 3 sin'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit du joueur' },
    {
      type: 'texte',
      texte: `Une phrase sur la carte${N}: «${N}The map must be composed of only 6 possible characters: 0 for an empty space, 1 for a wall, and N,S,E or W for the player's start position and spawning orientation.${N}» Une sur la vue${N}: «${N}a "realistic" 3D graphical representation of the inside of a maze from a first-person perspective${N}». Et rien sur l'angle de vue${N}: le FOV est ton choix. La fiche de correction, elle, demande que l'orientation de départ soit juste, «${N}test for each cardinal orientation (N, S, E, W)${N}»${N}: le correcteur change la lettre dans le \`.cub\` et regarde la première image.`,
    },
    {
      type: 'texte',
      texte: `Trois choses décrivent le joueur${N}: **où** il est (une position), **vers où** il regarde (un vecteur direction), et **ce que couvre** l'écran (un vecteur plan caméra). C'est la façon de faire du tutoriel de Lode Vandevenne, que tout le monde cite${N}; la page n'en donne pas le lien parce que ses blocs de code forment un raycaster complet. Le principe, lui, tient ici en deux vecteurs.`,
    },

    { type: 'titre', id: 'repere', texte: 'Le repère de la carte' },
    {
      type: 'texte',
      texte: `\`x\` est la colonne, vers la droite${N}; \`y\` est la ligne, vers le **bas**, parce que la première ligne lue est en haut du fichier. C'est le \`carte[y][x]\` de [Une carte en mémoire](/comprendre/so_long/grille-en-memoire), et le repère d'écran de [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees). La case \`(x, y)\` n'est plus un point mais un carré${N}: de \`x\` à \`x + 1\` en largeur, de \`y\` à \`y + 1\` en hauteur.`,
    },
    {
      type: 'prediction',
      id: 'trouver-le-joueur',
      terminal: 'bash',
      commande: JOUEUR,
      placeholder: 'La ligne et le caractère où awk trouve E',
      sortie: '111111\n1E0001\n100101\n111111\nligne 2, caractère 2',
      surligner: ['ligne 2, caractère 2'],
      explication: `\`awk\` compte les lignes (\`NR\`) et les caractères (\`index\`) à partir de **1**${N}; \`carte[y][x]\` compte à partir de 0. Le \`E\` est donc la case \`x = 1\`, \`y = 1\`, le carré qui va de 1 à 2 dans les deux sens. Où, dans ce carré, poser le joueur${N}? Ce \`awk\` ne lit pas une carte${N}: il montre une lettre dans quatre lignes écrites en dur. Comment ton programme trouve le joueur, et ce qu'il fait s'il y en a deux, c'est la page [Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee).`,
      verif: { commande: JOUEUR, attendu: '(?<![\\s\\S])111111\\n1E0001\\n100101\\n111111\\nligne 2, caractère 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'position', texte: 'Une position au centre de la case' },
    {
      type: 'texte',
      texte: `La position est faite de deux \`double\`, pas de deux entiers${N}: le joueur avance par petits pas, et un pas de 0,1 le laisse dans la même case. La case où il se trouve est la partie entière de chaque coordonnée.`,
    },
    {
      type: 'texte',
      texte: `Pourquoi \`(1,5${N}; 1,5)\` et pas \`(1${N}; 1)\`${N}? Le point \`(1${N}; 1)\` est le **coin** haut gauche de la case, celui qu'elle partage avec trois murs, \`(0, 0)\`, \`(1, 0)\` et \`(0, 1)\`. Tout ce qui part de lui partirait pile sur une ligne de la grille. Au centre, \`(x + 0,5${N}; y + 0,5)\`, il est à 0,5 de chaque côté. Le sujet ne l'impose pas${N}; ce que donne un départ au coin à l'écran, le défi de la page te le fait voir.`,
    },
    {
      type: 'prediction',
      id: 'partie-entiere',
      terminal: 'bash',
      commande: CASE,
      placeholder: 'Ce que donnent (int)x et floor(x), surtout pour -0.30',
      sortie: 'x =  1.50   (int)x =  1   floor(x) =  1.0\nx =  1.99   (int)x =  1   floor(x) =  1.0\nx =  0.30   (int)x =  0   floor(x) =  0.0\nx = -0.30   (int)x =  0   floor(x) = -1.0\nx = -1.50   (int)x = -1   floor(x) = -2.0',
      surligner: ['x = -0.30   (int)x =  0   floor(x) = -1.0'],
      explication: `Pour une position positive, \`(int)\` et \`floor\` donnent la même case${N}: 1,99 est encore dans la case 1. Pour -0,3, non${N}: \`(int)\` tronque vers zéro (C11, 6.3.1.4) et rend 0, une case **dans** la carte${N}; \`floor\` rend -1, hors de la carte. Un joueur n'a pas de raison d'être en \`x < 0\`${N}: seulement s'il traverse le mur du bord. Les collisions sont un bonus, mais lire \`carte[y][x]\` hors du tableau peut faire planter le programme, et un plantage vaut 0 ([Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation) y revient). Dans ce cas, laquelle des deux te montre le problème${N}?`,
      verif: { commande: CASE, attendu: '(?<![\\s\\S])x =  1\\.50   \\(int\\)x =  1   floor\\(x\\) =  1\\.0\\nx =  1\\.99   \\(int\\)x =  1   floor\\(x\\) =  1\\.0\\nx =  0\\.30   \\(int\\)x =  0   floor\\(x\\) =  0\\.0\\nx = -0\\.30   \\(int\\)x =  0   floor\\(x\\) = -1\\.0\\nx = -1\\.50   \\(int\\)x = -1   floor\\(x\\) = -2\\.0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'direction', texte: 'Le vecteur direction' },
    {
      type: 'texte',
      texte: `La direction est un vecteur de longueur 1${N}: avancer d'un pas, c'est ajouter à la position ce vecteur multiplié par le pas. Pour le joueur \`E\` de l'exemple, l'est est à droite sur la carte, du côté où \`x\` grandit${N}: direction \`(1${N}; 0)\`. Un pas de 0,25 le mène de \`(1,5${N}; 1,5)\` à \`(1,75${N}; 1,5)\`, toujours dans la case \`(1, 1)\`. Combien de pas de 0,25 avant d'atteindre la case \`(2, 1)\`${N}?`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Le nord est en haut du dessin, mais «${N}en haut${N}», c'est \`y\` qui diminue.** Pour \`N\`, \`S\` et \`W\`, écris le vecteur toi-même, puis vérifie-le sur \`joueur.txt\`${N}: depuis \`(1,5${N}; 1,5)\`, un pas de 0,5 doit t'emmener vers la ligne 0 pour le nord. Le signe de \`y\` pour le nord est **le** piège de cette page${N}: le prendre «${N}comme en maths${N}» fait démarrer un joueur \`N\` face au sud, et le test des quatre orientations de la fiche l'attrape.`,
    },

    { type: 'titre', id: 'plan', texte: 'Le plan caméra' },
    {
      type: 'texte',
      texte: `L'écran est un segment posé **devant** le joueur, à la distance de la direction, et **perpendiculaire** à elle. Le plan caméra est le vecteur qui va du milieu de ce segment à son bout **droit**. Pour le joueur \`E\`, avec un plan de longueur 0,66${N}: \`(0${N}; 0,66)\`. Les étapes ci-dessous le vérifient sur l'exemple.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Perpendiculaire', texte: `Deux vecteurs sont perpendiculaires quand leur produit scalaire est nul${N}: \`1 × 0 + 0 × 0,66 = 0\`. Le plan \`(0,3${N}; 0,6)\` aurait-il convenu${N}? Calcule.` },
        { titre: 'Du bon côté', texte: `Tourné vers l'est sur le dessin, ta main droite montre le **bas** du dessin, là où \`y\` grandit${N}: le \`y\` du plan est positif. Avec la matrice de rotation de [Bonus${N}: transformations](/comprendre/fdf/bonus-transformations), tourner \`(1${N}; 0)\` de +90° donne \`(0${N}; 1)\`${N}: quand \`y\` descend, un angle positif tourne dans le sens des aiguilles d'une montre sur le dessin, donc vers la droite.` },
        { titre: 'Les deux bouts', texte: `Le milieu de l'écran est \`(1,5${N}; 1,5) + (1${N}; 0) = (2,5${N}; 1,5)\`. Son bout droit, côté sud, est au bout du plan${N}: \`(2,5${N}; 1,5) + (0${N}; 0,66) = (2,5${N}; 2,16)\`. Le bout gauche, calcule-le${N}: de quel côté du milieu est-il, et dans quelle case de \`joueur.txt\` tombe-t-il${N}? Ce sont des points de l'écran, pas encore des directions de rayon.` },
        { titre: 'Une colonne, un point', texte: `Chaque colonne de pixels de ta fenêtre correspond à un point de ce segment, de la colonne 0 au bout gauche à la dernière au bout droit. Comment on passe d'une colonne à son point, puis au rayon qui part du joueur, c'est [Lancer un rayon](/comprendre/cub3d/lancer-un-rayon).` },
      ],
    },
    {
      type: 'texte',
      texte: `Deux réglages, donc, qui ne disent pas la même chose. La **largeur de la fenêtre** fixe le nombre de colonnes, donc le nombre de rayons${N}: une image de 640 colonnes, c'est 640 rayons. La **longueur du plan** fixe le FOV, l'ouverture du cône. Passer de 320 à 1280 colonnes change-t-il ce que le joueur voit, ou seulement la finesse avec laquelle il le voit${N}? Et doubler la longueur du plan, à fenêtre égale${N}?`,
    },
    {
      type: 'texte',
      texte: `Un plan **du mauvais côté**, \`(0${N}; -0,66)\` pour le joueur \`E\`, ne fait pas planter le programme${N}: l'image sort **en miroir**. Ce qui est à droite s'affiche à gauche, les textures sont retournées, et les pas de côté \`A\` et \`D\` semblent inversés. Et un plan qui n'est pas perpendiculaire${N}: que devient un mur vu de face${N}?`,
    },

    { type: 'titre', id: 'fov', texte: 'Longueur du plan et FOV' },
    {
      type: 'texte',
      texte: `Le joueur, le milieu de l'écran et son bout droit forment un triangle rectangle${N}: angle droit au milieu de l'écran, côté adjacent la direction (longueur 1), côté opposé le plan (0,66). L'angle au joueur est la moitié du FOV, et \`tan(FOV / 2) = longueur du plan / longueur de la direction\`. \`awk\` n'a pas de \`tan\`, mais \`atan2(0.66, 1)\` est l'angle dont la tangente vaut 0,66, en radians.`,
    },
    {
      type: 'prediction',
      id: 'fov-066',
      terminal: 'bash',
      commande: FOV,
      placeholder: 'Le FOV, en degrés, pour un plan de 0,66 et une direction de 1',
      sortie: 'plan 0.66 -> FOV 66.85 degres',
      surligner: ['66.85'],
      explication: `\`2 × atan(0,66)\` vaut 1,1668 radian, soit 66,85°${N}: un peu plus que les 66° souvent cités. \`pi = atan2(0, -1)\` est l'astuce \`awk\` pour avoir π. Dans l'autre sens, pour un FOV de 60°, le plan mesure \`tan(30°) ≈ 0,5774\`${N}; pour 90°, \`tan(45°) = 1\`. Le sujet n'impose aucun FOV${N}; choisis-en un et sache dire d'où vient ta longueur de plan.`,
      verif: { commande: FOV, attendu: '(?<![\\s\\S])plan 0\\.66 -> FOV 66\\.85 degres\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Seul le **rapport** des deux longueurs compte. Une direction de longueur 2 avec un plan de 1,32 donne-t-elle le même FOV que 1 et 0,66${N}? Et pourquoi garder quand même la direction de longueur 1${N}? Pense au pas du joueur.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page a chiffré **une** orientation. Les vecteurs de \`N\`, \`S\` et \`W\`, l'endroit où ton programme les range et le moment où il les pose sont à toi. Ce que devient le plan quand le joueur tourne (la même rotation que la direction) est dans [Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'trois-orientations', texte: 'Les trois autres orientations, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dessine', texte: `Recopie \`joueur.txt\` sur une feuille, avec les axes${N}: \`x\` vers la droite, \`y\` vers le bas. Remplace \`E\` par \`N\`, puis \`S\`, puis \`W\`, et dessine à chaque fois la flèche de la direction et le segment de l'écran.` },
        { titre: 'Écris les vecteurs', texte: `Pour chacune, la direction et le plan de longueur 0,66. Trois contrôles${N}: la direction a une longueur de 1${N}; le produit scalaire direction · plan vaut 0${N}; et le plan est à droite, ce que tu vérifies en tournant la direction de +90° avec la matrice de la page FdF.` },
        { titre: 'Les deux bouts', texte: `Pour \`N\`, depuis \`(1,5${N}; 1,5)\`, calcule les deux bouts de l'écran. Lequel est à gauche${N}? Dans quelle case de \`joueur.txt\` tombe-t-il${N}?` },
        { titre: 'Le miroir, exprès', texte: `Prends la direction de \`E\` et mets le plan à \`(0${N}; -0,66)\`. Sur ton dessin, quel bout de l'écran est maintenant au bout du plan${N}? Si ton cub3D tourne déjà, essaie-le face à une texture qui a un sens (une lettre, une flèche), puis remets le plan du bon côté.` },
        { titre: 'Dans ton cub3D', texte: `Prends une carte où les quatre murs autour du joueur sont différents (un couloir d'un côté, un mur proche de l'autre). Écris **avant** de lancer ce que la première image doit montrer pour \`N\`, \`S\`, \`E\` et \`W\`, puis change la lettre et compare, comme le fera le correcteur.` },
      ],
    },

    { type: 'titre', id: 'fov-essai', texte: 'Cinq longueurs de plan' },
    {
      type: 'texte',
      texte: `Prédis le FOV de chaque longueur avant de lancer. Le plan de 1,32 est le double de 0,66${N}: le FOV double-t-il${N}? Et celui de 0,33 est-il la moitié de 66,85°${N}?`,
    },
    { type: 'commande', terminal: 'bash', commande: FOV_ESSAI },
    {
      type: 'texte',
      texte: `Si tu ajoutes des touches qui changent le FOV, que fais-tu varier${N}: la longueur du plan, ou un angle dont tu tires la longueur avec \`tan\`${N}? Et que se passe-t-il quand le FOV approche de 180°${N}?`,
    },
  ],
  verifie: [
    {
      question: `Direction de longueur 1, plan de longueur 1${N}: quel FOV${N}?`,
      options: ['45°', '66°', '90°', '180°'],
      bonne: 2,
      explication: `\`tan(FOV / 2) = 1 / 1\`, donc \`FOV / 2 = 45°\` et \`FOV = 90°\`.`,
      revoir: 'fov',
    },
    {
      question: `Dans \`carte[y][x]\`, la ligne 0 est en haut du fichier. Un pas selon le vecteur \`(0${N}; 1)\` emmène le joueur…`,
      options: [
        `vers la ligne 0, en haut de la carte`,
        `vers les lignes de numéro croissant, en bas de la carte`,
        `vers la droite, comme \`(1${N}; 0)\``,
      ],
      bonne: 1,
      explication: `\`y\` grandit d'une ligne à la suivante du fichier, donc vers le bas du dessin. C'est pour ça que le signe de \`y\` du nord n'est pas celui des maths du lycée.`,
      revoir: 'direction',
    },
    {
      question: `Le plan caméra pointe à gauche du joueur au lieu de sa droite${N}: que se passe-t-il${N}?`,
      options: [
        `Rien${N}: seule la longueur du plan compte`,
        `Le programme lit hors de la carte`,
        `L'image est en miroir${N}: la droite s'affiche à gauche, les textures sont retournées`,
        `Le FOV est divisé par deux`,
      ],
      bonne: 2,
      explication: `Le bout droit de l'écran est au bout du plan${N}: s'il est à gauche, toute l'image est retournée. Le programme ne plante pas, d'où l'intérêt de regarder une texture asymétrique.`,
      revoir: 'plan',
    },
    {
      question: `Direction de longueur 2, plan de longueur 1,32${N}: comparé à 1 et 0,66, le FOV est…`,
      options: [
        `le même, 66,85°${N}: seul le rapport des longueurs compte`,
        `deux fois plus grand`,
        `deux fois plus petit`,
      ],
      bonne: 0,
      explication: `\`tan(FOV / 2) = 1,32 / 2 = 0,66\`${N}: même tangente, même angle. Une direction de longueur 1 reste plus pratique, parce qu'un pas multiplié par elle garde sa longueur.`,
      revoir: 'fov',
    },
    {
      question: `Pourquoi la position du joueur est-elle en \`double\`${N}?`,
      options: [
        `Parce que la MiniLibX l'exige`,
        `Parce que le joueur avance par petits pas à l'intérieur d'une case`,
        `Pour pouvoir stocker des cartes plus grandes`,
      ],
      bonne: 1,
      explication: `Avec des entiers, le joueur sauterait de case en case. En \`double\`, un pas de 0,1 le déplace dans sa case, et la case est la partie entière.`,
      revoir: 'position',
    },
    {
      question: `Un joueur a traversé le mur du bord et se trouve en \`x = -0,3\`. Que donne \`(int)x\`${N}?`,
      options: [
        `-1, la colonne hors de la carte`,
        `0, une colonne dans la carte, comme si de rien n'était`,
        `Une erreur à la compilation`,
      ],
      bonne: 1,
      explication: `\`(int)\` tronque vers zéro${N}: -0,3 donne 0, et la colonne 0 existe. \`floor(-0.3)\` donne -1. Le mieux reste que le joueur ne sorte jamais de la carte.`,
      revoir: 'position',
    },
  ],
  defi: `Ton correcteur te demande deux touches qui élargissent et rétrécissent le FOV, ou de faire démarrer le joueur au coin haut gauche de sa case au lieu de son centre, puis d'expliquer ce qui change à l'écran. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de lignes as-tu touchées, et les quatre orientations sont-elles toujours justes${N}?`,
  precedent: { slug: 'valider-une-carte-fermee', titre: 'Valider une carte fermée' },
  suivant: { slug: 'lancer-un-rayon', titre: 'Lancer un rayon' },
}
