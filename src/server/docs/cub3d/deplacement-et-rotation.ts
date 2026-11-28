// Page « Déplacement et rotation » : matiere dans docs/ressources/cub3d-carte.md, concept 8, §1.2 (fleches, WASD), §1.4 (« Wall collisions. »), §2.1 (blocs
// « User basic events » et « Movements » de la fiche, « no segfault »), §2.3 (rotation a l'envers, (int) d'un negatif, touche tenue, mlx_do_key_autorepeatoff),
// §5.A.5 (repetition selon le serveur), §5.B.1 et §5.B.10, annexe A (rot.awk, derive.c, tenue.c, repetition.c).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c`.
// Regle anti-corrigé (carte §5, relecture stricte) : aucun gestionnaire de touches (ni `if (key == W)`, ni tableau touche -> vecteur), aucune fonction de
// rotation, aucun test de collision. UN pas est chiffre (W, direction (0,6 ; 0,8), pas de 0,25) ; S, A et D sont des questions. UNE rotation est chiffree,
// sur UN vecteur ecrit en dur ((0 ; -1) de 0,1 rad, formule de rot.awk en ligne) ; la matrice renvoie a FdF `bonus-transformations`. Tourner le plan avec la
// direction est une idee, sans code ni second vecteur tourne. derive.c (§5.B.1) : reduit a UN vecteur, formules en ligne dans la boucle comme le derive.c de
// la page FdF, sans fonction, sans plan, sans angle cumule ; il n'affiche que des longueurs. Touche tenue : le chiffre du banc (22 KeyPress en 1,5 s, tenue.c,
// xdotool) est cite comme ordre de grandeur, sans verif ; la reponse (etat tenu, pas dans le loop_hook) reste une question. Sortie de carte : questions sur
// papier (experience 4 de la carte), renvoi a `(int)-0.3` de joueur-direction-et-plan.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// UN pas, nombres en dur : la position avant, le vecteur direction de longueur 1, le pas.
const UN_PAS = `awk 'BEGIN { printf "de (1.5 ; 1.5) a (%g ; %g)\\n", 1.5 + 0.6 * 0.25, 1.5 + 0.8 * 0.25 }'`
const SORTIE_UN_PAS = 'de (1.5 ; 1.5) a (1.65 ; 1.7)'

// UNE rotation, nombres en dur : (0 ; -1), le nord quand y descend, tourne de +0,1 rad.
const UNE_ROTATION = `awk 'BEGIN { printf "(%.4f ; %.4f)\\n", 0 * cos(0.1) - (-1) * sin(0.1), 0 * sin(0.1) + (-1) * cos(0.1) }'`
const SORTIE_UNE_ROTATION = '(0.0998 ; -0.9950)'

// UN vecteur (1 ; 0) tourne 100 000 fois de 0,05 rad, en double et en float : on ne regarde que sa longueur.
const DERIVE = `cd "$(mktemp -d)" && cat > derive.c <<'EOF'
#include <math.h>
#include <stdio.h>

int\tmain(void)
{
\tdouble\tdx;
\tdouble\tdy;
\tdouble\tt;
\tfloat\tfx;
\tfloat\tfy;
\tfloat\tg;
\tint\t\ti;

\tdx = 1;
\tdy = 0;
\tfx = 1;
\tfy = 0;
\ti = 0;
\twhile (i++ < 100000)
\t{
\t\tt = dx * cos(0.05) - dy * sin(0.05);
\t\tdy = dx * sin(0.05) + dy * cos(0.05);
\t\tdx = t;
\t\tg = fx * cosf(0.05f) - fy * sinf(0.05f);
\t\tfy = fx * sinf(0.05f) + fy * cosf(0.05f);
\t\tfx = g;
\t\tif (i == 126 || i == 100000)
\t\t\tprintf("%6d rotations : double %.12f ; float %.12f\\n", i, hypot(dx, dy), hypot(fx, fy));
\t}
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror derive.c -o a -lm && ./a`
const SORTIE_DERIVE = '   126 rotations : double 1.000000000000 ; float 1.000001054757\n100000 rotations : double 1.000000000004 ; float 1.000904994536'

// Sortie exacte, du debut a la fin : la sortie affichee et la regex ne peuvent pas diverger.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\n') + '\\s*(?![\\s\\S])'

