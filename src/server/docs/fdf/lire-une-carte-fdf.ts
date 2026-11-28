// Page « Lire une carte .fdf » : matiere dans docs/ressources/fdf-carte.md, concept 2, §2.3, §5.A.11, §5.B.1, §5.B.2 et annexe A (nombre.c, releve des cartes).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35, coreutils 8.32) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les faits sur les cartes de l'intra (42, 20-60, pylone, plat, t1...) viennent du releve de la carte (§2.3) : le banc n'a pas ces fichiers, aucune `verif` n'en depend.
// atoi("\n") = 0 et atoi("2\n") = 2 ont ete relus au banc (programme d'une ligne, hors page).
// Regle anti-corrigé (carte §5) : aucun programme ne lit ni ne decoupe une carte. Les cartes jouet sont ecrites par printf et lues par od -c, cat -A, tr, wc,
// grep et awk '{print NF}' ; atoi et strtol de la libc sont appeles sur des mots isoles passes en argument, comme reference de comportement.
// La lecture en lignes renvoie a get_next_line, le decoupage et la conversion a libft ; ou commence la couleur reste une question.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const COLONNES = `cd "$(mktemp -d)"
printf ' 0  0 10 10\\n 0 10 10  0\\n' > colonnes.fdf
tr ' ' '|' < colonnes.fdf
head -c 12 colonnes.fdf | od -c
awk '{print NF " nombres"}' colonnes.fdf`

const FIN_DE_LIGNE = `cd "$(mktemp -d)"
printf '0 1 2 \\n3 4 5 \\n' > fin.fdf
cat -A fin.fdf
grep -c ' $' fin.fdf
tr ' ' '|' < fin.fdf | cat -A`

const SANS_NL = `cd "$(mktemp -d)"
printf '0 0 0\\n0 0 0\\n0 0 0' > plat.fdf
wc -l plat.fdf
awk 'END {print NR " lignes"}' plat.fdf
tail -c 1 plat.fdf | od -c`

const COULEURS = `cd "$(mktemp -d)"
printf '0 0,0xff 10,0xFF0000\\n0,0xff00 0 0\\n' > couleurs.fdf
awk '{print NF " nombres"}' couleurs.fdf
grep -o ',0[xX][0-9A-Fa-f]*' couleurs.fdf`

const ATOI = `cd "$(mktemp -d)" && cat > n.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	char	*fin;
	long	v10;
	long	v16;
	int		i;

	i = 1;
	while (i < argc)
	{
		v10 = strtol(argv[i], &fin, 10);
		printf("[%s] atoi=%d strtol10=%ld reste=[%s]", argv[i], atoi(argv[i]), v10, fin);
		v16 = strtol(argv[i], &fin, 16);
		printf(" strtol16=%ld reste=[%s]\\n", v16, fin);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror n.c -o n && ./n "10,0xff" "-3" "0xFF" " +7"`

const MYSTERE = `cd "$(mktemp -d)"
printf ' 0 0,0xff 0 \\n 0 5 0 \\n 0 0 0' > mystere.fdf
wc -l mystere.fdf
awk '{print NF}' mystere.fdf | tr '\\n' ' '; echo
grep -c ' $' mystere.fdf
tail -c 1 mystere.fdf | od -c`

export const lireUneCarteFdf: DocsPage = {
  projet: 'fdf',
  slug: 'lire-une-carte-fdf',
  titre: 'Lire une carte .fdf',
  intro: `Après cette page, tu sauras ce que contiennent vraiment les cartes de l'intra (dans leurs copies publiques), octet par octet${N}: des suites d'espaces, des espaces en tête et en fin de ligne, une dernière ligne sans \`\\n\`, des couleurs collées au nombre. Tu sauras ce que rend \`atoi\` devant une virgule ou un \`0x\`, et pourquoi un découpage sur l'espace peut trouver un nombre de trop. La lecture et le découpage eux-mêmes restent ceux de ta get_next_line et de ta libft.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 atoi', 'man 3 strtol'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet propose' },
    {
      type: 'texte',
      texte: `Le sujet ne décrit le fichier qu'en une phrase${N}: «${N}Each number represents a point in space${N}», et montre \`42.fdf\`. Il prévient${N}: «${N}Keep in mind that the goal of this project is not to parse maps!${N}», et il propose ses outils${N}: «${N}Using get_next_line(), ft_split() and other functions will allow you to read data from the file in a quick and simple way.${N}» Tu as déjà écrit les trois briques${N}: [File descriptors et read](/comprendre/get_next_line/fd-et-read) et [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier) pour les lignes, [char ** et ft_split](/comprendre/libft/tableaux-de-chaines) pour les mots, [Nombres et texte${N}: atoi, itoa, putnbr_fd](/comprendre/libft/nombres-et-texte) pour les nombres.`,
    },
    {
      type: 'texte',
      texte: `Cette page ne refait ni la lecture, ni le découpage, ni la conversion. Elle regarde **ce que tes fonctions vont recevoir**${N}: les cartes de l'intra ne sont pas aussi propres que \`42.fdf\` en a l'air. Chaque fichier ci-dessous est une petite carte jouet écrite par la commande \`printf\` du shell, qui reproduit un défaut d'une vraie carte. Pour les regarder${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'od -c et cat -A', texte: `\`od -c\` montre chaque octet dans une colonne, les invisibles écrits \`\\n\`, \`\\r\`${N}; la colonne de gauche numérote les octets en octal. \`cat -A\` affiche le fichier avec un \`$\` à chaque \`\\n\`. La page so_long [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber) les présente en détail${N}; sur macOS, \`cat -e\` remplace \`cat -A\`.` },
        { titre: 'tr \' \' \'|\'', texte: `Remplace chaque espace par une barre. Une espace ne se voit pas, une barre si${N}: deux espaces de suite deviennent \`||\`.` },
        { titre: 'wc -l et awk \'{print NF}\'', texte: `\`wc -l\` compte les \`\\n\`. \`awk '{print NF}'\` affiche, pour chaque ligne, son nombre de champs${N}: par défaut, awk coupe sur les **suites** d'espaces et de tabulations, ignore celles du début et de la fin, et ne voit pas le \`\\n\`, qui sépare les lignes. C'est le compte «${N}idéal${N}», celui d'un humain qui regarde la ligne${N}; on s'en sert d'étalon.` },
      ],
    },

    { type: 'titre', id: 'espaces', texte: 'Des espaces partout' },
    {
      type: 'texte',
      texte: `Dans \`42.fdf\`, les nombres sont alignés en colonnes${N}: \`0  0 10 10  0\`, deux espaces devant un nombre d'un chiffre. Dans \`julia\`, \`elem-fract\`, \`t1\` et \`t2\`, chaque ligne commence par une espace. Cette carte jouet a les deux défauts.`,
    },
    {
      type: 'prediction',
      id: 'colonnes',
      terminal: 'bash',
      commande: COLONNES,
      placeholder: 'Où tombent les barres, et combien de nombres awk compte par ligne',
      sortie: '|0||0|10|10\n|0|10|10||0\n0000000       0           0       1   0       1   0  \\n\n0000014\n4 nombres\n4 nombres',
      surligner: ['|0||0|', '4 nombres'],
      explication: `Chaque ligne commence par une barre, et deux barres se suivent là où les colonnes sont alignées. Dans \`od -c\`, les espaces sont les colonnes vides${N}: la première ligne fait 12 octets (\`0000014\` en octal), pour quatre nombres. awk en compte 4 par ligne. Un découpage qui créerait un mot vide pour l'espace de tête, ou entre deux espaces, en trouverait 5 ou 6${N}: c'est pour ça que \`ft_split\` ne rend **jamais** de mot vide, ni en tête, ni entre deux délimiteurs consécutifs. Les testers de libft l'attendent${N}; la tienne le fait-elle${N}?`,
      verif: { commande: COLONNES, attendu: '(?<![\\s\\S])\\|0\\|\\|0\\|10\\|10\\n\\|0\\|10\\|10\\|\\|0\\n0000000\\s+0\\s+0\\s+1\\s+0\\s+1\\s+0\\s+\\\\n\\n0000014\\n4 nombres\\n4 nombres\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fin-de-ligne', texte: 'Une espace avant le \\n' },
    {
      type: 'texte',
      texte: `Plus discret${N}: une espace juste avant le \`\\n\`. \`10-2\` et \`10-70\` l'ont sur leurs 10 lignes, \`20-60\` sur 19 lignes de 20, \`mars\` et \`pylone\` sur une seule. Dans un éditeur, rien ne se voit. \`grep -c ' $'\` compte les lignes qui finissent par une espace.`,
    },
    {
      type: 'prediction',
      id: 'espace-finale',
      terminal: 'bash',
      commande: FIN_DE_LIGNE,
      placeholder: 'Ce que montre cat -A, ce que compte grep, et ce qui suit la dernière barre',
      sortie: '0 1 2 $\n3 4 5 $\n2\n0|1|2|$\n3|4|5|$',
      surligner: ['0|1|2|$'],
      explication: `Une espace entre le \`2\` et le \`$\`, sur les deux lignes${N}: \`grep\` en compte 2. Et la vue en barres montre ce qu'il y a **après le dernier séparateur**${N}: le \`\\n\`, seul. Une ligne lue par get_next_line garde son \`\\n\`. Découpée sur \`' '\` seul, \`"0 1 2 \\n"\` donne donc quatre mots${N}: \`"0"\`, \`"1"\`, \`"2"\` et \`"\\n"\`. Sans l'espace finale, \`"0 1 2\\n"\` en donne trois, le dernier étant \`"2\\n"\`. awk, lui, dit 3 dans les deux cas.`,
      verif: { commande: FIN_DE_LIGNE, attendu: '(?<![\\s\\S])0 1 2 \\$\\n3 4 5 \\$\\n2\\n0\\|1\\|2\\|\\$\\n3\\|4\\|5\\|\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Que vaut ce quatrième mot${N}? \`atoi("\\n")\` rend 0 (relu au banc)${N}: le \`\\n\` est sauté comme une espace, puis il n'y a aucun chiffre. Un point fantôme, d'altitude 0, au bout de la ligne. Et \`atoi("2\\n")\` rend 2${N}: le \`\\n\` collé au dernier nombre, lui, ne gêne pas la conversion. Sur les vraies cartes, l'effet se voit${N}: découpée ainsi, la ligne 1 de \`20-60.fdf\` donne 20 mots et la ligne 2 en donne 21. Une carte **régulière** paraît irrégulière.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `L'inverse existe aussi. \`pylone.fdf\` a 46 lignes de 48 nombres, et sa ligne 20 n'en a que **47**, mais elle finit par une espace${N}: découpée sur \`' '\`, elle donne 48 mots, dont le dernier est \`"\\n"\`. Une carte irrégulière paraît régulière, par hasard. Le nombre de mots d'une ligne n'est le nombre de points que si tu sais ce que ton découpage fait de ce \`\\n\`${N}: à toi de le décider et de le vérifier.`,
    },

    { type: 'titre', id: 'dernier-nl', texte: 'Une dernière ligne sans \\n' },
    {
      type: 'texte',
      texte: `\`plat.fdf\` et \`pyramide.fdf\`, deux cartes de l'intra, ne finissent pas par un \`\\n\`. Le cas est celui de so_long${N}; ici, il change la hauteur de ta grille si tu la calcules mal.`,
    },
    {
      type: 'prediction',
      id: 'sans-nl',
      terminal: 'bash',
      commande: SANS_NL,
      placeholder: 'Ce que disent wc -l et awk, et le dernier octet',
      sortie: '2 plat.fdf\n3 lignes\n0000000   0\n0000001',
      surligner: ['2 plat.fdf', '3 lignes'],
      explication: `\`wc -l\` dit 2, awk compte 3 lignes${N}: \`wc -l\` compte les \`\\n\`, et la dernière ligne n'en a pas. Le dernier octet est le \`0\` du dernier point. Sur la vraie \`plat.fdf\`, \`wc -l\` dit 13 pour 14 lignes de 10 points${N}; sur \`pyramide.fdf\`, 33 pour 34. Ta get_next_line rend la dernière ligne sans \`\\n\`, puis \`NULL\`${N}: c'est [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier). Une hauteur comptée en \`\\n\` perd une ligne.`,
      verif: { commande: SANS_NL, attendu: '(?<![\\s\\S])2 plat\\.fdf\\n3 lignes\\n0000000\\s+0\\n0000001\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'couleurs', texte: 'Une couleur collée au nombre' },
    {
      type: 'texte',
      texte: `Le sujet 5.0 ne parle pas de couleur. Les cartes de l'intra, si${N}: \`elem-col.fdf\` a des points écrits \`20,0xFF0000\`, d'autres simplement \`0\`${N}; \`basictest1.fdf\` n'a qu'un point coloré. Ce format \`z,0xHEX\` est une **convention des cartes de l'intra**, comme le dit la [Vue d'ensemble](/comprendre/fdf/vue-ensemble)${N}: une virgule, \`0x\`, des chiffres hexadécimaux, sans espace.`,
    },
    {
      type: 'prediction',
      id: 'couleurs-collees',
      terminal: 'bash',
      commande: COULEURS,
      placeholder: 'Combien de nombres awk compte par ligne, et les couleurs trouvées par grep',
      sortie: '3 nombres\n3 nombres\n,0xff\n,0xFF0000\n,0xff00',
      surligner: ['3 nombres', ',0xff'],
      explication: `awk compte 3 champs par ligne${N}: la couleur est **dans** le mot, \`0,0xff\` est un seul point. Un découpage sur l'espace te rend donc \`"10,0xFF0000"\`, pas deux mots. Et les couleurs n'ont pas toutes six chiffres${N}: \`0xff\`, \`0xff00\`, \`0xFF0000\`. Sur la vraie \`t1.fdf\`, \`grep\` en trouve 16${N}969 de 2 chiffres, 8${N}928 de 4 et 14${N}103 de 6, toutes en minuscules${N}; \`julia\` et \`elem-fract\` mêlent majuscules et minuscules. Aucune carte n'écrit \`0X\`. Un point sans couleur n'a rien après son nombre${N}: sa couleur, c'est toi qui la choisis.`,
      verif: { commande: COULEURS, attendu: '(?<![\\s\\S])3 nombres\\n3 nombres\\n,0xff\\n,0xFF0000\\n,0xff00\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'atoi', texte: 'atoi devant une virgule' },
    {
      type: 'texte',
      texte: `Que rend \`atoi\` sur \`"10,0xff"\`${N}? Ce programme appelle \`atoi\` et \`strtol\` de la libc sur des mots passés en argument, un par un${N}; il ne lit aucune carte. \`strtol\` n'est **pas** autorisé dans fdf, ni \`printf\`${N}: ils servent ici de référence. \`strtol\` rend le nombre **et** l'endroit où il s'est arrêté, qu'on affiche entre crochets après \`reste=\`${N}; on l'essaie en base 10 puis en base 16.`,
    },
    {
      type: 'prediction',
      id: 'atoi-strtol',
      terminal: 'bash',
      commande: ATOI,
      placeholder: 'Pour chaque mot, ce que rend atoi, et où strtol s\'arrête',
      sortie: '[10,0xff] atoi=10 strtol10=10 reste=[,0xff] strtol16=16 reste=[,0xff]\n[-3] atoi=-3 strtol10=-3 reste=[] strtol16=-3 reste=[]\n[0xFF] atoi=0 strtol10=0 reste=[xFF] strtol16=255 reste=[]\n[ +7] atoi=7 strtol10=7 reste=[] strtol16=7 reste=[]',
      surligner: ['atoi=10', 'reste=[,0xff]', 'atoi=0', 'strtol16=255'],
      explication: `\`atoi("10,0xff")\` rend **10**${N}: il s'arrête au premier caractère qui n'est pas un chiffre, la virgule, sans rien signaler. Pour l'altitude, c'est le bon nombre${N}; la couleur, \`atoi\` l'ignore. \`strtol\` montre où il s'est arrêté${N}: \`reste=[,0xff]\`. En base 16, \`10\` se lit seize, d'où le 16. \`atoi("0xFF")\` rend **0**${N}: le \`0\` est un chiffre, le \`x\` non. \`strtol\` en base 16 accepte le préfixe \`0x\` et rend 255, c'est-à-dire \`0x0000FF\`, pas \`0xFF0000\`${N}; ce que vaut ce nombre en couleur, c'est [Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades). \`-3\` et \`" +7"\` passent${N}: espaces de tête et signe sont acceptés. Ton \`ft_atoi\` imite \`atoi\`, il s'arrêtera donc à la virgule lui aussi. Mais il ne te dit pas où${N}: comment savoir, avec tes propres fonctions, où commence la couleur d'un mot et si elle existe${N}? À toi de trouver.`,
      verif: { commande: ATOI, attendu: '(?<![\\s\\S])\\[10,0xff\\] atoi=10 strtol10=10 reste=\\[,0xff\\] strtol16=16 reste=\\[,0xff\\]\\n\\[-3\\] atoi=-3 strtol10=-3 reste=\\[\\] strtol16=-3 reste=\\[\\]\\n\\[0xFF\\] atoi=0 strtol10=0 reste=\\[xFF\\] strtol16=255 reste=\\[\\]\\n\\[ \\+7\\] atoi=7 strtol10=7 reste=\\[\\] strtol16=7 reste=\\[\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une dernière question, pour le dernier mot d'une ligne${N}: s'il porte une couleur, il porte aussi le \`\\n\`, \`"5,0xff\\n"\`. \`strtol\` s'y arrête sans broncher, \`reste\` vaut alors \`"\\n"\`. Ton code, lui, que fait-il d'un caractère qu'il n'attend pas après les chiffres hexadécimaux${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `«${N}we assume the map contained in the file is properly formatted${N}»${N}: tu n'as pas à refuser chaque défaut. Mais les défauts de cette page sont **dans les cartes de l'intra**, que le correcteur lancera sans doute. Ton programme doit les lire sans planter, et sans inventer ni perdre de point. La ligne de 47 nombres de \`pylone.fdf\` pose une autre question, ce que doit devenir ta grille${N}: [Une grille de hauteurs](/comprendre/fdf/grille-de-hauteurs) la traite.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'mystere', texte: 'Quatre défauts dans le même fichier' },
    {
      type: 'texte',
      texte: `Cette carte jouet mélange des espaces en tête, une couleur, des espaces en fin de ligne et une dernière ligne sans \`\\n\`. Prédis les quatre résultats avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'quatre-defauts',
      terminal: 'bash',
      commande: MYSTERE,
      placeholder: 'wc -l, les nombres par ligne, les lignes qui finissent par une espace, le dernier octet',
      sortie: '2 mystere.fdf\n3 3 3 \n2\n0000000   0\n0000001',
      surligner: ['2 mystere.fdf', '3 3 3'],
      explication: `Trois lignes de trois points, mais \`wc -l\` dit 2${N}: la dernière n'a pas de \`\\n\`, son dernier octet est un \`0\`. Les deux premières finissent par une espace. Découpées sur \`' '\` avec leur \`\\n\`, elles donneraient chacune **quatre** mots, la troisième trois${N}: un découpage naïf verrait une carte irrégulière là où awk voit 3, 3, 3. Et \`0,0xff\` reste un seul mot.`,
      verif: { commande: MYSTERE, attendu: '(?<![\\s\\S])2 mystere\\.fdf\\n3 3 3 \\n2\\n0000000\\s+0\\n0000001\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vraies-cartes', texte: 'Les cartes de l\'intra' },
    {
      type: 'texte',
      texte: `Récupère les cartes dans la [copie publique du dossier de cartes](https://github.com/luna7111/Topographic-Visualizer-v0/tree/main/maps/intra) (n'ouvre que ce dossier${N}: le reste du dépôt est un corrigé). Ce sont très probablement celles du \`maps.zip\` de l'intra, que tu peux aussi prendre directement. Puis, pour chaque carte, les mêmes questions${N}: combien de nombres par ligne, combien de lignes finissent par une espace, quel est le dernier octet${N}?`,
    },
    {
      type: 'commande',
      terminal: 'bash',
      commande: `for f in *.fdf; do echo "$f : $(awk '{print NF}' $f | sort -n | uniq -c | tr -s ' \\n' ' ')| espace finale : $(grep -c ' $' $f) | wc -l $(wc -l < $f)"; done`,
    },
    {
      type: 'texte',
      texte: `Compare avec le relevé de cette page${N}: \`pylone.fdf\` doit montrer 46 lignes de 48 et une de 47, \`20-60.fdf\` 19 espaces finales sur 20 lignes, \`plat.fdf\` un \`wc -l\` de 13 pour 14 lignes. \`uniq -c\` affiche, pour chaque nombre de champs, combien de lignes l'ont${N}: une seule valeur, c'est une carte régulière. Pour les couleurs${N}: \`grep -o ',0[xX][0-9A-Fa-f]*' t1.fdf | head\`.`,
    },

    { type: 'titre', id: 'ta-libft', texte: 'Ta libft et ta get_next_line sur ces lignes' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Ton ft_split', texte: `Avec un \`main\` de test à toi, appelle ton \`ft_split\` avec \`' '\` sur \`" 0  0 10"\`, \`"0 1 2\\n"\` et \`"0 1 2 \\n"\`, et affiche chaque mot entre crochets, les \`\\n\` écrits \`\\n\`. Prédis d'abord${N}: 3, 3 et 4 mots${N}? Un mot vide en tête ou au milieu est un défaut de ta libft, à corriger avec [char ** et ft_split](/comprendre/libft/tableaux-de-chaines).` },
        { titre: 'Ton ft_atoi', texte: `Sur \`"10,0xff"\`, \`"0xFF"\`, \`"-3"\`, \`" +7"\`, \`"2\\n"\` et \`"\\n"\`, compare ton \`ft_atoi\` aux valeurs d'\`atoi\` de cette page${N}: 10, 0, -3, 7, 2 et 0.` },
        { titre: 'Ta get_next_line', texte: `Sur \`mystere.fdf\` et sur \`plat.fdf\`, compte les lignes que rend ta get_next_line avant \`NULL\`, et regarde si la dernière finit par \`\\n\`. Le compte doit être celui d'awk, pas celui de \`wc -l\`.` },
        { titre: 'Tes choix, par écrit', texte: `Écris en une phrase ce que ton programme fait du \`\\n\` en fin de ligne, d'une espace avant lui, et d'un point sans couleur. Tu le relis en soutenance.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Que rend \`atoi("10,0xFF0000")\`${N}?`,
      options: [
        `0${N}: la chaîne n'est pas un nombre`,
        `10${N}: \`atoi\` s'arrête à la virgule`,
        `16711680${N}: \`atoi\` lit la couleur`,
      ],
      bonne: 1,
      explication: `\`atoi\` lit les chiffres jusqu'au premier caractère qui n'en est pas un, la virgule, et rend 10 sans rien signaler. La couleur est ignorée${N}; \`strtol\` montrerait \`reste=[,0xFF0000]\`.`,
      revoir: 'atoi',
    },
    {
      question: `La ligne \`"0 1 2 \\n"\`, telle que la rend get_next_line, découpée sur l'espace seul. Combien de mots${N}?`,
      options: [
        `3${N}: \`"0"\`, \`"1"\`, \`"2"\``,
        `3${N}: \`"0"\`, \`"1"\`, \`"2\\n"\``,
        `4${N}: le dernier est \`"\\n"\``,
      ],
      bonne: 2,
      explication: `Après la dernière espace, il reste le \`\\n\`, seul${N}: un quatrième mot, et \`atoi("\\n")\` rend 0, un point fantôme. Sans l'espace finale, le \`\\n\` reste collé au \`2\` et on a trois mots. C'est ce qui fait paraître irrégulière \`20-60.fdf\`.`,
      revoir: 'fin-de-ligne',
    },
    {
      question: `Sur \`plat.fdf\`, \`wc -l\` dit 13. Combien de lignes de points${N}?`,
      options: [
        `13${N}: \`wc -l\` compte les lignes`,
        `14${N}: la dernière ligne n'a pas de \`\\n\``,
        `12${N}: \`wc -l\` compte aussi la fin du fichier`,
      ],
      bonne: 1,
      explication: `\`wc -l\` compte les \`\\n\`. Le dernier octet de \`plat.fdf\` est un \`0\`${N}: la quatorzième ligne existe, sans \`\\n\`, et ta get_next_line la rend.`,
      revoir: 'dernier-nl',
    },
    {
      question: `Que rend \`atoi("0xff")\`${N}?`,
      options: [
        `0${N}: le \`x\` n'est pas un chiffre`,
        `255${N}: \`atoi\` reconnaît le préfixe \`0x\``,
        `-1${N}: \`atoi\` signale l'erreur`,
      ],
      bonne: 0,
      explication: `\`atoi\` ne lit que la base 10. Il lit le \`0\`, s'arrête au \`x\`, et rend 0. Seul \`strtol\` en base 16 rend 255, et il n'est pas autorisé.`,
      revoir: 'atoi',
    },
    {
      question: `Dans les cartes de l'intra, combien de chiffres a une couleur${N}?`,
      options: [
        `Toujours 6, en majuscules`,
        `Le sujet impose 6 chiffres`,
        `2, 4 ou 6, en majuscules ou en minuscules`,
      ],
      bonne: 2,
      explication: `\`t1.fdf\` a des couleurs de 2, 4 et 6 chiffres, toutes en minuscules${N}; \`julia\` et \`elem-fract\` mêlent les deux casses. Le sujet 5.0, lui, ne parle pas de couleur.`,
      revoir: 'couleurs',
    },
  ],
  defi: `Ton correcteur te demande que ton fdf accepte aussi les tabulations comme séparateurs, ou qu'il affiche dans le terminal la largeur et la hauteur de la carte lue. Fais l'un des deux, sans IA, et chronomètre-toi. Ta largeur est-elle la même sur \`20-60.fdf\`, avec ses espaces finales, que celle d'awk, et ta hauteur celle d'awk sur \`plat.fdf\`${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'grille-de-hauteurs', titre: 'Une grille de hauteurs' },
}
