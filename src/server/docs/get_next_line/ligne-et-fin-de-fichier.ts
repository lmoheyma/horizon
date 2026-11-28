// Page « Ligne, dernière ligne et fichier vide » : matiere dans docs/ressources/get_next_line-carte.md, concept 3 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les citations de man viennent de getline(3) et fgets(3) de man-pages 5.10 (paquet manpages-dev 5.10-1ubuntu1, extrait au banc).
// getline et fgets servent de reference de comportement (ce qui est rendu, quand) : les programmes les appellent et affichent leurs retours.
// Aucun programme ne lit par read, ne garde d'octets, ne cherche de \n dans un tampon ni ne construit de ligne.
// Fichier binaire : UB declare par le sujet, laisse ouvert (§5.B.6) ; le compte de /bin/ls depend de la machine.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LIGNE = `cd "$(mktemp -d)" && cat > ligne.c <<'EOF'
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int argc, char **argv)
{
	FILE	*f;
	char	*l;
	size_t	cap;
	ssize_t	r;
	int		i;

	if (argc < 2)
		return (1);
	f = fopen(argv[1], "r");
	if (f == NULL)
		return (1);
	l = NULL;
	cap = 0;
	i = 0;
	r = getline(&l, &cap, f);
	while (r != -1)
	{
		i++;
		if (argc == 2)
			printf("ligne %d : retour %zd, strlen %zu, finit par \\\\n : %s\\n",
				i, r, strlen(l), (r > 0 && l[r - 1] == '\\n') ? "oui" : "non");
		r = getline(&l, &cap, f);
	}
	printf("-1 apres %d lignes, puis encore %zd\\n", i, getline(&l, &cap, f));
	free(l);
	fclose(f);
	return (0);
}
EOF
cc -Wall -Wextra -Werror ligne.c -o ligne`

const VIDES = `${LIGNE}
printf '\\n\\n' > deux-nl
./ligne deux-nl`

const DERNIERE = `${LIGNE}
printf 'abc' > sansnl
printf 'abc\\n' > avecnl
./ligne sansnl
./ligne avecnl`

const VIDE = `${LIGNE}
printf '' > vide
./ligne vide`

const NUL = `${LIGNE}
printf 'ab\\0cd\\nef\\n' > nul
od -c nul
./ligne nul`

const FGETS = `cd "$(mktemp -d)" && cat > fgets.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	FILE	*f;
	char	t[8];
	size_t	len;
	int		i;

	if (argc != 2)
		return (1);
	f = fopen(argv[1], "r");
	if (f == NULL)
		return (1);
	i = 0;
	while (fgets(t, sizeof(t), f) != NULL)
	{
		len = strlen(t);
		i++;
		if (len > 0 && t[len - 1] == '\\n')
			printf("fgets %d : [%.*s\\\\n]\\n", i, (int)(len - 1), t);
		else
			printf("fgets %d : [%s]\\n", i, t);
	}
	printf("fgets -> NULL apres %d appels\\n", i);
	fclose(f);
	return (0);
}
EOF
cc -Wall -Wextra -Werror fgets.c -o fgets
printf 'abcdefghijklmnopqrstuvwxyz\\nok\\n' > alphabet
printf 'abcdefg\\n' > sept
./fgets alphabet
./fgets sept`

const TES_FICHIERS = `${LIGNE}
printf 'a\\r\\nb\\r\\n' > crlf
head -c 2000 /dev/zero | tr '\\0' 'a' > longue
./ligne crlf
./ligne longue`

const BINAIRE = `${LIGNE}
./ligne /bin/ls q
LC_ALL=C tr -cd '\\0' < /bin/ls | wc -c`

export const ligneEtFinDeFichier: DocsPage = {
  projet: 'get_next_line',
  slug: 'ligne-et-fin-de-fichier',
  titre: 'Ligne, dernière ligne et fichier vide',
  intro: `Après cette page, tu sauras exactement ce que ta fonction doit rendre${N}: une ligne avec son \`\\n\`, une ligne vide qui vaut \`"\\n"\`, une dernière ligne sans \`\\n\`, puis \`NULL\`. Tu sauras aussi te servir de \`getline\` comme référence pour tes tests, et ce qu'un octet nul ou \`fgets\` changent à l'idée de «${N}ligne${N}».`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'fd-et-read', titre: 'File descriptors et read' },
  mans: ['man 3 getline', 'man 3 fgets'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet appelle une ligne' },
    {
      type: 'texte',
      texte: `Deux phrases du sujet fixent tout. La première${N}: «${N}Please note that the returned line should include the terminating \\n character, except when the end of the file is reached and the file does not end with a \\n character.${N}» La seconde${N}: «${N}If there is nothing left to read or if an error occurs, it should return NULL.${N}» \`read\` ne connaît pas les lignes (la page [File descriptors et read](/comprendre/get_next_line/fd-et-read) l'a montré)${N}: c'est ta fonction qui les définit, et elle doit les définir comme ça. Cinq cas en découlent.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une ligne ordinaire', texte: `Les octets jusqu'au \`\\n\` **inclus**. Pour \`un\\n\`, la ligne rendue est \`"un\\n"\`, 3 octets.` },
        { titre: 'Une ligne vide', texte: `Un \`\\n\` seul. La ligne rendue est \`"\\n"\`, longueur 1, pas \`""\`${N}: une chaîne vide ne correspond à rien dans le fichier.` },
        { titre: 'La dernière ligne sans \\n', texte: `Si le fichier ne finit pas par \`\\n\`, ses derniers octets forment quand même une ligne, rendue **sans** \`\\n\`. Elle ne doit pas être perdue.` },
        { titre: 'Après la dernière ligne', texte: `Il ne reste rien à lire${N}: \`NULL\`.` },
        { titre: 'Un fichier vide', texte: `Il n'y a jamais eu de ligne${N}: \`NULL\` dès le premier appel.` },
      ],
    },
    {
      type: 'texte',
      texte: `La feuille de correction le fait vérifier par le \`main\` du correcteur${N}: le retour est «${N}the line read, always with a \\n at the end except if the end of file was reached and does not end with a \\n character${N}». Elle demande des lignes longues (plus de 2${N}000 caractères), courtes (moins de 4, même 1) et vides.`,
    },

    { type: 'titre', id: 'reference', texte: 'getline, une référence de comportement' },
    {
      type: 'texte',
      texte: `Pour savoir ce que ta fonction doit rendre sur un fichier donné, il te faut une référence. La libc en a une${N}: \`getline\`, de \`<stdio.h>\`. Elle n'est pas dans les fonctions autorisées, donc jamais dans ton rendu, mais elle a la même définition de la ligne. Son man${N}: «${N}The buffer is null-terminated and includes the newline character, if one was found.${N}» Et pour la fin${N}: «${N}Both functions return -1 on failure to read a line (including end-of-file condition).${N}» Là où \`get_next_line\` rend \`NULL\`, \`getline\` rend -1.`,
    },
    {
      type: 'texte',
      texte: `La comparaison porte sur ce qui sort${N}: quelles lignes, avec ou sans \`\\n\`, et quand arrive la fin. Elle ne dit rien de la façon d'écrire ta fonction, et le man ne la montre pas. Le programme \`ligne\` sert à toute la page. Il appelle \`getline\` sur le fichier passé en argument jusqu'à -1, et affiche pour chaque ligne le retour de \`getline\` (le nombre d'octets lus), le \`strlen\` de la ligne et si son dernier octet est un \`\\n\`. Après le premier -1, il appelle \`getline\` **une fois de plus** et affiche ce second retour. La [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble) l'a lancé sur \`un\\n\\ndeux\\ntrois\`${N}; ici, on isole chaque cas. D'abord un fichier de deux \`\\n\`, rien d'autre.`,
    },
    {
      type: 'prediction',
      id: 'deux-nl',
      terminal: 'bash',
      commande: VIDES,
      placeholder: `Combien de lignes, de quelle longueur${N}?`,
      sortie: 'ligne 1 : retour 1, strlen 1, finit par \\n : oui\nligne 2 : retour 1, strlen 1, finit par \\n : oui\n-1 apres 2 lignes, puis encore -1',
      surligner: ['-1 apres 2 lignes'],
      explication: `**Deux** lignes, chacune d'un octet${N}: le \`\\n\`. Un fichier de deux \`\\n\` contient deux lignes vides, et ta fonction doit rendre \`"\\n"\` puis \`"\\n"\`, puis \`NULL\`. Si ta fonction rendait \`""\` pour une ligne vide, l'octet \`\\n\` du fichier serait perdu${N}: \`""\` ne correspond à rien dans le fichier, et les tests de la feuille sur les lignes vides échoueraient.`,
      verif: { commande: VIDES, attendu: '(?<![\\s\\S])ligne 1 : retour 1, strlen 1, finit par \\\\n : oui\\nligne 2 : retour 1, strlen 1, finit par \\\\n : oui\\n-1 apres 2 lignes, puis encore -1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'derniere', texte: 'La dernière ligne, avec ou sans \\n' },
    {
      type: 'texte',
      texte: `\`sansnl\` contient \`abc\` (3 octets), \`avecnl\` contient \`abc\\n\` (4 octets). Même texte à l'écran, un octet d'écart.`,
    },
    {
      type: 'prediction',
      id: 'sansnl',
      terminal: 'bash',
      commande: DERNIERE,
      placeholder: `Combien de lignes dans chaque fichier, et laquelle finit par \\n${N}?`,
      sortie: 'ligne 1 : retour 3, strlen 3, finit par \\n : non\n-1 apres 1 lignes, puis encore -1\nligne 1 : retour 4, strlen 4, finit par \\n : oui\n-1 apres 1 lignes, puis encore -1',
      surligner: ['finit par \\n : non', '-1 apres 1 lignes'],
      explication: `Une ligne dans chaque fichier${N}: \`abc\` sans \`\\n\`, puis \`abc\\n\`. Le \`\\n\` final n'ajoute pas de ligne vide après lui${N}: \`abc\\n\` contient une ligne, pas deux. Et sans \`\\n\`, \`abc\` est quand même rendue${N}: c'est l'exception du sujet, «${N}except when the end of the file is reached and the file does not end with a \\n character${N}». Le tester de Tripouille a les deux cas${N}: \`big_line_no_nl\` et \`multiple_line_no_nl\` finissent sans \`\\n\`, \`big_line_with_nl\` et \`multiple_line_with_nl\` par un \`\\n\`. Dans ses noms, «${N}with_nl${N}» veut dire «${N}contient un \`\\n\`${N}», pas «${N}finit par \`\\n\`${N}»${N}: \`42_with_nl\` se termine par un \`1\` seul, sans \`\\n\`. Et une fonction qui attend un \`\\n\` pour rendre une ligne perd la dernière.`,
      verif: { commande: DERNIERE, attendu: '(?<![\\s\\S])ligne 1 : retour 3, strlen 3, finit par \\\\n : non\\n-1 apres 1 lignes, puis encore -1\\nligne 1 : retour 4, strlen 4, finit par \\\\n : oui\\n-1 apres 1 lignes, puis encore -1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fin', texte: 'La fin, et le fichier vide' },
    {
      type: 'texte',
      texte: `Dans les deux sorties précédentes, le second appel après la fin a encore rendu -1 (observé aussi sur un Mac à puce Apple)${N}: sur un fichier, la fin reste la fin. Pour ta fonction, c'est \`NULL\`, puis encore \`NULL\`${N}: il n'y a toujours plus rien à lire. Reste le fichier vide, 0 octet.`,
    },
    {
      type: 'prediction',
      id: 'vide',
      terminal: 'bash',
      commande: VIDE,
      placeholder: `Que rend le premier appel, puis le second${N}?`,
      sortie: '-1 apres 0 lignes, puis encore -1',
      surligner: ['-1 apres 0 lignes'],
      explication: `-1 dès le premier appel, et encore au second. Pour ta fonction${N}: \`NULL\`, puis \`NULL\`. Le tester de Tripouille fait exactement ces deux appels sur son fichier \`empty\`. Côté \`read\`, un fichier vide rend 0 au premier appel${N}: rien n'a été lu, il n'y a pas de ligne à rendre, même pas \`""\`.`,
      verif: { commande: VIDE, attendu: '(?<![\\s\\S])-1 apres 0 lignes, puis encore -1\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Trois fichiers à ne pas confondre${N}: \`vide\` (0 octet, \`NULL\` tout de suite), \`nl\` (un \`\\n\`, une ligne \`"\\n"\` puis \`NULL\`) et \`sansnl\` (une ligne \`"abc"\` puis \`NULL\`). Les trois se terminent par une fin de fichier${N}; seul le premier ne rend aucune ligne.`,
    },

    { type: 'titre', id: 'nul', texte: 'Un octet nul dans la ligne' },
    {
      type: 'texte',
      texte: `Un fichier peut contenir l'octet 0, le même que le \`\\0\` qui termine une chaîne C. Ce fichier contient \`ab\`, un octet nul, \`cd\`, un \`\\n\`, puis \`ef\\n\`${N}; \`od -c\` affiche chaque octet. Le man de \`getline\` prévient sur son retour${N}: «${N}This value can be used to handle embedded null bytes in the line read.${N}»`,
    },
    {
      type: 'prediction',
      id: 'octet-nul',
      terminal: 'bash',
      commande: NUL,
      placeholder: 'Le retour et le strlen de la première ligne',
      sortie: '0000000   a   b  \\0   c   d  \\n   e   f  \\n\n0000011\nligne 1 : retour 6, strlen 2, finit par \\n : oui\nligne 2 : retour 3, strlen 3, finit par \\n : oui\n-1 apres 2 lignes, puis encore -1',
      surligner: ['retour 6, strlen 2'],
      explication: `\`getline\` a lu 6 octets, \`\\n\` compris, et le dit par son retour${N}; mais \`strlen\` s'arrête au premier \`\\0\` et ne voit que \`ab\`. Ta fonction, elle, ne rend qu'un \`char *\`, sans longueur. L'appelant de get_next_line n'a donc que \`strlen\` ou \`printf("%s")\`, qui s'arrêtent tous deux à l'octet nul${N}: pour lui, la ligne paraît coupée. On peut y voir une des raisons pour lesquelles le sujet déclare la lecture d'un fichier binaire indéfinie${N}: «${N}get_next_line() also exhibits undefined behavior when reading a binary file.${N}»`,
      verif: { commande: NUL, attendu: '(?<![\\s\\S])0000000\\s+a\\s+b\\s+\\\\0\\s+c\\s+d\\s+\\\\n\\s+e\\s+f\\s+\\\\n\\n0000011\\nligne 1 : retour 6, strlen 2, finit par \\\\n : oui\\nligne 2 : retour 3, strlen 3, finit par \\\\n : oui\\n-1 apres 2 lignes, puis encore -1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fgets', texte: 'fgets rend une longue ligne en morceaux' },
    {
      type: 'texte',
      texte: `\`fgets\` est une autre fonction de \`<stdio.h>\`, avec une autre définition. Son man${N}: «${N}fgets() reads in at most one less than size characters from stream and stores them into the buffer pointed to by s. Reading stops after an EOF or a newline. If a newline is read, it is stored into the buffer.${N}» Elle s'arrête après un \`\\n\`, mais aussi quand le tableau est plein. Ce programme l'appelle avec un tableau de 8 octets (7 caractères et le \`\\0\`) jusqu'à \`NULL\`, et affiche chaque morceau entre crochets, un \`\\n\` final écrit \`\\n\`. Deux fichiers${N}: l'alphabet sur une ligne suivi de \`ok\`, puis \`abcdefg\\n\`, 8 octets.`,
    },
    {
      type: 'prediction',
      id: 'morceaux',
      terminal: 'bash',
      commande: FGETS,
      placeholder: `Combien de morceaux pour chaque fichier, et lesquels${N}?`,
      sortie: 'fgets 1 : [abcdefg]\nfgets 2 : [hijklmn]\nfgets 3 : [opqrstu]\nfgets 4 : [vwxyz\\n]\nfgets 5 : [ok\\n]\nfgets -> NULL apres 5 appels\nfgets 1 : [abcdefg]\nfgets 2 : [\\n]\nfgets -> NULL apres 2 appels',
      surligner: ['apres 5 appels', 'fgets 2 : [\\n]'],
      explication: `Deux lignes, cinq appels${N}: l'alphabet arrive en quatre morceaux de 7, 7, 7 et 6 octets, et seul le dernier finit par \`\\n\`. Sur \`sept\`, le \`\\n\` arrive seul au deuxième appel${N}: \`[\\n]\` ressemble à une ligne vide, mais le fichier n'en contient aucune. Avec \`fgets\`, la taille du tableau borne ce qui est rendu${N}; avec get_next_line, non. Le sujet demande «${N}the line that was read${N}», la ligne **entière**, quel que soit \`BUFFER_SIZE\`${N}: avec \`BUFFER_SIZE=8\`, ta fonction rend \`abcdefghijklmnopqrstuvwxyz\\n\` en un seul appel, puis \`ok\\n\`. \`getline\` est la bonne référence, \`fgets\` ne l'est pas.`,
      verif: { commande: FGETS, attendu: '(?<![\\s\\S])fgets 1 : \\[abcdefg\\]\\nfgets 2 : \\[hijklmn\\]\\nfgets 3 : \\[opqrstu\\]\\nfgets 4 : \\[vwxyz\\\\n\\]\\nfgets 5 : \\[ok\\\\n\\]\\nfgets -> NULL apres 5 appels\\nfgets 1 : \\[abcdefg\\]\\nfgets 2 : \\[\\\\n\\]\\nfgets -> NULL apres 2 appels\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 3 getline\`, lis DESCRIPTION (le premier paragraphe) et RETURN VALUE${N}; dans \`man 3 fgets\`, le paragraphe de \`fgets\` et RETURN VALUE. La section EXAMPLE de \`getline\` n'apporte rien de plus que le programme \`ligne\`. En ligne, la version du banc${N}: [getline(3)](https://manpages.ubuntu.com/manpages/jammy/man3/getline.3.html), [fgets(3)](https://manpages.ubuntu.com/manpages/jammy/man3/fgets.3.html).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tes-fichiers', texte: 'Un fichier de plus, et une ligne longue' },
    {
      type: 'texte',
      texte: `Ajoute à tes fichiers de test \`crlf\`, deux lignes terminées à la façon de Windows (\`a\\r\\n\`, \`b\\r\\n\`), et repasse \`longue\`, les 2${N}000 \`a\` sans aucun \`\\n\` de la [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble).`,
    },
    {
      type: 'prediction',
      id: 'crlf-longue',
      terminal: 'bash',
      commande: TES_FICHIERS,
      placeholder: `Combien de lignes, et de quelle longueur${N}?`,
      sortie: 'ligne 1 : retour 3, strlen 3, finit par \\n : oui\nligne 2 : retour 3, strlen 3, finit par \\n : oui\n-1 apres 2 lignes, puis encore -1\nligne 1 : retour 2000, strlen 2000, finit par \\n : non\n-1 apres 1 lignes, puis encore -1',
      surligner: ['retour 3', 'retour 2000'],
      explication: `Pour \`getline\`, le \`\\r\` est un octet comme un autre${N}: chaque ligne de \`crlf\` fait 3 octets, \`a\`, \`\\r\` et \`\\n\`. Seul le \`\\n\` termine une ligne, et ta fonction doit rendre le \`\\r\` avec. \`longue\` est une seule ligne de 2${N}000 octets, sans \`\\n\`${N}: avec \`BUFFER_SIZE=42\`, il faut 48 \`read\` qui rendent quelque chose pour la lire, et ta fonction la rend en **un** appel. Lance ton get_next_line sur ces deux fichiers et compare ligne à ligne.`,
      verif: { commande: TES_FICHIERS, attendu: '(?<![\\s\\S])ligne 1 : retour 3, strlen 3, finit par \\\\n : oui\\nligne 2 : retour 3, strlen 3, finit par \\\\n : oui\\n-1 apres 2 lignes, puis encore -1\\nligne 1 : retour 2000, strlen 2000, finit par \\\\n : non\\n-1 apres 1 lignes, puis encore -1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'binaire', texte: 'Un fichier binaire' },
    {
      type: 'texte',
      texte: `Un exécutable est un fichier comme un autre pour \`getline\`. Avec un deuxième argument, \`ligne\` n'affiche que le résumé. \`tr -cd '\\0'\` ne garde que les octets nuls et \`wc -c\` les compte (\`LC_ALL=C\` évite une erreur de \`tr\` sur un Mac à puce Apple).`,
    },
    {
      type: 'prediction',
      id: 'ls',
      terminal: 'bash',
      commande: BINAIRE,
      placeholder: `Des lignes dans /bin/ls${N}? Combien d'octets nuls${N}?`,
      sortie: '-1 apres 402 lignes, puis encore -1\n39835',
      surligner: [],
      explication: `Des centaines de «${N}lignes${N}» (402 sur l'image Linux x86_64 du banc${N}; un autre \`/bin/ls\` donne un autre compte, 328 sur un Mac à puce Apple) et des dizaines de milliers d'octets nuls. Pour \`getline\`, chaque octet \`\\n\` y termine une «${N}ligne${N}», ce qui n'a pas de sens dans un exécutable. Pour get_next_line, c'est un comportement indéfini déclaré par le sujet, qui ajoute${N}: «${N}However, you can implement a logical way to handle this behavior if you want to.${N}» Rien n'est exigé${N}; si tu choisis un traitement, sache le justifier en soutenance.`,
      verif: { commande: BINAIRE, attendu: '(?<![\\s\\S])-1 apres \\d{3,} lignes, puis encore -1\\n\\s*\\d{4,}\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Fichier \`abc\` (3 octets, pas de \`\\n\`). Combien d'appels à get_next_line rendent une ligne${N}?`,
      options: [
        `Aucun${N}: sans \`\\n\`, il n'y a pas de ligne`,
        `Un, qui rend \`"abc"\`, puis \`NULL\``,
        `Un, qui rend \`"abc\\n"\`, puis \`NULL\``,
      ],
      bonne: 1,
      explication: `La dernière ligne est rendue même sans \`\\n\`, et sans en ajouter un${N}: «${N}except when the end of the file is reached and the file does not end with a \\n character${N}».`,
      revoir: 'derniere',
    },
    {
      question: `Fichier \`\\n\\n\` (deux octets). Que rendent les deux premiers appels${N}?`,
      options: [
        `\`""\` puis \`""\``,
        `\`NULL\` dès le premier appel`,
        `\`"\\n"\` puis \`"\\n"\``,
      ],
      bonne: 2,
      explication: `Deux lignes vides, chacune réduite à son \`\\n\`${N}: \`getline\` rend 1 deux fois. \`""\` ne correspond à rien dans le fichier.`,
      revoir: 'reference',
    },
    {
      question: `Fichier vide (0 octet). Que rend le premier appel${N}?`,
      options: [
        `\`NULL\`, aucune ligne rendue`,
        `\`""\`, une chaîne vide`,
        `\`"\\n"\`, une ligne vide`,
      ],
      bonne: 0,
      explication: `Il n'y a rien à lire${N}: «${N}If there is nothing left to read [...] it should return NULL.${N}» \`getline\` rend -1 dès le premier appel.`,
      revoir: 'fin',
    },
    {
      question: `La ligne rendue contient \`ab\`, un octet nul, puis \`cd\\n\`. Que vaut \`strlen\` de cette ligne${N}?`,
      options: [
        `6, toute la ligne avec son \`\\n\``,
        `2, la position de l'octet nul`,
        `5, tout sauf l'octet nul`,
      ],
      bonne: 1,
      explication: `\`strlen\` s'arrête au premier \`\\0\`. \`getline\` rend 6, sa longueur réelle${N}; get_next_line ne rend pas de longueur, l'appelant ne voit que \`ab\`.`,
      revoir: 'nul',
    },
  ],
  defi: `Ton correcteur te demande que ta fonction rende les lignes d'un fichier \`crlf\` terminées par \`\\n\` seul${N}: \`"a\\n"\` au lieu de \`"a\\r\\n"\`. Fais-le sans IA, et chronomètre-toi. Ta fonction rend-elle toujours la dernière ligne d'un fichier sans \`\\n\`, et un \`\\r\` qui n'est pas suivi d'un \`\\n\`, le garde-t-elle${N}?`,
  precedent: { slug: 'fd-et-read', titre: 'File descriptors et read' },
  suivant: { slug: 'lire-sans-revenir-en-arriere', titre: 'Lire peu, sans revenir en arrière' },
}
