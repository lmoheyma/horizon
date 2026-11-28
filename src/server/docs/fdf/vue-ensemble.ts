// Page « Vue d'ensemble » : matiere dans docs/ressources/fdf-carte.md, sections 1, 2 et concept 1 (sujet v5.0, fiche capturee le 2023-01-20, en francais).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune `verif` graphique ici : la fenetre, les images et la fermeture renvoient aux pages so_long.
// Regle anti-corrigé (carte §5) : aucun programme ne lit, ne range, ne projette ni ne dessine une carte ; les cartes jouet ne sont lues que par wc et awk '{print NF}',
// aucune formule de projection ni de segment ici, et le parcours decrit des questions, pas une suite d'etapes a coder.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SANS_LM = `cd "$(mktemp -d)" && cat > r.c <<'EOF'
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	if (argc < 2)
		return (1);
	printf("round(%s) = %.1f\\n", argv[1], round(atof(argv[1])));
	return (0);
}
EOF
echo "sans -lm :"
cc -Wall -Wextra -Werror r.c -o r 2>&1 | grep -o "undefined reference to .round."
echo "avec -lm :"
cc -Wall -Wextra -Werror r.c -o r -lm && ./r 2.5`

const CARTES_DEMO = `cd "$(mktemp -d)"
printf '0 0 0 0\\n0 0 0 0\\n0 0 0 0\\n0 0 0 0\\n' > plate4x4.fdf
printf '0 0 0 0\\n0 10 0 0\\n0 0 0 0\\n0 0 0 0\\n' > relief.fdf
printf '0 0 0 0\\n0 0 0\\n0 0 0 0' > bancale.fdf
for f in plate4x4.fdf relief.fdf bancale.fdf; do echo "$f : wc -l $(wc -l < $f), nombres par ligne : $(awk '{print NF}' $f | tr '\\n' ' ')"; done`

export const vueDEnsemble: DocsPage = {
  projet: 'fdf',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.0 de FdF te demande, ce qui change par rapport à so_long, ce que le sujet ne dit pas (couleurs, échelle, cartes irrégulières), ce que vérifie la feuille de correction, pourquoi il n'y a pas de tester, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man ./man/man3/mlx_new_image.3', 'man 3 cos'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 5.0 demande' },
    {
      type: 'texte',
      texte: `Tu rends **un programme**, \`fdf\`, qui prend en argument «${N}A file in format *.fdf${N}». Le sujet le résume${N}: «${N}This project is about creating a simple wireframe model representation of a 3D landscape by linking various points (x, y, z) thanks to line segments (edges).${N}» FdF, c'est «${N}fil de fer${N}», le chapitre II le rappelle. Le chapitre III dit ce que tu dois y apprendre${N}: «${N}how to place points in space, connect them, and most importantly, how to view the scene from a specific viewpoint.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le rendu (VI.1)${N}: «${N}Your program has to represent the model in isometric projection.${N}» La carte est un fichier de nombres, et «${N}Each number represents a point in space:${N}», suivi de trois puces${N}: «${N}The horizontal position corresponds to its abscissa.${N}», «${N}The vertical position corresponds to its ordinate.${N}», «${N}The value corresponds to its altitude.${N}» Le sujet montre \`42.fdf\`, 11 lignes de 19 nombres, des \`0\` et des \`10\`, et dit que \`./fdf 42.fdf\` «${N}Should render a landscape similar to:${N}» une image. Ce mot, *similar*, compte plus bas.`,
    },
    {
      type: 'texte',
      texte: `La fenêtre (VI.2)${N}: «${N}Your program has to display the image in a window.${N}», «${N}Window management must remain smooth (e.g., switching to another window, minimizing, etc.).${N}» ESC et le clic sur la croix du cadre doivent «${N}close the window and quit the program in a clean way.${N}» Et${N}: «${N}The use of the images of the MiniLibX library is mandatory.${N}» Tout ce terrain est celui de so_long${N}: [Événements et boucle](/comprendre/so_long/evenements-et-boucle) et [Fermer proprement](/comprendre/so_long/fermer-proprement) l'expliquent, on ne le répète pas ici.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport à so_long${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Tu calcules où va chaque point',
          texte: `so_long pose des tuiles sur une grille droite${N}: la case \`[y][x]\` va à l'écran en \`x\` fois la taille d'une tuile. Dans FdF, un point a une altitude, et c'est la projection qui décide où il tombe à l'écran. Puis les points sont reliés par des segments que **tu traces toi-même**, pixel par pixel, dans une image${N}: la MiniLibX n'a pas de fonction pour ça.`,
        },
        {
          titre: 'La bibliothèque mathématique est permise',
          texte: `«${N}All functions of the math library (-lm compiler option, man 3 math on some operating systems).${N}» S'y ajoutent \`open, close, read, write, malloc, free, perror, strerror, exit\`, «${N}All functions of the MiniLibX library.${N}», \`gettimeofday()\` et «${N}ft_printf or any equivalent YOU coded.${N}» «${N}Libft authorized: Yes${N}». Le \`printf\` de la libc, \`atoi\`, \`strtol\` n'y sont **pas**${N}: ton \`ft_printf\` et ton \`ft_atoi\` prennent la place des deux premiers, et \`strtol\` n'a pas d'équivalent dans la libft.`,
        },
        {
          titre: 'Le parsing n\'est pas le but',
          texte: `«${N}Keep in mind that the goal of this project is not to parse maps! However, this doesn't mean that your program should crash when run. It means that we assume the map contained in the file is properly formatted.${N}» L'inverse de so_long, qui demande de refuser chaque carte invalide. Le sujet conseille même la libft${N}: «${N}Using get_next_line(), ft_split() and other functions will allow you to read data from the file in a quick and simple way.${N}»`,
        },
        {
          titre: 'Tu rends des cartes',
          texte: `«${N}Files to Submit: Makefile, *.h, *.c, demo .fdf files${N}». Les cartes de démonstration sont nouvelles dans la 5.0. Le Makefile a les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\`, \`re\`, «${N}It must not relink.${N}», et «${N}Global variables are forbidden.${N}»`,
        },
      ],
    },
    {
      type: 'texte',
      texte: `Les fonctions mathématiques ne sont pas dans la libc mais dans \`libm\`${N}: sans \`-lm\` à l'édition de liens, le programme ne se construit pas. Ce petit programme n'a rien de FdF${N}: il arrondit **un** nombre passé en argument avec \`round\`, et utilise \`printf\` pour l'affichage, ce que ton fdf ne pourra pas faire.`,
    },
    {
      type: 'prediction',
      id: 'sans-lm',
      terminal: 'bash',
      commande: SANS_LM,
      placeholder: 'Ce que dit cc sans -lm, puis ce qu\'affiche le programme avec',
      sortie: "sans -lm :\nundefined reference to `round'\navec -lm :\nround(2.5) = 3.0",
      surligner: ["undefined reference to `round'"],
      explication: `La compilation passe, c'est l'**édition de liens** qui échoue${N}: \`math.h\` déclare \`round\`, mais son code est dans \`libm\`. Même chose pour \`cos\`, \`sin\`, \`floor\`, \`sqrt\`. Avec une constante (\`round(2.5)\`), gcc peut calculer le résultat à la compilation et l'oubli ne se voit pas${N}: il réapparaît le jour où l'argument vient de ta carte. Mets \`-lm\` dans ton Makefile, après les fichiers objets, comme \`-lmlx -lXext -lX11\` ([MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir)).`,
      verif: { commande: SANS_LM, attendu: "(?<![\\s\\S])sans -lm :\\nundefined reference to `round'\\navec -lm :\\nround\\(2\\.5\\) = 3\\.0\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `**Les couleurs.** Le sujet 5.0 n'en parle pas${N}: ni format, ni couleur par défaut, ni dégradé. Pourtant l'image du sujet est colorée, la fiche parle de «${N}couleurs en plus${N}», et les copies publiques des cartes de l'intra en contiennent, collées au nombre${N}: \`20,0xFF0000\`.`,
    },
    {
      type: 'texte',
      texte: `Ce format \`z,0xHEX\` est une **convention des cartes de l'intra et de la fiche**, pas une règle du sujet${N}: la couleur est facultative, sur certains points seulement, et ses chiffres ne sont pas toujours six. La couleur d'un point qui n'en a pas est **ton** choix. [Lire une carte .fdf](/comprendre/fdf/lire-une-carte-fdf) et [Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades) y reviennent.`,
    },
    {
      type: 'texte',
      texte: `**L'échelle.** Rien sur la taille de la fenêtre, l'écart entre deux points à l'écran, le centrage, ni l'échelle de l'altitude. Une carte de l'intra va de 0 à 10 sur 19 × 11 points, une autre de 0 à 252 sur 200 × 200. Doivent-elles se ressembler${N}? Une carte de 500 × 500 points doit-elle tenir dans la fenêtre${N}? Que devient un point d'altitude négative, que le sujet ne mentionne pas et que plusieurs cartes ont${N}? Le sujet ne répond pas. [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees) pose ces questions sans y répondre à ta place.`,
    },
    {
      type: 'texte',
      texte: `**Les angles.** «${N}isometric${N}» est le seul mot du sujet sur la projection${N}; ce qu'il veut dire, c'est à toi de le savoir. Et l'image est «${N}similar to${N}», pas identique${N}: à l'œil, ses bords semblent faire environ 40° avec l'horizontale, pas les 30° d'une isométrique exacte. [La projection isométrique](/comprendre/fdf/projection-isometrique) part de la définition.`,
    },
    {
      type: 'texte',
      texte: `**Une carte irrégulière.** Le sujet suppose la carte «${N}properly formatted${N}» et ne dit rien d'une ligne plus courte que les autres. Or, dans les copies publiques des cartes de l'intra, \`pylone.fdf\` a 46 lignes de 48 nombres et une ligne de 47. Trois choix se défendent${N}: refuser la carte avec un message, travailler sur la longueur de la ligne la plus courte, ou compléter les lignes courtes. Aucun n'est imposé. La seule exigence ne se discute pas${N}: ne **jamais** lire hors de ton tableau, parce que le sujet interdit le crash. [Une grille de hauteurs](/comprendre/fdf/grille-de-hauteurs) regarde cette ligne de près.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Sur chacun de ces points, tu choisis, puis tu défends ton choix en soutenance. Rien ne dit non plus où écrire un message d'erreur, ni lequel${N}: \`perror\` et \`strerror\` sont autorisés. Le sujet donne un **binaire de référence**${N}: «${N}On the intranet project page, a binary file called fdf as well as the example file 42.fdf inside a fdf.zip are available to download.${N}» Il montre un choix possible, celui de l'école${N}; il ne dit pas que les autres sont faux.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VIII) a cinq lignes${N}: «${N}Include one extra projection (such as parallel or conic)!${N}», «${N}Zoom in and out.${N}», «${N}Translate your model.${N}», «${N}Rotate your model.${N}» et «${N}Add one more bonus of your choice.${N}» Les couleurs n'y sont pas. D'autres fonctions sont permises «${N}as long as their use is justified during your evaluation. Be smart!${N}» Le chapitre IV demande des fichiers \`_bonus.{c/h}\` et une règle \`bonus\`. La page [Bonus${N}: transformations](/comprendre/fdf/bonus-transformations) y revient.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Le sujet ajoute${N}: «${N}more interesting graphic projects await you in the future. Don't spend too much time on this assignment!${N}»`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre VII, comme pour so_long (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA), sans ajout propre au projet. Le chapitre IX prévoit, si la feuille de correction le mentionne, une modification de ton code pendant la soutenance, «${N}feasible within a few minutes${N}». Les règles communes restent celles de la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble)${N}: Norm, bonus compris, \`cc\` avec \`-Wall -Wextra -Werror\`, «${N}Memory leaks will not be tolerated.${N}», et aucun crash hors comportement indéfini. Une division entière par zéro est un comportement indéfini (au banc, elle tue le programme), une écriture hors de l'image peut planter${N}: les pages [Tracer un segment](/comprendre/fdf/tracer-un-segment) et [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image) les provoquent.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Voici un **ordre de lecture** proposé, pas le plan de ton programme${N}: l'ordre de tes fonctions et de tes appels, c'est toi qui le décides. Les pages sur les repères, la projection et les segments se font sans fenêtre, sur papier et dans un terminal${N}; elles calculent un point ou deux à la main, jamais une carte entière. Chaque page répond à des questions.`,
    },
    { type: 'texte', texte: `[Lire une carte .fdf](/comprendre/fdf/lire-une-carte-fdf)${N}: que contiennent vraiment les cartes fournies, espaces en tête, en fin de ligne, en colonnes, dernière ligne sans \`\\n\`${N}? Que rend \`atoi\` devant une virgule${N}? Elle s'appuie sur [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier) et [char ** et ft_split](/comprendre/libft/tableaux-de-chaines).` },
    { type: 'texte', texte: `[Une grille de hauteurs](/comprendre/fdf/grille-de-hauteurs)${N}: largeur, hauteur, l'ordre \`[y][x]\`${N}; que faut-il garder pour chaque point, combien pèse une carte de 250${N}000 points, et que faire de la ligne de 47 nombres${N}?` },
    { type: 'texte', texte: `[Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees)${N}: où est l'origine de l'écran, dans quel sens va \`y\`, que deviennent une valeur négative et un \`double\` qu'il faut arrondir en pixel${N}?` },
    { type: 'texte', texte: `[La projection isométrique](/comprendre/fdf/projection-isometrique)${N}: que veut dire «${N}isometric${N}», pourquoi des radians, et pourquoi tant de dessins «${N}isométriques${N}» ne le sont pas${N}?` },
    { type: 'texte', texte: `[Tracer un segment](/comprendre/fdf/tracer-un-segment)${N}: entre deux pixels, lesquels allumer${N}? Que se passe-t-il pour une ligne raide, ou quand \`dx\` vaut 0${N}?` },
    { type: 'texte', texte: `[Pixels dans une image](/comprendre/fdf/pixels-dans-une-image)${N}: que se passe-t-il quand on écrit juste à droite, sous ou au-dessus d'une image, et pourquoi valgrind ne le voit pas toujours${N}? Les bases sont dans [Images et tuiles](/comprendre/so_long/images-et-tuiles).` },
    { type: 'texte', texte: `[Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades)${N}: trois canaux dans un \`int\`, \`0xff\` est-il du rouge ou du bleu, et pourquoi la moyenne de deux couleurs donne du gris${N}?` },
    { type: 'texte', texte: `[Bonus${N}: transformations](/comprendre/fdf/bonus-transformations)${N}: l'ordre des rotations compte-t-il, pourquoi un modèle se déforme à force de tourner, et que reçoit-on de la molette${N}?` },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique trouvée (novembre 2026) est [une capture de l'intra](https://github.com/wormav/42_eval/tree/main/Cursus/FdF) (\`img/all.jpg\`), **en français**, datée du **20 janvier 2023**${N}: elle précède la 5.0 et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. La transcription \`index.html\` du même dépôt n'est pas fidèle à la capture (elle ajoute la croix)${N}: cite la capture. En pièces jointes, elle donne le sujet, \`maps.zip\`, le binaire \`fdf\` et \`fdf_linux\`, trois archives de la MiniLibX et \`sources.tgz\`.`,
    },
    {
      type: 'texte',
      texte: `**Gestion des erreurs**, ce que la fiche seule précise${N}: «${N}Testez le fdf sans paramètres, avec trop de paramètres, un fichier qui n'existe pas ou sur lequel vous n'avez pas les droits. […] C'est la seule gestion d'erreur qui est demandée.${N}» Quatre cas, donc. Pour \`open\` et ses erreurs, voir [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides).`,
    },
    {
      type: 'texte',
      texte: `**Gestion graphique**, avec la carte 42${N}: «${N}Une fenêtre s'ouvre${N}», «${N}On peut voir une projection isométrique de la carte 42${N}», ESC «${N}ferme la fenêtre et quitte proprement le programme (pas de fuites de mémoire).${N}» La capture ne cite pas la croix${N}; le sujet 5.0 l'exige, un correcteur qui l'a lu la testera.`,
    },
    {
      type: 'texte',
      texte: `**Tracé**${N}: «${N}Utilisez une carte plate avec que des 0, de taille 4x4.${N}», puis «${N}Même carte mais avec 1 point à une altitude différente. Vérifiez que le rendu correspond et que l'impression de relief est présente.${N}» C'est le test le plus simple de ta projection${N}: tu peux dessiner le résultat attendu sur papier avant d'avoir une fenêtre.`,
    },
    {
      type: 'texte',
      texte: `**Du lourd** et **du plus lourd**${N}: une carte aléatoire de 16x16, puis des cartes plus lourdes, «${N}des couleurs en plus par ex${N}», et un rendu qui reste fluide. **MiniLibX images**${N}: «${N}Regardez le code. Vérifiez que les images MLX sont bien utilisées pour dessiner l'image et non en mettant les pixels un par un.${N}»`,
    },
    {
      type: 'texte',
      texte: `Deux remarques. La fiche dit que, hors des quatre erreurs, «${N}les cartes doivent être formatées correctement${N}»${N}; mais elle a aussi un flag **Crash**, et «${N}celles fournies avec le sujet${N}» comprennent très probablement \`pylone.fdf\`. Et le bonus n'y vaut que si l'obligatoire est parfait${N}: une projection supplémentaire, le zoom «${N}à l'aide du clavier ou de la souris${N}», la translation, la rotation, et «${N}Soyez fou${N}!${N}»`,
    },

    { type: 'titre', id: 'pas-de-tester', texte: 'Pas de tester' },
    {
      type: 'texte',
      texte: `Aucun tester public reconnu pour FdF (recherche de novembre 2026), et le sujet le dit lui-même${N}: «${N}these assignments are not verified by a program${N}». Ce qui en tient lieu, ce sont les cartes fournies avec le sujet (\`maps.zip\`). Une [copie publique de 22 cartes](https://github.com/luna7111/Topographic-Visualizer-v0/tree/main/maps/intra) se trouve dans plusieurs dépôts, avec les mêmes empreintes, ce qui en fait très probablement celles de l'intra${N}: \`42\`, \`plat\`, \`pylone\`, \`elem-col\`, \`t1\`, \`julia\`, \`mars\`… N'ouvre que ce dossier de cartes${N}: le reste du dépôt est un corrigé.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ces cartes ne sont pas toutes «${N}properly formatted${N}»${N}: espaces en fin de ligne, dernière ligne sans \`\\n\`, couleurs de 2, 4 ou 6 chiffres, altitudes négatives, et la ligne courte de \`pylone.fdf\`. Les plus grandes ont 250${N}000 points. Un programme qui ne passe que \`42.fdf\` n'a rien prouvé.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'cartes-demo', texte: 'Écrire ses cartes avant de coder' },
    {
      type: 'texte',
      texte: `Tu rends des cartes de démonstration, et la fiche commence par deux cartes que tu peux écrire tout de suite${N}: la 4 × 4 plate, et la même avec un point surélevé. Ajoute une carte bancale, pour savoir ce que ton programme en fera. Écris-les avec la commande \`printf\` du shell${N}: tu sais alors exactement quels octets elles contiennent. Ici, \`wc -l\` compte les \`\\n\` et \`awk '{print NF}'\` compte les nombres de chaque ligne${N}; rien ne lit ces fichiers comme des cartes.`,
    },
    {
      type: 'prediction',
      id: 'trois-cartes',
      terminal: 'bash',
      commande: CARTES_DEMO,
      placeholder: 'Pour chaque carte, ce que dit wc -l et combien de nombres par ligne',
      sortie: 'plate4x4.fdf : wc -l 4, nombres par ligne : 4 4 4 4 \nrelief.fdf : wc -l 4, nombres par ligne : 4 4 4 4 \nbancale.fdf : wc -l 2, nombres par ligne : 4 3 4 ',
      surligner: ['wc -l 2', '4 3 4'],
      explication: `\`bancale.fdf\` a deux défauts à la fois. Sa dernière ligne n'a pas de \`\\n\`${N}: \`wc -l\` dit 2 pour 3 lignes, comme \`plat.fdf\` des cartes de l'intra (13 pour 14). Et sa deuxième ligne a 3 nombres au lieu de 4, comme la ligne courte de \`pylone.fdf\`. Pour \`relief.fdf\`, la forme est la même que \`plate4x4.fdf\`${N}: le relief n'est que dans les valeurs. Sur papier, devine déjà ce que ton fil de fer devra montrer pour chacune, et note ce que fera ton programme de la bancale.`,
      verif: { commande: CARTES_DEMO, attendu: '(?<![\\s\\S])plate4x4\\.fdf : wc -l 4, nombres par ligne : 4 4 4 4 \\nrelief\\.fdf : wc -l 4, nombres par ligne : 4 4 4 4 \\nbancale\\.fdf : wc -l 2, nombres par ligne : 4 3 4\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'liste', texte: 'Une liste avant de rendre' },
    {
      type: 'texte',
      texte: `Garde cette liste à côté de ton code, et coche-la avant la soutenance${N}: un Makefile qui ne relink pas et qui a \`-lm\`${N}; tes cartes de démonstration dans le rendu${N}; les quatre erreurs de la fiche, sans crash ni fuite${N}; ESC **et** la croix${N}; une image MiniLibX, pas \`mlx_pixel_put\`${N}; aucune fonction interdite (\`nm -u\`, montré dans la [Vue d'ensemble de so_long](/comprendre/so_long/vue-ensemble))${N}; un README. Pour chaque point que le sujet laisse ouvert, couleur par défaut, échelle, carte irrégulière, écris en une phrase ce que tu as choisi et pourquoi.`,
    },
  ],
  verifie: [
    {
      question: `Le sujet 5.0 impose-t-il un format de couleur dans les cartes${N}?`,
      options: [
        `Oui${N}: \`z,0xRRGGBB\`, six chiffres en majuscules`,
        `Non${N}: il n'en parle pas, le format \`z,0xHEX\` vient des cartes de l'intra`,
        `Oui${N}: mais seulement pour le bonus`,
      ],
      bonne: 1,
      explication: `Le sujet ne parle pas de couleur, et son bonus non plus. Les cartes de l'intra en ont, collées au nombre, avec 2, 4 ou 6 chiffres${N}: c'est une convention, et la couleur d'un point sans couleur est ton choix.`,
      revoir: 'non-dit',
    },
    {
      question: `Peux-tu dessiner ton fil de fer avec \`mlx_pixel_put\`${N}?`,
      options: [
        `Oui${N}: c'est une fonction de la MiniLibX, toutes sont autorisées`,
        `Oui${N}: si le rendu reste fluide sur les grandes cartes`,
        `Non${N}: les images de la MiniLibX sont obligatoires`,
      ],
      bonne: 2,
      explication: `«${N}The use of the images of the MiniLibX library is mandatory.${N}» La fiche le contrôle en lisant ton code${N}: «${N}Vérifiez que les images MLX sont bien utilisées pour dessiner l'image et non en mettant les pixels un par un.${N}»`,
      revoir: 'fiche',
    },
    {
      question: `Une ligne de la carte a un nombre de moins que les autres. Que doit faire ton programme${N}?`,
      options: [
        `Ce que tu as choisi et sais défendre, sans jamais lire hors de ton tableau`,
        `Rien de spécial${N}: le sujet suppose la carte bien formée`,
        `Toujours afficher \`Error\\n\`${N}: le sujet impose ce message, comme so_long`,
      ],
      bonne: 0,
      explication: `«${N}we assume the map contained in the file is properly formatted${N}», mais «${N}this doesn't mean that your program should crash${N}». Refuser, prendre la ligne la plus courte ou compléter se défendent${N}; lire une case qui n'existe pas, non.`,
      revoir: 'non-dit',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal, au lancement, le nombre de points de la carte, ou de changer la couleur du fond. Fais l'une des deux dans ton fdf, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et \`42.fdf\` comme ta carte 4 × 4 s'affichent-elles toujours pareil, sans fuite${N}?`,
  precedent: null,
  suivant: { slug: 'lire-une-carte-fdf', titre: 'Lire une carte .fdf' },
}
