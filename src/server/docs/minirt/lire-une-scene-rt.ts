// Page « Lire une scène .rt » : matiere dans docs/ressources/minirt-carte.md, concept 2, §1.2 (format de scene, ce que le sujet ne dit pas), §2.2 (tester), §2.3 (vecteur normalise, vecteur nul) et §5.B.4, 5.B.6.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5) : aucun parser `.rt`. On observe des lignes jouets (tr, wc, od, awk sur UNE ligne), quatre normes aux nombres en dur,
// et `strtod` (interdit dans miniRT) sur trois chaines en dur, sans boucle, pour comparer. Aucune fonction ne lit une ligne ni ne remplit une structure,
// aucun aiguillage par identifiant, aucune suite d'etapes de lecture : ce que le sujet ne fixe pas reste pose en question.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CHAMPS = `printf '%s\\n' 'cy 50.0,0.0,20.6 0,0,1.0 14.2 21.42 10,0,255' | tr -s ' ' '\\n' | cat -n`

const VIRGULES = `printf '%s\\n' 'L -40.0,50.0,0.0 0.6 10,0,255' | tr -s ' ' '\\n' | wc -l
printf '%s\\n' 'L -40.0,50.0,0.0 0.6 10, 0, 255' | tr -s ' ' '\\n' | wc -l`

const TABULATION = `cd "$(mktemp -d)" && printf 'sp\\t0,0,20\\t20\\t255,0,0\\n' > t.rt
od -c t.rt
tr -s ' ' '\\n' < t.rt | wc -l
awk '{ print NF }' t.rt`

const NORMES = `awk 'BEGIN { printf "%.6f\\n%.6f\\n%.6f\\n%.6f\\n", sqrt(1*1 + 1*1 + 0*0), sqrt(3 * 0.577 * 0.577), sqrt(0.2242*0.2242 + 0.5232*0.5232 + 0.8222*0.8222), sqrt(0*0 + 0*0 + 0*0) }'`

// strtod est interdit dans miniRT : appele ici sur trois chaines en dur, pour observer ce qu'il fait d'un triplet.
const STRTOD = `cd "$(mktemp -d)" && cat > jouet.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	char	*fin;
	double	v;

	v = strtod("-50.0,0,20", &fin);
	printf("-50.0,0,20 : %g, reste [%s]\\n", v, fin);
	v = strtod("25.5", &fin);
	printf("25.5 : %g, reste [%s]\\n", v, fin);
	v = strtod("255, 0, 255", &fin);
	printf("255, 0, 255 : %g, reste [%s]\\n", v, fin);
	return (0);
}
EOF
cc -Wall -Wextra -Werror jouet.c -o jouet && ./jouet`

// La seconde ligne renvoie stderr sur stdout (`2>&1 >/dev/null`) : tout passe par stdout, l'ordre est le meme au banc et au terminal.
const FLUX = `sh -c 'printf "Error\\nA declared twice\\n" >&2; exit 1' 2>/dev/null; echo "code $?"
sh -c 'printf "Error\\nA declared twice\\n" >&2; exit 1' 2>&1 >/dev/null; echo "code $?"`

