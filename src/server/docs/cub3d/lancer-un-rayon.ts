// Page « Lancer un rayon » : matiere dans docs/ressources/cub3d-carte.md, concept 5, §2.3 (rayon parallele, 0 × infini), §3.1 (R4 Permadi, R5 Amanatides
// et Woo, tous deux cites sans lien), §5.B.1 et §5.B.2 (lodev ni cite ni lie ici), annexe A (rayon.awk, flottants.c).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c`.
// Regle anti-corrigé (carte §5, relecture stricte) : la direction du rayon est calculee pour UNE colonne (au quart de la fenetre), par la geometrie de
// l'exemple, sans formule colonne -> direction ; le cas general est une question. Le DDA de grille est donne par son IDEE (la ligne la plus proche
// d'abord), puis par une trace a la main de trois cases ou l'etudiant decide a chaque case ; la reponse n'est que dans l'explication d'une prediction. Aucun DDA ecrit : ni C,
// ni pseudo-code, ni prose pas a pas, aucune boucle. deltaDist et sideDist sont nommes et chiffres sur l'exemple ; leur mise a jour n'est ni donnee ni posee (relecture finale).
// L'awk est rayon.awk reecrit en calculs litteraux (relecture I1) : ni fonction, ni variable, une ligne printf par intersection, les quatre lignes
// de la trace seulement ; sans carte, sans fusion, sans test de mur. La QCM finale porte sur le rayon (1 ; 0), pas sur le mur de la trace, qui est l'exercice « Continue la trace ». Les autres t (x = 4, x = 5, y = 0) sont a calculer par l'etudiant. Le C jouet fait trois operations isolees sur des double (flottants.c reduit), sans rayon.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// Un rayon en dur, depart (1,5 ; 2,5), direction (1 ; -0,5) : un t litteral par ligne de la grille, rien d'autre.
const RAYON = `awk 'BEGIN {
printf "ligne x = 2 : t = %.4g\\n", (2 - 1.5) / 1
printf "ligne x = 3 : t = %.4g\\n", (3 - 1.5) / 1
printf "ligne y = 2 : t = %.4g\\n", (2 - 2.5) / -0.5
printf "ligne y = 1 : t = %.4g\\n", (1 - 2.5) / -0.5 }'`
const SORTIE_RAYON = 'ligne x = 2 : t = 0.5\nligne x = 3 : t = 1.5\nligne y = 2 : t = 1\nligne y = 1 : t = 3'
const RAYON_QUART = `awk 'BEGIN {
printf "ligne x = 3 : t = %.4g\\n", (3 - 1.5) / 1
printf "ligne y = 2 : t = %.4g\\n", (2 - 2.5) / -0.33 }'`

const INFINI = `cd "$(mktemp -d)"
cat > inf.c <<'EOF'
#include <stdio.h>

int\tmain(void)
{
\tdouble\trx;
\tdouble\tinf;
\tdouble\tnan_;

\trx = 0.0;
\tinf = 1.0 / rx;
\tnan_ = rx * inf;
\tprintf("1.0 / 0 = %f ; 0 * (1.0 / 0) = %f\\n", inf, nan_);
\tprintf("inf < 3.0 : %d ; 3.0 < inf : %d\\n", inf < 3.0, 3.0 < inf);
\tprintf("nan < 3.0 : %d ; nan > 3.0 : %d ; nan == nan : %d\\n", nan_ < 3.0, nan_ > 3.0, nan_ == nan_);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror inf.c -o a && ./a`
const SORTIE_INFINI = '1.0 / 0 = inf ; 0 * (1.0 / 0) = nan\ninf < 3.0 : 0 ; 3.0 < inf : 1\nnan < 3.0 : 0 ; nan > 3.0 : 0 ; nan == nan : 0'

// Sortie exacte, du debut a la fin : la sortie affichee et la regex ne peuvent pas diverger.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\n') + '\\s*(?![\\s\\S])'

