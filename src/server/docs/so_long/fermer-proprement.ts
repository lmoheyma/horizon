// Page « Fermer proprement » : matiere dans docs/ressources/so_long-carte.md, concept 9, §1.2 (V.2, « exit cleanly »), §1.6 (chapitre III), §2.1 (fiche),
// §2.3 (valgrind d'un programme MiniLibX, images non detruites, xpm absent), §5.A.6 (macOS, leaks) et annexe A (fenetre.c, image.c, t3.sh).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, MiniLibX Linux f07d00f, valgrind 3.18.1) ; chaque `verif` est rejouee par
// `bash --posix -c` (npm run docs:verifier), relancee 3 fois a l'ecriture. Chaque `verif` lance Xvfb, une seule execution de valgrind sous `timeout 10`,
// et tue Xvfb. Adresses et chemins temporaires : par motif. Les totaux de la Xlib (77 Ko, 43 blocs ; 78 Ko, 48 blocs) dependent de libX11 et du nom
// d'affichage (:9) : par motif aussi. Les numeros de ligne `demonte.c:NN` dependent du source : ne pas modifier DEMONTE_C sans relancer.
// Les plantages (destroy_image apres la connexion, sur NULL) ne sont lances que sous valgrind, sortie dans un fichier : pas de ligne « Segmentation fault » de bash.
// Observes au banc, en prose sans `verif` (une seule execution de valgrind par commande) : `iwdfx` (menage puis exit) 0 octet ; `x` sous `valgrind -q`
// n'affiche rien ; un exit(0) dans un mlx_loop_hook, struct de param dans la pile de main : 0 definitely lost, 78 588 octets still reachable.
// Regle anti-corrigé (carte §5) : un seul programme jouet, trois ressources (connexion, fenetre, un xpm de 2 x 2), sans carte, sans struct de jeu ; l'ordre
// de destruction est un argument. Aucune fonction de sortie ecrite ni recommandee : ni son contrat, ni la facon de savoir ce qui existe, ni
// l'ordre des phases du programme. Une seule question ouverte : combien d'endroits du code peuvent terminer le programme (relecture finale, I1).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEMONTE_C = `cat > demonte.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>

/* ./demonte fichier.xpm lettres : ouvre une connexion et une fenetre,
   charge un xpm, puis rend dans l'ordre des lettres : i image,
   w fenetre, d connexion, f free(mlx), x exit(0). Rien a voir avec so_long. */
int	main(int ac, char **av)
{
	void	*mlx;
	void	*win;
	void	*img;
	int		w;
	int		h;
	int		i;

	setbuf(stdout, NULL);
	if (ac != 3)
		return (2);
	mlx = mlx_init();
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, 64, 64, "demonte");
	img = mlx_xpm_file_to_image(mlx, av[1], &w, &h);
	printf("xpm : %s\\n", img ? "ok" : "NULL");
	i = 0;
	while (av[2][i])
	{
		if (av[2][i] == 'i')
			mlx_destroy_image(mlx, img);
		else if (av[2][i] == 'w')
			mlx_destroy_window(mlx, win);
		else if (av[2][i] == 'd')
			mlx_destroy_display(mlx);
		else if (av[2][i] == 'f')
			free(mlx);
		else if (av[2][i] == 'x')
			exit(0);
		i++;
	}
	return (0);
}
EOF
cat > carre.xpm <<'EOF'
/* XPM */
static char *carre[] = {
"2 2 1 1",
". c #FF0000",
"..",
".."
};
EOF
cc -Wall -Wextra -Werror -g demonte.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o demonte || exit 1
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done`

// Une commande = le jouet, Xvfb, une seule execution de valgrind, puis Xvfb tue.
const banc = (lignes: string) => `cd "$(mktemp -d)" && ${DEMONTE_C}
${lignes}
kill $x`

const SED = `sed 's/^==[0-9]*== *//'`

const TOUT = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm iwdf 2>&1 | ${SED} | grep -E 'xpm :|in use at exit|All heap|ERROR SUMMARY'`)

const SANS_FREE = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm iwd 2>&1 | ${SED} | grep -E 'are definitely lost|^(at|by) |definitely lost:|still reachable:'`)

const SANS_DISPLAY = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm iw 2>&1 | ${SED} | grep -E 'in use at exit|definitely lost:|still reachable:'`)

