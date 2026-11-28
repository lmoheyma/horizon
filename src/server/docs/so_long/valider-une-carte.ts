// Page « Les règles d'une carte valide » : matiere dans docs/ressources/so_long-carte.md, concept 4, §1.2, §2.1, §2.2, §5.B.1 (sujet v5.0, fiche capturee le 2023-04-14).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35, coreutils 8.32) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les phrases du sujet sont citees mot pour mot depuis la carte §1.2 ; « entouree de murs = bords en 1 » et « explicit = la regle cassee » sont des lectures, dites comme telles.
// Regle anti-corrigé (carte §5) : aucun programme ne lit, ne valide ni ne parcourt une carte. Les cartes jouet sont ecrites par heredoc (printf pour un octet invisible)
// et seulement montrees (cat, cat -A, tr -d pour faire voir les lettres). Les sections suivent l'ordre des phrases du sujet, pas un ordre de controles ;
// aucune liste d'etapes. stdout ou stderr : ruling §5.B.1, le choix reste a l'etudiant. Le chemin est laisse a chemin-valide.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CARACTERES = `cd "$(mktemp -d)"
cat > lettre.ber <<'EOF'
1111111
1P0C0E1
10O0001
1111111
EOF
printf '11111\\n1PCE1\\t\\n11111\\n' > tab.ber
cat lettre.ber tab.ber
echo ---
cat -A lettre.ber tab.ber`

const LETTRES = `cd "$(mktemp -d)"
cat > deux_p.ber <<'EOF'
1111111
1P0C0P1
10000E1
1111111
EOF
cat > sans_c.ber <<'EOF'
11111
1P0E1
11111
EOF
cat > trois_c.ber <<'EOF'
1111111
1PCCCE1
1111111
EOF
for f in deux_p.ber sans_c.ber trois_c.ber; do echo "$f : $(tr -d '01\\n' < "$f")"; done`

const RECTANGLE = `cd "$(mktemp -d)"
cat > bancale.ber <<'EOF'
111111
1P0C01
10E01
111111
EOF
cat > carre.ber <<'EOF'
11111
1P001
10C01
100E1
11111
EOF
cat -A bancale.ber
echo ---
cat -A carre.ber`

const MURS = `cd "$(mktemp -d)"
cat > trou_a.ber <<'EOF'
1111111
1P0C0E1
1000000
1111111
EOF
cat > trou_b.ber <<'EOF'
11111
1PCE1
11011
EOF
for f in trou_a.ber trou_b.ber; do echo "== $f"; cat "$f"; done`

const CHEMIN = `cd "$(mktemp -d)"
cat > muree.ber <<'EOF'
1111111
1PC01E1
1111111
EOF
cat muree.ber`

const ERREUR = `cd "$(mktemp -d)"
printf 'Error: carte non rectangulaire\\n' > un.txt
printf 'Error\\nCarte non rectangulaire : ligne 3, 5 cases au lieu de 6\\n' > deux.txt
for f in un.txt deux.txt; do echo "== $f"; cat -A "$f"; echo "1re ligne : [$(head -n 1 "$f")]"; done`

const TOUT_FAUX = `cd "$(mktemp -d)"
cat > tout_faux.ber <<'EOF'
1111111
1P0C0P1
100E00
1111 11
EOF
cat -A tout_faux.ber`

const PERROR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>

int	main(void)
{
	if (open("absent.txt", O_RDONLY) < 0)
		perror("Error");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out > out 2> err
echo "stdout : $(wc -c < out) octets"
echo "stderr :"
cat -A err`

