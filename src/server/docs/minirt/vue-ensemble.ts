// Page « Vue d'ensemble » : matiere dans docs/ressources/minirt-carte.md, sections 1, 2 et concept 1 (sujet v10.0, fiche : transcription wormav sans date).
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune `verif` graphique ici : la fenetre, l'image et la fermeture sont renvoyees aux pages so_long et fract-ol.
// Regle anti-corrige (carte §5) : aucun programme ne lance de rayon, ne lit de scene ni ne calcule de pixel ; un awk mesure trois angles aux nombres en dur, un `nm -u` observe l'edition de liens.
// Le parcours decrit des questions, pas une suite d'etapes a coder : mis bout a bout, ses paragraphes ne redonnent pas le programme.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const ANGLES = `awk 'BEGIN { pi = atan2(0, -1); printf "sphere : centre a %.2f deg, rayon apparent %.2f deg\\n", atan2(50, 0) * 180 / pi, atan2(10, sqrt(50*50 - 10*10)) * 180 / pi }'
awk 'BEGIN { pi = atan2(0, -1); printf "cylindre : centre a %.2f deg\\n", atan2(100, 0.6) * 180 / pi }'`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/time.h>

double	essai(const char *s, struct timeval *tv)
{
	gettimeofday(tv, NULL);
	printf("%ld\\n", (long)tv->tv_sec);
	return (sqrt(strtod(s, NULL)));
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'minirt',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 10.0 de miniRT te demande, ce qui change par rapport à so_long et fract-ol, quelles fonctions tu as le droit d'appeler, pourquoi la scène d'exemple du sujet ne montre presque rien, ce que le sujet ne fixe pas, ce que vérifie la feuille de correction (dont un bloc éliminatoire), et quelles questions chaque page t'aidera à trancher.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man ./man/man3/mlx_loop.3', 'man 3 sqrt', 'man 3 tan'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 10.0 demande' },
    {
      type: 'texte',
      texte: `Le sous-titre annonce «${N}My first RayTracer with MiniLibX${N}», et l'introduction donne le but${N}: «${N}The main goal of miniRT is to prove to yourself that you can implement any mathematical or physical formulas without being a mathematician.${N}» Tu rends un programme, \`miniRT\`, «${N}All your files${N}» et un Makefile avec les règles \`all\`, \`clean\`, \`fclean\`, \`re\` et \`bonus\`. Son seul argument${N}: «${N}a scene in format *.rt${N}». La description${N}: «${N}The goal of your program is to generate images using the Raytracing protocol. Those computer-generated images will each represent a scene, as seen from a specific angle and position, defined by simple geometric objects, and each with its own lighting system.${N}»`,
    },
    {
      type: 'texte',
      texte: `Les contraintes de la partie obligatoire, mot pour mot${N}: «${N}You need at least these three simple geometric objects: plane, sphere, cylinder.${N}», «${N}If applicable, all possible intersections and the insides of the objects must be handled correctly.${N}», «${N}Your program must be able to resize the unique properties of objects: diameter for a sphere and the width and height for a cylinder.${N}», «${N}Your program must be able to apply translation and rotation transformations to objects, lights, and cameras (except for spheres and lights that cannot be rotated).${N}» Et la lumière${N}: «${N}Light management: spot brightness, hard shadows, ambient lighting (objects are never completely in the dark). You must implement ambient and diffuse lighting.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le fichier${N}: «${N}Your program must take as its first argument a scene description file with the .rt extension.${N}» Six éléments, chacun avec un identifiant d'une ou deux lettres et des champs «${N}in a strict order${N}»${N}: \`A\` (lumière ambiante), \`C\` (caméra), \`L\` (spot), \`sp\`, \`pl\` et \`cy\`. «${N}Elements defined by a capital letter can only be declared once in the scene.${N}» Et pour toute erreur${N}: «${N}If any misconfiguration of any kind is encountered in the file, the program must exit properly and return "Error\\n" followed by an explicit error message of your choice.${N}» La page [Lire une scène .rt](/comprendre/minirt/lire-une-scene-rt) détaille chaque champ.`,
    },
    {
      type: 'texte',
      texte: `La fenêtre${N}: «${N}The management of your window must remain fluid: switching to another window, minimization, etc.${N}», «${N}Pressing ESC must close the window and quit the program cleanly.${N}», «${N}Clicking on the red cross on the window frame must close the window and quit the program cleanly.${N}» et «${N}The use of images from the minilibX library is strongly recommended.${N}»`,
    },

    { type: 'titre', id: 'change', texte: 'Ce qui change par rapport à so_long et fract-ol' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une scène dans un fichier', texte: `Comme la carte \`.ber\` de so_long, mais avec des nombres à virgule, des vecteurs, des bornes et six types de lignes. Toute erreur doit être détectée, et la fiche commence par là${N}: le parsing pèse plus lourd que dans tes projets précédents.` },
        { titre: 'De la 3D', texte: `Des points, des directions, des intersections, de la lumière et des ombres. La MiniLibX ne sert plus qu'à montrer une image que ton programme a calculée${N}: l'essentiel du travail se passe sans elle.` },
        { titre: 'Deux fonctions de plus', texte: `\`printf\` est autorisé (fract-ol l'interdisait) et \`gettimeofday\` aussi, pour mesurer ce que coûte un rendu.` },
        { titre: 'La fenêtre, tu la connais', texte: `Compiler et lier la MiniLibX, ouvrir une fenêtre, dessiner dans une image, recevoir ESC et la croix, tout libérer${N}: les pages de so_long l'expliquent, et celles de miniRT n'y reviennent pas. Si tu ne les as pas lues, commence par [MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir), [Images et tuiles](/comprendre/so_long/images-et-tuiles), [Événements et boucle](/comprendre/so_long/evenements-et-boucle) et [Fermer proprement](/comprendre/so_long/fermer-proprement). Pour une image calculée une fois puis reposée quand la fenêtre réapparaît, lis [Image et rendu](/comprendre/fract-ol/image-et-rendu).` },
      ],
    },

    { type: 'titre', id: 'fonctions', texte: 'Les fonctions autorisées' },
    {
      type: 'texte',
      texte: `La liste exacte${N}: «${N}open, close, read, write, printf, malloc, free, perror, strerror, exit.${N}», «${N}All functions of the math library. (Man page: man math.h or man 3 math. Don't forget to compile with the -lm flag).${N}», «${N}All functions of the MinilibX library.${N}» et \`gettimeofday()\`. Plus ta libft${N}: «${N}Libft authorized: Yes${N}».`,
    },
    {
      type: 'texte',
      texte: `Ni \`atof\` ni \`strtod\`${N}: ils sont dans la libc, pas dans la libm, et pas dans la liste. Lire \`-50.0\` ou \`0.577\` depuis une ligne de scène est donc à écrire toi-même, comme les paramètres de Julia dans fract-ol${N}: [Arguments et message d'aide](/comprendre/fract-ol/arguments-et-aide) montre ce que fait \`strtod\` et ce qu'il faut décider. Sous Linux, \`-lm\` est indispensable, et à la bonne place (fract-ol le mesure dans sa [Vue d'ensemble](/comprendre/fract-ol/vue-ensemble)). \`man 3 math\` n'existe pas sur Ubuntu 22.04, et \`man math.h\` n'y existe pas sans un paquet de pages POSIX en plus (à vérifier au cluster)${N}; les pages \`man 3 sqrt\` et \`man 3 tan\`, du paquet \`manpages-dev\`, décrivent chaque fonction.`,
    },

    { type: 'titre', id: 'scene', texte: "La scène d'exemple ne montre presque rien" },
    {
      type: 'texte',
      texte: `Le sujet donne une scène minimale, à l'alignement près${N}:\n\n\`\`\`\nA    0.2                                    255,255,255\n\nC    -50,0,20     0,0,1      70\nL    -40,0,30                0.7            255,255,255\n\npl   0,0,0        0,1.0,0                   255,0,225\nsp   0,0,20                  20             255,0,0\ncy   50.0,0.0,20.6 0,0,1.0   14.2   21.42   10,0,255\n\`\`\`\n\nLa caméra est en (-50, 0, 20) et regarde selon (0, 0, 1). Son champ horizontal est de 70°, donc 35° de chaque côté de la direction de visée. Vue de la caméra, le centre de la sphère est en (0, 0, 20)${N}: il est décalé de (50, 0, 0), perpendiculaire à la direction de visée. Et la sphère a un **diamètre** de 20, donc un rayon de 10.`,
    },
    {
      type: 'prediction',
      id: 'angles-scene',
      terminal: 'bash',
      commande: ANGLES,
      placeholder: `À quel angle de la direction de visée sont la sphère et le cylindre, et entrent-ils dans un champ de 70°${N}?`,
      sortie: 'sphere : centre a 90.00 deg, rayon apparent 11.54 deg\ncylindre : centre a 89.66 deg',
      surligner: ['90.00 deg', '89.66 deg'],
      explication: `\`atan2(côté, distance)\` donne l'angle entre la direction de visée et l'objet, \`atan2(0, -1)\` vaut π (mawk n'a pas de constante). La sphère est à 90° de la visée et son bord le plus proche à 90 − 11,54 = 78,46°${N}; le cylindre, décalé de (100, 0, 0,6), à 89,66°. Les deux sont bien au-delà des 35° du demi-champ${N}: **aucun n'est dans l'image**. Le plan \`pl 0,0,0 0,1.0,0\` est le plan y = 0, et la caméra, à y = 0, est **dans** ce plan (la lumière aussi). Ce calcul ne dépend que d'angles entre vecteurs, pas de l'orientation des axes que tu choisiras. Conclusion${N}: cette scène illustre le format, pas le rendu. Une image vide ou étrange n'y prouve rien.`,
      verif: { commande: ANGLES, attendu: '(?<![\\s\\S])sphere : centre a 90\\.00 deg, rayon apparent 11\\.54 deg\\ncylindre : centre a 89\\.66 deg\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet le dit lui-même${N}: «${N}For the defense, it would be ideal for you to have a whole set of scenes focused on what is functional, to facilitate the control of the elements to create.${N}» Tes scènes de test, c'est toi qui les écris. Les huit figures du chapitre VII («${N}A sphere, one spot, some shine (optional).${N}», «${N}This time with shadows.${N}»…) montrent le résultat attendu, sans donner leur fichier.`,
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet ne fixe pas${N}: quel axe est «${N}en haut${N}» (le plan de normale \`0,1,0\` sous la sphère le suggère, sans le dire)${N}; la tolérance de «${N}normalized${N}» (\`0.577,0.577,0.577\` a pour norme 0,999393, et \`1,1,0\`, dont chaque composante est dans [-1, 1], a pour norme 1,414214)${N}; ce que donnent un FOV de 0 ou de 180, pourtant dans «${N}[0,180]${N}»${N}; si \`A\`, \`C\` et \`L\` sont obligatoires (seuls les doublons sont interdits)${N}; une borne pour les diamètres, les hauteurs et les coordonnées (zéro${N}? négatif${N}?)${N}; si une couleur peut s'écrire \`25.5\`.`,
    },
    {
      type: 'texte',
      texte: `Il ne fixe pas non plus${N}: si le «${N}center of the cylinder${N}» est le milieu de son axe ou le centre d'une base${N}; ce que valent une tabulation, un \`\\r\` ou un commentaire, quand seul «${N}one or more spaces${N}» est écrit${N}; le flux et le code de sortie de «${N}return "Error\\n"${N}»${N}; si les transformations se font en éditant la scène ou au clavier${N}; ce qu'on voit depuis l'intérieur d'une sphère${N}; la taille de la fenêtre.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Un détail du texte${N}: la description écrit les couleurs «${N}255, 255, 255${N}», avec des espaces, alors que toutes les lignes d'exemple écrivent \`255,255,255\`. Avec «${N}one or more spaces${N}» comme séparateur, la première forme ferait trois champs. Les exemples font foi pour le format. Pour le reste, chaque point est un choix${N}: écris-le avant de coder, puis dans ton README, et défends-le en soutenance.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les copies du sujet trouvées en ligne ne sont pas la 10.0. La version 8 écrit la caméra de la scène d'exemple \`C -50,0,20 0,0,0 70\`${N}: un vecteur d'orientation nul, impossible à normaliser, qu'un programme correct doit refuser. Elle demandait aussi que la fenêtre se redimensionne, règle que la 10.0 a retirée. La 8.2 a corrigé la caméra. Cite toujours le sujet de ton intra.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VI) a cinq lignes${N}: «${N}Add specular reflection to achieve a full Phong reflection model.${N}», «${N}Color disruption: checkerboard pattern.${N}», «${N}Colored and multi-spot lights.${N}», «${N}One other second-degree object: cone, hyperboloid, paraboloid..${N}» et «${N}Handle bump map textures.${N}» Tu peux y modifier le format de scène${N}: «${N}You are also allowed to modify the expected scene file format to fit your needs. Be smart!${N}» La page [Bonus](/comprendre/minirt/bonus) y revient.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}Bonuses will be evaluated only if your mandatory part is perfect. By perfect we naturally mean that it needs to be complete, that it cannot fail, even in cases of nasty mistakes like wrong uses, etc.${N}» Une scène piégée qui fait planter le programme, une fuite sur un chemin d'erreur${N}: le bonus ne compte pas.`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre V${N}: première ligne en italique, sections Description, Instructions et Resources (avec l'usage de l'IA), en anglais, et rien de propre à miniRT. Le chapitre VIII prévoit une modification de ton code pendant la soutenance, «${N}feasible within a few minutes${N}», «${N}if it is mentioned in the evaluation guidelines${N}». Les règles communes (Norm, bonus compris${N}; \`cc\` avec \`-Wall -Wextra -Werror\`${N}; «${N}Memory leaks will not be tolerated.${N}», chemins d'erreur du parsing compris) restent celles de la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique est [une transcription en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/MiniRT), sans capture ni date. Elle renvoie à «${N}illustration V.6 page 10 of the subject${N}», alors que cette figure est la V.6 page 15 dans la version 8 et la VII.6 page 18 dans la 10.0${N}: elle est donc plus ancienne que la version 8. Celle de ton intra peut différer.`,
    },
    {
      type: 'texte',
      texte: `Le premier bloc, «${N}Configuration file${N}», est **éliminatoire**${N}: «${N}Check that you can configure camera, light, the ambient light ratio and simple objects in the configuration file in accordance with the format described in the subject. Also check that the program returns an error and exits properly when the configuration file is misconfigured or if the filename doesn't end with the .rt extension.${N}» Puis${N}: «${N}If not, the defence is over and the final grade will be 0.${N}» Avant la moindre image, ta lecture de scène et tes erreurs sont jugées.`,
    },
    {
      type: 'texte',
      texte: `Viennent ensuite la fenêtre (cachée, minimisée, ESC, croix), puis des scènes à écrire pendant la soutenance${N}: «${N}Place a sphere at the coordinates {0, 0, 0}${N}», «${N}Place a plane with a 'z' value of null${N}», «${N}Place a cylinder extending along the y axis${N}»${N}; deux sphères dont l'une est translatée, un cylindre tourné de 90° «${N}along the z axis${N}»${N}; des objets qui se coupent${N}; une sphère éclairée de côté${N}; l'ombre d'une sphère sur un plan, puis «${N}a complex scene${N}» où «${N}Shadows must be properly displayed without glitching.${N}» Le bonus vaut «${N}One point per bonus${N}».`,
    },
    {
      type: 'texte',
      texte: `Un bloc mérite qu'on s'y arrête, «${N}Camera's position and direction${N}»${N}: la caméra est placée sur l'axe x, puis sur l'axe y, puis sur l'axe z, et enfin «${N}at a random location which isn't on any axis or a diagonal${N}», chaque fois «${N}pointed towards the coordinates {0, 0, 0}${N}». Sur l'axe y, la caméra regarde droit vers le bas ou vers le haut. Si ton programme fabrique les directions de l'écran à partir d'un «${N}haut${N}» fixe, (0, 1, 0) par exemple, il calcule alors un produit vectoriel entre deux vecteurs parallèles${N}: (0, -1, 0) × (0, 1, 0) = (0, 0, 0). Ce test est fait pour ça. La page [La caméra${N}: du pixel au rayon](/comprendre/minirt/camera-et-rayons) pose le problème${N}; la solution est à toi.`,
    },
    {
      type: 'texte',
      texte: `Deux remarques. «${N}When you change the window resolution, the window's content must remain consistant.${N}» est une règle de la version 8, absente de la 10.0. D'après son code (\`mlx_int_anti_resize_win.c\`), la MiniLibX Linux demande d'ailleurs une taille de fenêtre fixe à sa création${N}; c'est lu dans le code, pas mesuré sur un vrai bureau${N}: à essayer au cluster. Et «${N}a 'z' value of null${N}» pour un plan est ambigu${N}: un point de z nul, ou une normale selon z${N}? Mets-toi d'accord avec ton correcteur avant d'écrire la scène.`,
    },

    { type: 'titre', id: 'testers', texte: 'Un tester, des conventions' },
    {
      type: 'texte',
      texte: `Il n'existe pas de tester de référence. Le plus complet, [OrbitingBucket/minirt_tester](https://github.com/OrbitingBucket/minirt_tester), essaie des dizaines de scènes invalides, ESC et la croix, valgrind sur chaque chemin d'erreur. Il est récent et peu éprouvé, et ses règles sont celles de son auteur${N}: \`Error\` sur la première ligne de **stderr**, FOV 0 et 180 refusés alors que le sujet écrit «${N}[0,180]${N}», \`.5\` et \`5.\` refusés, \`A\`, \`C\` ou \`L\` obligatoires. Prends-le comme une liste de cas à décider, pas comme le sujet. Tes vrais tests restent tes scènes et tes erreurs, sous valgrind.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Voici un **ordre de lecture**, pas le plan de ton programme${N}: l'ordre de tes fonctions, leurs noms et ce qu'elles se transmettent, c'est toi qui le décides. L'ordre suit seulement ce qu'il faut savoir pour comprendre la page suivante${N}: les vecteurs avant tout ce qui calcule dans l'espace${N}; la sphère avant le cylindre, qui reprend son équation. La plupart de ces pages se passent de fenêtre${N}: un papier, un crayon et un terminal suffisent. Chaque page calcule **un** exemple à la main et répond à des questions.`,
    },
    { type: 'texte', texte: `[Lire une scène .rt](/comprendre/minirt/lire-une-scene-rt)${N}: qu'est-ce qu'une scène invalide, que faire d'un vecteur de norme 0,999, d'une ligne vide ou d'une tabulation, et que faut-il libérer quand l'erreur tombe à la ligne 40${N}?` },
    { type: 'texte', texte: `[Vecteurs](/comprendre/minirt/vecteurs-en-c)${N}: que dit le signe d'un produit scalaire, quand un produit vectoriel est-il nul, et que devient un vecteur nul qu'on normalise${N}?` },
    { type: 'texte', texte: `[La caméra${N}: du pixel au rayon](/comprendre/minirt/camera-et-rayons)${N}: que veut dire un champ de 70°, pourquoi les degrés trompent \`tan\`, où viser dans un pixel, et que se passe-t-il quand la caméra regarde vers le haut${N}?` },
    { type: 'texte', texte: `[Rayon-sphère](/comprendre/minirt/rayon-sphere)${N}: pourquoi une équation du second degré, que disent zéro, une ou deux solutions, et laquelle garder quand la caméra est dans la sphère${N}?` },
    { type: 'texte', texte: `[Rayon-plan](/comprendre/minirt/rayon-plan)${N}: pourquoi une seule division suffit, et que faire quand elle divise par zéro${N}?` },
    { type: 'texte', texte: `[Rayon-cylindre](/comprendre/minirt/rayon-cylindre)${N}: qu'est-ce qu'un cylindre infini, comment le borner, que sont ses deux disques, et où est son «${N}center${N}»${N}?` },
    { type: 'texte', texte: `[Lumière et couleurs](/comprendre/minirt/lumiere-et-couleurs)${N}: que mesure l'angle entre une surface et la lumière, pourquoi un objet n'est jamais noir, et que devient un canal qui dépasse 255${N}?` },
    { type: 'texte', texte: `[Ombres et epsilon](/comprendre/minirt/ombres-et-epsilon)${N}: quand un point est-il à l'ombre, pourquoi un objet peut se faire de l'ombre à lui-même, et quel epsilon choisir${N}?` },
    { type: 'texte', texte: `[Bonus](/comprendre/minirt/bonus)${N}: qu'ajoute le reflet spéculaire, qu'est-ce qu'un damier dans l'espace, que changent plusieurs spots colorés, et pourquoi un cône est «${N}second-degree${N}»${N}?` },
  ],
  essaie: [
    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `\`nm -u\` liste les fonctions qu'un fichier objet appelle sans les contenir. Ce fichier n'a pas de \`main\`${N}: il se compile avec \`-c\`, sans être exécuté. Il appelle quatre fonctions qu'on croise dans un miniRT.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche, et lequel est interdit',
      sortie: '                 U gettimeofday\n                 U printf\n                 U sqrt\n                 U strtod',
      surligner: ['U strtod'],
      explication: `\`gettimeofday\` et \`printf\` sont dans la liste du sujet, \`sqrt\` dans la libm${N}; \`strtod\` n'est ni l'un ni l'autre. Ton propre convertisseur, lui, apparaîtrait comme une fonction définie dans ton projet, pas comme un \`U\`. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être une fonction de la liste, de la libm, de ta libft, de ton projet ou une fonction \`mlx_\`, hors les symboles que le compilateur ajoute lui-même (\`__stack_chk_fail\`…). Cherche surtout \`atof\`, \`strtod\` et \`sscanf\`. Sur macOS, chaque nom commence par \`_\`.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U gettimeofday\\n\\s*U printf\\n\\s*U sqrt\\n\\s*U strtod\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'avant-de-coder', texte: 'Écrire ses scènes avant de coder' },
    {
      type: 'texte',
      texte: `Avant la première ligne de C, écris une scène par bloc de la fiche${N}: une sphère en {0, 0, 0}, un plan, un cylindre selon y, deux sphères dont l'une translatée, la caméra sur chacun des trois axes puis ailleurs, une sphère éclairée de côté, l'ombre d'une sphère sur un plan. Pour chacune, dessine sur une feuille ce que la caméra doit voir. Puis écris une liste de scènes fausses (une majuscule déclarée deux fois, un champ manquant, un vecteur \`0,0,0\`, une couleur à 256, un fichier \`scene.rt.txt\`) et, pour chacune, ce que ton programme doit afficher et avec quel code de retour${N}; là où le sujet se tait, note ton choix.`,
    },
    {
      type: 'texte',
      texte: `Avant de rendre, repasse cette liste${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le rendu', texte: `Tous tes fichiers, un Makefile avec \`all\`, \`clean\`, \`fclean\`, \`re\` et \`bonus\`, sans relink, \`-lm\` à la bonne place, les bonus dans des fichiers \`_bonus.{c/h}\`.` },
        { titre: 'Les erreurs', texte: `Chaque scène fausse de ta liste affiche \`Error\` puis ton message, et quitte sans fuite sous valgrind, même quand l'erreur tombe à la dernière ligne.` },
        { titre: 'La fenêtre', texte: `ESC et la croix ferment proprement${N}; une fenêtre recouverte, puis découverte, retrouve son image${N}: reposer l'image déjà calculée devrait suffire, sans tout recalculer ([Image et rendu](/comprendre/fract-ol/image-et-rendu)), vérifie-le sur ton poste.` },
        { titre: 'Les scènes', texte: `Une scène par bloc de la fiche, prête à être ouverte et modifiée devant ton correcteur.` },
        { titre: 'Le README', texte: `En anglais, première ligne en italique, Description, Instructions, Resources avec l'usage de l'IA, et tes choix là où le sujet se tait.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Peux-tu appeler \`strtod\` pour lire le \`-50.0\` de la caméra${N}?`,
      options: [
        `Oui${N}: \`printf\` est autorisé, donc toute la libc d'entrée-sortie l'est`,
        `Oui${N}: toute la bibliothèque mathématique est autorisée`,
        `Non${N}: \`strtod\` est dans la libc, pas dans la libm, et n'est pas dans la liste`,
      ],
      bonne: 2,
      explication: `La liste nomme \`printf\` seul, et «${N}All functions of the math library${N}» couvre la libm (\`sqrt\`, \`tan\`…). \`strtod\` et \`atof\` sont déclarées dans \`<stdlib.h>\` et absentes de la libm. Une fonction de ta libft est permise, mais c'est ton code${N}: la convertir, c'est l'écrire.`,
      revoir: 'fonctions',
    },
    {
      question: `Que montre la scène d'exemple du sujet, avec sa caméra en (-50, 0, 20) qui regarde selon (0, 0, 1) et un FOV de 70${N}?`,
      options: [
        `Ni la sphère ni le cylindre, hors du champ${N}; et la caméra est dans le plan`,
        `La sphère au centre de l'image, le cylindre à droite`,
        `Les trois objets, puisque le sujet la donne en exemple`,
      ],
      bonne: 0,
      explication: `La sphère est à 90° de la visée (son bord à 78,46°), le cylindre à 89,66°${N}: bien au-delà des 35° du demi-champ. La caméra, à y = 0, est dans le plan y = 0. Cette scène illustre le format${N}; tes scènes de test, tu les écris.`,
      revoir: 'scene',
    },
    {
      question: `Ton programme accepte un fichier \`scene.rt.txt\` sans erreur. Que se passe-t-il en soutenance${N}?`,
      options: [
        `Rien de grave${N}: c'est un détail que la fiche ne note pas`,
        `La soutenance s'arrête et la note est 0`,
        `Tu perds les points du bonus seulement`,
      ],
      bonne: 1,
      explication: `Le bloc «${N}Configuration file${N}» vérifie l'erreur «${N}if the filename doesn't end with the .rt extension${N}», puis${N}: «${N}If not, the defence is over and the final grade will be 0.${N}»`,
      revoir: 'fiche',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal le temps du rendu, en millisecondes, avec \`gettimeofday\`, ou de changer la taille de la fenêtre et de recompiler. Fais l'une des deux dans ton miniRT, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et ta scène garde-t-elle les mêmes proportions dans la nouvelle fenêtre${N}?`,
  precedent: null,
  suivant: { slug: 'lire-une-scene-rt', titre: 'Lire une scène .rt' },
}
