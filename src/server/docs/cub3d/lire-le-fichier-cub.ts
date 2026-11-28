// Page « Lire le fichier .cub » : matiere dans docs/ressources/cub3d-carte.md, concept 2, §1.2, §2.2, §2.3 et §5.B.5 a 5.B.8 (sujet v12.0, fiche capturee le 2023-01-31).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4, coreutils 8.32) ; chaque `verif` est rejouee par `bash --posix -c`.
// `mlx_xpm_file_to_image("x/quatre.xpm ")` -> NULL est [testé] dans la carte (texel.c, Xvfb) et reste en prose : la page montre la meme chose avec `ls`, sans fenetre.
// Regle anti-corrigé (carte §5) : aucun parser .cub. Les fichiers jouets sont observes avec cat -A, grep -n, wc et un awk sur une seule ligne ; atoi.c n'appelle que atoi
// sur des chaines en dur. Ordre des elements, doublons, couleurs hors bornes, chemins invalides et debut de la carte sont poses en questions, sans reponse a recopier.
// La lecture ligne a ligne (dernier \n, \r, ligne vide) renvoie a so_long `lire-le-fichier-ber` et a get_next_line.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const PIEGE_CAT = `cd "$(mktemp -d)"
printf 'C 225,30,0\\nEA ./x/quatre.xpm   \\n\\n\\nF   220 ,100,0\\nNO ./x/quatre.xpm\\nSO\\t./x/quatre.xpm\\nWE ./x/quatre.xpm\\n111111\\n100101\\n101001\\n1100N1\\n111111' > piege.cub
cat -A piege.cub; echo
wc -l < piege.cub`

const PIEGE_GREP = `cd "$(mktemp -d)"
printf 'C 225,30,0\\nEA ./x/quatre.xpm   \\n\\n\\nF   220 ,100,0\\nNO ./x/quatre.xpm\\nSO\\t./x/quatre.xpm\\nWE ./x/quatre.xpm\\n111111\\n100101\\n101001\\n1100N1\\n111111' > piege.cub
grep -n '^[A-Z]' piege.cub
awk 'NR == 5 { printf "%d champs :", NF; for (i = 1; i <= NF; i++) printf " [%s]", $i; print "" }' piege.cub`

const ESPACE_FIN = `cd "$(mktemp -d)"
mkdir x; touch x/quatre.xpm
ls 'x/quatre.xpm'
ls 'x/quatre.xpm   ' 2>&1; echo "code de sortie : $?"`

const ATOI = `cd "$(mktemp -d)"
cat > atoi.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int\tmain(void)
{
\tconst char\t*t[] = {"256", "-1", "  7", "0000123", "12abc", "", "4294967551", NULL};
\tint\t\t\ti;

\ti = 0;
\twhile (t[i])
\t{
\t\tprintf("atoi(\\"%s\\") = %d\\n", t[i], atoi(t[i]));
\t\ti++;
\t}
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror atoi.c -o a && ./a`

const DOUBLE = `cd "$(mktemp -d)"
printf 'NO ./n.xpm\\nSO ./s.xpm\\nWE ./w.xpm\\nEA ./e.xpm\\nF 220,100,0\\nC 225,30,0\\nF 0,0,0\\n\\n111\\n1N1\\n111\\n' > double.cub
grep -n '^F' double.cub
grep -c '^F ' double.cub`

const OU = `cd "$(mktemp -d)"
printf 'NO ./n.xpm\\nSO ./s.xpm\\nWE ./w.xpm\\nEA ./e.xpm\\nF 220,100,0\\n\\n   111\\n   1N1\\nC 225,30,0\\n   111\\n' > ou.cub
grep -n '' ou.cub | cat -A`

const TRI = `cd "$(mktemp -d)"
printf '\\n  NO ./n.xpm\\nSO  ./s.xpm\\nWE ./w.xpm\\nEA ./e.xpm \\nF 0,0,0\\nC 255, 255, 255\\n   \\n1111\\n1N01\\n\\n1111\\n\\n' > tri.cub
grep -n '' tri.cub | cat -A`

export const lireLeFichierCub: DocsPage = {
  projet: 'cub3d',
  slug: 'lire-le-fichier-cub',
  titre: 'Lire le fichier .cub',
  intro: `Après cette page, tu sauras ce que le sujet permet dans un \`.cub\` et ce qu'il ne dit pas${N}: l'ordre des six éléments, les lignes vides, les espaces dans un élément, les couleurs \`F\` et \`C\`, les chemins de textures, les doublons, et la question de l'endroit où commence la carte. Tu auras vu, avec \`cat -A\` et \`grep -n\`, ce qu'un éditeur ne montre pas, et tu sauras quelles questions trancher avant d'écrire ta lecture.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 atoi', 'man 2 open', 'man ./man/man3/mlx_new_image.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit du fichier' },
    {
      type: 'texte',
      texte: `Six règles, toutes dans la même liste du sujet${N}: «${N}Except for the map content, each type of element can be separated by one or more empty lines.${N}», «${N}Except for the map content which always has to be the last, each type of element can be set in any order in the file.${N}», «${N}Except for the map, each type of information from an element can be separated by one or more spaces.${N}», «${N}Except for the map, each element must begin with its type identifier (composed by one or two characters), followed by its specific information in a strict order${N}», puis les six éléments (\`NO\`, \`SO\`, \`WE\`, \`EA\`, \`F\`, \`C\`), et enfin «${N}If any misconfiguration of any kind is encountered in the file, the program must exit properly and return "Error\\n" followed by an explicit error message of your choice.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le fichier se lit ligne à ligne, avec ta get_next_line. Ce que contient un fichier de carte octet par octet (une dernière ligne sans \`\\n\`, une ligne vide en trop, des fins de ligne \`\\r\\n\`, un fichier vide) est expliqué dans [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber), et ce qu'est une ligne pour get_next_line dans [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier). Tout y vaut pour le \`.cub\`. Cette page regarde ce qui est **nouveau**${N}: un fichier en deux parties, des éléments dans le désordre, des espaces permis, des nombres et des chemins.`,
    },
    {
      type: 'texte',
      texte: `Les fichiers ci-dessous sont des **jouets** écrits avec \`printf\`, pour savoir exactement quels octets ils contiennent. Ils sont observés avec \`cat -A\`, \`grep -n\` et \`awk\`${N}: rien ici ne les lit comme une scène. Comment ton programme les lira reste à toi${N}; la page pose les questions qu'il devra trancher.`,
    },

    { type: 'titre', id: 'jouet', texte: 'Un .cub jouet, vu avec cat -A' },
    {
      type: 'texte',
      texte: `\`piege.cub\` a les six éléments et une petite carte de cinq lignes. Il est écrit dans le désordre, avec ce qu'un éditeur ne montre pas. \`cat -A\` affiche un \`$\` à chaque \`\\n\` et \`^I\` à la place d'une tabulation${N}; le \`echo\` ne sert qu'à revenir à la ligne.`,
    },
    {
      type: 'prediction',
      id: 'piege-cat',
      terminal: 'bash',
      commande: PIEGE_CAT,
      placeholder: 'Combien de lignes vides, où sont les espaces invisibles, et ce que dit wc -l',
      sortie: 'C 225,30,0$\nEA ./x/quatre.xpm   $\n$\n$\nF   220 ,100,0$\nNO ./x/quatre.xpm$\nSO^I./x/quatre.xpm$\nWE ./x/quatre.xpm$\n111111$\n100101$\n101001$\n1100N1$\n111111\n12',
      surligner: ['xpm   $', 'F   220 ,100,0$', 'SO^I'],
      explication: `Treize lignes, que \`wc -l\` compte 12 parce que la dernière n'a pas de \`\\n\` ([Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber) l'explique). Le reste est propre au \`.cub\`${N}: \`C\` en **première** ligne, deux lignes vides (3 et 4), trois espaces **après** le chemin de \`EA\`, trois espaces entre \`F\` et \`220\` et un espace **avant** la virgule, une **tabulation** entre \`SO\` et son chemin. Dans un éditeur, les lignes 2 et 7 ressemblent à leurs voisines. Lesquelles de ces lignes le sujet permet-il${N}? La suite les reprend une à une.`,
      verif: { commande: PIEGE_CAT, attendu: '(?<![\\s\\S])C 225,30,0\\$\\nEA \\./x/quatre\\.xpm   \\$\\n\\$\\n\\$\\nF   220 ,100,0\\$\\nNO \\./x/quatre\\.xpm\\$\\nSO\\^I\\./x/quatre\\.xpm\\$\\nWE \\./x/quatre\\.xpm\\$\\n111111\\$\\n100101\\$\\n101001\\$\\n1100N1\\$\\n111111\\n12\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'elements', texte: 'Identifiants, ordre libre et espaces' },
    {
      type: 'texte',
      texte: `\`grep -n\` numérote les lignes qui commencent par une majuscule, et \`awk\` découpe la **seule** ligne 5 aux espaces, comme le ferait un découpage «${N}aux blancs${N}».`,
    },
    {
      type: 'prediction',
      id: 'piege-grep',
      terminal: 'bash',
      commande: PIEGE_GREP,
      placeholder: 'Les numéros des lignes d\'éléments, et les morceaux de la ligne 5',
      sortie: '1:C 225,30,0\n2:EA ./x/quatre.xpm   \n5:F   220 ,100,0\n6:NO ./x/quatre.xpm\n7:SO\t./x/quatre.xpm\n8:WE ./x/quatre.xpm\n3 champs : [F] [220] [,100,0]',
      surligner: ['1:C', '6:NO', '[,100,0]'],
      explication: `Six éléments, aux lignes 1, 2, 5, 6, 7 et 8${N}: \`C\` avant \`NO\`, \`EA\` avant \`SO\`. «${N}can be set in any order${N}»${N}: l'ordre est libre, et les lignes vides 3 et 4 sont permises («${N}one or more empty lines${N}»). La ligne 5 donne trois morceaux, dont \`,100,0\`${N}: l'espace avant la virgule coupe la couleur. Le sujet permet «${N}one or more spaces${N}» **entre les informations** d'un élément. La couleur \`220,100,0\` est-elle **une** information, ou trois${N}? Si c'est une, \`220 ,100,0\` est une erreur${N}; si ce sont trois, que faire de l'espace avant la virgule${N}?`,
      verif: { commande: PIEGE_GREP, attendu: '(?<![\\s\\S])1:C 225,30,0\\n2:EA \\./x/quatre\\.xpm   \\n5:F   220 ,100,0\\n6:NO \\./x/quatre\\.xpm\\n7:SO\\t\\./x/quatre\\.xpm\\n8:WE \\./x/quatre\\.xpm\\n3 champs : \\[F\\] \\[220\\] \\[,100,0\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit rien de la **tabulation** de la ligne 7 («${N}spaces${N}», pas «${N}whitespace${N}»), ni des espaces **avant** un identifiant, ni de ceux **en fin** de ligne. Le sujet écrit lui-même la couleur de deux façons${N}: l'exemple \`F 220,100,0\`, sans espace, et la règle «${N}R,G,B colors in range [0,255]: 0, 255, 255${N}», avec des espaces après les virgules. Cub3D_tester tient \`F 123, 123, 123\` pour valide, et le README de humblEgo demande d'accepter \`F 255, 255, 255\`${N}: ce sont des testers, pas le sujet.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Un identifiant, c'est quoi exactement${N}?** «${N}composed by one or two characters${N}». \`NO ./n.xpm\` en est un. Et \`NOO ./n.xpm\`, \`N0 ./n.xpm\` (un zéro), \`no ./n.xpm\`, \`NO./n.xpm\` (sans espace), \`  NO ./n.xpm\` (deux espaces devant)${N}? Pour chacun, écris ta réponse et la phrase du sujet qui la justifie${N}; là où il n'y en a pas, c'est ton choix, à défendre. La fiche demande une erreur pour «${N}an unknown key${N}».`,
    },

    { type: 'titre', id: 'textures', texte: 'Les chemins de textures' },
    {
      type: 'texte',
      texte: `Le chemin, c'est ce qui suit l'identifiant${N}: \`NO ./path_to_the_north_texture\`. La ligne 2 de \`piege.cub\` finit par trois espaces. Si tout ce qui suit \`EA \` est pris comme chemin, le nom contient ces espaces. Un nom de fichier peut finir par un espace${N}: c'est **un autre fichier**.`,
    },
    {
      type: 'prediction',
      id: 'espace-fin',
      terminal: 'bash',
      commande: ESPACE_FIN,
      placeholder: `Le premier ls trouve le fichier${N}; et le second`,
      sortie: "x/quatre.xpm\nls: cannot access 'x/quatre.xpm   ': No such file or directory\ncode de sortie : 2",
      surligner: ['No such file or directory'],
      explication: `\`x/quatre.xpm\` existe, \`x/quatre.xpm   \` non. \`open\` fait pareil, et la MiniLibX aussi${N}: au banc, \`mlx_xpm_file_to_image\` rend \`NULL\` pour \`"x/quatre.xpm "\` alors que \`x/quatre.xpm\` existe. Une ligne qui a l'air juste donne «${N}texture introuvable${N}». Les espaces de fin font-ils partie du chemin${N}? Le sujet ne le dit pas. Et un chemin avec un espace **au milieu** (\`./textures/space in filename.xpm\`)${N}? Cub3D_tester le veut valide${N}; Tapeky attend une erreur, mais son fichier n'existe pas, et l'erreur peut venir de là.`,
      verif: { commande: ESPACE_FIN, attendu: "(?<![\\s\\S])x/quatre\\.xpm\\nls: cannot access 'x/quatre\\.xpm   ': No such file or directory\\ncode de sortie : 2\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Qu'est-ce qu'un chemin **invalide**${N}? La fiche teste «${N}an invalid path${N}» et demande qu'un chemin inexistant donne une erreur. Mais un fichier peut exister et ne pas être une texture${N}: vide, du texte, un dossier. Au banc, \`mlx_xpm_file_to_image\` rend \`NULL\` dans les cas testés (fichier absent, vide, texte, dossier), sans fuite («${N}will return NULL if an error occurs${N}», man \`mlx_new_image\`). Un \`.png\` n'a pas été essayé${N}: la MiniLibX Linux ne charge que du xpm, et \`mlx.h\` n'a aucune fonction png. À quel moment ton programme sait-il qu'un chemin ne va pas${N}: en lisant la ligne, ou quand la MiniLibX répond${N}? Et s'il le découvre après avoir chargé deux textures sur quatre, qu'a-t-il à libérer${N}? [Fermer proprement](/comprendre/so_long/fermer-proprement) en parle.`,
    },

    { type: 'titre', id: 'couleurs', texte: 'Les couleurs F et C' },
    {
      type: 'texte',
      texte: `«${N}R,G,B colors in range [0,255]${N}»${N}: trois nombres de 0 à 255, séparés par des virgules. \`atoi\` est le premier outil qui vient, celui de la libc ou ton \`ft_atoi\`. Son man prévient${N}: «${N}The behavior is the same as strtol(nptr, NULL, 10); except that atoi() does not detect errors.${N}» Le programme ci-dessous ne lit aucun fichier${N}: il appelle \`atoi\` sur sept chaînes écrites en dur.`,
    },
    {
      type: 'prediction',
      id: 'atoi',
      terminal: 'bash',
      commande: ATOI,
      placeholder: 'Ce que rend atoi pour chaque chaîne, en particulier "12abc", "" et "4294967551"',
      sortie: 'atoi("256") = 256\natoi("-1") = -1\natoi("  7") = 7\natoi("0000123") = 123\natoi("12abc") = 12\natoi("") = 0\natoi("4294967551") = 255',
      surligner: ['atoi("12abc") = 12', 'atoi("") = 0', '= 255'],
      explication: `\`256\` et \`-1\` sont hors bornes, et \`atoi\` le montre. Les trois dernières sont plus traîtres${N}: \`12abc\` donne 12, la chaîne vide donne 0, et \`4294967551\` donne **255**, une valeur parfaite. Le dépassement d'\`atoi\` est un comportement indéfini (C11, 7.22.1)${N}; la glibc garde ici les 32 bits du bas. Un contrôle «${N}entre 0 et 255${N}» sur la valeur rendue laisse passer ces trois chaînes. Que faut-il contrôler d'autre, et sur quoi${N}: la valeur, ou les caractères${N}? Ton \`ft_atoi\` peut rendre autre chose pour les mêmes chaînes${N}: lance-le sur la même liste.`,
      verif: { commande: ATOI, attendu: '(?<![\\s\\S])atoi\\("256"\\) = 256\\natoi\\("-1"\\) = -1\\natoi\\("  7"\\) = 7\\natoi\\("0000123"\\) = 123\\natoi\\("12abc"\\) = 12\\natoi\\(""\\) = 0\\natoi\\("4294967551"\\) = 255\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Combien de nombres', texte: `\`F 255,,255\`${N}: combien de morceaux rend ton \`ft_split\` sur \`','\`${N}? Et sur \`F 255,255\`${N}? Si les deux donnent deux morceaux, comment ton programme voit-il qu'il manque un nombre dans le premier${N}? Et \`F 220,100,0,7\`, \`F 220,100,\`, \`F ,100,0\`${N}?` },
        { titre: 'Zéros et signes', texte: `\`F 0000123,0,0\`${N}: Cub3D_tester tient \`F 123, 0000123, 25\` pour valide. \`F +12,0,0\`, \`F -0,0,0\`${N}: la valeur est dans [0,255], mais est-ce un nombre «${N}in range${N}» au sens du sujet${N}? Ton choix, ta phrase.` },
        { titre: 'Deux couleurs, une valeur', texte: `Le sujet veut que sol et plafond puissent avoir deux couleurs «${N}different${N}». \`F 0,0,0\` et \`C 0,0,0\` dans le même fichier sont-ils une erreur, ou deux couleurs que le fichier a choisies égales${N}? Le sujet parle de ce que ton programme doit **pouvoir** faire.` },
      ],
    },
    {
      type: 'texte',
      texte: `Une fois lue, la couleur devient un entier \`0xRRGGBB\`, le même codage que dans so_long et FdF ([Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades))${N}: \`F 220,100,0\` vaut \`(220 << 16) | (100 << 8) | 0\` = 14443520, soit \`0xDC6400\`.`,
    },

    { type: 'titre', id: 'doublons', texte: 'Doublons, manques, inconnus' },
    {
      type: 'texte',
      texte: `Le sujet ne parle pas de doublon. La fiche, si${N}: une erreur propre «${N}for example an unknown key, double keys, an invalid path..${N}». \`double.cub\` a les six éléments, puis un \`F\` de plus en ligne 7.`,
    },
    {
      type: 'prediction',
      id: 'double',
      terminal: 'bash',
      commande: DOUBLE,
      placeholder: 'Les lignes qui commencent par F, et combien',
      sortie: '5:F 220,100,0\n7:F 0,0,0\n2',
      surligner: ['5:F 220,100,0', '7:F 0,0,0'],
      explication: `Deux lignes \`F\`, aux lignes 5 et 7, avec deux couleurs différentes. Laquelle compte${N}? Aucune${N}: «${N}double keys${N}» est une erreur pour la fiche. Et si la ligne 7 était \`F 220,100,0\`, la même valeur${N}? Et s'il manquait \`C\`${N}: à quelle ligne ton programme le saurait-il${N}? Pas avant d'avoir vu tout ce qui précède la carte. Pour chaque cas, écris le message que tu afficheras${N}: «${N}an explicit error message of your choice${N}» se lit en soutenance.`,
      verif: { commande: DOUBLE, attendu: '(?<![\\s\\S])5:F 220,100,0\\n7:F 0,0,0\\n2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'debut-carte', texte: 'Où commence la carte' },
    {
      type: 'texte',
      texte: `La carte est «${N}always [...] the last${N}», et les lignes vides sont permises «${N}Except for the map content${N}». Le sujet ne dit pas **comment** reconnaître sa première ligne. Une ligne de carte peut commencer par des espaces (les quatre premières de l'exemple du sujet en ont huit)${N}; un élément aussi, si tu l'acceptes. \`ou.cub\` a cinq éléments, une ligne vide, deux lignes qui ressemblent à une carte, puis \`C\`, puis une troisième ligne de carte.`,
    },
    {
      type: 'prediction',
      id: 'ou-carte',
      terminal: 'bash',
      commande: OU,
      placeholder: 'À quelle ligne commence la carte, et où est C',
      sortie: '1:NO ./n.xpm$\n2:SO ./s.xpm$\n3:WE ./w.xpm$\n4:EA ./e.xpm$\n5:F 220,100,0$\n6:$\n7:   111$\n8:   1N1$\n9:C 225,30,0$\n10:   111$',
      surligner: ['7:   111$', '9:C 225,30,0$'],
      explication: `Les six éléments sont là, mais \`C\` est en ligne 9, **après** deux lignes de carte. Ce fichier est invalide pour le sujet${N}: la carte doit être la dernière. Mais quelle erreur afficher${N}: «${N}élément après la carte${N}», «${N}caractère inconnu dans la carte${N}», ou «${N}C manquant${N}», vu de la ligne 7${N}? Cela dépend du moment où ton programme décide que la carte a commencé. Décide-le **avant** d'écrire, puis rejoue les cas suivants.`,
      verif: { commande: OU, attendu: '(?<![\\s\\S])1:NO \\./n\\.xpm\\$\\n2:SO \\./s\\.xpm\\$\\n3:WE \\./w\\.xpm\\$\\n4:EA \\./e\\.xpm\\$\\n5:F 220,100,0\\$\\n6:\\$\\n7:   111\\$\\n8:   1N1\\$\\n9:C 225,30,0\\$\\n10:   111\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux fautes à la fois', texte: `Ajoute \`C 225,30,0\` en ligne 2, et garde celui de la ligne 9. Le fichier a maintenant un \`C\` en double **et** un élément après la carte. Lequel des deux messages ton programme affichera-t-il${N}? Les deux sont justes${N}; sache dire pourquoi c'est celui-là.` },
        { titre: 'Une ligne d\'espaces', texte: `Entre \`F\` (ligne 5) et la carte (ligne 7), remplace la ligne vide par trois espaces. Est-ce une ligne vide, permise entre éléments, ou la première ligne de la carte, faite de trois espaces${N}?` },
        { titre: 'Une ligne vide dans la carte', texte: `Entre les lignes 8 et 10, une ligne vide${N}: «${N}Except for the map content${N}» la refuse **dans** la carte. Et après la dernière ligne de carte${N}? Le sujet se tait sur les lignes vides en fin de fichier${N}: ton choix, à défendre.` },
        { titre: 'Une carte qui commence par 0', texte: `Une première ligne de carte \`0111\` est-elle une ligne de carte (elle n'a que des caractères de carte), ou une erreur d'élément${N}? La réponse change-t-elle le message, ou seulement l'endroit où l'erreur est vue${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce qui fait qu'une carte est **fermée** n'est pas la question de cette page${N}: [Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee) la pose, avec les espaces et les lignes de longueurs différentes. Ici, la seule question est la frontière entre les éléments et la carte.`,
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne tranche pas' },
    {
      type: 'texte',
      texte: `Relus ensemble, les points où tu choisis${N}: les espaces dans une couleur (\`220, 100, 0\`)${N}; les tabulations et les espaces en début ou en fin de ligne d'élément${N}; un chemin avec un espace au milieu${N}; les lignes vides après la carte${N}; les fins de ligne \`\\r\\n\` (Tapeky en teste, avec un BOM et des tabulations)${N}; où écrire \`Error\\n\` et avec quel code de sortie (la [Vue d'ensemble](/comprendre/cub3d/vue-ensemble) en parle). Chaque choix tient s'il est **le même partout**${N}: accepter la tabulation après \`SO\` mais pas après \`F\` ne se défend pas.`,
    },
    {
      type: 'texte',
      texte: `L'extension, enfin${N}: «${N}a scene description file with the .cub extension${N}» dans le sujet, et une erreur «${N}if the filename doesn't end with the .cub extension${N}» dans la fiche. \`carte.cub.txt\`, \`carte.CUB\` et \`carte.cubb\` ne finissent pas par \`.cub\`${N}; \`x.cub.cub\` oui. Et \`.cub\`, un fichier caché sans autre nom${N}? Le sujet se tait${N}; Cub3D_tester tient \`.a.cub\` et \`.cub.cub\` pour valides. Comme pour so_long ([Les règles d'une carte valide](/comprendre/so_long/valider-une-carte)), \`Error\\n\` vient avant toute fenêtre.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tri', texte: 'Le tri, sur papier' },
    {
      type: 'texte',
      texte: `Lance cette commande, puis, **sans écrire de code**, étiquette chaque ligne numérotée${N}: élément (lequel), ligne vide, carte, erreur, ou «${N}le sujet se tait${N}». Pour chaque étiquette, note la phrase du sujet qui la justifie.`,
    },
    { type: 'commande', terminal: 'bash', commande: TRI },
    {
      type: 'texte',
      texte: `Quelques pièges${N}: la ligne 1 est vide **avant** tout élément${N}; la ligne 2 commence par deux espaces${N}; la ligne 5 a un espace après le chemin${N}; la ligne 7 a des espaces dans la couleur${N}; la ligne 8 n'a que trois espaces${N}; la ligne 11 est vide entre deux lignes de carte. Combien de ces lignes ton programme refuserait-il, et avec quel message${N}? Si deux personnes de ton groupe trouvent des réponses différentes, c'est un choix à trancher ensemble, et à écrire.`,
    },

    { type: 'titre', id: 'messages', texte: 'Un message par cas' },
    {
      type: 'texte',
      texte: `Reprends le dossier de \`.cub\` préparé avec la [Vue d'ensemble](/comprendre/cub3d/vue-ensemble) et ajoute ceux de cette page${N}: \`piege.cub\`, \`double.cub\`, \`ou.cub\`, une couleur \`4294967551\`, une couleur \`255,,255\`, un chemin suivi d'espaces, un \`NOO\`. Pour chacun, écris **avant de lancer ton programme** la ligne fautive et le message exact qu'il doit afficher. Puis lance-le, et compare${N}: un message qui ne nomme ni l'élément ni la ligne se défend mal en soutenance.`,
    },
  ],
  verifie: [
    {
      question: `\`F 255,255,255\` en ligne 5, puis \`F 0,0,0\` en ligne 7, les autres éléments présents une fois${N}: le fichier est-il valide${N}?`,
      options: [
        `Oui${N}: la dernière couleur lue remplace la première`,
        `Oui${N}: la première couleur lue est gardée`,
        `Non${N}: un identifiant en double est une erreur pour la fiche`,
      ],
      bonne: 2,
      explication: `Le sujet ne parle pas de doublon, mais la fiche demande une erreur pour «${N}double keys${N}». Aucune des deux lignes ne «${N}gagne${N}»${N}: le fichier est refusé avec \`Error\\n\`.`,
      revoir: 'doublons',
    },
    {
      question: `Que rend \`atoi("4294967551")\` avec la glibc du banc${N}?`,
      options: [
        `-1, pour signaler le dépassement`,
        `255${N}: ce qui passe un contrôle «${N}entre 0 et 255${N}»`,
        `0, comme pour une chaîne invalide`,
        `Le programme s'arrête sur une erreur`,
      ],
      bonne: 1,
      explication: `Au banc, la glibc garde les 32 bits du bas${N}: 4294967551 − 4294967296 = 255. Le dépassement est indéfini (C11, 7.22.1), et \`atoi\` «${N}does not detect errors${N}»${N}: seul un contrôle des caractères (combien de chiffres, lesquels) voit le problème.`,
      revoir: 'couleurs',
    },
    {
      question: `La ligne \`EA ./x/quatre.xpm   \` (trois espaces à la fin) et le fichier \`x/quatre.xpm\` existe. Si tout ce qui suit \`EA \` est le chemin, que se passe-t-il${N}?`,
      options: [
        `Rien${N}: \`open\` ignore les espaces de fin`,
        `Le fichier cherché est \`x/quatre.xpm   \`, qui n'existe pas${N}: la texture est introuvable`,
        `La MiniLibX retire les espaces avant d'ouvrir`,
      ],
      bonne: 1,
      explication: `Un nom de fichier peut finir par des espaces${N}: c'est un autre nom. \`ls\` le montre, et au banc \`mlx_xpm_file_to_image\` rend \`NULL\`. Le sujet ne dit pas si ces espaces font partie du chemin${N}; à toi de choisir, de façon cohérente.`,
      revoir: 'textures',
    },
    {
      question: `\`F 220, 100, 0\` (un espace après chaque virgule)${N}: le sujet l'autorise-t-il${N}?`,
      options: [
        `Oui${N}: le sujet dit explicitement que les espaces après les virgules sont permis`,
        `Non, c'est interdit par le sujet`,
        `Le sujet ne tranche pas${N}: il écrit «${N}0, 255, 255${N}» dans la règle et \`220,100,0\` dans l'exemple${N}; c'est un choix à défendre`,
      ],
      bonne: 2,
      explication: `«${N}one or more spaces${N}» sépare les informations d'un élément, sans dire si la couleur en est une ou trois. Cub3D_tester et humblEgo acceptent les espaces${N}: une convention de tester. Accepter ou refuser se défend, à condition de le faire partout et de le dire dans le message d'erreur.`,
      revoir: 'elements',
    },
    {
      question: `\`C\` apparaît en ligne 9, après deux lignes de carte (lignes 7 et 8)${N}: que dit le sujet${N}?`,
      options: [
        `Rien${N}: l'ordre des éléments est libre`,
        `C'est une erreur${N}: la carte doit toujours être la dernière`,
        `C'est permis si une ligne vide sépare \`C\` de la carte`,
      ],
      bonne: 1,
      explication: `«${N}Except for the map content which always has to be the last, each type of element can be set in any order in the file.${N}» L'ordre est libre entre les six éléments, pas après la carte. Quel message afficher dépend, lui, du moment où ton programme décide que la carte a commencé.`,
      revoir: 'debut-carte',
    },
  ],
  defi: `Ton correcteur te demande d'accepter les couleurs en hexadécimal (\`F #DC6400\`) en plus de \`F 220,100,0\`, ou d'afficher le numéro de la ligne fautive dans chaque message d'erreur. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de fonctions as-tu touchées, et tous tes \`.cub\` d'essai donnent-ils encore le même résultat${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'valider-une-carte-fermee', titre: 'Valider une carte fermée' },
}