export const validerUneCarte: DocsPage = {
  projet: 'so_long',
  slug: 'valider-une-carte',
  titre: 'Les règles d\'une carte valide',
  intro: `Après cette page, tu sauras lire chaque phrase du chapitre V.3 sur une carte jouet et dire laquelle elle contredit${N}: les cinq caractères, un \`E\`, un \`P\` et au moins un \`C\`, le rectangle, les murs. Tu sauras ce que le sujet ne dit pas (\`\\r\`, lignes vides, octets invisibles), ce que veut dire «${N}Error\\n${N}» suivi d'un message «${N}explicit${N}», et pourquoi le choix entre stdout et stderr est le tien. La page montre des cartes${N}; elle ne dit pas comment ton programme les vérifie.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'grille-en-memoire', titre: 'Une carte en mémoire' },
  mans: ['man 2 write', 'man 3 perror', 'man 3 exit'],
  comprendre: [
    { type: 'titre', id: 'phrases', texte: 'Les phrases du sujet' },
    {
      type: 'texte',
      texte: `Le chapitre V.3 tient en quelques phrases, que la [Vue d'ensemble](/comprendre/so_long/vue-ensemble) a citées d'un bloc. Ici, on les prend une par une, **dans l'ordre où le sujet les écrit**${N}: ce n'est pas un ordre de contrôles, et la page ne t'en propose aucun. Pour chacune, des cartes jouet, écrites dans un fichier par un heredoc (\`cat > carte.ber <<'EOF'\`, les lignes, puis \`EOF\`${N}: les guillemets autour de \`EOF\` empêchent le shell de toucher au texte), et montrées avec \`cat\` ou \`cat -A\`. Rien ne les lit comme une carte${N}: c'est toi qui juges.`,
    },
    {
      type: 'texte',
      texte: `Une phrase, la dernière du chapitre, s'applique à toutes les autres${N}: c'est elle qui fixe ce qu'on attend d'un programme qui refuse${N}: «${N}If any misconfiguration is encountered in the file, the program must exit cleanly, and return "Error\\n" followed by an explicit error message of your choice.${N}» Le sujet ne déclare aucun comportement indéfini${N}: chaque carte de cette page qui contredit une phrase doit donner \`Error\\n\`, un message, et une sortie propre.`,
    },

    { type: 'titre', id: 'caracteres', texte: 'Cinq caractères' },
    {
      type: 'texte',
      texte: `Le chapitre commence par «${N}The map has to be constructed with 3 components: walls, collectibles, and free space.${N}» Trois composants, qui ne nomment ni le \`P\` ni le \`E\`${N}: ce sont les phrases suivantes qui les ajoutent. «${N}The map can be composed of only these 5 characters: 0 for an empty space, 1 for a wall, C for a collectible, E for a map exit, P for the player's starting position.${N}» Cinq, pas un de plus. Deux cartes jouet${N}: \`lettre.ber\`, écrite au clavier, et \`tab.ber\`, écrite par la commande \`printf\` du shell parce qu'elle contient un octet qu'un heredoc dans une page rend mal. On les montre avec \`cat\`, puis avec \`cat -A\`.`,
    },
    {
      type: 'prediction',
      id: 'cinq-caracteres',
      terminal: 'bash',
      commande: CARACTERES,
      placeholder: `Le caractère en trop dans chaque carte, et qui le montre`,
      sortie: '1111111\n1P0C0E1\n10O0001\n1111111\n11111\n1PCE1\t\n11111\n---\n1111111$\n1P0C0E1$\n10O0001$\n1111111$\n11111$\n1PCE1^I$\n11111$',
      surligner: ['10O0001', '1PCE1^I$'],
      explication: `Dans \`lettre.ber\`, la troisième ligne a un \`O\` (la lettre) à la place d'un \`0\` (le chiffre)${N}: un sixième caractère, que \`cat\` montre mais que l'œil corrige. Dans \`tab.ber\`, une tabulation après le dernier \`1\` de la deuxième ligne${N}: \`cat\` n'affiche que du blanc en fin de ligne, \`cat -A\` l'écrit \`^I\`. Une espace en fin de ligne serait pire${N}: \`cat -A\` la laisse telle quelle, juste avant le \`$\`. Les deux cartes contredisent la phrase, et le correcteur le sait${N}: la feuille de correction cite «${N}an unknown character${N}» parmi les fichiers mal configurés. Et \`P\` et \`p\` ne sont pas le même octet.`,
      verif: { commande: CARACTERES, attendu: '(?<![\\s\\S])1111111\\n1P0C0E1\\n10O0001\\n1111111\\n11111\\n1PCE1\\t\\n11111\\n---\\n1111111\\$\\n1P0C0E1\\$\\n10O0001\\$\\n1111111\\$\\n11111\\$\\n1PCE1\\^I\\$\\n11111\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Reste un caractère que la phrase ne nomme pas, et que toute carte contient${N}: le \`\\n\` qui finit chaque ligne. Personne ne lit le sujet comme s'il interdisait les \`\\n\`${N}; on les comprend comme des séparateurs, pas comme des cases. Mais alors, le \`\\r\` d'un fichier écrit sous Windows est-il un caractère de la carte, donc un sixième caractère, ou un morceau de fin de ligne${N}? La phrase ne le dit pas. [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber) montre ces octets${N}; la section «${N}Ce que le sujet ne dit pas${N}» plus bas y revient.`,
    },

    { type: 'titre', id: 'nombres', texte: 'Un E, un P, au moins un C' },
    {
      type: 'texte',
      texte: `«${N}To be valid, a map must contain 1 exit, 1 starting position and at least 1 collectible.${N}» Puis un encadré${N}: «${N}If the map contains duplicate characters (exit/start), an error message should be displayed.${N}» Le «${N}1${N}» de \`exit\` et de \`starting position\` veut donc dire **exactement** un${N}; pour les collectibles, «${N}at least${N}» dit «${N}un ou plus${N}». Pour voir les lettres d'une carte sans les murs ni les vides, \`tr -d '01\\n'\` efface les \`0\`, les \`1\` et les \`\\n\`, et laisse le reste.`,
    },
    {
      type: 'prediction',
      id: 'lettres',
      terminal: 'bash',
      commande: LETTRES,
      placeholder: `Les lettres de chaque carte, et celles que la phrase refuse`,
      sortie: 'deux_p.ber : PCPE\nsans_c.ber : PE\ntrois_c.ber : PCCCE',
      surligner: ['PCPE', 'PE'],
      explication: `\`deux_p.ber\` a deux \`P\`${N}: c'est le cas de l'encadré, et la feuille de correction le cite aussi («${N}duplicates${N}»). \`sans_c.ber\` n'a aucun collectible. \`trois_c.ber\` en a trois, et c'est permis${N}: «${N}at least 1${N}». Les trois cartes ont des murs tout autour et des lignes de même longueur${N}: seule la phrase de cette section les sépare. Une carte de deux \`E\` serait refusée par l'encadré, comme \`deux_p.ber\`. Note que \`tr\` montre les lettres, il ne juge rien${N}: un \`O\` ou une tabulation passeraient aussi.`,
      verif: { commande: LETTRES, attendu: '(?<![\\s\\S])deux_p\\.ber : PCPE\\nsans_c\\.ber : PE\\ntrois_c\\.ber : PCCCE\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'rectangle', texte: 'Rectangulaire' },
    {
      type: 'texte',
      texte: `«${N}The map must be rectangular.${N}» La lecture usuelle${N}: toutes les lignes ont le même nombre de cases. La feuille de correction le teste${N}: «${N}Test different sizes.${N}», «${N}Test different line sizes.${N}» Deux cartes${N}; dans \`cat -A\`, le \`$\` marque la fin de chaque ligne et aide à voir les longueurs.`,
    },
    {
      type: 'prediction',
      id: 'bancale',
      terminal: 'bash',
      commande: RECTANGLE,
      placeholder: `La ligne qui dépasse ou qui manque, et si le carré est un rectangle`,
      sortie: '111111$\n1P0C01$\n10E01$\n111111$\n---\n11111$\n1P001$\n10C01$\n100E1$\n11111$',
      surligner: ['10E01$'],
      explication: `Dans \`bancale.ber\`, la troisième ligne a 5 cases, les autres 6${N}: pas un rectangle. \`carre.ber\`, 5 lignes de 5 cases, en est un${N}: un carré est un rectangle, et rien dans le sujet ne demande qu'une carte soit plus large que haute. Le piège n'est pas toujours visible à \`cat\`${N}: une ligne qui finit par une espace, ou la dernière ligne sans \`\\n\` vue dans [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber), change une longueur d'octets sans changer ce que tu vois. Ce qui compte, c'est le nombre de **cases**${N}; à toi de savoir ce que ta largeur compte vraiment.`,
      verif: { commande: RECTANGLE, attendu: '(?<![\\s\\S])111111\\$\\n1P0C01\\$\\n10E01\\$\\n111111\\$\\n---\\n11111\\$\\n1P001\\$\\n10C01\\$\\n100E1\\$\\n11111\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Regarde encore \`bancale.ber\`. Sa troisième ligne finit par un \`1\`. Est-elle «${N}entourée de murs${N}»${N}? Qu'est-ce que «${N}la dernière colonne${N}» d'une carte dont les lignes n'ont pas la même longueur${N}? Le sujet ne le dit pas. Une chose est sûre${N}: la carte n'est pas rectangulaire, donc elle est refusée.`,
    },

    { type: 'titre', id: 'murs', texte: 'Entourée de murs' },
    {
      type: 'texte',
      texte: `«${N}The map must be enclosed/surrounded by walls. If it is not, the program must return an error.${N}» Le sujet ne définit pas «${N}enclosed${N}». La lecture la plus directe, qui est une déduction et pas une phrase du sujet${N}: sur un rectangle, la première ligne, la dernière ligne, la première colonne et la dernière colonne ne contiennent que des \`1\`. La carte d'exemple du sujet s'y tient. Voici deux cartes dont chacune a **un** trou.`,
    },
    {
      type: 'prediction',
      id: 'trous',
      terminal: 'bash',
      commande: MURS,
      placeholder: `Pour chaque carte, la case du trou, écrite g[y][x]`,
      sortie: '== trou_a.ber\n1111111\n1P0C0E1\n1000000\n1111111\n== trou_b.ber\n11111\n1PCE1\n11011',
      surligner: ['1000000', '11011'],
      explication: `Dans \`trou_a.ber\`, le trou est au bout de la ligne 2${N}: \`g[2][6]\`, sur la dernière colonne. Dans \`trou_b.ber\`, il est au milieu de la dernière ligne${N}: \`g[2][2]\`. Si tu as écrit \`g[6][2]\`, relis [Une carte en mémoire](/comprendre/so_long/grille-en-memoire)${N}: la ligne d'abord.`,
      verif: { commande: MURS, attendu: '(?<![\\s\\S])== trou_a\\.ber\\n1111111\\n1P0C0E1\\n1000000\\n1111111\\n== trou_b\\.ber\\n11111\\n1PCE1\\n11011\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un mur à l'intérieur ne pose aucun problème${N}: la carte d'exemple du sujet en a toute une rangée, \`11111\` au milieu de sa troisième ligne. Et une carte d'une seule ligne${N}? Elle peut ne contenir que des \`1\`, mais alors où mettre le \`P\`${N}? Fais le compte pour deux lignes, puis cherche la plus petite carte qui respecte toutes les phrases de cette page.`,
    },

    { type: 'titre', id: 'chemin', texte: 'Un chemin valide' },
    {
      type: 'texte',
      texte: `«${N}You must verify if there is a valid path in the map.${N}» Cette phrase ne se lit pas case par case comme les autres${N}: elle parle de la carte entière. Prends cette carte jouet, et passe-la aux phrases des sections précédentes.`,
    },
    {
      type: 'prediction',
      id: 'muree',
      terminal: 'bash',
      commande: CHEMIN,
      placeholder: `Les phrases que cette carte respecte, et celle qu'elle contredit`,
      sortie: '1111111\n1PC01E1\n1111111',
      surligner: ['1PC01E1'],
      explication: `Cinq caractères, un \`P\`, un \`E\`, un \`C\`, trois lignes de 7 cases, des \`1\` sur tout le bord${N}: elle respecte tout ce qui précède. Mais le \`1\` de \`g[1][4]\` sépare le \`E\` du reste${N}: le joueur ramasse le \`C\` et ne sort jamais. Une carte peut donc passer toutes les autres phrases et rester injouable. Ce que veut dire «${N}valid path${N}» (vers le \`E\` seulement, ou aussi vers chaque \`C\`${N}?) et comment le vérifier sont le sujet de [Chemin valide${N}: parcourir une grille](/comprendre/so_long/chemin-valide). La carte \`1PEC0000C0000C1\` d'un tester, vue dans la [Vue d'ensemble](/comprendre/so_long/vue-ensemble), pose une autre question, la sortie qui se traverse ou non${N}: elle est pour la même page.`,
      verif: { commande: CHEMIN, attendu: '(?<![\\s\\S])1111111\\n1PC01E1\\n1111111\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet ajoute${N}: «${N}You must be able to parse any kind of map, as long as it respects the above rules.${N}» Il ne dit rien, en revanche, de plusieurs fichiers que tu recevras. Pour chacun, la question est à toi${N}; ce qui suit n'est pas une réponse, mais ce que tu dois savoir pour en choisir une.`,
    },
    {
      type: 'texte',
      texte: `**Les fins de ligne \`\\r\\n\`.** Le \`\\r\` est-il un caractère inconnu, ou fait-il partie de la fin de ligne${N}? Le sujet se tait. Les deux réponses se défendent, et elles n'ont pas les mêmes conséquences${N}: les 37 cartes invalides du tester d'augustobecker sont toutes en \`\\r\\n\`, et un programme qui refuse le \`\\r\` peut les refuser toutes à cause de lui seul, y compris celles qui devaient tester un mur manquant. Un OK de ce tester ne prouve donc pas que ta vérification des murs marche.`,
    },
    {
      type: 'texte',
      texte: `**Les lignes vides.** Une ligne vide au milieu de la carte est une ligne de zéro case${N}: avec la lecture usuelle de «${N}rectangular${N}», elle ne passe pas. Une ligne vide après la dernière ligne, ou au début, fait-elle partie de la carte${N}? Le sujet ne le dit pas. Le tester d'augustobecker attend ses quatre cartes «${N}empty line${N}» invalides, où que soit la ligne${N}: c'est sa convention.`,
    },
    {
      type: 'texte',
      texte: `**Les octets qu'on ne voit pas.** Une espace ou une tabulation en fin de ligne, une espace insécable collée depuis une page web (\`cat -A\` l'écrit \`M-BM-\` suivi d'une espace), une lettre \`O\` pour un chiffre \`0\`${N}: la phrase des cinq caractères les exclut tous, mais rien ne dit si une espace en fin de ligne «${N}compte${N}». La lecture stricte la refuse${N}; si tu choisis d'être plus souple, sache dire où tu t'arrêtes.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce qu'attend un tester est une **convention de tester**, pas une phrase du sujet${N}: lignes vides refusées chez augustobecker, \`Error\` sur stdout chez les deux testers lus, sortie infranchissable chez gemartin99. Un KO de tester n'est pas un 0. Relis la phrase du sujet, décide, et écris ton choix avant le code${N}: en soutenance, «${N}le sujet ne le dit pas, j'ai choisi ceci, pour cette raison${N}» est une réponse.`,
    },

    { type: 'titre', id: 'erreur', texte: 'Error\\n, puis un message' },
    {
      type: 'texte',
      texte: `«${N}return "Error\\n" followed by an explicit error message of your choice${N}». Lue au mot près${N}: \`Error\`, puis un \`\\n\`, puis ton message. \`Error\` est donc seul sur sa première ligne. Le tester de gemartin99 le lit ainsi${N}: il garde stdout dans un fichier et exige que la première ligne soit **exactement** \`Error\`, et que la deuxième ait plus d'un caractère. Ici, la commande \`printf\` du shell écrit ce que deux programmes afficheraient${N}; \`head -n 1\` garde la première ligne, comme ce tester.`,
    },
    {
      type: 'prediction',
      id: 'premiere-ligne',
      terminal: 'bash',
      commande: ERREUR,
      placeholder: `La première ligne de chaque sortie`,
      sortie: '== un.txt\nError: carte non rectangulaire$\n1re ligne : [Error: carte non rectangulaire]\n== deux.txt\nError$\nCarte non rectangulaire : ligne 3, 5 cases au lieu de 6$\n1re ligne : [Error]',
      surligner: ['1re ligne : [Error: carte non rectangulaire]', '1re ligne : [Error]'],
      explication: `\`un.txt\` contient le mot \`Error\`, et le tester d'augustobecker, qui compte les lignes où \`grep\` trouve «${N}Error${N}», l'accepterait. Mais il n'y a pas de \`\\n\` après \`Error\`${N}: ce n'est pas «${N}"Error\\n" followed by${N}» un message, et gemartin99 le refuse. \`deux.txt\` suit la phrase. Même piège avec \`perror\`${N}: la section Essaie le montre.`,
      verif: { commande: ERREUR, attendu: '(?<![\\s\\S])== un\\.txt\\nError: carte non rectangulaire\\$\\n1re ligne : \\[Error: carte non rectangulaire\\]\\n== deux\\.txt\\nError\\$\\nCarte non rectangulaire : ligne 3, 5 cases au lieu de 6\\$\\n1re ligne : \\[Error\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `**stdout ou stderr${N}?** Le sujet ne le dit pas. stderr est l'usage pour une erreur, et \`perror\`, autorisé, y écrit. Les deux testers lus ne regardent que stdout${N}: la [Vue d'ensemble](/comprendre/so_long/vue-ensemble) a montré qu'un pipe ne transporte pas stderr, et qu'un \`Error\` écrit là n'y est pas compté. Aucune des deux sorties n'est imposée${N}: choisis, et prépare ta réponse pour le correcteur qui lance un tester et voit un KO. Ton propre test, avec ton programme${N}: \`./so_long carte.ber > out 2> err\`, puis \`cat -A out err\`${N}; tu sais alors où est allé chaque octet.`,
    },

    { type: 'titre', id: 'message', texte: 'Un message explicite, une sortie propre' },
    {
      type: 'texte',
      texte: `«${N}explicit error message of your choice${N}»${N}: le texte est libre, en français ou en anglais. «${N}explicit${N}» se lit, sans que le sujet le précise, comme un message qui dit **ce qui ne va pas**${N}: «${N}Carte invalide${N}» est vrai pour toutes les cartes de cette page, donc n'en explique aucune. «${N}Carte non rectangulaire${N}», «${N}Deux positions de départ${N}», «${N}Caractère inconnu${N}», et mieux encore avec la ligne ou la case en cause. Le message d'un fichier absent peut venir de \`strerror\`, autorisé${N}: «${N}No such file or directory${N}» est explicite.`,
    },
    {
      type: 'texte',
      texte: `«${N}exit cleanly${N}» va avec. Une carte refusée ne doit ni planter, ni fuir, ni ouvrir une fenêtre${N}: tout ce que ta lecture a alloué, lignes et tableau, se libère avant de sortir, même quand le refus arrive au milieu (voir [Une carte en mémoire](/comprendre/so_long/grille-en-memoire) et [Fermer proprement](/comprendre/so_long/fermer-proprement)). Le code de retour n'est pas fixé${N}: «${N}exit cleanly${N}» seulement. \`echo $?\` juste après ton programme te dit lequel tu as choisi, et c'est ce que lit un script.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tout-faux', texte: 'Une carte qui casse tout' },
    {
      type: 'texte',
      texte: `Une carte peut contredire plusieurs phrases à la fois. Avant de lancer, lis le heredoc et liste toutes celles que \`tout_faux.ber\` contredit${N}; \`cat -A\` montre ce que l'œil rate.`,
    },
    {
      type: 'prediction',
      id: 'plusieurs',
      terminal: 'bash',
      commande: TOUT_FAUX,
      placeholder: `Toutes les phrases contredites, avec la case ou la ligne`,
      sortie: '1111111$\n1P0C0P1$\n100E00$\n1111 11$',
      surligner: ['1P0C0P1$', '100E00$', '1111 11$'],
      explication: `Quatre phrases. Deux \`P\` sur la ligne 1. Une ligne 2 de 6 cases au lieu de 7, qui finit d'ailleurs par un \`0\`. Une espace en \`g[3][4]\`, qui n'est pas un des cinq caractères et ouvre le mur du bas. Ton programme affichera un message${N}: lequel${N}? Le sujet ne demande pas de les donner tous, ni dans un ordre. Le message doit seulement être vrai et explicite${N}: «${N}Deux positions de départ${N}» l'est, «${N}Pas de collectible${N}» ne l'est pas. Lance ton so_long sur cette carte, et vérifie que ce qu'il dit est bien dans la liste.`,
      verif: { commande: TOUT_FAUX, attendu: '(?<![\\s\\S])1111111\\$\\n1P0C0P1\\$\\n100E00\\$\\n1111 11\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'perror', texte: 'perror("Error")' },
    {
      type: 'texte',
      texte: `\`perror\` est dans la liste des fonctions autorisées, et l'idée vient vite${N}: \`perror("Error")\` quand un fichier ne s'ouvre pas. Ce programme ouvre un fichier qui n'existe pas, et appelle \`perror\`. On garde stdout et stderr dans deux fichiers.`,
    },
    {
      type: 'prediction',
      id: 'perror-error',
      terminal: 'bash',
      commande: PERROR,
      placeholder: `Ce qui arrive sur stdout, puis sur stderr`,
      sortie: 'stdout : 0 octets\nstderr :\nError: No such file or directory$',
      surligner: ['stdout : 0 octets', 'Error: No such file or directory$'],
      explication: `Rien sur stdout. Sur stderr, une seule ligne${N}: \`perror\` écrit ta chaîne, puis \`: \`, puis le message de \`errno\`, et un \`\\n\` à la fin seulement. C'est la forme de \`un.txt\` plus haut${N}: pas de \`\\n\` après \`Error\`, et sur stderr. Le message, lui, est explicite. Si tu veux \`Error\` seul sur sa ligne, puis le message de \`errno\`, tu as \`write\` et \`strerror\`${N}; et si tu gardes \`perror\`, sache dire pourquoi.`,
      verif: { commande: PERROR, attendu: '(?<![\\s\\S])stdout : 0 octets\\nstderr :\\nError: No such file or directory\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-cartes', texte: 'Tes cartes, une par phrase' },
    {
      type: 'texte',
      texte: `Dans le dossier de cartes commencé avec la [Vue d'ensemble](/comprendre/so_long/vue-ensemble), écris, pour chaque phrase du chapitre V.3, au moins une carte jouet qui la contredit et ne contredit **qu'elle**, avec un heredoc ou \`printf\`, puis vérifie-la avec \`cat -A\`. Ajoute des cartes valides${N}: un carré, une carte d'une seule rangée intérieure, plusieurs \`C\`, la carte du sujet. Pour chacune, écris à côté ce que ton programme doit faire et la phrase qui le justifie, avant de le lancer.`,
    },
    {
      type: 'texte',
      texte: `Puis, sur papier, prends quelques cartes invalides d'un tester et, pour chacune, dis quelle phrase elle contredit${N}; compare au nom du fichier. Regarde-les avec \`cat -A\` d'abord${N}: tu sauras si c'est bien la phrase annoncée qui fait échouer ton programme, ou un \`\\r\`.`,
    },
  ],
  verifie: [
    {
      question: `Une carte rectangulaire entourée de murs, avec un \`P\`, un \`E\` et trois \`C\`. La phrase des nombres la refuse-t-elle${N}?`,
      options: [
        `Oui${N}: un seul collectible est permis`,
        `Non${N}: «${N}at least 1 collectible${N}»`,
        `Oui${N}: l'encadré interdit les doublons`,
      ],
      bonne: 1,
      explication: `«${N}at least 1${N}» permet un collectible ou plus. L'encadré des doublons ne parle que de «${N}exit/start${N}».`,
      revoir: 'nombres',
    },
    {
      question: `Une carte a deux \`E\`, et respecte tout le reste. Que demande le sujet${N}?`,
      options: [
        `Une erreur${N}: «${N}1 exit${N}», et l'encadré sur les doublons`,
        `Rien${N}: le joueur choisira une des deux sorties`,
        `Une erreur seulement si les deux sorties sont atteignables`,
      ],
      bonne: 0,
      explication: `«${N}If the map contains duplicate characters (exit/start), an error message should be displayed.${N}» Deux \`E\` donnent \`Error\\n\` et un message, que les sorties soient atteignables ou non.`,
      revoir: 'nombres',
    },
    {
      question: `Une carte de 5 lignes de 5 cases est-elle «${N}rectangular${N}»${N}?`,
      options: [
        `Non${N}: un carré n'est pas un rectangle`,
        `Seulement si elle est plus large que haute`,
        `Oui${N}: toutes ses lignes ont le même nombre de cases`,
      ],
      bonne: 2,
      explication: `Un carré est un rectangle, et le sujet ne demande rien d'autre que des lignes de même longueur.`,
      revoir: 'rectangle',
    },
    {
      question: `\`Error\\n\` doit-il être écrit sur stderr${N}?`,
      options: [
        `Oui${N}: c'est une erreur, le sujet l'impose`,
        `Le sujet ne le dit pas${N}: les testers lus regardent stdout, stderr est l'usage, tu choisis et tu défends`,
        `Non${N}: le sujet impose stdout`,
      ],
      bonne: 1,
      explication: `«${N}return "Error\\n"${N}» ne dit pas où. Lire stdout est une convention des testers, écrire sur stderr un usage${N}: ni l'un ni l'autre n'est une phrase du sujet.`,
      revoir: 'erreur',
    },
    {
      question: `Ton programme affiche \`Error: carte invalide\` sur une seule ligne. Qu'est-ce qui ne suit pas la phrase du sujet${N}?`,
      options: [
        `Rien${N}: le mot Error est là`,
        `Seulement la langue du message`,
        `Il manque le \`\\n\` après \`Error\`, et «${N}carte invalide${N}» ne dit pas ce qui ne va pas`,
      ],
      bonne: 2,
      explication: `La phrase dit «${N}"Error\\n" followed by${N}» un message, «${N}explicit${N}». La langue est libre${N}; le \`\\n\` et un message qui nomme le problème ne le sont pas.`,
      revoir: 'erreur',
    },
  ],
  defi: `Ton correcteur te demande d'autoriser une deuxième sortie, ou de refuser les cartes de plus de 20 colonnes avec un message explicite. Fais l'un des deux dans ton so_long, sans IA, et chronomètre-toi. Combien d'endroits as-tu touchés, et ton message dit-il au joueur ce qu'il doit changer dans sa carte${N}?`,
  precedent: { slug: 'grille-en-memoire', titre: 'Une carte en mémoire' },
  suivant: { slug: 'chemin-valide', titre: `Chemin valide${N}: parcourir une grille` },
}
