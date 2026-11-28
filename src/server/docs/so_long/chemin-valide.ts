// Page « Chemin valide : parcourir une grille » : matiere dans docs/ressources/so_long-carte.md, concept 5, §2.2 (gemartin99), §5.B.2, §5.B.3, §5.B.7.
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Pile : `ulimit -s` marche sous Rosetta (mesure au banc) ; compte(n, d) a un cadre de 32 octets a -O0 (objdump), donc 10000 appels = 320 Kio (26 fois sous
// 8192 Kio) et 10000000 appels = 320 Mio (40 fois au-dessus) : aucune frontiere exacte n'est affichee. La profondeur passe en argument : pas de forme
// « 1 + f(...) » qui deviendrait un remplissage qui compte (relecture finale, M4).
// Regle anti-corrigé (carte §5, relecture stricte) : le parcours n'est ecrit ni en code, ni en pseudo-code, ni en etapes ; aucune regle de recursion, aucune file ecrite.
// Les grilles tracees sont des jouets en # . a b (ni P, ni E, ni C) ; les etats sont dessines a la main et seulement montres par cat. La seule carte so_long
// (1PEC0000C0000C1, gemartin99) est montree, pas tracee. Le seul programme C compte en recursion, sans grille. Pas de lien Red Blob ni Wikipedia (ruling §5.B.7).
// La sortie E : posee sans etre tranchee (ruling §5.B.2). Les bornes de la grille restent une question ouverte, sans ordre entre murs et chemin.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const GRILLE = `cd "$(mktemp -d)"
cat > jouet.txt <<'EOF'
  x 0123456
y
0   #######
1   #a..#.#
2   #.#.#.#
3   #...#b#
4   #######
EOF
cat > debut.txt <<'EOF'
vague 0    vague 1
#######    #######
#0..#.#    #01.#.#
#.#.#.#    #1#.#.#
#...#b#    #...#b#
#######    #######
EOF
cat jouet.txt; echo; cat debut.txt`

const DIAGONALE = `cd "$(mktemp -d)"
cat > coin.txt <<'EOF'
####
#a##
##b#
####
EOF
cat coin.txt`

const TRACE_FAUSSE = `cd "$(mktemp -d)"
cat > camarade.txt <<'EOF'
vague 1    vague 2    vague 3
#######    #######    #######
#01.#.#    #012#.#    #012#.#
#1#.#.#    #1#.#.#    #1#3#.#
#...#b#    #22.#b#    #223#b#
#######    #######    #######
EOF
cat camarade.txt`

const PILE = `cd "$(mktemp -d)" && cat > compte.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

static int	compte(int n, int d)
{
	if (n == 0)
		return (d);
	return (compte(n - 1, d + 1));
}

int	main(int argc, char **argv)
{
	if (argc != 2)
		return (1);
	printf("profondeur %s : %d\\n", argv[1], compte(atoi(argv[1]), 0));
	return (0);
}
EOF
cc -Wall -Wextra -Werror compte.c -o compte
(ulimit -s 8192 && echo "pile : $(ulimit -s) Kio" && ./compte 10000); echo "exit $?"
(ulimit -s 8192 && ./compte 10000000); echo "exit $?"`

const SORTIE = `cd "$(mktemp -d)"
cat > porte.txt <<'EOF'
#####
#a+b#
#####
EOF
cat > road7.ber <<'EOF'
111111111111111
1PEC0000C0000C1
111111111111111
EOF
cat porte.txt; echo; cat road7.ber`

const SANS_MUR = `cd "$(mktemp -d)"
cat > ouvert.txt <<'EOF'
  x 0123456
y
0   #######
1   #a....#
2   #.#.#.#
3   #...#b#
4   #######
EOF
cat ouvert.txt`

export const cheminValide: DocsPage = {
  projet: 'so_long',
  slug: 'chemin-valide',
  titre: `Chemin valide${N}: parcourir une grille`,
  intro: `Après cette page, tu sauras ce que peut vouloir dire «${N}valid path${N}», suivre à la main, sur une grille jouet, l'idée d'un parcours qui part d'une case et atteint tout ce qui est atteignable, dire pourquoi une case n'a que 4 voisines et pourquoi on retient celles déjà vues. Tu sauras comparer deux façons de retenir ce qui reste à faire, par leur coût, et poser la question de la sortie \`E\` sans qu'on te donne la réponse. La page ne contient aucun code de parcours${N}: le parcours, c'est ton projet.`,
  duree: '20 min avec les traces',
  prerequis: { slug: 'valider-une-carte', titre: 'Les règles d\'une carte valide' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'phrase', texte: `«${N}valid path${N}»` },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}You must verify if there is a valid path in the map.${N}» Rien de plus. La [Vue d'ensemble](/comprendre/so_long/vue-ensemble) a posé la lecture usuelle, tirée du but du joueur («${N}collect all collectibles on the map and then escape${N}»)${N}: depuis le \`P\`, on doit pouvoir atteindre **chaque** \`C\` **et** le \`E\`, sans passer par un mur. C'est une lecture, pas une phrase du sujet${N}; c'est aussi celle du tester de gemartin99, qui refuse \`1PEC0000C0000C1\`, une carte dont ce sont les \`C\` qui ne s'atteignent pas.`,
    },
    {
      type: 'texte',
      texte: `La même phrase du but parle de «${N}the shortest possible route${N}». Elle décrit ce que cherche le **joueur**${N}: rien dans le sujet ne demande à ton programme de calculer un plus court chemin. La question est seulement${N}: atteignable ou non${N}?`,
    },

    { type: 'titre', id: 'idee', texte: `L'idée${N}: un pot de peinture` },
    {
      type: 'texte',
      texte: `Pense à l'outil «${N}pot de peinture${N}» d'un logiciel de dessin. Tu verses de la peinture sur une case. Elle passe d'une case à une case **voisine**, par un côté, jamais par un coin, jamais dans un mur. Quand elle ne bouge plus, les cases peintes sont exactement celles qu'on peut atteindre depuis le départ, et les autres ne le sont pas. On appelle ça un **flood fill** (remplissage par diffusion)${N}; dans sa forme qui avance par vagues, un **parcours en largeur** (BFS, *breadth-first search*). Les mots comptent moins que l'image.`,
    },
    {
      type: 'texte',
      texte: `Pour voir la peinture avancer, on dessine des **états**. Dans chaque case peinte, on écrit un chiffre${N}: le nombre de pas qu'il faut pour y aller depuis le départ par le plus court chemin. Toutes les cases d'un même chiffre forment une **vague**. La grille jouet ci-dessous n'est pas une carte so_long${N}: \`#\` est un mur, \`.\` une case libre, \`a\` le départ, \`b\` une case qu'on voudrait atteindre. Les deux premiers états sont dessinés. À toi de dessiner les suivants sur papier, une grille par vague. Quand t'arrêtes-tu${N}?`,
    },
    {
      type: 'prediction',
      id: 'trace',
      terminal: 'bash',
      commande: GRILLE,
      placeholder: `Tes états suivants, la dernière vague, et si b est peinte`,
      sortie: '  x 0123456\ny\n0   #######\n1   #a..#.#\n2   #.#.#.#\n3   #...#b#\n4   #######\n\nvague 0    vague 1\n#######    #######\n#0..#.#    #01.#.#\n#.#.#.#    #1#.#.#\n#...#b#    #...#b#\n#######    #######',
      surligner: ['#...#b#'],
      explication: `Vague 2${N}: (1,3) et (3,1). Vague 3${N}: (2,3) et (3,2). Vague 4${N}: (3,3), et elle seule. La vague 5 n'apporte rien${N}: c'est fini. Ton dernier état a 8 cases peintes, \`a\` comprise. La colonne x = 5, avec \`b\` en (5,3), reste blanche${N}: la colonne x = 4 est un mur sur toute sa hauteur. **\`b\` n'est pas atteignable.** Regarde la case (3,3)${N}: elle touche deux cases de la vague 3, (2,3) et (3,2). Elle est peinte une fois, avec un seul chiffre. Les coordonnées sont écrites \`(x, y)\`${N}; dans ton tableau, ce serait \`g[y][x]\`, comme dans [Une carte en mémoire](/comprendre/so_long/grille-en-memoire).`,
      verif: { commande: GRILLE, attendu: '(?<![\\s\\S])  x 0123456\\ny\\n0   #######\\n1   #a\\.\\.#\\.#\\n2   #\\.#\\.#\\.#\\n3   #\\.\\.\\.#b#\\n4   #######\\n\\nvague 0    vague 1\\n#######    #######\\n#0\\.\\.#\\.#    #01\\.#\\.#\\n#\\.#\\.#\\.#    #1#\\.#\\.#\\n#\\.\\.\\.#b#    #\\.\\.\\.#b#\\n#######    #######\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'voisins', texte: 'Quatre voisins, pas huit' },
    {
      type: 'texte',
      texte: `Une case a 8 cases autour d'elle${N}: 4 par les côtés, 4 par les coins. Lesquelles sont ses voisines${N}? Le sujet répond pour toi, par le joueur${N}: «${N}The player should be able to move in these four directions: up, down, left, and right.${N}» Le parcours suit les mêmes règles que le joueur, sinon il trouve des chemins que le joueur ne peut pas prendre. Une grille de 4 cases sur 4${N}:`,
    },
    {
      type: 'prediction',
      id: 'coin',
      terminal: 'bash',
      commande: DIAGONALE,
      placeholder: `b est-elle atteignable depuis a${N}? Avec 4 voisins, puis avec 8`,
      sortie: '####\n#a##\n##b#\n####',
      surligner: ['#a##', '##b#'],
      explication: `Avec 4 voisins, les quatre côtés de \`a\` sont des murs${N}: la peinture ne bouge pas, \`b\` reste blanche. Avec 8, \`b\` touche \`a\` par un coin, et elle serait peinte dès la vague 1. Le joueur, lui, ne passe jamais par un coin${N}: avec 8 voisins, ton programme dirait «${N}chemin valide${N}» sur une carte où le joueur est enfermé.`,
      verif: { commande: DIAGONALE, attendu: '(?<![\\s\\S])####\\n#a##\\n##b#\\n####\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et au bord${N}? Une case de la première ligne a, sur le papier, une voisine «${N}au-dessus${N}». Dans ton tableau, cette case n'existe pas${N}: la section «${N}Juste après le bord${N}» de [Une carte en mémoire](/comprendre/so_long/grille-en-memoire) a montré ce que donne une lecture juste après la dernière ligne. Cette question-là, la page te la laisse${N}: quand ta peinture arrive au bord d'une grille, qu'est-ce qui, dans **ton** programme, garantit qu'elle ne lit pas une case qui n'existe pas${N}? Écris ta réponse avant ton code.`,
    },

    { type: 'titre', id: 'deja-vue', texte: 'Une case déjà vue' },
    {
      type: 'texte',
      texte: `Dans la trace, une case peinte garde son chiffre${N}: elle ne se repeint pas. Que se passerait-il si on l'oubliait${N}? Prends (1,1) et (2,1), deux voisines. La peinture passe de l'une à l'autre, et de l'autre à l'une, sans fin. Dans la grille jouet, la peinture fait même le tour du pilier en (2,2)${N}: elle peut tourner autour pour toujours. Retenir les cases déjà vues, c'est ce qui fait qu'un parcours **s'arrête**.`,
    },
    {
      type: 'texte',
      texte: `Retenir, c'est écrire quelque part. Si tu écris dans la grille elle-même, la carte change${N}: or le jeu a besoin de ses \`C\`, de son \`E\` et de son \`P\` à leur place. La section «${N}Marquer sans abîmer${N}» de [Une carte en mémoire](/comprendre/so_long/grille-en-memoire) pose la question de la copie, et montre que \`g2 = g\` n'en est pas une. Autre choix possible, une seconde grille, à côté, qui ne sert qu'à retenir. Les deux se défendent${N}: à toi de dire ce que coûte le tien, en allocations et en \`free\`.`,
    },
    {
      type: 'prediction',
      id: 'camarade',
      terminal: 'bash',
      commande: TRACE_FAUSSE,
      placeholder: `La case fausse, la vague où elle apparaît, et la règle oubliée`,
      sortie: 'vague 1    vague 2    vague 3\n#######    #######    #######\n#01.#.#    #012#.#    #012#.#\n#1#.#.#    #1#.#.#    #1#3#.#\n#...#b#    #22.#b#    #223#b#\n#######    #######    #######',
      surligner: ['#22.#b#'],
      explication: `Voici la trace d'un camarade sur la même grille. À la vague 2, il peint (2,3) avec un 2. Or (2,3) ne touche aucune case de la vague 1 par un côté${N}: elle touche (1,2) par un **coin**. Le 2 est faux, c'est un 3. L'erreur se propage${N}: sa vague 3 peint (3,3) trop tôt, et sa trace finit une vague avant la tienne. Ici, le résultat «${N}\`b\` atteignable ou non${N}» ne change pas, et c'est ce qui rend l'erreur sournoise${N}: sur la grille de la section précédente, la même erreur dit «${N}oui${N}» là où la réponse est «${N}non${N}».`,
      verif: { commande: TRACE_FAUSSE, attendu: '(?<![\\s\\S])vague 1    vague 2    vague 3\\n#######    #######    #######\\n#01\\.#\\.#    #012#\\.#    #012#\\.#\\n#1#\\.#\\.#    #1#\\.#\\.#    #1#3#\\.#\\n#\\.\\.\\.#b#    #22\\.#b#    #223#b#\\n#######    #######    #######\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'cout', texte: 'Deux façons de retenir ce qui reste à faire' },
    {
      type: 'texte',
      texte: `Sur papier, tu vois toute la grille d'un coup. Un programme, lui, doit retenir deux choses${N}: les cases déjà vues, et celles qui restent à traiter. Pour ces dernières, il y a deux façons classiques. La première est **récursive**${N}: la pile d'appels sert de mémoire, et chaque appel pas encore terminé y tient une place. La seconde est une **file**, que tu gères toi-même, sur le tas${N}: premier arrivé, premier servi. La page n'écrit ni l'une ni l'autre${N}; elle compare ce qu'elles coûtent.`,
    },
    {
      type: 'texte',
      texte: `La pile est petite. La page [BUFFER_SIZE](/comprendre/get_next_line/buffer-size) l'a vue casser avec un tableau trop grand${N}; une récursion trop profonde la casse aussi, appel après appel. \`compte.c\` n'a rien à voir avec une grille${N}: \`compte(n, d)\` s'appelle avec \`n - 1\` et \`d + 1\` jusqu'à \`n = 0\`, et rend \`d\`, la profondeur atteinte. On le lance deux fois, la pile réglée à 8192 Kio, la valeur par défaut au banc.`,
    },
    {
      type: 'prediction',
      id: 'pile',
      terminal: 'bash',
      commande: PILE,
      placeholder: `Ce qu'affichent les deux lancements, et leurs codes de sortie`,
      sortie: 'pile : 8192 Kio\nprofondeur 10000 : 10000\nexit 0\nexit 139',
      surligner: ['exit 139'],
      explication: `10${N}000 appels imbriqués passent. 10${N}000${N}000 tuent le programme avant tout affichage${N}: 139, c'est 128 + 11, SIGSEGV, la pile dépassée. Ici, chaque appel occupe quelques dizaines d'octets${N}; la limite exacte dépend du compilateur, des options et de ce que contient la fonction, et la page ne l'affiche pas. Retiens l'ordre de grandeur${N}: 8 Mio, c'est quelques centaines de milliers d'appels simples, moins si chaque appel a plus de variables locales. Le banc n'écrit rien de plus${N}; dans un terminal, le shell ajoute souvent «${N}Segmentation fault${N}».`,
      verif: { commande: PILE, attendu: '(?<![\\s\\S])pile : 8192 Kio\\nprofondeur 10000 : 10000\\nexit 0\\n(?:(?!profondeur )[^\\n]*\\n)?exit 139\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ce que ça veut dire pour une carte. Avec la récursion, combien d'appels peuvent être en cours en même temps${N}? Pense à une carte en serpentin, un seul couloir qui fait des allers-retours${N}: la profondeur **peut** approcher le nombre de cases libres. Sur une carte dessinée à la main, quelques centaines de cases, aucun souci. Sur une carte de 1000 lignes de 1000 cases produite par un script, un million de cases, elle peut dépasser ce que tient la pile, et le programme meurt sans \`Error\\n\` ni message. Avec une file, ce qui reste à faire est sur le tas, qui se compte en mégaoctets et plus, pas en quelques kilo-octets${N}: un million de cases y tient. En échange, c'est de la mémoire que tu alloues, qui peut manquer et qu'il faut libérer.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le sujet ne fixe aucune taille de carte, et ne choisit pas pour toi. La récursion est courte à écrire et suffit pour les cartes qu'on voit en soutenance${N}; la file tient sur n'importe quelle carte que la mémoire accepte, et donne en plus la distance de chaque case. Choisis, et prépare la réponse à «${N}et sur une carte de 1000 × 1000${N}?${N}».`,
    },

    { type: 'titre', id: 'sortie', texte: `La sortie se traverse-t-elle${N}?` },
    {
      type: 'texte',
      texte: `Reste une question que le sujet ne tranche pas. Sur la grille jouet, ajoute une case spéciale, \`+\`, entre \`a\` et \`b\`. Puis regarde une vraie carte so_long, \`no_valid_road7.ber\` du [So_long-Tester de gemartin99](https://github.com/gemartin99/So_long-Tester), recopiée ici. Ne la trace pas encore${N}: lis-la.`,
    },
    {
      type: 'prediction',
      id: 'porte',
      terminal: 'bash',
      commande: SORTIE,
      placeholder: `b est-elle atteignable${N}? Et cette carte a-t-elle un chemin valide${N}?`,
      sortie: '#####\n#a+b#\n#####\n\n111111111111111\n1PEC0000C0000C1\n111111111111111',
      surligner: ['#a+b#', '1PEC0000C0000C1'],
      explication: `Ça dépend, dans les deux cas, de la même chose. Si \`+\` se traverse, \`b\` est atteignable${N}; sinon, non. Dans la carte, le seul passage du \`P\` vers les trois \`C\` est la case \`E\`${N}: si la sortie se traverse pendant la vérification, la carte a un chemin valide${N}; si elle ne se traverse pas, aucun \`C\` n'est atteignable. Le sujet ne le dit pas. La feuille de correction dit seulement que le joueur finit en marchant sur la sortie «${N}only after picking every collectible${N}», sans dire ce qui arrive s'il y marche avant. Le tester de gemartin99, lui, attend \`Error\` pour cette carte${N}: il traite la sortie comme un mur. C'est une **convention de tester**, pas une règle du sujet.`,
      verif: { commande: SORTIE, attendu: '(?<![\\s\\S])#####\\n#a\\+b#\\n#####\\n\\n111111111111111\\n1PEC0000C0000C1\\n111111111111111\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La page ne te donne pas la réponse. Elle te donne les questions qui la fixent. Dans ton jeu, que se passe-t-il quand le joueur marche sur \`E\` avant d'avoir tout ramassé${N}: il est bloqué, ou il passe sans finir${N}? Ta vérification dit-elle la même chose que ton jeu, ou accepte-t-elle une carte que ton jeu rend impossible (ou l'inverse)${N}? Écris ton choix avant le code. En soutenance, «${N}le sujet ne le dit pas, j'ai choisi ceci, et mon jeu fait la même chose${N}» est une réponse${N}; un KO de ce tester sur \`no_valid_road7.ber\` n'est pas un 0.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sans-mur', texte: 'Un mur en moins' },
    {
      type: 'texte',
      texte: `La même grille jouet, avec une case libre en (4,1) à la place du mur. Avant de lancer, dis combien de vagues il faut maintenant, et à quelle vague \`b\` est peinte. Puis trace-la sur papier, un état par vague.`,
    },
    {
      type: 'prediction',
      id: 'ouvert',
      terminal: 'bash',
      commande: SANS_MUR,
      placeholder: `La vague de b, et les cases peintes juste avant elle`,
      sortie: '  x 0123456\ny\n0   #######\n1   #a....#\n2   #.#.#.#\n3   #...#b#\n4   #######',
      surligner: ['#a....#'],
      explication: `Les vagues 1 à 4 de la gauche ne changent pas. (4,1) touche (3,1), de la vague 2${N}: elle prend un 3. Puis (5,1) un 4, (5,2) un 5, et \`b\`, en (5,3), un **6**. La dernière vague est la 6, et toutes les cases libres sont peintes. Une seule case changée a ouvert toute une colonne${N}: une seule case peut changer la réponse.`,
      verif: { commande: SANS_MUR, attendu: '(?<![\\s\\S])  x 0123456\\ny\\n0   #######\\n1   #a\\.\\.\\.\\.#\\n2   #\\.#\\.#\\.#\\n3   #\\.\\.\\.#b#\\n4   #######\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, avant le clavier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le serpentin', texte: `Dessine une grille de 7 lignes sur 7 cases, murs au bord, avec un seul couloir intérieur qui fait des allers-retours. Pose \`a\` à un bout et trace les vagues. Quelle est la plus grande${N}? Compare au nombre de cases libres${N}: c'est la situation de la section sur la pile.` },
        { titre: 'Les cartes du tester', texte: `Le tester de gemartin99 a 16 cartes \`no_valid_road*.ber\`. Pour chacune, à la main${N}: quelle case est inatteignable depuis le \`P\`, et la réponse change-t-elle si \`E\` se traverse${N}? Note celles où elle change${N}: ce sont celles où ton choix de la section «${N}La sortie se traverse-t-elle${N}?${N}» compte.` },
        { titre: 'Tes cartes', texte: `Dans ton dossier de cartes, ajoute, avec un heredoc, une carte par situation${N}: un \`C\` enfermé, un \`E\` enfermé, un \`C\` qu'on n'atteint que par un coin, un \`C\` qu'on n'atteint qu'en passant sur \`E\`, une carte valide en serpentin. Écris à côté de chacune ce que ton programme doit répondre, et pourquoi, avant de le lancer.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Combien de voisines a une case, pour le chemin de so_long${N}?`,
      options: [`4`, `8`, `Ça dépend de la taille de la carte`],
      bonne: 0,
      explication: `«${N}up, down, left, and right${N}»${N}: le joueur ne va pas en diagonale, le parcours non plus. Avec 8, on trouve des chemins par les coins que le joueur ne peut pas prendre.`,
      revoir: 'voisins',
    },
    {
      question: `Que se passe-t-il si le parcours ne retient pas les cases déjà vues${N}?`,
      options: [
        `Rien${N}: il va seulement un peu moins vite`,
        `Il repasse sans fin par les mêmes cases`,
        `Il oublie les cases du bord`,
      ],
      bonne: 1,
      explication: `Deux voisines se renvoient l'une à l'autre, et un pilier se contourne pour toujours. Retenir les cases vues, c'est ce qui fait qu'un parcours s'arrête.`,
      revoir: 'deja-vue',
    },
    {
      question: `Dans la grille jouet de la page, \`b\` est-elle atteignable depuis \`a\`${N}?`,
      options: [`Oui, à la vague 6`, `Oui, à la vague 4`, `Non${N}: la colonne x = 4 est un mur sur toute sa hauteur`],
      bonne: 2,
      explication: `La trace s'arrête après la vague 4 avec 8 cases peintes, toutes à gauche du mur. La vague 6 est celle de la variante sans le mur (4,1).`,
      revoir: 'idee',
    },
    {
      question: `Un parcours récursif sur une carte en serpentin d'un million de cases. Quel est le risque${N}?`,
      options: [
        `Aucun${N}: la récursion n'utilise que le tas`,
        `La profondeur d'appels peut dépasser la pile, et le programme meurt sur SIGSEGV`,
        `Le compilateur refuse une récursion aussi profonde`,
      ],
      bonne: 1,
      explication: `Chaque appel en cours tient une place sur la pile, limitée (8192 Kio au banc). Sur un serpentin, la profondeur peut approcher le nombre de cases. Le compilateur ne voit rien${N}: c'est à l'exécution que ça casse.`,
      revoir: 'cout',
    },
    {
      question: `Le sujet dit-il si la sortie se traverse pendant la vérification du chemin${N}?`,
      options: [
        `Oui${N}: elle est un mur tant qu'il reste un collectible`,
        `Non${N}: un tester la traite comme un mur, c'est sa convention${N}; à toi de choisir et de défendre`,
        `Oui${N}: elle se traverse toujours`,
      ],
      bonne: 1,
      explication: `Le sujet se tait. gemartin99 attend une erreur pour \`1PEC0000C0000C1\`, donc traite la sortie comme un mur${N}: une convention de tester. Ce qui compte, c'est que ta vérification et ton jeu disent la même chose.`,
      revoir: 'sortie',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le shell le nombre de cases atteignables depuis le départ, ou de refuser aussi les cartes où un collectible est à plus de 30 pas du départ. Fais l'un des deux, sans IA, et chronomètre-toi. La façon dont tu retiens ce qui reste à faire t'a-t-elle aidé, ou as-tu dû la changer${N}?`,
  precedent: { slug: 'valider-une-carte', titre: 'Les règles d\'une carte valide' },
  suivant: { slug: 'minilibx-compiler-et-ouvrir', titre: `MiniLibX${N}: compiler et ouvrir` },
}
