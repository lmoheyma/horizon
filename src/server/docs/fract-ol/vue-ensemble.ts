// Page « Vue d'ensemble » : matiere dans docs/ressources/fract-ol-carte.md, sections 1, 2 et concept 1 (sujet v5.0, fiche capturee le 2022-12-23).
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune `verif` graphique ici : la souris arrive avec la page souris-et-molette, la MiniLibX elle-meme est renvoyee aux pages so_long.
// Regle anti-corrige (carte §5) : aucun programme ne calcule de fractale, de point ni de pixel ; les seuls programmes observent l'edition de liens (-lm, nm).
// Le parcours decrit des questions, pas une suite d'etapes a coder : mis bout a bout, ses paragraphes ne redonnent pas le programme.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LIBM = `L=$(cc -print-file-name=libm.so.6)
for f in sqrt log atof strtod printf; do
	if nm -D --defined-only "$L" | grep -qw "$f"; then echo "$f : dans la libm"; else echo "$f : absent de la libm"; fi
done`

const LM = `cd "$(mktemp -d)" && cat > lm.c <<'EOF'
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int ac, char **av)
{
	double	x;

	x = 0;
	if (ac > 1)
		x = atoi(av[1]);
	printf("sqrt %g, log %g\\n", sqrt(x), log(x));
	return (0);
}
EOF
cc -Wall -Wextra -Werror lm.c -o sans 2>&1 | grep -o "undefined reference to [^ ]*" | sort
echo "---"
cc -Wall -Wextra -Werror -lm lm.c -o avant 2>&1 | grep -o "undefined reference to [^ ]*" | sort
echo "---"
cc -Wall -Wextra -Werror lm.c -lm -o apres && ./apres 2`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <math.h>
#include <stdlib.h>
#include <unistd.h>

double	essai(const char *s)
{
	double	x;

	x = atof(s);
	write(1, "ok\\n", 3);
	return (sqrt(x));
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'fract-ol',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.0 de fract-ol te demande, ce qui change par rapport à so_long, quelles fonctions tu as le droit d'appeler (et pourquoi \`atof\` n'en fait pas partie), ce que le sujet ne fixe pas, ce que vérifie la feuille de correction, pourquoi aucun tester ne t'aidera, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man ./man/man3/mlx.3', 'man 7 complex'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 5.0 demande' },
    {
      type: 'texte',
      texte: `Tu rends **un programme**, \`fractol\`, et un Makefile qui le compile, avec les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\`, \`re\`, et «${N}It must not relink.${N}» Le sujet le décrit ainsi${N}: «${N}This project is about creating a small fractal exploration program. First, you need to understand what a fractal is.${N}» Ses arguments${N}: «${N}The type of fractal to display and any other option available${N}». Trois règles en tête de la partie obligatoire${N}: la MiniLibX, le Makefile sans relink, et «${N}Global variables are forbidden.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le rendu (VI.1)${N}: «${N}Your program must offer the Julia set and the Mandelbrot set.${N}» Deux fractales au minimum, donc. «${N}You must be able to create different Julia sets by passing different parameters to the program.${N}» Le choix se fait sur la ligne de commande${N}: «${N}A parameter is passed on the command line to define what type of fractal will be displayed in a window.${N}», «${N}You can handle more parameters to use them as rendering options.${N}», et «${N}If no parameter is provided, or if the parameter is invalid, the program displays a list of available parameters and exits properly.${N}»`,
    },
    {
      type: 'texte',
      texte: `Toujours en VI.1${N}: «${N}The mouse wheel allows zooming in and out almost infinitely (within the computer's limits). This is the very principle of fractals.${N}» Et pour l'image${N}: «${N}You must use at least a few colors to reveal the depth of each fractal. Experimenting with psychedelic effects is encouraged.${N}»`,
    },
    {
      type: 'texte',
      texte: `La fenêtre (VI.2)${N}: «${N}Your program has to display the image in a window.${N}», «${N}Window management must remain smooth (e.g., switching to another window, minimizing, etc.).${N}», ESC et le clic sur la croix du cadre doivent fermer la fenêtre et quitter «${N}in a clean way${N}», et «${N}The use of the images of the MiniLibX library is mandatory.${N}» C'est, mot pour mot ou presque, le contrat de so_long.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport à so_long${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Aucun fichier à lire', texte: `Pas de carte, pas de \`.ber\`${N}: tout ce que ton programme reçoit passe par \`argv\`. \`open\`, \`read\` et \`close\` restent autorisés, sans usage évident. La difficulté de l'entrée se déplace${N}: lire un nom de fractale et, pour Julia, des nombres à virgule.` },
        { titre: 'Des mathématiques', texte: `Le chapitre III annonce quatre objectifs${N}: «${N}become familiar with the MiniLibX library, discover or use the mathematical concept of complex numbers, explore computer graphics optimization, and practice event handling.${N}» Les nombres complexes sont nouveaux${N}; la bibliothèque mathématique entière est autorisée (\`-lm\`).` },
        { titre: 'La souris', texte: `La molette est obligatoire. Le clavier, lui, se réduit à ESC dans la partie obligatoire${N}; les flèches n'arrivent qu'au bonus.` },
        { titre: 'Le reste de la MiniLibX, tu le connais', texte: `Compiler et lier, ouvrir une fenêtre, dessiner dans une image, recevoir ESC et la croix, tout libérer${N}: les pages de so_long l'expliquent, et celles de fract-ol n'y reviennent pas. Si tu ne les as pas lues, commence par [MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir), [Images et tuiles](/comprendre/so_long/images-et-tuiles), [Événements et boucle](/comprendre/so_long/evenements-et-boucle) et [Fermer proprement](/comprendre/so_long/fermer-proprement).` },
      ],
    },

    { type: 'titre', id: 'fonctions', texte: 'Les fonctions autorisées' },
    {
      type: 'texte',
      texte: `La liste exacte${N}: «${N}open, close, read, write, malloc, free, perror, strerror, exit.${N}», «${N}All functions of the math library (-lm compiler option, man 3 math).${N}», «${N}All functions of the MiniLibX library.${N}», «${N}gettimeofday()${N}» et «${N}ft_printf or any equivalent YOU coded.${N}» Plus ta libft${N}: «${N}Libft authorized: Yes${N}». \`gettimeofday\` est un ajout de la 5.0${N}; la version 3 du sujet ne l'avait pas.`,
    },
    {
      type: 'texte',
      texte: `«${N}All functions of the math library${N}» ne veut pas dire «${N}toutes les fonctions qui manipulent des nombres${N}». \`atof\` et \`strtod\`, qui transforment \`"0.285"\` en \`double\`, sont déclarées dans \`<stdlib.h>\` et vivent dans la libc, pas dans la libm. \`printf\` non plus${N}: c'est ton ft_printf qui affiche. La commande suivante demande à la libm du système, symbole par symbole, ce qu'elle contient vraiment.`,
    },
    {
      type: 'prediction',
      id: 'dans-la-libm',
      terminal: 'bash',
      commande: LIBM,
      placeholder: 'Lesquels de ces cinq noms sont dans la libm',
      sortie: 'sqrt : dans la libm\nlog : dans la libm\natof : absent de la libm\nstrtod : absent de la libm\nprintf : absent de la libm',
      surligner: ['atof : absent de la libm', 'strtod : absent de la libm'],
      explication: `\`cc -print-file-name\` donne le chemin de la libm que le compilateur utiliserait, \`nm -D --defined-only\` liste les fonctions qu'elle définit. \`sqrt\` et \`log\` y sont${N}; \`atof\`, \`strtod\` et \`printf\` n'y sont pas. Lire un nombre à virgule depuis \`argv\` est donc à écrire toi-même${N}: la page [Arguments et message d'aide](/comprendre/fract-ol/arguments-et-aide) montre ce que fait \`strtod\` pour que tu saches quoi décider, et [Nombres et texte](/comprendre/libft/nombres-et-texte) rappelle ce que ton \`ft_atoi\` faisait déjà. Les programmes de ces pages appellent parfois \`printf\`, \`atoi\` ou \`strtod\` pour **observer**${N}: ce ne sont pas des modèles à recopier.`,
      verif: { commande: LIBM, attendu: '(?<![\\s\\S])sqrt : dans la libm\\nlog : dans la libm\\natof : absent de la libm\\nstrtod : absent de la libm\\nprintf : absent de la libm\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `«${N}man 3 math${N}», la page que cite le sujet, existe sur macOS. Elle n'existe pas dans les man pages d'Ubuntu 22.04${N}: sous Linux, lis \`man 7 complex\` et la page de chaque fonction (\`man 3 sqrt\`). Autre différence entre les deux systèmes${N}: sur macOS, la libm est dans la bibliothèque système et \`-lm\` ne sert à rien${N}; sous Linux, il est indispensable, et à la bonne place. Tu le vérifies plus bas, dans «${N}Essaie${N}».`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Et \`<complex.h>\`${N}? Le sujet ne l'interdit pas, et ses fonctions (\`cabs\`, \`creal\`…) sont dans la libm. Les pages d'Horizon calculent avec deux \`double\`, une partie réelle et une partie imaginaire, parce que c'est là qu'on voit ce qui se passe. Le choix est le tien${N}; si tu prends \`complex.h\`, sache expliquer en soutenance ce que fait \`*\` sur deux complexes. [Nombres complexes](/comprendre/fract-ol/nombres-complexes) y revient.`,
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le zoom n'est pas dit «${N}centré${N}». Le sujet dit seulement que la molette zoome. C'est le bonus, «${N}The zoom follows the actual mouse position.${N}», qui fait comprendre qu'un zoom vers un point fixe, le centre de l'image par exemple, suffit pour la partie obligatoire${N}; la fiche le confirme en notant au bonus un zoom qui marche «${N}not only at the center of the image${N}».`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne fixe pas non plus${N}: la taille de la fenêtre${N}; le nombre d'itérations${N}; la zone du plan affichée au départ${N}; le sens de la molette (quel cran rapproche)${N}; le nom des fractales sur la ligne de commande (\`mandelbrot\`, \`Mandelbrot\`, \`m\`, \`1\`${N}?)${N}; le format des paramètres de Julia (deux nombres${N}? combien de décimales${N}? \`1e-3\`${N}?)${N}; ce qu'est un paramètre «${N}invalid${N}» (un argument de trop, un nombre mal écrit, \`1,5\` avec une virgule, une valeur hors de [-2, 2]${N}?)${N}; où s'affiche la liste des paramètres, stdout ou stderr${N}; le code de retour de «${N}exits properly${N}»${N}; la palette, au-delà de «${N}at least a few colors${N}».`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Chacun de ces points est un choix, et tu le défends en soutenance. Un choix se défend mieux quand il est écrit avant le code${N}: la liste des arguments acceptés, ce qui est refusé, ce qui s'affiche alors et où. Le correcteur, lui, n'a pas de liste${N}: il essaiera ce qui lui passe par la tête.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VIII) a quatre lignes${N}: «${N}One more different fractal (more than a hundred different types of fractals are referenced online).${N}», «${N}The zoom follows the actual mouse position.${N}», «${N}In addition to zooming, allow moving the view using the arrow keys.${N}» et «${N}Make the color range shift.${N}» Le sujet prévient${N}: «${N}Don't spend too much time on this assignment!${N}» Les règles communes demandent une règle \`bonus\` et des fichiers \`_bonus.{c/h}\`. La page [Bonus](/comprendre/fract-ol/bonus) y revient.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le bonus n'est évalué que si la partie obligatoire est «${N}PERFECT${N}». Une croix qui ne ferme pas, une fuite à la fermeture, un argument faux qui ouvre quand même une fenêtre${N}: le bonus ne compte pas.`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre VII${N}: première ligne en italique, sections Description, Instructions et Resources (avec l'usage de l'IA), et aucun ajout propre à fract-ol. Le chapitre IX prévoit, si la feuille de correction le mentionne, une modification de ton code pendant la soutenance, «${N}feasible within a few minutes${N}». Il dit aussi «${N}As these assignments are not verified by a program, feel free to organize your files as you wish${N}». Les règles communes (Norm, bonus compris${N}; \`cc\` avec \`-Wall -Wextra -Werror\`${N}; «${N}Memory leaks will not be tolerated${N}») restent celles de la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Voici un **ordre de lecture**, pas le plan de ton programme${N}: l'ordre de tes fonctions, leurs noms et ce qu'elles se transmettent, c'est toi qui le décides. L'ordre suit seulement ce qu'il faut savoir pour comprendre la page suivante${N}: les nombres complexes avant l'itération, qui les multiplie${N}; l'itération avant les couleurs, qui en comptent les tours${N}; le changement de repère avant la précision et la molette, qui en parlent. Les arguments, la souris et l'image ne dépendent de presque rien${N}: lis-les quand tu veux. La plupart de ces pages se passent de fenêtre${N}: un papier, un crayon et un terminal suffisent, et la MiniLibX n'y revient que pour ce que so_long n'a pas déjà montré. Chaque page répond à des questions.`,
    },
    { type: 'texte', texte: `[Arguments et message d'aide](/comprendre/fract-ol/arguments-et-aide)${N}: qu'est-ce qu'un paramètre invalide, que fait \`strtod\` de \`"0.285"\`, de \`"1,5"\` ou de \`"abc"\`, et pourquoi tu ne peux pas l'appeler.` },
    { type: 'texte', texte: `[Nombres complexes](/comprendre/fract-ol/nombres-complexes)${N}: ce qu'est \`a + bi\`, comment s'additionnent et se multiplient deux complexes, ce que mesure le module, et pourquoi multiplier par \`i\` fait tourner.` },
    { type: 'texte', texte: `[Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement)${N}: ce que devient \`z → z² + c\` quand tu le calcules à la main pour quelques valeurs, pourquoi le nombre 2 compte, et ce qui sépare Mandelbrot de Julia.` },
    { type: 'texte', texte: `[Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan)${N}: deux repères qui ne comptent pas dans le même sens, une fenêtre qui n'est pas carrée, une division qui rend 0, et ce que veut dire «${N}zoomer${N}».` },
    { type: 'texte', texte: `[Des itérations aux couleurs](/comprendre/fract-ol/iterations-et-couleurs)${N}: ce que peut vouloir dire «${N}reveal the depth${N}», et quelle couleur donner à ce qui ne s'échappe jamais.` },
    { type: 'texte', texte: `[Précision des double](/comprendre/fract-ol/precision-des-double)${N}: pourquoi «${N}almost infinitely${N}», ce que vaut vraiment \`0.1\`, et jusqu'où un \`double\` te laisse zoomer.` },
    { type: 'texte', texte: `[La souris et la molette](/comprendre/fract-ol/souris-et-molette)${N}: ce qu'un cran de molette envoie à ton programme, d'où partent les coordonnées, et pourquoi une molette peut rester muette sous Linux.` },
    { type: 'texte', texte: `[Image et rendu](/comprendre/fract-ol/image-et-rendu)${N}: ce que coûte un pixel envoyé seul, combien de calculs tient une image, et quand il vaut la peine de la refaire.` },
    { type: 'texte', texte: `[Bonus](/comprendre/fract-ol/bonus)${N}: ce qu'exige un zoom qui suit la souris, des flèches qui restent utiles quel que soit le zoom, une palette qui bouge, et ce qui compte comme une troisième fractale.` },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique, [une capture de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Fract-ol) (\`img/all.jpg\`), date du **23 décembre 2022**${N}: elle précède la version 3 du sujet et la 5.0, et ne parle ni du README, ni de l'IA, ni de la modification en soutenance. Celle de ton intra peut différer. La transcription \`index.html\` du même dépôt ajoute un flag, «${N}Can't support / explain code${N}», absent de la capture${N}: cite la capture.`,
    },
    {
      type: 'texte',
      texte: `Avant tout, le correcteur doit savoir à quoi ressemble le résultat${N}: «${N}Search for Julia and Mandelbrot sets on Wikipedia, or watch the e-learning videos, to have an idea of what the rendering must look like.${N}» Puis, en blocs Yes/No${N}: «${N}there is at least a graphic window open${N}»${N}; «${N}Pressing the key ESC exits the program properly (no leaks).${N}»${N}; «${N}There is a visual change when using the mouse wheel (even if wrong, this part is about checking the event management only).${N}» Pour Julia et Mandelbrot, chacun son bloc${N}: l'image «${N}looks like it should${N}», le motif se répète quand on zoome, des couleurs montrent la profondeur. Puis «${N}Are wrong parameters correctly handled?${N}», et, en lisant ton code, «${N}check whether the student uses the images from the MLX to draw the image instead of putting pixels one by one.${N}»`,
    },
    {
      type: 'texte',
      texte: `Une ligne du bloc Julia mérite qu'on s'y arrête${N}: «${N}Search for some different Julia sets. You should be able to recreate them by passing different parameters to the program.${N}» Le correcteur va chercher des valeurs de \`c\` en ligne et les taper. La galerie de l'article «${N}Julia set${N}» de Wikipedia en donne une douzaine, par exemple \`-0.4 + 0.6i\`, \`0.285 + 0.01i\`, \`-0.8 + 0.156i\` ou \`-0.70176 - 0.3842i\`${N}: quatre ou cinq décimales, des signes moins, parfois une partie nulle. Un programme qui n'accepte que des entiers, ou une seule décimale, échoue à ce test.`,
    },
    {
      type: 'texte',
      texte: `Deux remarques. La fiche teste ESC mais **pas la croix**, ni la fenêtre cachée ou minimisée${N}; le sujet exige les deux${N}: un correcteur qui a lu le sujet les testera. Et le test de la molette accepte un zoom faux («${N}even if wrong${N}»)${N}: c'est la gestion de l'événement qu'il note. Le zoom juste est jugé plus loin, dans les blocs Julia et Mandelbrot.`,
    },

    { type: 'titre', id: 'testers', texte: 'Pas de tester' },
    {
      type: 'texte',
      texte: `Aucun tester public pour fract-ol${N}: le sujet le dit lui-même, «${N}these assignments are not verified by a program${N}», une recherche «${N}fractol tester${N}» sur GitHub ne trouve aucun tester, et les dépôts «${N}fractol${N}» les plus étoilés sont des rendus d'étudiants, donc des corrigés. Personne ne vérifiera ton image à ta place. Tu la compares à des images de référence, tu essaies des arguments faux, tu fermes par ESC et par la croix sous valgrind (voir [Fermer proprement](/comprendre/so_long/fermer-proprement)), et tu notes ce que tu as testé.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'lm', texte: 'Où placer -lm' },
    {
      type: 'texte',
      texte: `Sous Linux, la libm ne se lie pas toute seule. Ce petit programme appelle \`sqrt\` et \`log\` sur un nombre lu à l'exécution, pour que le compilateur ne puisse pas calculer le résultat d'avance. On le compile trois fois${N}: sans \`-lm\`, avec \`-lm\` **avant** le \`.c\`, puis après. Seules les lignes «${N}undefined reference${N}» de l'éditeur de liens sont gardées.`,
    },
    {
      type: 'prediction',
      id: 'place-de-lm',
      terminal: 'bash',
      commande: LM,
      placeholder: 'Lesquelles des trois compilations réussissent',
      sortie: "undefined reference to `log'\nundefined reference to `sqrt'\n---\nundefined reference to `log'\nundefined reference to `sqrt'\n---\nsqrt 1.41421, log 0.693147",
      surligner: ['---', 'sqrt 1.41421, log 0.693147'],
      explication: `Sans \`-lm\`, l'édition de liens échoue. Avec \`-lm\` placé avant \`lm.c\`, elle échoue **aussi**${N}: l'éditeur de liens lit ses arguments de gauche à droite, et quand il passe la libm, personne ne lui a encore demandé \`sqrt\`. Placé après, tout se lie. C'est la même règle d'ordre que \`-lmlx -lXext -lX11\` dans so_long. Sur macOS, les trois compilations auraient réussi${N}: un Makefile qui marche sur ton Mac peut ne pas lier au cluster. Essaie le tien sous Linux avant le jour de la soutenance. Les guillemets autour du nom de la fonction dépendent de la locale${N}: sur un poste en français ou en UTF-8, \`ld\` peut écrire des guillemets typographiques, ou traduire le message.`,
      verif: { commande: LM, attendu: "(?<![\\s\\S])undefined reference to `log'\\nundefined reference to `sqrt'\\n---\\nundefined reference to `log'\\nundefined reference to `sqrt'\\n---\\nsqrt 1\\.41421, log 0\\.693147\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La fiche a un test «${N}No forbidden function/library${N}». \`nm -u\` liste les fonctions qu'un fichier objet appelle sans les contenir. Ce fichier n'a pas de \`main\`${N}: il se compile avec \`-c\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche, et lequel est interdit',
      sortie: '                 U atof\n                 U sqrt\n                 U write',
      surligner: ['U atof'],
      explication: `\`write\` est dans la liste du sujet, \`sqrt\` dans la libm${N}; \`atof\` n'est ni l'un ni l'autre. Ton propre convertisseur, lui, apparaîtrait comme une fonction définie dans ton projet, pas comme un \`U\`. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être une fonction de la liste, de la libm, de ta libft, de ton projet ou une fonction \`mlx_\`, hors les symboles que le compilateur ajoute lui-même (\`__stack_chk_fail\`…). Cherche surtout \`atof\`, \`strtod\`, \`sscanf\` et \`printf\`. Sur macOS, chaque nom commence par \`_\`.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U atof\\n\\s*U sqrt\\n\\s*U write\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'avant-de-coder', texte: 'Écrire ses choix avant de coder' },
    {
      type: 'texte',
      texte: `Avant la première ligne de C, écris sur une feuille${N}: les noms de fractales que ton programme accepte, la forme exacte des paramètres de Julia, et une liste d'arguments faux (aucun, un de trop, un nom inconnu, \`0.2.5\`, \`1,5\`, \`abc\`, un nombre vide). Pour chacun, note ce que ton programme doit faire, où il l'affiche et avec quel code de retour${N}; là où le sujet se tait, note ton choix. Puis cherche trois valeurs de Julia comme le fera ton correcteur, et vérifie que ta forme de paramètres sait les écrire.`,
    },
  ],
  verifie: [
    {
      question: `Peux-tu appeler \`atof\` pour lire le \`0.285\` d'un paramètre de Julia${N}?`,
      options: [
        `Oui${N}: toute la bibliothèque mathématique est autorisée`,
        `Non${N}: \`atof\` est dans la libc, pas dans la libm, et n'est pas dans la liste`,
        `Oui${N}: \`atof\` est dans la libc, que \`cc\` lie toujours`,
      ],
      bonne: 1,
      explication: `«${N}All functions of the math library${N}» couvre la libm (\`sqrt\`, \`log\`…). \`atof\` et \`strtod\` sont déclarées dans \`<stdlib.h>\` et absentes de la libm${N}; que \`cc\` lie la libc d'office ne les rend pas autorisées. (Une fonction de ta libft est permise, mais c'est ton code, sous ton nom${N}: la convertir, c'est l'écrire.)`,
      revoir: 'fonctions',
    },
    {
      question: `Pour la partie obligatoire, le zoom doit-il se faire vers la position de la souris${N}?`,
      options: [
        `Oui${N}: c'est le seul zoom qui permet de tout explorer`,
        `Oui${N}: le sujet dit que la molette zoome vers la souris`,
        `Non${N}: le sujet dit seulement que la molette zoome${N}; suivre la souris est un bonus`,
      ],
      bonne: 2,
      explication: `VI.1 dit «${N}The mouse wheel allows zooming in and out almost infinitely${N}», sans dire vers où. «${N}The zoom follows the actual mouse position.${N}» est une ligne du bonus, et la fiche note au bonus un zoom qui marche «${N}not only at the center of the image${N}».`,
      revoir: 'non-dit',
    },
    {
      question: `La fiche publique ne teste pas la croix de la fenêtre. Peux-tu t'en passer${N}?`,
      options: [
        `Non${N}: le sujet l'exige, et un correcteur qui l'a lu la testera`,
        `Oui${N}: seule la fiche compte en soutenance`,
        `Oui${N}: ESC suffit, la croix est un bonus`,
      ],
      bonne: 0,
      explication: `VI.2${N}: «${N}Clicking on the cross on the window's frame must close the window and quit the program in a clean way.${N}» La capture de 2022 ne teste qu'ESC, mais elle précède la 5.0, et la fiche de ton intra peut avoir changé.`,
      revoir: 'fiche',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter une valeur de Julia nommée sur la ligne de commande (\`./fractol julia3\`), ou de faire afficher la liste des paramètres sur stderr au lieu de stdout (ou l'inverse). Fais l'une des deux dans ton fract-ol, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et un argument faux affiche-t-il toujours la liste avant de quitter proprement${N}?`,
  precedent: null,
  suivant: { slug: 'arguments-et-aide', titre: "Arguments et message d'aide" },
}
