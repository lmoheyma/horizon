// Page « Vue d'ensemble » : matiere dans docs/ressources/cub3d-carte.md, sections 1, 2, concept 1 et 5 (sujet v12.0, fiche capturee le 2023-01-31).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune `verif` graphique ici : la MiniLibX renvoie aux pages so_long.
// Regle anti-corrigé (carte §5) : aucun programme ne lit, ne valide ni ne dessine une scene ; le .cub du sujet n'est observe que par wc et awk length,
// aucun raycaster n'est decrit, et le parcours pose des questions, pas une suite d'etapes a coder.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LONGUEURS_SUJET = `cd "$(mktemp -d)"
printf 'NO ./path_to_the_north_texture\\nSO ./path_to_the_south_texture\\nWE ./path_to_the_west_texture\\nEA ./path_to_the_east_texture\\n\\nF 220,100,0\\nC 225,30,0\\n\\n        1111111111111111111111111\\n        1000000000110000000000001\\n        1011000001110000000000001\\n        1001000000000000000000001\\n111111111011000001110000000000001\\n100000000011000001110111111111111\\n11110111111111011100000010001\\n11110111111111011101010010001\\n11000000110101011100000010001\\n10000000000000001100000010001\\n10000000000000001101010010001\\n11000001110101011111011110N0111\\n11110111 1110101 101111010001\\n11111111 1111111 111111111111\\n' > sujet.cub
wc -l < sujet.cub
awk '{ printf "%s ", length }' sujet.cub; echo`

const STDERR_PIPE = `faux() { printf 'Error\\nTexture introuvable\\n' >&2; return 1; }
echo "pipe seul : $(faux 2>/dev/null | grep -c Error) ligne"
echo "avec 2>&1 : $(faux 2>&1 | grep -c Error) ligne"
faux 2>/dev/null; echo "code de sortie : $?"`

export const vueDEnsemble: DocsPage = {
  projet: 'cub3d',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 12.0 de cub3D te demande, ce qu'est un fichier \`.cub\`, ce que veut dire ray-casting à l'échelle du projet, ce qui est déjà expliqué dans so_long, ce que le sujet ne dit pas, ce que vérifie la feuille de correction et ce qu'exigent les testers publics.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man ./man/man3/mlx.3', 'man ./man/man3/mlx_new_image.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 12.0 demande' },
    {
      type: 'texte',
      texte: `Le sous-titre annonce le projet${N}: «${N}My first RayCaster with miniLibX${N}». Tu rends **un programme**, \`cub3D\`, qui prend en argument «${N}a map in format *.cub${N}». La description${N}: «${N}You must create a "realistic" 3D graphical representation of the inside of a maze from a first-person perspective. You have to create this representation using the ray-casting principles mentioned earlier.${N}» Le modèle est *Wolfenstein 3D*, que le sujet présente comme «${N}the first FPS ever created${N}».`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne décrit **pas** l'algorithme. Il l'assume${N}: «${N}cub3D is a remarkable playground to explore the playful practical applications of mathematics without having to understand the specifics. With the help of numerous documents available on the internet, you will use mathematics as a tool to create elegant and efficient algorithms.${N}» Les pages qui suivent font le calcul à la main, sur un seul rayon et une ou deux cases, sans écrire le programme à ta place.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport à so_long${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: '`printf` est autorisé', texte: `La liste${N}: «${N}open, close, read, write, printf, malloc, free, perror, strerror, exit, gettimeofday.${N}», puis «${N}All functions of the math library (-lm man man 3 math).${N}» et «${N}All functions of the MinilibX library.${N}» Dans so_long, seul ton ft_printf affichait${N}; ici, le \`printf\` de la libc est permis. «${N}Libft authorized: Yes${N}», comme dans so_long.` },
        { titre: 'Les images de la MiniLibX sont recommandées, pas imposées', texte: `«${N}The use of images of the minilibX library is strongly recommended.${N}» Le sujet de so_long écrivait «${N}The use of the images of the MiniLibX is mandatory.${N}» La fiche, elle, demande un affichage fluide pendant les déplacements${N}: un \`mlx_pixel_put\` par pixel, sur toute la fenêtre et à chaque image, s'y prête mal.` },
        { titre: 'Un Makefile avec une règle `bonus` au tableau', texte: `«${N}Makefile: all, clean, fclean, re, bonus${N}». Et «${N}Files to Submit: All your files${N}», sans liste${N}: le tableau n'exige ni cartes ni textures, mais le correcteur en aura besoin pour lancer ton programme.` },
        { titre: 'Peut-être à deux', texte: `La capture publique de la feuille de correction (2023) évalue **deux** étudiants («${N}You should evaluate 2 students in this team${N}») et a un flag «${N}Incomplete group${N}». Le sujet 12.0 ne dit rien de la taille du groupe. Seul ou à deux${N}: **à vérifier sur l'intra**. À deux, chacun doit pouvoir expliquer tout le code en soutenance.` },
      ],
    },

    { type: 'titre', id: 'fichier-cub', texte: 'Le fichier .cub' },
    {
      type: 'texte',
      texte: `Le \`.cub\` décrit une scène${N}: six **éléments**, puis **la carte**. Les éléments sont les quatre textures \`NO\`, \`SO\`, \`WE\`, \`EA\` («${N}NO ./path_to_the_north_texture${N}»), la couleur du sol \`F\` et celle du plafond \`C\` («${N}R,G,B colors in range [0,255]${N}»). Le sujet fixe peu de règles de forme${N}: «${N}Except for the map content which always has to be the last, each type of element can be set in any order in the file.${N}», «${N}each type of element can be separated by one or more empty lines${N}», «${N}each type of information from an element can be separated by one or more spaces${N}».`,
    },
    {
      type: 'texte',
      texte: `La carte n'a que six caractères${N}: «${N}0 for an empty space, 1 for a wall, and N,S,E or W for the player's start position and spawning orientation${N}». «${N}The map must be closed/surrounded by walls, if not the program must return an error.${N}» Et surtout${N}: «${N}The map must be parsed as it looks in the file. Spaces are a valid part of the map and are up to you to handle.${N}» Contrairement au \`.ber\`, rien ne la dit rectangulaire. L'exemple «${N}minimalist${N}» du sujet, recopié ici avec \`printf\`, est observé avec \`wc\` et \`awk\`${N}: rien ne le lit comme une scène.`,
    },
    {
      type: 'prediction',
      id: 'longueurs-sujet',
      terminal: 'bash',
      commande: LONGUEURS_SUJET,
      placeholder: 'Combien de lignes, et les lignes de la carte ont-elles toutes la même longueur',
      sortie: '22\n30 30 29 29 0 11 10 0 33 33 33 33 33 33 29 29 29 29 29 31 29 29 ',
      surligner: ['0 11 10 0', '29 31 29'],
      explication: `22 lignes${N}: quatre textures, une ligne vide, \`F\` et \`C\`, une ligne vide, puis 14 lignes de carte de 29 à 33 caractères. Les quatre premières commencent par 8 espaces, deux espaces se trouvent **à l'intérieur** des deux dernières, et la ligne du joueur (31) dépasse ses voisines (29). Une carte qui n'est pas un rectangle, avec du vide dedans, est donc valide${N}: ce que «${N}closed${N}» veut dire dans ce cas est la question de [Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee).`,
      verif: { commande: LONGUEURS_SUJET, attendu: '(?<![\\s\\S])22\\n30 30 29 29 0 11 10 0 33 33 33 33 33 33 29 29 29 29 29 31 29 29\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une version de 2020 du sujet avait un autre format${N}: un élément \`R 1920 1080\` (la résolution), un élément \`S\` (un sprite), un caractère \`2\` dans la carte, et une option \`--save\`. Ils ont disparu fin 2022 (v9), et rien n'a changé depuis dans les règles du \`.cub\`. Beaucoup de tutoriels et de testers datent de 2020-2021${N}: si tu y vois \`R\`, \`S\` ou \`2\`, ils parlent de l'ancien projet.`,
    },

    { type: 'titre', id: 'ecran', texte: 'Ce qui s\'affiche, et les touches' },
    {
      type: 'texte',
      texte: `Le monde de cub3D est une **grille en deux dimensions**${N}: des cases, des murs, un joueur qui a une position et une direction. Aucun mur n'a de hauteur dans le fichier. L'illusion de profondeur vient de ce qu'un mur lointain paraît plus petit qu'un mur proche${N}: le ray-casting cherche, à partir du joueur, à quelle distance se trouve le mur qu'on voit dans une direction donnée. C'est tout ce qu'il faut savoir du principe pour l'instant${N}; les pages de calcul le font à la main, sur un seul rayon, sur papier.`,
    },
    {
      type: 'texte',
      texte: `L'image doit respecter le sujet${N}: «${N}Display different wall textures (the choice is yours) that vary depending on which side the wall is facing (North, South, East, West).${N}» et «${N}Your program must be able to set the floor and ceiling colors to two different ones.${N}» Les touches${N}: «${N}The left and right arrow keys of the keyboard must allow you to look left and right in the maze.${N}», «${N}The W, A, S, and D keys must allow you to move the point of view through the maze.${N}», «${N}Pressing ESC must close the window and quit the program cleanly.${N}», et de même pour «${N}the red cross on the window's frame${N}». Enfin${N}: «${N}The management of your window must remain smooth: changing to another window, minimizing, etc.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**A et D ne tournent pas.** Le sujet dit seulement que W, A, S et D déplacent «${N}the point of view${N}». La fiche précise${N}: «${N}Press A (or Q) then D. The player's view must go to the left and then to the right in a straight line.${N}» A et D sont des pas de côté${N}; ce sont les flèches qui font tourner la tête.`,
    },

    { type: 'titre', id: 'erreurs', texte: 'Les erreurs' },
    {
      type: 'texte',
      texte: `«${N}If any misconfiguration of any kind is encountered in the file, the program must exit properly and return "Error\\n" followed by an explicit error message of your choice.${N}» «${N}of any kind${N}»${N}: un élément manquant ou en double, une couleur hors de [0,255], une texture introuvable, un caractère inconnu, une carte ouverte. Et les règles communes${N}: pas de crash hors comportement indéfini, et le sujet n'en déclare aucun. Un \`.cub\`, aussi tordu soit-il, donne \`Error\\n\` et une sortie propre, jamais un segfault.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit pas **où** écrire \`Error\\n\`, ni avec quel code de sortie («${N}exit properly${N}» seulement). Comme pour so_long, stdout ou stderr est **ton choix**. \`perror\`, autorisé, écrit sur stderr, l'usage pour une erreur. Le tester le plus récent, plus bas, exige stderr et un code non nul${N}: c'est sa convention, pas une phrase du sujet.`,
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Relu en entier, le sujet se tait sur${N}: la **taille de la fenêtre** (la version 2020 avait \`R\`)${N}; l'**angle de vue** et les vitesses de déplacement et de rotation${N}; le **nombre de joueurs** («${N}the player's start position${N}», au singulier, sans «${N}exactly one${N}»)${N}; les lignes vides **après** la carte${N}; les tabulations, les fins de ligne \`\\r\\n\`, l'absence de \`\\n\` final, les espaces en fin de ligne${N}; une couleur écrite \`220, 100, 0\`${N}; le format des textures (la MiniLibX Linux ne charge que du xpm)${N}; les noms comme \`.cub\` seul ou \`carte.cub.cub\`.`,
    },
    {
      type: 'texte',
      texte: `**Quelle texture sur quelle face.** «${N}which side the wall is facing${N}» se lit de deux façons${N}: la face tournée vers le nord, ou le mur qu'on voit en regardant vers le nord. Ce sont deux faces opposées. Ni le sujet ni la fiche ne tranchent${N}: choisis, sois **cohérent** pour les quatre textures, et sache le défendre. [Textures des murs](/comprendre/cub3d/textures-des-murs) pose les deux lectures.`,
    },
    {
      type: 'texte',
      texte: `**Les murs qui arrêtent le joueur** sont un **bonus**${N}: «${N}Wall collisions.${N}» La partie obligatoire n'exige donc pas qu'un mur bloque. Mais un joueur qui traverse les murs finit par **sortir de la carte**, et ton programme lit alors hors de ses tableaux${N}: s'il plante, c'est un crash, et la fiche est claire, «${N}no segfault${N}», sinon 0. Le sujet le dit à sa façon${N}: «${N}Your functions should not quit unexpectedly${N}».`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Sur chacun de ces points, tu choisis, puis tu défends ton choix en soutenance. Un choix se défend mieux quand il est cohérent d'un bout à l'autre du programme${N}: si tu refuses \`220, 100, 0\`, ton message d'erreur doit le dire${N}; si tu acceptes les tabulations, partout.`,
    },

    { type: 'titre', id: 'deja-vu', texte: 'Ce que so_long a déjà expliqué' },
    {
      type: 'texte',
      texte: `La MiniLibX, la lecture d'un fichier de carte et la grille en mémoire ne sont **pas** répétées ici. Si tu n'as pas fait so_long, ou si c'est loin, ces pages servent telles quelles${N}:`,
    },
    { type: 'texte', texte: `Lire un fichier ligne à ligne, dernière ligne sans \`\\n\`, fins de ligne Windows${N}: [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber). Une carte comme tableau de chaînes, l'ordre \`[y][x]\`${N}: [Une carte en mémoire](/comprendre/so_long/grille-en-memoire). \`Error\\n\` et une carte refusée${N}: [Les règles d'une carte valide](/comprendre/so_long/valider-une-carte).` },
    { type: 'texte', texte: `Compiler avec \`-lmlx -lXext -lX11\`, ouvrir une fenêtre, un Makefile qui ne relink pas${N}: [MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir). Écrire dans une image, \`size_line\`, les xpm${N}: [Images et tuiles](/comprendre/so_long/images-et-tuiles). \`mlx_loop\`, les hooks, ESC et la croix${N}: [Événements et boucle](/comprendre/so_long/evenements-et-boucle). Libérer ce que la MiniLibX alloue, même sur une erreur à mi-chemin${N}: [Fermer proprement](/comprendre/so_long/fermer-proprement).` },
    { type: 'texte', texte: `Tourner un vecteur avec une matrice${N}: [le bonus de FdF](/comprendre/fdf/bonus-transformations). Le «${N}DDA${N}» de FdF est un tracé de segment ([Tracer un segment](/comprendre/fdf/tracer-un-segment))${N}; dans cub3D, le même nom désigne le parcours d'une grille le long d'un rayon. Même sigle, deux usages.` },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VII) a cinq lignes${N}: «${N}Wall collisions.${N}», «${N}A minimap system.${N}», «${N}Doors which can open and close.${N}», «${N}Animated sprites.${N}», «${N}Rotate the point of view with the mouse.${N}» Tu peux ajouter des fonctions ou des symboles de carte «${N}as long as their use is justified during your evaluation${N}», et même «${N}modify the expected scene file format to fit your needs${N}». Les images du chapitre VIII (sol texturé, barre de vie, arme) sont des exemples, pas des exigences.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}Bonuses will be evaluated only if your mandatory part is perfect. By perfect we naturally mean that it needs to be complete, that it cannot fail, even in cases of nasty mistakes such as incorrect usage, etc.${N}» Le sujet ajoute${N}: «${N}You will be able to create better games later do not waste too much time!${N}»`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre VI, comme pour so_long, sans ajout propre au projet${N}; à deux, la première ligne nomme les deux logins. Le chapitre IX prévoit, si la feuille de correction le mentionne, une modification de ton code «${N}feasible within a few minutes${N}». Les règles communes (Norm, bonus compris${N}; \`cc\` avec \`-Wall -Wextra -Werror\`${N}; «${N}Memory leaks will not be tolerated.${N}») restent celles de la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'parcours', texte: 'Ordre de lecture' },
    {
      type: 'texte',
      texte: `Voici un **ordre de lecture**, pas le plan de ton programme${N}: chaque page répond à des questions, aucune ne te donne une étape à recopier, et l'organisation de ton code reste à toi. Les deux premières se passent de fenêtre${N}; les quatre suivantes se font sur papier, avec une calculatrice ou \`awk\`.`,
    },
    { type: 'texte', texte: `[Lire le fichier .cub](/comprendre/cub3d/lire-le-fichier-cub)${N}: qu'est-ce que le sujet permet entre deux éléments, et dans un élément${N}? \`220, 100, 0\` est-elle une couleur${N}? Que voit-on avec \`cat -A\` qu'un éditeur cache${N}?` },
    { type: 'texte', texte: `[Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee)${N}: que veut dire «${N}closed${N}» quand la carte n'est pas un rectangle et contient des espaces${N}? Une case vide qui ne touche le vide qu'en diagonale ouvre-t-elle la carte${N}?` },
    { type: 'texte', texte: `[Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan)${N}: quel vecteur représente le nord dans un tableau de lignes${N}? D'où vient l'angle de vue, et pourquoi «${N}66°${N}» n'en est pas tout à fait${N}?` },
    { type: 'texte', texte: `[Lancer un rayon](/comprendre/cub3d/lancer-un-rayon)${N}: où un rayon donné coupe-t-il les lignes de la grille, sur deux ou trois cases calculées à la main${N}? Que devient une division par zéro quand il est parallèle à un axe${N}?` },
    { type: 'texte', texte: `[Distance et fisheye](/comprendre/cub3d/distance-et-fisheye)${N}: pourquoi un mur droit peut-il paraître bombé${N}? Que se passe-t-il quand le mur est tout près${N}?` },
    { type: 'texte', texte: `[Textures des murs](/comprendre/cub3d/textures-des-murs)${N}: quelles sont les deux lectures de «${N}facing${N}»${N}? Pourquoi une texture peut-elle apparaître en miroir${N}?` },
    { type: 'texte', texte: `[Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation)${N}: pourquoi la flèche gauche peut-elle tourner à droite${N}? Que reçoit ton programme quand une touche reste enfoncée${N}? Que se passe-t-il au bord de la carte${N}?` },
    { type: 'texte', texte: `[Image et rendu](/comprendre/cub3d/image-et-rendu)${N}: quand redessiner, que coûte une image, et pourquoi la mémoire doit-elle rester stable à chaque touche${N}?` },
    { type: 'texte', texte: `[Bonus](/comprendre/cub3d/bonus)${N}: que faut-il comprendre avant une minimap, une porte ou la souris${N}?` },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique, [une capture de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Cub3d) (\`img/all.jpg\`), date du **31 janvier 2023**${N}: elle précède la v11.0 et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. La transcription \`index.html\` du même dépôt n'est pas fidèle à la capture${N}: cite la capture. En pièces jointes, deux MiniLibX **macOS** (\`minilibx_opengl.tgz\`, \`minilibx_mms_20200219_beta.tgz\`) et aucune archive Linux.`,
    },
    {
      type: 'texte',
      texte: `L'obligatoire y tient en blocs Yes/No. \`make\` sans relink, un exécutable nommé \`cub3D\`. Chaque élément configurable, et une erreur propre «${N}for example an unknown key, double keys, an invalid path..${N}» ou «${N}if the filename doesn't end with the .cub extension${N}». Une fenêtre qui reste ouverte, un contenu «${N}consistent${N}» quand on la cache et la réaffiche. La croix, ESC (Q peut être accepté), les quatre touches de déplacement. Puis${N}: «${N}The player's spawning orientation on the first image must be in accordance with the configuration file, test for each cardinal orientation (N, S, E, W).${N}», les flèches, W puis S, A puis D, et «${N}was the display smooth?${N}» Les textures selon la face, un chemin changé qui change le rendu, un chemin inexistant qui donne une erreur, le sol et le plafond.`,
    },
    {
      type: 'texte',
      texte: `Le bloc «${N}Error management${N}»${N}: «${N}Run the program using numerous arguments and random values.${N}», «${N}Roll either your arm or your face on the keyboard.${N}», «${N}Modify the map.${N}», et une phrase à lire deux fois${N}: «${N}The memory used must not increase each time an action is made.${N}» Une texture chargée ou une image créée à chaque touche se voit dans \`top\`, même si tout est libéré à la fin. Le bonus vaut un point par ligne du sujet «${N}implemented and fully functional${N}», de 0 à 5.`,
    },

    { type: 'titre', id: 'testers', texte: 'Les testers et leurs conventions' },
    {
      type: 'texte',
      texte: `[Cub3D_tester de VestaManuyko](https://github.com/VestaManuyko/Cub3D_tester), le plus récent (dernier commit en avril 2026), a 36 fichiers invalides et 16 valides, lancés sous valgrind. Pour un fichier invalide, il exige un code de sortie **non nul** et que **stderr commence par** \`Error\\n\`. Il compte comme erreur les blocs *still reachable* (\`--errors-for-leak-kinds=all\`). Il n'a pas de délai${N}: pour chaque carte valide, une fenêtre s'ouvre, et il faut la fermer à la main pour que le test continue. Il tient pour valides \`F 123, 123, 123\` et un chemin de texture contenant un espace.`,
    },
    {
      type: 'texte',
      texte: `[cub3d_tester de Tapeky](https://github.com/Tapeky/cub3d_tester) (dernier commit en mars 2025) génère une cinquantaine de \`.cub\`, lit stdout **et** stderr (\`2>&1\`), et veut un code non nul et le mot «${N}Error${N}». Il attend une erreur pour un chemin de texture avec un espace, mais son fichier n'existe pas${N}: l'erreur peut venir de là. [cub3D_map_tester de humblEgo](https://github.com/humblEgo/cub3D_map_tester), le plus étoilé, a été créé en 2020 (dernier commit en 2022)${N}: 25 de ses 35 cartes contiennent le caractère \`2\` de l'ancien format, et un programme qui refuse le \`2\` les «${N}réussit${N}» toutes.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Trois **conventions de testers**, que le sujet n'écrit pas${N}: \`Error\\n\` sur stderr, un code de sortie non nul, aucun bloc *still reachable*. Les testers se contredisent (le chemin avec un espace), et aucun ne regarde le rendu. Un KO n'est pas un 0 automatique${N}: relis le sujet, décide, et sache défendre ton choix.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ce-que-voit-un-tester', texte: 'Ce que voit chaque tester' },
    {
      type: 'texte',
      texte: `Un pipe ne transporte que stdout. Ici, une fonction du shell, \`faux\`, joue le rôle d'un programme qui écrit \`Error\` et un message **sur stderr**, puis sort avec le code 1. On la lit d'abord à travers un pipe seul, puis avec \`2>&1\` comme Tapeky.`,
    },
    {
      type: 'prediction',
      id: 'stderr-pipe',
      terminal: 'bash',
      commande: STDERR_PIPE,
      placeholder: 'Combien de lignes Error dans chaque cas, et quel code de sortie',
      sortie: 'pipe seul : 0 ligne\navec 2>&1 : 1 ligne\ncode de sortie : 1',
      surligner: ['0 ligne', '1 ligne'],
      explication: `Sur stderr, le message existe, mais un pipe seul ne le voit pas${N}; \`2>&1\` renvoie stderr dans stdout, et \`grep\` le trouve. Un programme qui écrit sur stderr avec un code non nul passe Cub3D_tester et Tapeky${N}; un tester qui ne lirait que stdout le marquerait KO. Le sujet ne tranche pas${N}: ce qui compte, c'est de savoir pourquoi un tester échoue, et d'avoir ta réponse prête.`,
      verif: { commande: STDERR_PIPE, attendu: '(?<![\\s\\S])pipe seul : 0 ligne\\navec 2>&1 : 1 ligne\\ncode de sortie : 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'mes-cub', texte: 'Écrire ses fichiers de test avant de coder' },
    {
      type: 'texte',
      texte: `Avant la première ligne de C, prépare un dossier de \`.cub\` écrits avec \`printf\`, pour savoir exactement quels octets ils contiennent${N}: l'exemple du sujet${N}; chaque élément manquant, puis chaque élément en double${N}; une couleur à 256, une à \`-1\`, une à \`12abc\`${N}; une carte ouverte, une carte sans joueur, une avec deux joueurs${N}; une carte avant la ligne \`F\`${N}; une ligne vide au milieu de la carte${N}; un chemin de texture qui n'existe pas${N}; une extension \`.cu\`. Pour chacun, note **avant** de lancer ton programme ce qu'il doit faire et la phrase du sujet qui le dit${N}; là où le sujet se tait, note ton choix.`,
    },
    {
      type: 'texte',
      texte: `Prépare aussi quatre copies d'une même carte valide, une par lettre \`N\`, \`S\`, \`E\`, \`W\`${N}: la fiche teste chaque orientation de départ, et c'est le test qui attrape un nord et un sud inversés.`,
    },
  ],
  verifie: [
    {
      question: `Les touches A et D doivent-elles faire tourner la vue${N}?`,
      options: [
        `Oui${N}: ce sont les touches de gauche et de droite`,
        `Non${N}: elles déplacent le joueur à gauche et à droite, en ligne droite${N}; les flèches tournent`,
        `Au choix${N}: le sujet dit seulement «${N}move the point of view${N}»`,
      ],
      bonne: 1,
      explication: `Le sujet seul pourrait laisser un doute, mais les flèches servent déjà à «${N}look left and right${N}», et la fiche précise${N}: «${N}Press A (or Q) then D. The player's view must go to the left and then to the right in a straight line.${N}» Un programme où A et D tournent rate le bloc «${N}Movements${N}».`,
      revoir: 'ecran',
    },
    {
      question: `La carte peut-elle apparaître avant la ligne \`F\` dans le \`.cub\`${N}?`,
      options: [
        `Oui${N}: les éléments sont dans n'importe quel ordre`,
        `Oui, si une ligne vide la sépare de \`F\``,
        `Non${N}: la carte est toujours le dernier élément`,
      ],
      bonne: 2,
      explication: `«${N}Except for the map content which always has to be the last, each type of element can be set in any order in the file.${N}» L'ordre est libre entre les six éléments, pas pour la carte.`,
      revoir: 'fichier-cub',
    },
    {
      question: `Un fichier invalide${N}: où le sujet impose-t-il d'écrire \`Error\\n\`${N}?`,
      options: [
        `Sur stderr, avec un code de sortie non nul`,
        `Nulle part${N}: le sujet ne le dit pas, c'est un choix à défendre`,
        `Sur stdout, là où les testers le lisent`,
      ],
      bonne: 1,
      explication: `Le sujet dit «${N}exit properly and return "Error\\n" followed by an explicit error message of your choice${N}», sans préciser ni la sortie ni le code. Stderr et un code non nul sont ce qu'exige Cub3D_tester, le tester le plus récent${N}: une convention de tester, pas une règle du sujet.`,
      revoir: 'erreurs',
    },
  ],
  defi: `Ton correcteur te demande d'accepter dans le \`.cub\` un septième identifiant facultatif, par exemple une vitesse de déplacement, ou de faire démarrer le joueur tourné de 45° par rapport à sa lettre. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et un \`.cub\` sans le nouvel identifiant marche-t-il toujours${N}?`,
  precedent: null,
  suivant: { slug: 'lire-le-fichier-cub', titre: 'Lire le fichier .cub' },
}