const IMAGE = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm wdf 2>&1 | ${SED} | grep -E 'are definitely lost|mlx_xpm_file_to_image|main \\(|definitely lost:|indirectly lost:'`)

const APRES = banc(`timeout 10 valgrind -q ./demonte carre.xpm diwf > v 2>&1; e=$?
${SED} v | sed -n '/^xpm/p; /Invalid read/,/Block was/{p; /Block was/q}' | grep -E '^xpm|Invalid read|mlx_destroy_image|main \\(|Address|XCloseDisplay'
grep -o 'Process terminating.*' v
echo "exit $e"`)

const ABSENT = banc(`timeout 10 valgrind -q ./demonte absent.xpm iwdf > v 2>&1; e=$?
${SED} v | sed '/Process terminating/q' | grep -E '^xpm|Invalid read|mlx_destroy_image|main \\(|Address|Process terminating'
echo "exit $e"`)

const EXIT = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm x 2>&1 | ${SED} | sed -n '/LEAK SUMMARY/,/rerun with: --leak/p; /ERROR SUMMARY/p'`)

const FENETRE_AVANT = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm widf 2>&1 | ${SED} | grep -E 'xpm :|in use at exit|All heap|ERROR SUMMARY'`)

const FREE_AVANT = banc(`timeout 10 valgrind --leak-check=full ./demonte carre.xpm iwfd 2>&1 | ${SED} | grep -E 'Invalid read|mlx_destroy_display|main \\(|Address|Block was|mlx_init|in use at exit|All heap|ERROR SUMMARY'`)

const ABSENT_PROPRE = banc(`timeout 10 valgrind --leak-check=full ./demonte absent.xpm wdf 2>&1 | ${SED} | grep -E 'xpm :|in use at exit|All heap|ERROR SUMMARY'`)

export const fermerProprement: DocsPage = {
  projet: 'so_long',
  slug: 'fermer-proprement',
  titre: 'Fermer proprement',
  intro: `Après cette page, tu sauras ce que la MiniLibX alloue et ce qu'il faut lui rendre, dans quel ordre, pourquoi \`mlx_destroy_display\` ne suffit pas, ce que valgrind dit quand une étape manque ou arrive trop tard, et comment sortir quand ton programme n'a encore créé qu'une partie de ce qu'il voulait. Comment ton jeu range et libère ses propres données reste ton travail.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'evenements-et-boucle', titre: 'Événements et boucle' },
  mans: ['man ./man/man3/mlx_new_window.3', 'man ./man/man3/mlx_new_image.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demandent le sujet et la fiche' },
    {
      type: 'texte',
      texte: `Le chapitre V.2 demande deux sorties${N}: «${N}Pressing ESC must close the window and quit the program in a clean way.${N}» et «${N}Clicking on the cross on the window's frame must close the window and quit the program in a clean way.${N}» Pour une carte invalide${N}: «${N}If any misconfiguration is encountered in the file, the program must exit cleanly, and return "Error\\n" followed by an explicit error message of your choice.${N}» Le chapitre III vaut pour tout le projet${N}: «${N}All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated.${N}» Et la feuille de correction (copie publique, capture du 2023-04-14)${N}: «${N}Any memory allocated on the heap must be properly freed before the end of execution. You are allowed to use any of the different tools available on the computer, such as leaks, valgrind, or e_fence.${N}» «${N}Leaks${N}» fait partie des drapeaux de la fiche.`,
    },
    {
      type: 'texte',
      texte: `Ce que ton programme alloue lui-même, tu le connais${N}: la grille, ses copies, tes chaînes. La MiniLibX alloue aussi, pour toi${N}: la connexion au serveur X, chaque fenêtre, chaque image. Chacune a sa fonction pour la rendre${N}: \`mlx_destroy_image\`, \`mlx_destroy_window\`, \`mlx_destroy_display\`. Les man pages datent de 2002 et ne connaissent pas la troisième${N}: elle n'est que dans le \`mlx.h\` de la version Linux. Les catégories de valgrind («${N}definitely lost${N}», «${N}still reachable${N}») sont expliquées dans [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) de get_next_line${N}: cette page s'en sert sans les redéfinir.`,
    },

    { type: 'titre', id: 'demonte', texte: 'Un jouet à trois ressources' },
    {
      type: 'texte',
      texte: `\`demonte.c\` ouvre une connexion, une fenêtre, charge un xpm de 2 × 2 pixels, puis rend ce que dit son second argument, **dans l'ordre des lettres**${N}: \`i\` l'image, \`w\` la fenêtre, \`d\` la connexion, \`f\` le \`free\` du pointeur rendu par \`mlx_init\`, \`x\` un \`exit(0)\`. Une lettre absente, c'est une étape oubliée. Pas de boucle, pas de carte${N}: seulement l'ordre. Il est compilé avec \`-g\`, pour que valgrind donne les numéros de ligne, et lancé sous valgrind avec \`--leak-check=full\`. Premier essai, l'ordre inverse de la création${N}: \`iwdf\`.`,
    },
    {
      type: 'prediction',
      id: 'tout',
      terminal: 'bash',
      commande: TOUT,
      placeholder: 'Combien d\'octets encore alloués à la fin',
      sortie: 'xpm : ok\nin use at exit: 0 bytes in 0 blocks\nAll heap blocks were freed -- no leaks are possible\nERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)',
      surligner: ['All heap blocks were freed'],
      explication: `Rien ne reste${N}: l'image, la fenêtre, la connexion, puis la structure de \`mlx_init\`. C'est le rapport à obtenir à chaque sortie de ton programme, quelle qu'elle soit. Les sections suivantes retirent une lettre à la fois.`,
      verif: { commande: TOUT, attendu: '(?<![\\s\\S])xpm : ok\\nin use at exit: 0 bytes in 0 blocks\\nAll heap blocks were freed -- no leaks are possible\\nERROR SUMMARY: 0 errors from 0 contexts \\(suppressed: 0 from 0\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'free-mlx', texte: `mlx_destroy_display ne libère pas mlx` },
    {
      type: 'texte',
      texte: `\`mlx_init\` rend un \`void *\`${N}: l'adresse d'une structure que la MiniLibX a obtenue par \`malloc\`. \`mlx_destroy_display\` ferme la connexion au serveur X, mais que devient cette structure${N}? Deuxième essai${N}: \`iwd\`, tout sauf le \`free\`.`,
    },
    {
      type: 'prediction',
      id: 'sans-free',
      terminal: 'bash',
      commande: SANS_FREE,
      placeholder: 'Ce qui reste, et la fonction qui l\'a alloué',
      sortie: '136 bytes in 1 blocks are definitely lost in loss record 1 of 1\nat 0x4848899: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)\nby 0x10EBDF: mlx_init (in /tmp/tmp.oqfpX09yAY/demonte)\nby 0x10E838: main (demonte.c:20)\ndefinitely lost: 136 bytes in 1 blocks\nstill reachable: 0 bytes in 0 blocks',
      surligner: ['136 bytes in 1 blocks are definitely lost', 'mlx_init'],
      explication: `Un bloc de 136 octets, alloué par \`mlx_init\` à la ligne 20, est perdu${N}: c'est la structure elle-même. Dans la source Linux, \`mlx_destroy_display\` n'appelle que \`XCloseDisplay\`${N}; la structure reste à toi. D'où le \`free(mlx)\`, **après** \`mlx_destroy_display\`, puisque celle-ci a encore besoin de la structure pour trouver la connexion. Les tutoriels qui s'arrêtent à \`mlx_destroy_display\` laissent ces 136 octets à chaque exécution, et la man page ne t'aidera pas${N}: elle ne parle d'aucune des deux.`,
      verif: { commande: SANS_FREE, attendu: '(?<![\\s\\S])136 bytes in 1 blocks are definitely lost in loss record 1 of 1\\nat 0x[0-9A-Fa-f]+: malloc \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: mlx_init \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:20\\)\\ndefinitely lost: 136 bytes in 1 blocks\\nstill reachable: 0 bytes in 0 blocks\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et si la connexion n'est pas fermée du tout${N}? Troisième essai${N}: \`iw\`, l'image et la fenêtre seulement. On ne garde que le résumé.`,
    },
    {
      type: 'prediction',
      id: 'sans-display',
      terminal: 'bash',
      commande: SANS_DISPLAY,
      placeholder: 'Combien d\'octets, et dans quelle catégorie',
      sortie: 'in use at exit: 77,492 bytes in 44 blocks\ndefinitely lost: 136 bytes in 1 blocks\nstill reachable: 77,356 bytes in 43 blocks',
      surligner: ['still reachable: 77,356 bytes in 43 blocks'],
      explication: `Les mêmes 136 octets, plus 77 Ko «${N}still reachable${N}» en 43 blocs. Ceux-là appartiennent à la Xlib, la bibliothèque qui parle au serveur X${N}: la connexion ouverte par \`mlx_init\` les a alloués, et seul \`XCloseDisplay\`, donc \`mlx_destroy_display\`, les rend. Ils sont encore atteignables parce que la structure de la connexion pointe vers eux${N}; ils sont tout de même encore alloués à la fin, ce que la fiche refuse («${N}before the end of execution${N}»). Le nombre exact dépend de la version de la Xlib${N}: sur ton poste, ce ne sera peut-être pas 77${N}356, mais ce sera beaucoup, pour une seule ligne oubliée.`,
      verif: { commande: SANS_DISPLAY, attendu: '(?<![\\s\\S])in use at exit: 7\\d,\\d{3} bytes in 4\\d blocks\\ndefinitely lost: 136 bytes in 1 blocks\\nstill reachable: 7\\d,\\d{3} bytes in 4\\d blocks\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'images', texte: 'Chaque image a son mlx_destroy_image' },
    {
      type: 'texte',
      texte: `Une image chargée par \`mlx_xpm_file_to_image\` (ou créée par \`mlx_new_image\`) vit jusqu'à \`mlx_destroy_image\`, comme le montre [Images et tuiles](/comprendre/so_long/images-et-tuiles). Fermer la fenêtre ou la connexion ne la rend pas pour toi. Quatrième essai${N}: \`wdf\`, tout sauf l'image.`,
    },
    {
      type: 'prediction',
      id: 'image-gardee',
      terminal: 'bash',
      commande: IMAGE,
      placeholder: 'Combien d\'octets perdus pour un xpm de 2 × 2 pixels',
      sortie: '224 (88 direct, 136 indirect) bytes in 1 blocks are definitely lost in loss record 2 of 2\nby 0x10FC04: mlx_xpm_file_to_image (in /tmp/tmp.oqfpX09yAY/demonte)\nby 0x10E890: main (demonte.c:24)\ndefinitely lost: 88 bytes in 1 blocks\nindirectly lost: 136 bytes in 1 blocks',
      surligner: ['224 (88 direct, 136 indirect)', 'mlx_xpm_file_to_image'],
      explication: `Le bloc de 88 octets est la structure de l'image${N}: plus personne ne connaît son adresse, il est «${N}definitely lost${N}». Celui de 136 octets n'est accessible que par elle${N}: «${N}indirectly lost${N}». Valgrind les regroupe en une ligne («${N}224 (88 direct, 136 indirect)${N}») et montre où l'image a été chargée, ligne 24. Les pixels eux-mêmes ne sont pas comptés ici${N}: d'après la source, quand le serveur X accepte la mémoire partagée (extension MIT-SHM, le cas du banc et d'un affichage local), la MiniLibX les met dans un segment partagé (\`shmget\`), hors du tas que surveille valgrind${N}; sinon (par exemple \`ssh -X\`), ils sont dans le tas, et le rapport grossit avec la taille de l'image. Un xpm plus grand ne fera donc pas forcément grossir ce rapport, mais chaque texture chargée sans être détruite ajoute sa ligne. Un jeu en charge cinq${N}: compte-les.`,
      verif: { commande: IMAGE, attendu: '(?<![\\s\\S])224 \\(88 direct, 136 indirect\\) bytes in 1 blocks are definitely lost in loss record 2 of 2\\nby 0x[0-9A-Fa-f]+: mlx_xpm_file_to_image \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:24\\)\\ndefinitely lost: 88 bytes in 1 blocks\\nindirectly lost: 136 bytes in 1 blocks\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ordre', texte: 'La connexion en dernier' },
    {
      type: 'texte',
      texte: `Rendre tout ne suffit pas${N}: l'ordre compte. Une image et une fenêtre sont des objets **du serveur X**${N}; pour les détruire, la MiniLibX doit encore lui parler, donc passer par la connexion. Cinquième essai${N}: \`diwf\`, la connexion d'abord, puis le reste. Ce programme plante${N}; on le lance sous valgrind avec \`-q\` (les erreurs seulement), sortie dans un fichier, et on ne garde que la première erreur et la fin.`,
    },
    {
      type: 'prediction',
      id: 'connexion-avant',
      terminal: 'bash',
      commande: APRES,
      placeholder: 'Quelle fonction lit de la mémoire déjà rendue, et qui l\'a rendue',
      sortie: "xpm : ok\nInvalid read of size 8\nby 0x11007B: mlx_destroy_image (in /tmp/tmp.oqfpX09yAY/demonte)\nby 0x10E8FB: main (demonte.c:30)\nAddress 0x4c3ea78 is 2,408 bytes inside a block of size 4,704 free'd\nby 0x48958C0: XCloseDisplay (in /usr/lib/x86_64-linux-gnu/libX11.so.6.4.0)\nby 0x10E955: main (demonte.c:34)\nProcess terminating with default action of signal 11 (SIGSEGV)\nexit 139",
      surligner: ['mlx_destroy_image', 'XCloseDisplay', 'signal 11 (SIGSEGV)'],
      explication: `\`mlx_destroy_image\` (ligne 30) lit dans un bloc que \`XCloseDisplay\` a rendu, appelé par \`mlx_destroy_display\` à la ligne 34${N}: la connexion n'existe plus, et l'image essaie encore de s'en servir. Le programme meurt d'une erreur de segmentation (139 = 128 + 11). Sans valgrind, tu n'aurais que le plantage, à la fermeture, là où personne ne regarde${N}; en soutenance, c'est le drapeau «${N}Crash${N}». La règle${N}: tout ce qui a été créé **avec** la connexion se rend **avant** elle, puis \`mlx_destroy_display\`, puis \`free(mlx)\`. Entre l'image et la fenêtre, l'ordre ne change rien${N}: la partie Essaie le vérifie.`,
      verif: { commande: APRES, attendu: "(?<![\\s\\S])xpm : ok\\nInvalid read of size 8\\nby 0x[0-9A-Fa-f]+: mlx_destroy_image \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:30\\)\\nAddress 0x[0-9A-Fa-f]+ is [\\d,]+ bytes inside a block of size [\\d,]+ free'd\\nby 0x[0-9A-Fa-f]+: XCloseDisplay \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:34\\)\\nProcess terminating with default action of signal 11 \\(SIGSEGV\\)\\nexit 139\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'a-moitie', texte: 'Sortir quand tout n\'est pas encore créé' },
    {
      type: 'texte',
      texte: `Une erreur n'attend pas que tout soit prêt. Une texture renommée, un xpm abîmé, et \`mlx_xpm_file_to_image\` rend \`NULL\` alors que la connexion et la fenêtre existent déjà${N}: il faut écrire \`Error\\n\` et un message, puis rendre ce qui a été créé, et **seulement** ça. Sixième essai${N}: \`demonte\` avec un fichier \`absent.xpm\` qui n'existe pas, et l'ordre complet \`iwdf\`, comme si de rien n'était.`,
    },
    {
      type: 'prediction',
      id: 'xpm-absent',
      terminal: 'bash',
      commande: ABSENT,
      placeholder: 'Que fait mlx_destroy_image d\'une image qui n\'existe pas',
      sortie: "xpm : NULL\nInvalid read of size 4\nat 0x110010: mlx_destroy_image (in /tmp/tmp.oqfpX09yAY/demonte)\nby 0x10E8FB: main (demonte.c:30)\nAddress 0x28 is not stack'd, malloc'd or (recently) free'd\nProcess terminating with default action of signal 11 (SIGSEGV)\nexit 139",
      surligner: ['xpm : NULL', 'Address 0x28'],
      explication: `\`mlx_destroy_image\` ne teste pas \`NULL\`${N}: elle lit un champ de la structure à l'adresse \`NULL + 0x28\`, et le programme meurt, après avoir pourtant bien détecté l'erreur. Une sortie après une initialisation à moitié faite doit donc savoir **ce qui existe**${N}: ici la connexion et la fenêtre, pas l'image. Comment ton programme le sait, c'est ton choix${N}; la version qui marche est dans Essaie. Fais la liste des moments où ton programme peut échouer, et pour chacun, ce qui existe déjà. Ta grille aussi se rend une fois, et une seule${N}: [Une carte en mémoire](/comprendre/so_long/grille-en-memoire) montre comment.`,
      verif: { commande: ABSENT, attendu: "(?<![\\s\\S])xpm : NULL\\nInvalid read of size 4\\nat 0x[0-9A-Fa-f]+: mlx_destroy_image \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:30\\)\\nAddress 0x28 is not stack'd, malloc'd or \\(recently\\) free'd\\nProcess terminating with default action of signal 11 \\(SIGSEGV\\)\\nexit 139\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'exit', texte: 'exit ne range rien' },
    {
      type: 'texte',
      texte: `\`exit\` est dans la liste des fonctions autorisées. Après un ménage complet, il ne change rien${N}: \`iwdfx\` (tout, puis \`exit\`) donne au banc le même «${N}All heap blocks were freed${N}» que \`iwdf\`. Mais \`exit\` ne libère rien de lui-même. Septième essai${N}: \`x\`, \`exit(0)\` sans aucun ménage.`,
    },
    {
      type: 'prediction',
      id: 'exit-seul',
      terminal: 'bash',
      commande: EXIT,
      placeholder: 'Combien d\'octets definitely lost, et combien d\'erreurs',
      sortie: 'LEAK SUMMARY:\ndefinitely lost: 0 bytes in 0 blocks\nindirectly lost: 0 bytes in 0 blocks\npossibly lost: 0 bytes in 0 blocks\nstill reachable: 78,812 bytes in 48 blocks\nsuppressed: 0 bytes in 0 blocks\nReachable blocks (those to which a pointer was found) are not shown.\nTo see them, rerun with: --leak-check=full --show-leak-kinds=all\nERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)',
      surligner: ['definitely lost: 0 bytes', 'still reachable: 78,812 bytes in 48 blocks', 'ERROR SUMMARY: 0 errors'],
      explication: `Zéro octet perdu, zéro erreur, et pourtant **rien** n'a été rendu${N}: 78 Ko sont encore alloués. \`exit\` termine le programme sans revenir de \`main\`${N}: les variables \`mlx\`, \`win\` et \`img\` existent encore dans la pile, valgrind y trouve les adresses, et tout passe en «${N}still reachable${N}». Un \`exit\` dans un hook donne le même résultat (essayé au banc). Avec \`valgrind -q\`, ce programme n'affiche **rien** du tout${N}: c'est le piège que décrit [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites). Ton correcteur peut lancer \`--show-leak-kinds=all\`${N}; lis toujours le «${N}LEAK SUMMARY${N}» en entier, pas seulement la ligne «${N}definitely lost${N}».`,
      verif: { commande: EXIT, attendu: '(?<![\\s\\S])LEAK SUMMARY:\\ndefinitely lost: 0 bytes in 0 blocks\\nindirectly lost: 0 bytes in 0 blocks\\npossibly lost: 0 bytes in 0 blocks\\nstill reachable: 7\\d,\\d{3} bytes in 4\\d blocks\\nsuppressed: 0 bytes in 0 blocks\\nReachable blocks \\(those to which a pointer was found\\) are not shown\\.\\nTo see them, rerun with: --leak-check=full --show-leak-kinds=all\\nERROR SUMMARY: 0 errors from 0 contexts \\(suppressed: 0 from 0\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'chemins', texte: 'Tous les chemins de sortie' },
    {
      type: 'texte',
      texte: `Compte les façons dont ton programme peut se terminer. Au moins quatre dans la partie obligatoire${N}: ESC, la croix, la victoire (le joueur sort après avoir tout ramassé), et chaque erreur, qui ne laisse pas toutes la même chose derrière elle${N}: une carte refusée avant \`mlx_init\` n'a pas de connexion à fermer, une texture absente en a une. Le bonus en ajoute une (le contact avec un ennemi). Chacun de ces chemins doit donner le rapport du premier essai. Un correcteur qui teste ESC, puis la croix, puis une carte invalide passe par trois endroits différents de ton code${N}: chacun rend-il tout ce qui existe à ce moment-là${N}?`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Avant d'écrire une ligne de ménage, réponds sur papier${N}: combien d'endroits de ton code peuvent terminer le programme${N}?`,
    },
    {
      type: 'texte',
      texte: `Sur macOS, pas de valgrind${N}: la fiche cite \`leaks\`. La MiniLibX macOS n'a pas été compilée pour cette page, et rien ne garantit qu'elle ait un \`mlx_destroy_display\` (non vérifié)${N}: si tu développes sur un Mac, refais les essais de cette page sur un poste Linux de l'école avant la soutenance. Le [manuel de Memcheck](https://valgrind.org/docs/manual/mc-manual.html) décrit toutes les erreurs de cette page («${N}Invalid read${N}», les catégories de fuites).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'image-ou-fenetre', texte: 'L\'image ou la fenêtre d\'abord' },
    {
      type: 'texte',
      texte: `La connexion doit partir après l'image et la fenêtre. Mais entre ces deux-là${N}? \`widf\`${N}: la fenêtre, puis l'image, puis la connexion et le \`free\`.`,
    },
    {
      type: 'prediction',
      id: 'fenetre-avant',
      terminal: 'bash',
      commande: FENETRE_AVANT,
      placeholder: 'Plantage, fuite, ou rien',
      sortie: 'xpm : ok\nin use at exit: 0 bytes in 0 blocks\nAll heap blocks were freed -- no leaks are possible\nERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)',
      surligner: ['ERROR SUMMARY: 0 errors'],
      explication: `Rien${N}: une image n'appartient pas à une fenêtre. On la dessine **dans** une fenêtre avec \`mlx_put_image_to_window\`, mais elle vit à côté, rattachée à la connexion. Seule la connexion a des dépendants${N}: c'est pour elle que l'ordre compte.`,
      verif: { commande: FENETRE_AVANT, attendu: '(?<![\\s\\S])xpm : ok\\nin use at exit: 0 bytes in 0 blocks\\nAll heap blocks were freed -- no leaks are possible\\nERROR SUMMARY: 0 errors from 0 contexts \\(suppressed: 0 from 0\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'free-avant', texte: 'free avant mlx_destroy_display' },
    {
      type: 'texte',
      texte: `Dernier ordre${N}: \`iwfd\`, le \`free\` avant \`mlx_destroy_display\`. Tout est rendu, rien ne manque. Le rapport est-il propre${N}?`,
    },
    {
      type: 'prediction',
      id: 'free-avant-display',
      terminal: 'bash',
      commande: FREE_AVANT,
      placeholder: 'Que disent « in use at exit » et « ERROR SUMMARY »',
      sortie: "Invalid read of size 8\nat 0x110094: mlx_destroy_display (in /tmp/tmp.oqfpX09yAY/demonte)\nby 0x10E955: main (demonte.c:34)\nAddress 0x4c3e040 is 0 bytes inside a block of size 136 free'd\nby 0x10E97D: main (demonte.c:36)\nBlock was alloc'd at\nby 0x10EBDF: mlx_init (in /tmp/tmp.oqfpX09yAY/demonte)\nby 0x10E838: main (demonte.c:20)\nin use at exit: 0 bytes in 0 blocks\nAll heap blocks were freed -- no leaks are possible\nERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)",
      surligner: ['block of size 136 free\'d', 'All heap blocks were freed', 'ERROR SUMMARY: 1 errors'],
      explication: `«${N}All heap blocks were freed${N}», et pourtant une erreur${N}: \`mlx_destroy_display\` (ligne 34) lit la structure de 136 octets que le \`free\` de la ligne 36 vient de rendre. Une lecture après \`free\`${N}: ici sans plantage, ailleurs peut-être pas. Un rapport propre, c'est zéro octet **et** «${N}ERROR SUMMARY: 0 errors${N}»${N}; ne t'arrête pas à la première ligne verte.`,
      verif: { commande: FREE_AVANT, attendu: "(?<![\\s\\S])Invalid read of size 8\\nat 0x[0-9A-Fa-f]+: mlx_destroy_display \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:34\\)\\nAddress 0x[0-9A-Fa-f]+ is 0 bytes inside a block of size 136 free'd\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:36\\)\\nBlock was alloc'd at\\nby 0x[0-9A-Fa-f]+: mlx_init \\([^)\\n]*\\)\\nby 0x[0-9A-Fa-f]+: main \\(demonte\\.c:20\\)\\nin use at exit: 0 bytes in 0 blocks\\nAll heap blocks were freed -- no leaks are possible\\nERROR SUMMARY: 1 errors from 1 contexts \\(suppressed: 0 from 0\\)\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'absent-propre', texte: 'Le xpm absent, sans planter' },
    {
      type: 'texte',
      texte: `Retour au sixième essai. Avec \`absent.xpm\`, l'image n'existe pas${N}: quelles lettres faut-il donner pour que tout ce qui existe soit rendu, et rien d'autre${N}? Réponds, puis lance \`wdf\`.`,
    },
    {
      type: 'prediction',
      id: 'absent-wdf',
      terminal: 'bash',
      commande: ABSENT_PROPRE,
      placeholder: 'Le rapport de valgrind',
      sortie: 'xpm : NULL\nin use at exit: 0 bytes in 0 blocks\nAll heap blocks were freed -- no leaks are possible\nERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)',
      surligner: ['xpm : NULL', 'All heap blocks were freed'],
      explication: `Sans \`i\`, la sortie est propre${N}: un \`mlx_xpm_file_to_image\` qui échoue ne laisse rien derrière lui, la fenêtre et la connexion se rendent comme d'habitude. Ton programme n'a pas de lettres en argument${N}: c'est à lui de savoir, au moment de l'erreur, qu'il n'a pas d'image à détruire. Et de dire pourquoi il s'arrête${N}: où écrire \`Error\\n\` (sortie standard ou d'erreur), le sujet ne le dit pas${N}; [Les règles d'une carte valide](/comprendre/so_long/valider-une-carte) en parle.`,
      verif: { commande: ABSENT_PROPRE, attendu: '(?<![\\s\\S])xpm : NULL\\nin use at exit: 0 bytes in 0 blocks\\nAll heap blocks were freed -- no leaks are possible\\nERROR SUMMARY: 0 errors from 0 contexts \\(suppressed: 0 from 0\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-programme', texte: 'Sur ton programme' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Démontage sur papier', texte: `Écris en colonne tout ce que ton programme crée, MiniLibX comprise, et pour chaque ligne la fonction qui la rend. Puis, pour chaque endroit où il peut échouer, entoure ce qui existe déjà${N}: c'est ce qu'il doit rendre là.` },
        { titre: 'Chaque chemin sous valgrind', texte: `Lance ton jeu sous \`valgrind --leak-check=full --show-leak-kinds=all\` et sors par ESC. Recommence par la croix, puis en gagnant. Chaque fois, «${N}in use at exit: 0 bytes${N}» et «${N}ERROR SUMMARY: 0 errors${N}»${N}?` },
        { titre: 'Les erreurs aussi', texte: `Même commande avec une carte invalide, un fichier qui n'existe pas, puis une texture renommée (\`mv\` d'un de tes xpm). La troisième est celle qu'on oublie${N}: la fenêtre est déjà ouverte quand elle échoue. Et si la deuxième texture manque, la première a-t-elle été détruite${N}?` },
        { titre: 'La commande du correcteur', texte: `Relance l'un de ces essais avec \`valgrind -q --leak-check=full\`, puis avec \`--show-leak-kinds=all\`. Si les deux rapports diffèrent, la page [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) t'explique pourquoi, et pourquoi il vaut mieux qu'ils soient vides tous les deux.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`mlx_destroy_display\` libère-t-il le pointeur rendu par \`mlx_init\`${N}?`,
      options: [`Oui, il libère tout`, `Non${N}: il ferme la connexion, il faut ensuite \`free(mlx)\``, `Seulement si toutes les fenêtres sont fermées`],
      bonne: 1,
      explication: `Il n'appelle que \`XCloseDisplay\`. Sans \`free(mlx)\`, valgrind compte 136 octets «${N}definitely lost${N}», alloués par \`mlx_init\`.`,
      revoir: 'free-mlx',
    },
    {
      question: `Faut-il détruire les images avant ou après la connexion${N}?`,
      options: [`Avant`, `Après`, `Peu importe`],
      bonne: 0,
      explication: `Une image est un objet du serveur X${N}: la détruire demande la connexion. Après \`mlx_destroy_display\`, \`mlx_destroy_image\` lit de la mémoire rendue, et le programme plante.`,
      revoir: 'ordre',
    },
    {
      question: `\`mlx_xpm_file_to_image\` rend \`NULL\` après l'ouverture de la fenêtre. Que doit faire le programme${N}?`,
      options: [`Appeler \`mlx_destroy_image\` sur toutes les images, puis quitter`, `\`exit(1)\` tout de suite${N}: le système récupère la mémoire`, `Écrire \`Error\\n\` et un message, puis rendre ce qui existe déjà, et seulement ça`],
      bonne: 2,
      explication: `\`mlx_destroy_image(mlx, NULL)\` plante, et un \`exit\` sans ménage laisse 78 Ko «${N}still reachable${N}».`,
      revoir: 'a-moitie',
    },
    {
      question: `Un \`exit(0)\` sans ménage donne «${N}definitely lost: 0 bytes${N}». Le programme est-il propre${N}?`,
      options: [`Oui, rien n'est perdu`, `Non${N}: tout est encore alloué, en «${N}still reachable${N}»`, `Oui, si \`ERROR SUMMARY\` vaut 0`],
      bonne: 1,
      explication: `Les adresses sont encore dans la pile de \`main\`, donc valgrind les trouve${N}; la mémoire n'a pas été rendue pour autant, et la fiche demande qu'elle le soit «${N}before the end of execution${N}».`,
      revoir: 'exit',
    },
  ],
  defi: `Ton correcteur te demande d'afficher le nombre final de mouvements en quittant, quel que soit le chemin de sortie, ou d'ajouter la touche R qui recharge la carte depuis le fichier. Fais l'une des deux, sans IA. Pour le compteur${N}: combien d'endroits de ton code as-tu touchés${N}? Pour R${N}: que faut-il rendre avant de recharger, et qu'est-ce qui peut rester${N}? Passe le résultat sous valgrind.`,
  precedent: { slug: 'evenements-et-boucle', titre: 'Événements et boucle' },
  suivant: { slug: 'bonus-ennemis-animation', titre: `Bonus${N}: ennemis et animation` },
}