export const lireUneSceneRt: DocsPage = {
  projet: 'minirt',
  slug: 'lire-une-scene-rt',
  titre: 'Lire une scène .rt',
  intro: `Après cette page, tu sauras ce que le sujet écrit vraiment du fichier \`.rt\` (identifiants, champs, ordre, bornes), ce qu'il ne dit pas et qu'il te faudra décider (tolérance de «${N}normalized${N}», présence de \`A\`, \`C\` et \`L\`, tabulations, couleurs non entières, flux de «${N}Error\\n${N}»), et quelles questions te poser sur ce qu'il faut libérer quand une erreur tombe au milieu du fichier. Elle ne te dit pas comment écrire ta lecture${N}: c'est le cœur du bloc éliminatoire de la fiche.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 open', 'man 2 read', 'man 3 strerror', 'man 3 perror'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet écrit du fichier' },
    {
      type: 'texte',
      texte: `Cinq phrases fixent le format, mot pour mot${N}: «${N}Each type of element can be separated by one or more line breaks.${N}», «${N}Each type of information from an element can be separated by one or more spaces.${N}», «${N}Each type of element can be set in any order in the file.${N}», «${N}Elements defined by a capital letter can only be declared once in the scene.${N}» et «${N}The first piece of information for each element is the type identifier (composed of one or two characters), followed by all specific information for each object in a strict order${N}». Autrement dit${N}: une ligne par élément, des lignes vides permises, des champs séparés par des espaces, les éléments dans n'importe quel ordre, mais les champs d'un élément dans un ordre fixe.`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction en fait son premier bloc, éliminatoire${N}: le programme doit lire une scène «${N}in accordance with the format described in the subject${N}» et rendre une erreur sur un fichier «${N}misconfigured${N}» (la [Vue d'ensemble](/comprendre/minirt/vue-ensemble) le cite en entier). Avant la moindre image, c'est cette page qui est jugée.`,
    },

    { type: 'titre', id: 'elements', texte: 'Six identifiants, des champs dans un ordre strict' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'A, la lumière ambiante', texte: `\`A 0.2 255,255,255\`${N}: «${N}ambient lighting ratio in the range [0.0,1.0]${N}», puis «${N}R, G, B colors in the range [0-255]${N}».` },
        { titre: 'C, la caméra', texte: `\`C -50.0,0,20 0,0,1 70\`${N}: «${N}x, y, z coordinates of the viewpoint${N}», «${N}3D normalized orientation vector, in the range [-1,1] for each x, y, z axis: 0.0,0.0,1.0${N}», «${N}FOV: Horizontal field of view in degrees in the range [0,180]${N}».` },
        { titre: 'L, le spot', texte: `\`L -40.0,50.0,0.0 0.6 10,0,255\`${N}: «${N}x, y, z coordinates of the light point${N}», «${N}the light brightness ratio in the range [0.0,1.0]${N}», «${N}(unused in mandatory part) R, G, B colors in the range [0-255]${N}». Inutilisée, la couleur fait quand même partie du format.` },
        { titre: 'sp, la sphère', texte: `\`sp 0.0,0.0,20.6 12.6 10,0,255\`${N}: «${N}x, y, z coordinates of the sphere center${N}», «${N}the sphere diameter${N}», «${N}R,G,B colors in the range [0-255]${N}». Un **diamètre**, pas un rayon.` },
        { titre: 'pl, le plan', texte: `\`pl 0.0,0.0,-10.0 0.0,1.0,0.0 0,0,225\`${N}: «${N}x, y, z coordinates of a point in the plane${N}», «${N}3D normalized normal vector, in the range [-1,1] for each x, y, z axis${N}», «${N}R,G,B colors in the range [0-255]${N}».` },
        { titre: 'cy, le cylindre', texte: `\`cy 50.0,0.0,20.6 0.0,0.0,1.0 14.2 21.42 10,0,255\`${N}: «${N}x, y, z coordinates of the center of the cylinder${N}», «${N}3D normalized vector of axis of cylinder, in the range [-1,1] for each x, y, z axis${N}», «${N}the cylinder diameter${N}», «${N}the cylinder height${N}», «${N}R, G, B colors in the range [0,255]${N}».` },
      ],
    },
    {
      type: 'texte',
      texte: `Deux remarques sur ces exemples. Le sujet écrit la même caméra \`-50.0,0,20\` dans le tableau et \`-50,0,20\` dans la scène minimale, \`0,0,1\` ici et \`0.0,0.0,1.0\` là${N}: un nombre sans point est un nombre, et ta lecture doit accepter les deux formes. Et les majuscules (\`A\`, \`C\`, \`L\`) n'ont pas le même statut que les minuscules (\`sp\`, \`pl\`, \`cy\`)${N}: le sujet limite les premières à une seule fois et ne dit rien de tel pour les autres${N}; qu'une scène puisse contenir plusieurs sphères en est une déduction.`,
    },
    {
      type: 'prediction',
      id: 'champs-cy',
      terminal: 'bash',
      commande: CHAMPS,
      placeholder: `Combien de champs dans la ligne du cylindre, et que contient chacun${N}?`,
      sortie: '     1\tcy\n     2\t50.0,0.0,20.6\n     3\t0,0,1.0\n     4\t14.2\n     5\t21.42\n     6\t10,0,255',
      surligner: ['6\t10,0,255'],
      explication: `\`tr -s ' ' '\\n'\` remplace chaque suite d'espaces par un seul retour à la ligne, \`cat -n\` numérote${N}: un champ par ligne. Six champs, l'identifiant compris, et trois d'entre eux sont des **triplets** séparés par des virgules${N}: un champ du fichier n'est donc pas toujours un nombre. Rien ici ne vérifie quoi que ce soit${N}: \`tr\` découpe aussi bien une ligne fausse. Compte de la même façon les champs des cinq autres exemples${N}; ce nombre, pour chaque identifiant, c'est le sujet qui le fixe.`,
      verif: { commande: CHAMPS, attendu: '(?<![\\s\\S])\\s*1\\s+cy\\n\\s*2\\s+50\\.0,0\\.0,20\\.6\\n\\s*3\\s+0,0,1\\.0\\n\\s*4\\s+14\\.2\\n\\s*5\\s+21\\.42\\n\\s*6\\s+10,0,255\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La [Vue d'ensemble](/comprendre/minirt/vue-ensemble) a relevé un piège de lecture${N}: le texte du sujet écrit les couleurs «${N}10, 0, 255${N}», avec des espaces, alors que toutes les lignes d'exemple écrivent \`10,0,255\`. Avec des espaces comme séparateur de champs, voici ce que devient la ligne du spot.`,
    },
    {
      type: 'prediction',
      id: 'virgule-espace',
      terminal: 'bash',
      commande: VIRGULES,
      placeholder: `Combien de champs dans chacune des deux lignes${N}?`,
      sortie: '4\n6',
      surligner: ['6'],
      explication: `Quatre champs pour la forme des exemples, six pour celle du texte${N}: la couleur s'est cassée en trois champs, \`10,\`, \`0,\` et \`255\`. Une ligne \`L\` à six champs, c'est deux de trop. Les exemples font foi pour le format${N}; si tu veux accepter aussi la forme du texte, c'est un choix, à écrire dans ton README et à défendre.`,
      verif: { commande: VIRGULES, attendu: '(?<![\\s\\S])\\s*4\\n\\s*6\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'octets', texte: 'Ce que contient vraiment une ligne' },
    {
      type: 'texte',
      texte: `Lire un fichier ligne par ligne, tu sais le faire${N}: c'est ta get_next_line. Ce que contient vraiment un fichier (un \`\\n\` final ou non, une ligne vide en trop, des \`\\r\` venus d'un éditeur Windows) se voit avec \`od -c\`, et la page [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber) de so_long le montre en détail. Une scène \`.rt\` y ajoute un piège${N}: le sujet ne parle que d'espaces, «${N}one or more spaces${N}», et ton éditeur ou ton correcteur peut taper une tabulation.`,
    },
    {
      type: 'prediction',
      id: 'tabulation',
      terminal: 'bash',
      commande: TABULATION,
      placeholder: `Que montre od -c, et combien de champs trouvent tr puis awk dans cette ligne${N}?`,
      sortie: '0000000   s   p  \\t   0   ,   0   ,   2   0  \\t   2   0  \\t   2   5   5\n0000020   ,   0   ,   0  \\n\n0000025\n1\n4',
      surligner: ['\\t', '1\n4'],
      explication: `\`od -c\` montre trois \`\\t\` et aucune espace. \`tr -s ' '\` ne remplace que les espaces${N}: pour lui, la ligne entière est **un** seul champ. \`awk\`, lui, sépare par défaut sur les espaces **et** les tabulations${N}: quatre champs. Deux outils, deux réponses, et le sujet ne tranche pas. Ta lecture, à laquelle ressemble-t-elle${N}? Un découpage sur le seul caractère \`' '\` (comme le \`ft_split\` de ta libft) se comporte comme \`tr\`. Accepter les tabulations, ou les refuser avec un message clair${N}: les deux se défendent, ne pas savoir ce que fait ton programme, non.`,
      verif: { commande: TABULATION, attendu: '(?<![\\s\\S])0000000\\s+s\\s+p\\s+\\\\t\\s+0\\s+,\\s+0\\s+,\\s+2\\s+0\\s+\\\\t\\s+2\\s+0\\s+\\\\t\\s+2\\s+5\\s+5\\n0000020\\s+,\\s+0\\s+,\\s+0\\s+\\\\n\\n0000025\\n1\\n4\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La tabulation n'est qu'un cas. Le sujet ne dit rien non plus de ces lignes${N}: \`  sp 0,0,20 20 255,0,0\` (des espaces en tête), la même avec des espaces en fin de ligne, \`SP\` ou \`Sp\` au lieu de \`sp\`, \`# une sphère\` (un commentaire), une ligne terminée par \`\\r\`, un fichier vide, un fichier fait de lignes vides. Pour chacune${N}: acceptée ou refusée, et pourquoi${N}?`,
    },

    { type: 'titre', id: 'nombres', texte: 'Les nombres à virgule' },
    {
      type: 'texte',
      texte: `\`atof\` et \`strtod\` sont interdits (la [Vue d'ensemble](/comprendre/minirt/vue-ensemble) explique pourquoi)${N}: lire \`-50.0\` ou \`0.577\` est à écrire toi-même. fract-ol a posé la même question pour les paramètres de Julia${N}: [Arguments et message d'aide](/comprendre/fract-ol/arguments-et-aide) montre ce que \`strtod\` fait de \`.5\`, \`5.\`, \`1e3\`, \`nan\`, \`1,5\` ou d'une chaîne vide, et ce qu'il faut décider. Tout cela vaut ici, sans changement${N}; lis-la avant d'aller plus loin. Une scène ajoute deux choses${N}: les **triplets**, et les **couleurs**, qui sont des nombres d'un autre genre.`,
    },
    {
      type: 'prediction',
      id: 'strtod-triplet',
      terminal: 'bash',
      commande: STRTOD,
      placeholder: 'Pour chaque chaîne, la valeur lue et le reste',
      sortie: '-50.0,0,20 : -50, reste [,0,20]\n25.5 : 25.5, reste []\n255, 0, 255 : 255, reste [, 0, 255]',
      surligner: ['reste [,0,20]', '25.5, reste []'],
      explication: `\`strtod\` s'arrête à la virgule${N}: devant \`-50.0,0,20\`, il lit **une** composante et laisse le reste. Un triplet, ce sont trois nombres et deux virgules${N}; que faire de \`1,2\` (deux composantes), de \`1,2,3,\` (une virgule de trop), de \`1,,3\`, de \`1, 2, 3\`${N}? Ensuite, \`25.5\` est un nombre complet pour \`strtod\`, sans reste. Le sujet écrit «${N}R, G, B colors in the range [0-255]${N}» sans dire «${N}entiers${N}»${N}: une couleur \`25.5\` est-elle une erreur, ou un 25${N}? Ce programme appelle une fonction interdite pour te donner un point de comparaison, pas un modèle${N}: \`nm -u\` le repérerait dans ton projet.`,
      verif: { commande: STRTOD, attendu: '(?<![\\s\\S])-50\\.0,0,20 : -50, reste \\[,0,20\\]\\n25\\.5 : 25\\.5, reste \\[\\]\\n255, 0, 255 : 255, reste \\[, 0, 255\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'bornes', texte: 'Les bornes écrites, et les autres' },
    {
      type: 'texte',
      texte: `Le sujet écrit quatre plages${N}: les ratios de \`A\` et de \`L\` dans [0.0, 1.0], les couleurs dans [0-255], chaque composante d'un vecteur d'orientation ou de normale dans [-1, 1], le FOV dans [0, 180]. \`A 1.5 255,255,255\`, \`sp 0,0,0 2 256,0,0\` et \`C 0,0,0 0,0,2 70\` sont donc fausses, et ton message doit le dire. Les bornes sont fermées${N}: \`0.0\`, \`1.0\`, \`255\` et \`-1\` sont dedans.`,
    },
    {
      type: 'texte',
      texte: `Le reste n'a pas de borne écrite, et c'est à toi de décider${N}: un diamètre ou une hauteur à \`0\`, ou négatifs (une sphère de diamètre -4 a-t-elle un sens${N}?)${N}; une coordonnée de \`1e9\`${N}; un FOV de \`0\` ou de \`180\`, écrits dans «${N}[0,180]${N}» mais dégénérés (la page [La caméra${N}: du pixel au rayon](/comprendre/minirt/camera-et-rayons) montre pourquoi)${N}; un nombre de \`400\` chiffres. Pour chaque cas, écris ta règle avant de coder.`,
    },

    { type: 'titre', id: 'normalise', texte: `«${N}normalized${N}» ne se vérifie pas composante par composante` },
    {
      type: 'texte',
      texte: `Un vecteur normalisé est un vecteur de longueur 1. Sa longueur, sa **norme**, est la racine de la somme des carrés de ses composantes. La plage «${N}[-1,1] for each x, y, z axis${N}» est une conséquence de la norme 1, pas une définition${N}: un vecteur peut passer la plage sans être normalisé. Quatre vecteurs, calculés à la main${N}: \`1,1,0\`, \`0.577,0.577,0.577\`, la direction de (3, 7, -11) vers l'origine arrondie à quatre décimales, \`-0.2242,-0.5232,0.8222\` (ce qu'un correcteur obtient en la calculant pour l'écrire dans sa scène), et \`0,0,0\`.`,
    },
    {
      type: 'prediction',
      id: 'normes',
      terminal: 'bash',
      commande: NORMES,
      placeholder: 'La norme de chacun des quatre vecteurs, à six décimales',
      sortie: '1.414214\n0.999393\n1.000008\n0.000000',
      surligner: ['1.414214', '0.999393', '1.000008', '0.000000'],
      explication: `Les quatre passent la plage [-1, 1]. Aucun n'a une norme de 1 exactement. \`1,1,0\` est 41${N}% trop long${N}: le sujet le dit «${N}normalized${N}», il ne l'est pas. \`0.577,0.577,0.577\` et le vecteur du correcteur sont à moins d'un millième de 1${N}: avec trois ou quatre décimales, personne ne peut écrire mieux. Et \`0,0,0\` n'a pas de direction du tout${N}: le diviser par sa norme, c'est diviser 0 par 0 ([Vecteurs](/comprendre/minirt/vecteurs-en-c) y revient). Une égalité stricte «${N}norme égale à 1${N}» refuserait les scènes de ton correcteur${N}; ne rien vérifier accepterait \`1,1,0\`.`,
      verif: { commande: NORMES, attendu: '(?<![\\s\\S])1\\.414214\\n0\\.999393\\n1\\.000008\\n0\\.000000\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet ne donne aucune tolérance. Deux choix se défendent${N}: refuser un vecteur dont la norme s'écarte de 1 de plus qu'une tolérance que tu annonces (laquelle${N}? 0,999393 doit-il passer${N}? 1,414${N}?), ou accepter tout vecteur non nul et le ramener à la longueur 1 toi-même. Le premier respecte la lettre de «${N}normalized${N}», le second est plus tolérant envers celui qui écrit la scène. Dans les deux cas, que fais-tu du vecteur nul${N}? Choisis, écris-le dans ton README, et prépare une phrase pour ta soutenance.`,
    },

    { type: 'titre', id: 'presence', texte: 'Doublons, absences, extension' },
    {
      type: 'texte',
      texte: `«${N}can only be declared once${N}» interdit **deux** lignes \`A\`, \`C\` ou \`L\`${N}: c'est une erreur, écrite. Il n'interdit pas **zéro** ligne. Une scène sans \`C\` ne peut rien montrer${N}; une scène sans \`L\` peut s'afficher avec la seule lumière ambiante${N}; une scène sans \`A\`${N}? Et une scène sans aucun objet, avec seulement \`A\`, \`C\` et \`L\`${N}: erreur, ou image unie${N}? Le sujet ne le dit pas. Le tester [OrbitingBucket](https://github.com/OrbitingBucket/minirt_tester) refuse l'absence de \`A\`, \`C\` ou \`L\`${N}: c'est la convention de son auteur, pas une phrase du sujet.`,
    },
    {
      type: 'texte',
      texte: `L'extension${N}: «${N}a scene description file with the .rt extension${N}», et la fiche fait vérifier une erreur «${N}if the filename doesn't end with the .rt extension${N}». \`scene.rt.txt\` est donc refusé. Restent \`.rt\` seul, \`scene.RT\`, \`rt\`, un répertoire nommé \`scenes.rt\`, un fichier absent ou illisible${N}: so_long a posé les mêmes questions pour \`.ber\` dans [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber), avec \`strerror\` et \`perror\` pour le message.`,
    },

    { type: 'titre', id: 'erreur', texte: `«${N}Error\\n${N}», puis ce qu'il faut libérer` },
    {
      type: 'texte',
      texte: `La seule règle écrite${N}: «${N}If any misconfiguration of any kind is encountered in the file, the program must exit properly and return "Error\\n" followed by an explicit error message of your choice.${N}» «${N}return${N}» ne décrit pas une valeur de retour${N}: il faut **afficher** \`Error\` suivi d'un retour à la ligne, puis un message. Sur quel flux${N}? Avec quel code de sortie${N}? Le sujet ne le dit pas, so_long non plus. Le tester lit la première ligne de **stderr**${N}: là encore, une convention. Et «${N}explicit${N}»${N}: \`Error\\nparse error\` l'est-il autant que \`Error\\nline 12: sp: diameter must be positive\`${N}?`,
    },
    {
      type: 'texte',
      texte: `«${N}exit properly${N}», c'est aussi sans fuite${N}: «${N}Memory leaks will not be tolerated.${N}» Imagine une scène de 40 lignes dont la dernière est fausse. Au moment où tu la découvres, qu'est-ce qui existe déjà${N}? Les éléments des 39 lignes précédentes, sous la forme que tu as choisie. La ligne en cours, rendue par ta get_next_line. Ce que ta get_next_line garde pour l'appel suivant, puisque tu ne la laisses pas aller jusqu'à la fin du fichier. Le descripteur ouvert par \`open\`. Peut-être déjà une connexion MiniLibX, si tu l'ouvres avant de lire. Pour chacun${N}: qui le libère, et comment le sait-il${N}? Une erreur à la ligne 1 et une erreur à la ligne 40 doivent sortir aussi proprement l'une que l'autre, sous valgrind.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le bonus n'est évalué que si la partie obligatoire «${N}cannot fail, even in cases of nasty mistakes like wrong uses${N}». Une scène piégée qui fait planter ton programme, ou une fuite sur un seul chemin d'erreur, et tes bonus ne comptent pas.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'flux', texte: 'Le flux de ton message' },
    {
      type: 'texte',
      texte: `Ce \`sh -c\` joue le rôle d'un programme qui écrit son erreur sur stderr et quitte avec le code 1. Il est lancé deux fois${N}: une fois en jetant stderr, une fois en jetant stdout après avoir renvoyé stderr à l'écran, comme un correcteur ou un tester pourraient le faire.`,
    },
    {
      type: 'prediction',
      id: 'flux-erreur',
      terminal: 'bash',
      commande: FLUX,
      placeholder: 'Ce qui s\'affiche dans chacun des deux cas',
      sortie: 'code 1\nError\nA declared twice\ncode 1',
      surligner: ['code 1\nError'],
      explication: `Avec \`2>/dev/null\`, le message disparaît${N}: seul le code de sortie reste visible. Avec \`2>&1 >/dev/null\`, stderr est d'abord envoyé là où va la sortie normale, l'écran, puis stdout est jeté${N}: le message s'affiche, puisqu'il passait par stderr. Un programme qui écrirait sur stdout ferait l'inverse. Aucun des deux n'est imposé${N}; ce qui compte, c'est que tu saches où va ton message, et que tu le dises si on te le demande. Lance ton miniRT de ces deux façons sur une scène fausse, et regarde aussi \`echo $?\`.`,
      verif: { commande: FLUX, attendu: '(?<![\\s\\S])code 1\\nError\\nA declared twice\\ncode 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tableau', texte: 'Ton tableau de règles' },
    {
      type: 'texte',
      texte: `Avant d'écrire ta lecture, dresse un tableau. Une ligne par identifiant et par champ${N}: ce que le sujet écrit (la plage, s'il y en a une), ce que tu acceptes en plus ou en moins, et le message que ton programme affiche sinon. Ajoute une ligne pour chaque question de cette page. Les familles ci-dessous classent des cas à décider, dans le désordre${N}: ce n'est pas un ordre de traitement, et ton programme n'a pas à les suivre${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le texte', texte: `Tabulations, espaces en tête ou en fin de ligne, \`\\r\`, commentaires, lignes vides, \`SP\` en majuscules, fichier vide, champ manquant, champ en trop, \`255, 0, 255\` avec des espaces.` },
        { titre: 'Les nombres', texte: `\`-50\` sans point, \`.5\`, \`5.\`, \`+3\`, \`1e3\`, \`nan\`, \`1,,3\`, une couleur \`25.5\`, une valeur de 400 chiffres (reprends le tableau commencé avec fract-ol).` },
        { titre: 'Les bornes', texte: `Les quatre plages écrites, leurs bornes comprises${N}; diamètre et hauteur nuls ou négatifs${N}; FOV 0 et 180${N}; un vecteur \`1,1,0\`, \`0.577,0.577,0.577\`, \`0,0,0\`, et ta tolérance.` },
        { titre: 'La scène entière', texte: `Deux \`A\`, aucun \`C\`, aucun \`L\`, aucun objet, \`scene.rt.txt\`, \`.rt\`, un répertoire, un fichier absent, un fichier en \`chmod 000\`.` },
        { titre: 'La sortie', texte: `Le flux, le code de sortie, la forme du message${N}; et, pour une erreur à la première ligne puis à la dernière, ce qui est alloué et qui le libère.` },
      ],
    },
    {
      type: 'texte',
      texte: `Écris chaque scène fausse avec \`printf\` dans un dossier \`scenes/invalides\`, vérifie les octets avec \`od -c\` ou \`cat -A\`, puis, quand ta lecture existe, passe-les toutes sous \`valgrind --leak-check=full\`. Compare avec les scènes du tester [OrbitingBucket](https://github.com/OrbitingBucket/minirt_tester)${N}: marque celles où tu es d'accord avec lui, et, pour les autres, la phrase du sujet ou le choix qui te justifie.`,
    },
  ],
  verifie: [
    {
      question: `\`C 0,0,0 1,1,0 70\`${N}: chaque composante de l'orientation est dans [-1, 1]. Le vecteur est-il normalisé${N}?`,
      options: [
        `Oui${N}: la plage [-1, 1] est respectée sur les trois axes`,
        `Non${N}: sa norme vaut environ 1,414`,
        `Oui, à une tolérance près`,
      ],
      bonne: 1,
      explication: `La norme est √(1 + 1 + 0) = 1,414214. La plage par composante ne suffit pas à vérifier «${N}normalized${N}»${N}; \`0,0,0\` la passe aussi, avec une norme nulle.`,
      revoir: 'normalise',
    },
    {
      question: `Une scène contient deux lignes \`A\`. Que dit le sujet${N}?`,
      options: [
        `Rien${N}: c'est à toi de décider`,
        `C'est une erreur${N}: «${N}Elements defined by a capital letter can only be declared once in the scene.${N}»`,
        `La seconde remplace la première`,
      ],
      bonne: 1,
      explication: `Les doublons de \`A\`, \`C\` et \`L\` sont interdits par une phrase écrite. Ce qui n'est pas écrit, c'est leur absence${N}: une scène sans \`L\` est un cas à décider.`,
      revoir: 'presence',
    },
    {
      question: `Le sujet impose-t-il d'écrire «${N}Error\\n${N}» sur stderr${N}?`,
      options: [
        `Oui, comme tout message d'erreur`,
        `Non${N}: ni le flux ni le code de sortie ne sont écrits${N}; stderr est la convention du tester`,
        `Non, il impose stdout, puisqu'il écrit «${N}return${N}»`,
      ],
      bonne: 1,
      explication: `«${N}return "Error\\n" followed by an explicit error message of your choice${N}» ne nomme aucun flux. Le tester lit la première ligne de stderr${N}: c'est sa règle, et un choix courant, à annoncer.`,
      revoir: 'erreur',
    },
    {
      question: `La couleur de \`L\` sert-elle dans la partie obligatoire${N}?`,
      options: [
        `Oui, elle teinte la lumière diffuse`,
        `Non, et une ligne \`L\` sans couleur est donc valide`,
        `Non, mais elle fait partie du format${N}: «${N}(unused in mandatory part)${N}»`,
      ],
      bonne: 2,
      explication: `Le sujet la marque «${N}unused in mandatory part${N}» et la garde dans l'ordre strict des champs. Les spots colorés sont un bonus${N}; l'absence du champ, elle, se décide comme un champ manquant.`,
      revoir: 'elements',
    },
    {
      question: `Une ligne \`sp\` dont les champs sont séparés par des tabulations${N}: que dit le sujet${N}?`,
      options: [
        `Rien${N}: il n'écrit que «${N}one or more spaces${N}», accepter ou refuser est un choix à défendre`,
        `Elle est valide, une tabulation est un espace`,
        `Elle est fausse, le sujet interdit les tabulations`,
      ],
      bonne: 0,
      explication: `Le sujet ne parle que d'espaces. \`tr -s ' '\` voit un seul champ, \`awk\` en voit quatre${N}: ta lecture fait l'un ou l'autre, et tu dois savoir lequel.`,
      revoir: 'octets',
    },
  ],
  defi: `Ton correcteur te demande d'accepter les lignes qui commencent par \`#\` comme des commentaires, ou d'ajouter le numéro de la ligne fautive à chaque message d'erreur. Fais l'une des deux dans ton miniRT, sans IA, et chronomètre-toi${N}: combien de fonctions as-tu touchées, et tes scènes invalides sortent-elles toujours sans fuite sous valgrind${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'vecteurs-en-c', titre: 'Vecteurs' },
}