export const deplacementEtRotation: DocsPage = {
  projet: 'cub3d',
  slug: 'deplacement-et-rotation',
  titre: 'Déplacement et rotation',
  intro: `Après cette page, tu sauras faire avancer le joueur le long de sa direction, tourner un vecteur du bon côté quand \`y\` descend, dire pourquoi la longueur de la direction ne bouge (presque) pas après des milliers de rotations, et poser les bonnes questions sur une touche tenue et sur un joueur qui sort de la carte. **Un** pas et **une** rotation sont chiffrés${N}; les autres touches sont à toi.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'joueur-direction-et-plan', titre: 'Joueur, direction et plan caméra' },
  mans: ['man 3 cos', 'man 3 sin', 'man 3 hypot', 'man mlx_loop'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demandent le sujet et la fiche' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}The left and right arrow keys of the keyboard must allow you to look left and right in the maze.${N}» et «${N}The W, A, S, and D keys must allow you to move the point of view through the maze.${N}» Rien sur la vitesse, rien sur l'angle d'un appui${N}: ce sont tes choix.`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction est plus précise. Les flèches${N}: «${N}The player's view must rotate to the left then to the right as if the player's head was moving.${N}» \`W\` et \`S\`${N}: «${N}go forward and then backward in a straight line${N}». \`A\` et \`D\`${N}: «${N}go to the left and then to the right in a straight line${N}» (des pas de côté, pas des rotations, comme le dit la [Vue d'ensemble](/comprendre/cub3d/vue-ensemble)). Et pour chaque touche${N}: «${N}Each key press must render a visible result on the window${N}».`,
    },
    {
      type: 'texte',
      texte: `Tout part des deux vecteurs de [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan)${N}: la **direction**, de longueur 1, et le **plan caméra**, perpendiculaire, à droite. Se déplacer change la position${N}; tourner change les deux vecteurs. Rien d'autre.`,
    },

    { type: 'titre', id: 'avancer', texte: 'Avancer le long de la direction' },
    {
      type: 'texte',
      texte: `Avancer d'un pas, c'est ajouter à la position la direction multipliée par le pas. Prends un joueur en \`(1,5${N}; 1,5)\` qui a déjà tourné et regarde selon \`(0,6${N}; 0,8)\`, vers le bas et la droite du dessin. Ce vecteur est bien de longueur 1${N}: \`0,6² + 0,8² = 0,36 + 0,64 = 1\`. Où l'emmène un appui sur \`W\` avec un pas de 0,25${N}?`,
    },
    {
      type: 'prediction',
      id: 'un-pas',
      terminal: 'bash',
      commande: UN_PAS,
      placeholder: 'La position après un pas de 0,25 le long de la direction',
      sortie: SORTIE_UN_PAS,
      surligner: ['(1.65 ; 1.7)'],
      explication: `\`1,5 + 0,6 × 0,25 = 1,65\` et \`1,5 + 0,8 × 0,25 = 1,7\`. Le joueur a parcouru 0,25 en ligne droite, ni plus ni moins, **parce que** la direction est de longueur 1${N}: \`0,15² + 0,2² = 0,0625 = 0,25²\`. Il est toujours dans la case \`(1, 1)\`. Combien d'appuis avant qu'il change de case, et dans quelle case entre-t-il${N}? Ce \`awk\` ne lit aucune touche${N}: il fait une addition, nombres écrits en dur.`,
      verif: { commande: UN_PAS, attendu: exacte(SORTIE_UN_PAS) },
    },
    {
      type: 'texte',
      texte: `Les trois autres touches sont à toi. \`S\`${N}: quel signe change, et le joueur recule-t-il exactement sur la ligne qu'il a suivie en avançant${N}? \`A\` et \`D\` demandent un vecteur **perpendiculaire** à la direction${N}: tu en as déjà un, le plan caméra, mais il mesure 0,66, pas 1. Un pas de côté pris sur le plan est-il plus court qu'un pas en avant${N}? Et si tu prends plutôt la direction tournée de 90°, de quel signe, quand \`y\` descend, pour aller à **droite**${N}?`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Deux touches à la fois.** \`W\` et \`D\` tenues ensemble${N}: si tu additionnes les deux mouvements, de quelle longueur le joueur avance-t-il en diagonale${N}? Fais le calcul pour un pas de 0,25 vers l'avant et un de 0,25 de côté. Ce n'est pas une erreur au sens de la fiche, mais ton correcteur peut te demander pourquoi on va plus vite en crabe.`,
    },

    { type: 'titre', id: 'tourner', texte: 'Tourner un vecteur' },
    {
      type: 'texte',
      texte: `Tourner un vecteur \`(x${N}; y)\` d'un angle \`a\` le remplace par \`(x cos a − y sin a${N}; x sin a + y cos a)\`. C'est la matrice de rotation de [Bonus${N}: transformations](/comprendre/fdf/bonus-transformations), qui l'écrit et la trace à la main${N}; elle n'est pas redémontrée ici. Ce qui change dans cub3D, c'est le **sens**${N}: la matrice tourne dans le sens inverse des aiguilles d'une montre quand \`y\` monte, comme sur une feuille de maths. Ici, \`y\` descend.`,
    },
    {
      type: 'prediction',
      id: 'une-rotation',
      terminal: 'bash',
      commande: UNE_ROTATION,
      placeholder: 'Le nord tourné de +0,1 rad, et de quel côté il penche',
      sortie: SORTIE_UNE_ROTATION,
      surligner: ['0.0998'],
      explication: `\`(0${N}; −1)\` est le nord${N}: \`y\` diminue, donc vers le haut du dessin. Tourné de +0,1 radian, il gagne un \`x\` **positif**${N}: il penche vers l'**est**, à droite. Sur la carte, un angle positif tourne donc dans le sens des aiguilles d'une montre, vers la droite du joueur. Si ta flèche gauche ajoute un angle positif, la vue part à droite${N}: le test des flèches de la fiche l'attrape. Que donne \`-0.1\`${N}? Et quelle flèche doit recevoir quel signe, dans **ton** repère${N}?`,
      verif: { commande: UNE_ROTATION, attendu: exacte(SORTIE_UNE_ROTATION) },
    },
    {
      type: 'texte',
      texte: `La longueur, elle, ne change pas${N}: \`0,0998² + 0,9950²\` vaut 1 aux arrondis près. Une rotation ne fait que tourner${N}; c'est pour ça que la direction reste de longueur 1 et que le pas reste un pas.`,
    },
    {
      type: 'texte',
      texte: `Et le **plan caméra**${N}? S'il ne tourne pas, la direction finit par le rejoindre, et l'écran n'est plus perpendiculaire au regard. L'idée de lodev, citée sans lien pour la même raison que dans [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan)${N}: tourner la direction **et** le plan du **même** angle, et ils restent «${N}perpendicular${N}», avec «${N}the same length${N}». Quel est le plan de départ du joueur \`N\`, et que devient-il après la même rotation de 0,1${N}? Calcule-le, puis vérifie le produit scalaire avec \`(0,0998${N}; −0,9950)\`.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Un piège de calcul que la trace à la main de la page FdF montre aussi${N}: dans la deuxième ligne de la formule, \`x\` est l'**ancien** \`x\`. Si tu l'as déjà remplacé par le nouveau, que devient la longueur du vecteur${N}? Essaie sur \`(0${N}; −1)\` avec 0,1.`,
    },

    { type: 'titre', id: 'derive', texte: 'Des milliers de rotations' },
    {
      type: 'texte',
      texte: `Deux façons de garder la vue${N}: un angle cumulé, dont on tire les vecteurs avec \`cos\` et \`sin\`, ou les vecteurs eux-mêmes, tournés un peu à chaque appui. La seconde accumule les erreurs d'arrondi. Dans FdF, des points arrondis à l'entier à chaque appui se déformaient vite (la page [Bonus${N}: transformations](/comprendre/fdf/bonus-transformations) le montre). Ici, les vecteurs sont des \`double\` et ne sont jamais arrondis. Que reste-t-il de la longueur 1 après 126 rotations de 0,05 (environ un tour), puis 100${N}000 (près de 800 tours)${N}?`,
    },
    {
      type: 'prediction',
      id: 'derive-norme',
      terminal: 'bash',
      commande: DERIVE,
      placeholder: 'La longueur du vecteur après 126 puis 100 000 rotations, en double et en float',
      sortie: SORTIE_DERIVE,
      surligner: ['double 1.000000000004', 'float 1.000904994536'],
      explication: `En \`double\`, après 100${N}000 rotations, la longueur s'est écartée de 1 de 4 × 10⁻¹²${N}: personne ne le verra à l'écran. En \`float\`, l'écart atteint 9 × 10⁻⁴, environ deux cents millions de fois plus. Le vecteur n'est jamais arrondi à l'entier${N}: c'est ce qui le sauve, contrairement aux points de FdF. Ce programme ne tourne qu'**un** vecteur et ne regarde que sa longueur${N}; l'angle entre direction et plan dérive-t-il aussi${N}? Faut-il, en \`double\`, ramener la direction à la longueur 1 de temps en temps${N}? Sache répondre, et dire ce que tu as choisi.`,
      verif: { commande: DERIVE, attendu: exacte(SORTIE_DERIVE) },
    },

    { type: 'titre', id: 'touche-tenue', texte: 'Une touche tenue' },
    {
      type: 'texte',
      texte: `Pour recevoir l'appui et le relâchement, tout est dans [Événements et boucle](/comprendre/so_long/evenements-et-boucle)${N}: \`mlx_hook\` avec l'événement 2 (\`KeyPress\`, masque \`1L << 0\`) et l'événement 3 (\`KeyRelease\`, masque \`1L << 1\`), et le piège de \`mlx_key_hook\`, qui sous Linux répond au **relâchement**. Dans so_long, un appui valait une case. Ici, le correcteur tient \`W\` enfoncé et regarde si le joueur avance «${N}smooth${N}».`,
    },
    {
      type: 'texte',
      texte: `Ce que reçoit le programme quand une touche reste enfoncée, le banc l'a mesuré${N}: \`w\` tenu 1,5 seconde sous Xvfb donne **22** \`KeyPress\` et **22** \`KeyRelease\`. Le serveur X **répète** la touche, après un délai, comme si elle était relâchée puis appuyée encore. Le délai et la cadence dépendent des réglages du serveur${N}: ton poste peut donner un autre nombre, mais pas un seul appui.`,
    },
    {
      type: 'texte',
      texte: `D'où la question à trancher avant d'écrire une ligne${N}: faire un pas **à chaque \`KeyPress\`**, ou retenir qu'une touche est **enfoncée** entre son \`KeyPress\` et son \`KeyRelease\`${N}? Dans le premier cas, que voit le correcteur pendant le délai avant la première répétition${N}? Dans le second, qui fait le pas, et à quel moment, si aucun événement n'arrive${N}? \`mlx_loop_hook\` est dans la même page so_long${N}: qu'y mettrais-tu${N}? Et comment ton choix gère-t-il \`W\` et la flèche gauche tenues en même temps${N}?`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**\`mlx_do_key_autorepeatoff\` coupe la répétition pour tout le serveur X**, pas pour ta fenêtre${N}: la MiniLibX appelle \`XAutoRepeatOff\`. Le banc l'a vue rester coupée **après** la fin du programme. Sur ton poste, toutes les applications perdent la répétition, jusqu'à ce que quelque chose la rallume. Si tu l'utilises, chaque chemin de sortie doit appeler \`mlx_do_key_autorepeaton\`, erreurs comprises${N}: les connais-tu tous${N}?`,
    },
    {
      type: 'texte',
      texte: `Dernière question de vitesse${N}: si le pas est fixe et fait à chaque tour de boucle, le joueur va-t-il aussi vite sur une machine deux fois plus rapide, ou quand l'image est plus longue à dessiner${N}? Ce que coûte une image et comment mesurer le temps, c'est [Image et rendu](/comprendre/cub3d/image-et-rendu).`,
    },

    { type: 'titre', id: 'sortie-de-carte', texte: 'Sortir de la carte' },
    {
      type: 'texte',
      texte: `Les murs qui arrêtent le joueur sont un **bonus**${N}: «${N}Wall collisions.${N}» La partie obligatoire ne demande donc pas qu'un mur bloque. Mais la fiche ne pardonne pas un plantage${N}: «${N}no segfault, no other unexpected, premature, uncontrolled or unexpected termination of the program, else the final grade is 0.${N}» Et elle demande de taper sur le clavier «${N}either your arm or your face${N}» sans «${N}strange behaviors${N}».`,
    },
    {
      type: 'texte',
      texte: `Un joueur qui traverse les murs finit par **sortir** de la carte. Au rayon suivant, ton programme lit \`carte[y][x]\` avec une case qui n'existe pas, parfois avec un indice négatif. Et rappelle-toi la conversion de [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan)${N}: \`(int)-0.3\` vaut 0, une case **dans** la carte, alors que le joueur est dehors. Que fait ton programme, aujourd'hui, si le joueur avance tout droit pendant dix secondes${N}?`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un petit pas', texte: `Joueur en \`(1,9${N}; 2,5)\`, tourné vers l'est, la case \`(2, 2)\` est un mur. Un pas de 0,2${N}: où arrive-t-il, et dans quelle case${N}?` },
        { titre: 'Un grand pas', texte: `Joueur en \`(0,9${N}; 2,5)\`, vers l'est, un mur d'une seule case en \`(1, 2)\`, du vide en \`(2, 2)\`. Un pas de 1,2${N}: dans quelle case arrive-t-il${N}? Est-ce un mur${N}? Qu'a-t-il traversé${N}?` },
        { titre: 'Ta règle', texte: `Si tu ne fais pas le bonus, qu'est-ce qui garantit que le joueur ne sort jamais de la carte${N}? Si tu le fais, ne regarder que la case d'arrivée suffit-il, d'après le grand pas${N}? Écris ta réponse avant de coder, et sache la défendre.` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Les autres touches, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Reculer', texte: `Reprends le joueur en \`(1,5${N}; 1,5)\` de direction \`(0,6${N}; 0,8)\`. Calcule la position après \`W\`, puis \`S\`, avec le même pas. Revient-il pile au départ${N}?` },
        { titre: 'De côté', texte: `Pour ce même joueur, écris le vecteur d'un pas à droite (\`D\`) et d'un pas à gauche (\`A\`). Contrôle${N}: produit scalaire nul avec la direction, et \`D\` du côté de la main droite, sur le dessin, avec \`y\` vers le bas.` },
        { titre: 'Le plan', texte: `Le plan de ce joueur, de longueur 0,66, à droite${N}: écris-le, puis tourne la direction et le plan de 0,1 avec la formule. Sont-ils toujours perpendiculaires${N}? Le plan mesure-t-il toujours 0,66${N}?` },
      ],
    },

    { type: 'titre', id: 'le-sens', texte: 'Le sens des flèches' },
    {
      type: 'texte',
      texte: `Prédis le résultat de chaque ligne avant de lancer${N}: vers où penche le nord tourné de -0,1, et l'est \`(1${N}; 0)\` tourné de +0,1${N}?`,
    },
    {
      type: 'commande',
      terminal: 'bash',
      commande: `awk 'BEGIN { printf "(%.4f ; %.4f)\\n", 0 * cos(-0.1) - (-1) * sin(-0.1), 0 * sin(-0.1) + (-1) * cos(-0.1) }'
awk 'BEGIN { printf "(%.4f ; %.4f)\\n", 1 * cos(0.1) - 0 * sin(0.1), 1 * sin(0.1) + 0 * cos(0.1) }'`,
    },
    {
      type: 'texte',
      texte: `L'est tourné de +0,1 gagne-t-il un \`y\` positif, donc vers le **sud**${N}? Est-ce bien la droite d'un joueur qui regarde vers l'est${N}?`,
    },

    { type: 'titre', id: 'dans-ton-cub3d', texte: 'Dans ton cub3D' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le test de la fiche', texte: `Flèche gauche puis flèche droite, \`W\` puis \`S\`, \`A\` puis \`D\`. La vue tourne-t-elle du côté de la flèche${N}? Le joueur revient-il en ligne droite${N}?` },
        { titre: 'Tenir une touche', texte: `Tiens \`W\` deux secondes. Le mouvement est-il régulier dès le début, ou y a-t-il un pas, une pause, puis une rafale${N}? Relâche${N}: le joueur s'arrête-t-il tout de suite${N}?` },
        { titre: 'Mille tours', texte: `Tiens la flèche droite trente secondes, puis avance. Le joueur avance-t-il toujours à la même vitesse, et l'image est-elle toujours droite${N}?` },
        { titre: 'Vers le bord', texte: `Sans collisions, avance vers un mur du bord et continue. Ton programme plante-t-il, affiche-t-il n'importe quoi, ou le joueur reste-t-il dedans${N}? Lance-le sous \`valgrind\` pour voir les lectures hors des tableaux.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Avec \`y\` qui descend, la matrice de rotation standard et un angle positif tournent la vue…`,
      options: [
        `vers la gauche, comme en maths`,
        `vers la droite, dans le sens des aiguilles d'une montre sur la carte`,
        `ça dépend de la longueur du vecteur`,
      ],
      bonne: 1,
      explication: `\`(0${N}; −1)\` tourné de +0,1 donne \`(0,0998${N}; −0,9950)\`${N}: le nord penche vers l'est. Le sens inverse des aiguilles, c'est quand \`y\` monte.`,
      revoir: 'tourner',
    },
    {
      question: `Le joueur tourne. Faut-il aussi tourner le plan caméra${N}?`,
      options: [
        `Non${N}: il est recalculé par la MiniLibX`,
        `Oui, du même angle, pour qu'il reste perpendiculaire à la direction et de même longueur`,
        `Oui, mais de l'angle opposé`,
        `Seulement si le FOV change`,
      ],
      bonne: 1,
      explication: `Direction et plan tournent ensemble, du même angle${N}: une rotation garde les longueurs et l'angle droit entre eux.`,
      revoir: 'tourner',
    },
    {
      question: `Direction \`(0,6${N}; 0,8)\`, pas de 0,25, joueur en \`(1,5${N}; 1,5)\`. Après \`W\`${N}?`,
      options: [`(1,75${N}; 1,75)`, `(1,65${N}; 1,7)`, `(1,6${N}; 1,8)`, `(2,1${N}; 2,3)`],
      bonne: 1,
      explication: `\`1,5 + 0,6 × 0,25 = 1,65\`, \`1,5 + 0,8 × 0,25 = 1,7\`. La direction étant de longueur 1, le joueur a parcouru exactement 0,25.`,
      revoir: 'avancer',
    },
    {
      question: `Le mouvement est saccadé quand le joueur avance d'un pas à chaque \`KeyPress\`. Pourquoi${N}?`,
      options: [
        `La MiniLibX perd des événements`,
        `Le serveur X répète une touche tenue après un délai${N}: un pas, une pause, puis une rafale`,
        `\`KeyPress\` n'arrive qu'au relâchement`,
      ],
      bonne: 1,
      explication: `Le banc compte 22 \`KeyPress\` pour 1,5 seconde de touche tenue, avec un délai avant la première répétition. C'est \`mlx_key_hook\` qui répond au relâchement, pas l'événement 2.`,
      revoir: 'touche-tenue',
    },
    {
      question: `Les collisions avec les murs sont-elles obligatoires${N}?`,
      options: [
        `Oui, la fiche le teste dans «${N}Movements${N}»`,
        `Non, c'est un bonus${N}; mais un joueur qui sort de la carte ne doit pas faire planter le programme`,
        `Non, et un plantage hors de la carte n'est pas pénalisé`,
      ],
      bonne: 1,
      explication: `«${N}Wall collisions.${N}» est dans la liste du bonus. Mais «${N}no segfault${N}»${N}: un plantage pendant la soutenance, c'est 0.`,
      revoir: 'sortie-de-carte',
    },
    {
      question: `En \`double\`, après 100${N}000 rotations de 0,05 rad, la longueur d'un vecteur de longueur 1…`,
      options: [
        `vaut 1 à 4 × 10⁻¹² près`,
        `s'est écartée de 1 d'environ 9 × 10⁻⁴`,
        `est retombée à 0`,
      ],
      bonne: 0,
      explication: `C'est le \`float\` qui s'écarte de 9 × 10⁻⁴. En \`double\`, sans arrondi à l'entier, tourner les vecteurs eux-mêmes reste sans danger visible.`,
      revoir: 'derive',
    },
  ],
  defi: `Ton correcteur te demande une touche de course (vitesse doublée tant qu'elle est tenue), ou d'inverser le sens des deux flèches. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de lignes as-tu touchées, et la touche de course marche-t-elle encore quand tu la tiens avec \`W\` et la flèche gauche${N}?`,
  precedent: { slug: 'textures-des-murs', titre: 'Textures des murs' },
  suivant: { slug: 'image-et-rendu', titre: 'Image et rendu' },
}