export const lancerUnRayon: DocsPage = {
  projet: 'cub3d',
  slug: 'lancer-un-rayon',
  titre: 'Lancer un rayon',
  intro: `Après cette page, tu sauras trouver la direction du rayon d'**une** colonne de l'écran, dire pourquoi un rayon ne traverse la grille qu'en franchissant des lignes verticales et horizontales, ce que mesurent les deux nombres qu'on appelle souvent \`deltaDist\` et \`sideDist\`, et tu auras suivi à la main un rayon sur trois cases. Tu sauras aussi ce que devient une division par zéro quand le rayon est parallèle à un axe. La page ne donne pas l'algorithme${N}: ni boucle, ni pseudo-code. Le parcours de la grille, c'est toi qui l'écris.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'joueur-direction-et-plan', titre: 'Joueur, direction et plan caméra' },
  mans: ['man 3 fabs'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit du rayon' },
    {
      type: 'texte',
      texte: `Une phrase${N}: «${N}You have to create this representation using the ray-casting principles mentioned earlier.${N}» Les «${N}principles mentioned earlier${N}» renvoient au résumé, qui nomme le ray-casting et Wolfenstein 3D sans le décrire${N}: le sujet ne donne aucun calcul. Ce que la page appelle un **rayon**, c'est une demi-droite qui part du joueur et passe par un point de l'écran${N}; le ray-casting cherche le premier mur qu'elle rencontre.`,
    },

    { type: 'titre', id: 'colonne', texte: 'Le rayon d\'une colonne' },
    {
      type: 'texte',
      texte: `L'exemple de toute la page est une grille jouet, pas un \`.cub\`${N}: 6 colonnes, 5 lignes, un bord de murs et un intérieur vide, \`111111\` / \`100001\` / \`100001\` / \`100001\` / \`111111\`. Les murs sont les cases où \`x\` vaut 0 ou 5, ou \`y\` vaut 0 ou 4. Le joueur est au centre de la case \`(1, 2)\`, en \`(1,5${N}; 2,5)\`, tourné vers l'est${N}: direction \`(1${N}; 0)\`, plan caméra \`(0${N}; 0,66)\`, comme dans [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan).`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'L\'écran', texte: `Le milieu de l'écran est à \`(1,5${N}; 2,5) + (1${N}; 0) = (2,5${N}; 2,5)\`. Son bout droit est au bout du plan${N}: \`(2,5${N}; 2,5) + (0${N}; 0,66) = (2,5${N}; 3,16)\`. Le bout gauche, tu l'as calculé sur l'exemple de la page précédente${N}; refais-le ici.` },
        { titre: 'Une colonne', texte: `Une fenêtre de 640 colonnes, et la colonne au **quart** de sa largeur en partant de la gauche${N}: son point est à mi-chemin entre le bout gauche et le milieu, à la moitié de la longueur du plan, 0,33, du côté opposé au bout droit${N}: \`(2,5${N}; 2,17)\`.` },
        { titre: 'Son rayon', texte: `La direction du rayon va du joueur à ce point${N}: \`(2,5${N}; 2,17) − (1,5${N}; 2,5) = (1${N}; −0,33)\`. Le \`y\` est négatif${N}: le rayon part vers le nord, à gauche du regard, ce qui est juste pour une colonne de la moitié gauche.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le cas général est à toi. Quelle colonne de 640 est **pile** au quart, si la colonne 0 est au bout gauche et la colonne 639 au bout droit${N}? Quelle colonne tombe au milieu de l'écran${N}? Et pour une colonne quelconque, comment obtiens-tu son point sur le segment${N}? Une remarque encore${N}: \`(1${N}; −0,33)\` n'est pas de longueur 1. Faut-il le ramener à 1${N}? Garde la question pour [Distance et fisheye](/comprendre/cub3d/distance-et-fisheye).`,
    },
    {
      type: 'texte',
      texte: `La suite de la page prend un rayon un peu plus à gauche, aux nombres plus ronds${N}: \`(1${N}; −0,5)\`, celui du point \`(2,5${N}; 2)\` de l'écran. Est-il bien dans l'écran${N}? Compare 0,5 à la longueur du plan. Le rayon de la colonne au quart revient dans «${N}Essaie${N}».`,
    },

    { type: 'titre', id: 'grille', texte: 'Des cases, deux familles de lignes' },
    {
      type: 'texte',
      texte: `Un rayon pourrait avancer par petits pas de 0,01 et regarder à chaque pas dans quelle case il est${N}: lent, et il peut sauter le coin d'un mur. Or les murs sont des **cases** entières. Le rayon ne change de case qu'en franchissant une ligne de la grille${N}: une ligne **verticale** (\`x\` entier) le fait passer à la case de gauche ou de droite, une ligne **horizontale** (\`y\` entier) à celle du dessus ou du dessous. F. Permadi le dit dans son tutoriel de 1996${N}: «${N}instead of checking each pixels, we only have to check each grid${N}».`,
    },
    {
      type: 'texte',
      texte: `D'où l'idée du parcours de grille qu'on appelle, dans les raycasters, **DDA** (Amanatides et Woo, 1987, «${N}a variant of the DDA line algorithm${N}»)${N}: parmi la prochaine ligne verticale et la prochaine ligne horizontale, le rayon franchit d'abord **la plus proche**, et la case derrière elle est la prochaine case traversée. Le sigle est celui du tracé de segment de [Tracer un segment](/comprendre/fdf/tracer-un-segment)${N}: même famille d'idées, avancer par sauts réguliers, mais pas le même problème. Là, un pixel par colonne${N}; ici, une case par ligne franchie.`,
    },
    {
      type: 'texte',
      texte: `«${N}Plus proche${N}» se mesure **le long du rayon**. Un point du rayon s'écrit \`départ + t × direction\`${N}: à \`t = 0\`, le joueur${N}; à \`t = 1\`, le point de l'écran${N}; plus \`t\` est grand, plus le point est loin. Comparer deux lignes, c'est comparer les \`t\` où le rayon les coupe. L'\`awk\` ci-dessous calcule ces \`t\` pour **un** rayon écrit en dur et les quatre lignes dont la trace a besoin, une division écrite en dur par ligne. Il ne connaît pas la grille, ne cherche aucun mur et ne range rien${N}: le tri, c'est toi.`,
    },
    {
      type: 'prediction',
      id: 'intersections',
      terminal: 'bash',
      commande: RAYON,
      placeholder: 'Le t des lignes x = 2 et y = 2, puis l\'écart entre deux t d\'une même famille',
      sortie: SORTIE_RAYON,
      surligner: ['ligne x = 2 : t = 0.5', 'ligne y = 2 : t = 1'],
      explication: `Pour la ligne \`x = 2\`, le rayon doit avancer de 0,5 en \`x\`, à raison de 1 par unité de \`t\`${N}: \`t = 0,5\`. Pour la ligne \`y = 2\`, il doit avancer de 0,5 vers le haut, à raison de 0,5 par unité de \`t\`${N}: \`t = 1\`. À \`t = 1\`, le rayon est en \`(1,5${N}; 2,5) + 1 × (1${N}; −0,5) = (2,5${N}; 2)\`${N}: le point de l'écran.`,
      verif: { commande: RAYON, attendu: exacte(SORTIE_RAYON) },
    },

    { type: 'titre', id: 'ecarts', texte: 'deltaDist et sideDist, sur l\'exemple' },
    {
      type: 'texte',
      texte: `Regarde la sortie, famille par famille. D'une verticale à la suivante, \`t\` passe de 0,5 à 1,5${N}: 1 de plus. D'une horizontale à la suivante, de 1 à 3${N}: 2 de plus. Pour passer d'une ligne verticale à la suivante, le rayon avance de 1 en \`x\`${N}: avec \`rx = 1\`, il lui faut \`|1 / 1| = 1\` unité de \`t\`. Pour passer d'une horizontale à la suivante, il avance de 1 en \`y\`${N}: avec \`ry = −0,5\`, il lui faut \`|1 / −0,5| = 2\`. Cet écart, mesuré le long du rayon, porte souvent le nom de **\`deltaDist\`**${N}: 1 en \`x\`, 2 en \`y\`, pour ce rayon.`,
    },
    {
      type: 'texte',
      texte: `Le \`t\` de la **prochaine** ligne de chaque famille, compté depuis le joueur, porte souvent le nom de **\`sideDist\`**. Au départ, pour ce rayon${N}: 0,5 en \`x\` (la ligne \`x = 2\`) et 1 en \`y\` (la ligne \`y = 2\`). Comparer les deux, c'est savoir quelle ligne vient en premier. Une question, que la page te laisse${N}: pourquoi l'écart entre deux verticales est-il le **même** tout le long du rayon${N}?`,
    },

    { type: 'titre', id: 'trace', texte: 'Trois cases, à la main' },
    {
      type: 'texte',
      texte: `Sur papier quadrillé, dessine la grille, le joueur en \`(1,5${N}; 2,5)\` et le rayon \`(1${N}; −0,5)\`. Pour chaque case, cherche dans la sortie les deux lignes candidates, décide laquelle le rayon franchit, et note la case où il entre.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Départ', texte: `Le rayon est dans la case \`(1, 2)\`. Quelle ligne franchit-il, à quel \`t\`, et dans quelle case entre-t-il${N}? Cette case est-elle un mur${N}?` },
        { titre: 'Deuxième case', texte: `Même question depuis la case où tu es arrivé.` },
        {
          titre: 'Troisième case',
          texte: `Même question encore. Puis relance l'\`awk\` et compare avec ta liste.`,
          prediction: {
            id: 'trois-cases',
            terminal: 'bash',
            commande: RAYON,
            placeholder: 'Les trois cases après (1, 2), la ligne franchie et son t',
            sortie: SORTIE_RAYON,
            surligner: [],
            explication: `\`x = 2\` à \`t = 0,5\` → case \`(2, 2)\`, au point \`(2${N}; 2,25)\`${N}; \`y = 2\` à \`t = 1\` → case \`(2, 1)\`, au point \`(2,5${N}; 2)\`${N}; \`x = 3\` à \`t = 1,5\` → case \`(3, 1)\`, au point \`(3${N}; 1,75)\`. Trois cases vides. Chaque point se vérifie par \`départ + t × direction\`.`,
            verif: { commande: RAYON, attendu: exacte(SORTIE_RAYON) },
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Dans ta liste, chaque case partage un **côté** avec la précédente, jamais un coin seul${N}: c'est l'argument des 4 voisins de [Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee). Et le rayon n'a pas encore trouvé de mur${N}: la suite est dans «${N}Essaie${N}».`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Quand \`y\` diminue, la case du dessus a un \`y\` plus petit.** Avec \`ry\` négatif, les lignes horizontales franchies sont \`y = 2\`, puis \`1\`, puis \`0\`${N}: dans quel sens vont-elles avec \`ry\` positif, et laquelle est la première${N}? Même question pour les verticales avec \`rx\` négatif.`,
    },

    { type: 'titre', id: 'parallele', texte: 'Un rayon parallèle à un axe' },
    {
      type: 'texte',
      texte: `Le rayon du milieu de l'écran, pour un joueur tourné vers l'est, vaut \`(1${N}; 0)\`. Son écart entre deux horizontales serait \`|1 / 0|\`. En entiers, une division par zéro est un comportement indéfini (sur le banc, le programme s'arrête sur SIGFPE)${N}; en \`double\`, la norme IEEE 754 donne autre chose.`,
    },
    {
      type: 'prediction',
      id: 'infini',
      terminal: 'bash',
      commande: INFINI,
      placeholder: 'Ce que valent 1.0 / 0 et 0 * (1.0 / 0), et les comparaisons',
      sortie: SORTIE_INFINI,
      surligner: ['1.0 / 0 = inf', 'nan == nan : 0'],
      explication: `\`1.0 / 0\` vaut l'**infini**, sans erreur. C'est juste${N}: un rayon horizontal ne franchit jamais de ligne horizontale, et un \`t\` infini n'est jamais le plus petit (\`3.0 < inf\` vaut 1). En revanche, \`0 × infini\` donne **NaN** («${N}not a number${N}»), et toute comparaison avec NaN est fausse, même \`nan == nan\`. Un choix fait par une comparaison part alors toujours du même côté, sans rien dire. Quand ton programme pourrait-il multiplier zéro par cet infini${N}? Pense à un joueur posé **pile** sur une ligne de la grille, et à ce que la page précédente disait du centre de la case.`,
      verif: { commande: INFINI, attendu: exacte(SORTIE_INFINI) },
    },

    { type: 'titre', id: 'fermee', texte: `Un rayon finit-il toujours sur un mur${N}?` },
    {
      type: 'texte',
      texte: `Oui, si la carte est vraiment fermée et si le joueur est dedans${N}: chaque case traversée touche la précédente par un côté, et un bord de murs sans trou finit par arrêter le rayon. C'est tout l'enjeu de [Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee). Si la carte a un trou, ou si le joueur est sorti de la carte, le rayon continue au-delà du tableau, et lire \`carte[y][x]\` hors de ses bornes peut faire planter le programme. Un calcul de \`t\` ne sait rien des murs${N}: si tu calcules la ligne \`y = 0\` pour le rayon de l'exemple, le point obtenu sort de la grille.`,
    },
    {
      type: 'texte',
      texte: `Un cas reste à trancher${N}: le rayon qui passe **pile** par un coin, là où une verticale et une horizontale ont le même \`t\`. Laquelle franchir d'abord${N}? Le choix change-t-il la case où l'on trouve le mur, ou seulement la face touchée${N}? «${N}Essaie${N}» te le fait chercher sur un exemple.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page donne l'idée, une trace de trois cases et des pièges. Elle ne donne ni la boucle, ni la mise à jour de \`sideDist\`, ni le choix de la case suivante selon le signe des composantes, ni le passage d'une colonne quelconque à son rayon. Le parcours de la grille, avec ses choix (égalités, rayon parallèle, arrêt sur un mur), c'est le tien, et c'est lui qu'on te demandera d'expliquer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'jusqu-au-mur', texte: 'Jusqu\'au mur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Continue la trace', texte: `Reprends le rayon \`(1${N}; −0,5)\` dans la case \`(3, 1)\`. Calcule les \`t\` des lignes suivantes (\`x = 4\`, \`x = 5\`, \`y = 0\`) et continue la trace jusqu'au mur.` },
        { titre: 'Le mur', texte: `Note trois choses${N}: la case du mur, la famille de la **dernière** ligne franchie (verticale ou horizontale), et son \`t\`. Pourquoi la famille compte-t-elle pour savoir quelle face du mur on regarde${N}? Les deux pages suivantes en ont besoin.` },
        { titre: 'Contrôle', texte: `Sur ton dessin, le point touché est-il bien sur le bord de la case du mur${N}? Le \`t\` que tu as noté redonne-t-il ce point par \`départ + t × direction\`${N}?` },
      ],
    },

    { type: 'titre', id: 'colonne-quart', texte: 'Le rayon de la colonne au quart' },
    {
      type: 'texte',
      texte: `Le même calcul, pour le rayon \`(1${N}; −0,33)\` de la colonne au quart et deux lignes seulement. Les autres \`t\`, calcule-les toi-même, puis fais la trace à la main jusqu'au mur.`,
    },
    { type: 'commande', terminal: 'bash', commande: RAYON_QUART },
    {
      type: 'texte',
      texte: `Regarde la ligne \`x = 3\` et la ligne \`y = 2\`${N}: \`t = 1,5\` et \`t = 1,515\`. Le rayon passe tout près d'un coin. Dans quel ordre franchit-il les deux lignes, et dans quelle case est-il entre les deux${N}? Si ton programme arrondissait les \`t\` à 0,1 près, la case du mur changerait-elle${N}? Et la face${N}?`,
    },

    { type: 'titre', id: 'deux-rayons', texte: 'Deux rayons sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une diagonale exacte', texte: `Départ \`(1,5${N}; 2,5)\`, rayon \`(1${N}; 1)\`. Calcule le \`t\` de la ligne \`x = 2\` et celui de la ligne \`y = 3\`. Égaux${N}? Le rayon passe par le coin \`(2, 3)\`. Choisis une règle pour l'égalité, finis la trace jusqu'au mur, puis refais-la avec l'autre règle${N}: même case de mur${N}? Même face${N}?` },
        { titre: 'Un rayon vers le nord', texte: `Départ \`(2,5${N}; 3,5)\`, rayon \`(0${N}; −1)\`. Quelles lignes verticales coupe-t-il${N}? À quels \`t\` coupe-t-il les horizontales${N}? Quelle est la case du mur, et à quel \`t\`${N}?` },
        { titre: 'Dans ton cub3D', texte: `Si ton cub3D affiche déjà des murs, place le joueur de l'exemple dans une carte qui contient la grille jouet, tourne-le vers l'est, et compare ce que ta trace prédit pour le rayon \`(1${N}; −0,5)\` avec ce qu'affiche ton programme pour ce rayon.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Rayon \`(1${N}; −0,5)\`${N}: quel écart de \`t\` entre deux lignes horizontales successives${N}?`,
      options: ['0,5', '1', '2', '−2'],
      bonne: 2,
      explication: `Pour avancer de 1 en \`y\` à raison de 0,5 par unité de \`t\`, il faut \`|1 / −0,5| = 2\`. La sortie de l'\`awk\` le montre${N}: \`y = 2\` à 1, \`y = 1\` à 3. Un écart est une longueur le long du rayon${N}: jamais négatif.`,
      revoir: 'ecarts',
    },
    {
      question: `La prochaine verticale est à \`t = 1,5\`, la prochaine horizontale à \`t = 3\`. Que franchit le rayon d'abord${N}?`,
      options: [
        `La verticale${N}: son \`t\` est le plus petit`,
        `L'horizontale${N}: son \`t\` est le plus grand`,
        `Toujours une verticale avant une horizontale`,
      ],
      bonne: 0,
      explication: `Le plus petit \`t\` est le point le plus proche du joueur le long du rayon. C'est l'étape \`t = 1,5\` de la trace.`,
      revoir: 'trace',
    },
    {
      question: `Un rayon \`(0${N}; −1)\` coupe-t-il des lignes verticales${N}?`,
      options: [
        `Oui, une à chaque unité de \`t\``,
        `Non${N}: \`1 / 0\` vaut l'infini, et il ne franchit jamais de ligne \`x\` entière`,
        `Le programme s'arrête sur une division par zéro`,
      ],
      bonne: 1,
      explication: `En \`double\`, \`1.0 / 0\` vaut \`inf\` sans erreur. Un rayon vertical reste dans sa colonne de cases, et un \`t\` infini n'est jamais le plus petit.`,
      revoir: 'parallele',
    },
    {
      question: `Que vaut \`nan < 3.0\`, et \`nan == nan\`${N}?`,
      options: ['1 et 1', '0 et 1', '1 et 0', '0 et 0'],
      bonne: 3,
      explication: `Toute comparaison avec NaN est fausse, même avec lui-même. NaN vient de \`0 × infini\`${N}: un choix fait par une comparaison part alors toujours du même côté.`,
      revoir: 'parallele',
    },
    {
      question: `Le rayon \`(1${N}; 0)\` du milieu de l'écran, parti de \`(1,5${N}; 2,5)\` dans la grille jouet${N}: où trouve-t-il son premier mur${N}?`,
      options: [
        `Case \`(5, 2)\`, par la ligne verticale \`x = 5\`, à \`t = 3,5\``,
        `Case \`(4, 2)\`, par la ligne verticale \`x = 4\`, à \`t = 2,5\``,
        `Case \`(5, 2)\`, par une ligne horizontale, à \`t = 3,5\``,
      ],
      bonne: 0,
      explication: `Le rayon ne franchit que des verticales${N}: \`x = 2\`, \`3\`, \`4\`, \`5\`, à \`t = 0,5\`, \`1,5\`, \`2,5\`, \`3,5\`. Les cases \`(2, 2)\`, \`(3, 2)\` et \`(4, 2)\` sont vides${N}; \`(5, 2)\` est un mur du bord. Avec \`ry = 0\`, le \`t\` d'une horizontale est infini${N}: jamais le plus petit.`,
      revoir: 'parallele',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal, pour le rayon du milieu de l'écran, la case du mur touché et la famille de la dernière ligne franchie (verticale ou horizontale), puis de tourner le joueur et de prédire la ligne suivante avant qu'elle s'affiche. Fais-le dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de lignes as-tu ajoutées, et à quel endroit de ton code${N}?`,
  precedent: { slug: 'joueur-direction-et-plan', titre: 'Joueur, direction et plan caméra' },
  suivant: { slug: 'distance-et-fisheye', titre: 'Distance et fisheye' },
}
