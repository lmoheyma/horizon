// Page « Lire peu, sans revenir en arriere » : matiere dans docs/ressources/get_next_line-carte.md, concept 4 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les citations de man viennent de read(2) et lseek(2) de man-pages 5.10 (paquet manpages-dev 5.10-1ubuntu1, extrait au banc).
// Tripouille : files/42_with_nl et tests/mandatory.cpp relus dans le depot (commit 3993f23 du 2026-03-14).
// La page pose la question des octets lus en trop et NE LA RESOUT PAS : aucun programme ne garde d'octets, ne cherche de \n
// dans un tampon ni ne construit de ligne ; ils affichent ce que rend chaque read, tel quel, entre crochets.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const BLOC = `cd "$(mktemp -d)" && cat > bloc.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	size_t	n;
	char	*buf;
	ssize_t	r;

	if (argc != 2)
		return (1);
	n = strtoul(argv[1], NULL, 10);
	buf = malloc(n);
	if (buf == NULL)
		return (1);
	r = 1;
	while (r > 0)
	{
		r = read(0, buf, n);
		printf("read -> %zd [%.*s]\\n", r, (int)(r > 0 ? r : 0), buf);
	}
	free(buf);
	return (0);
}
EOF
cc -Wall -Wextra -Werror bloc.c -o bloc`

const DEUX_LIGNES = `${BLOC}
printf 'ab\\ncd\\n' > f
./bloc 4 < f`

const POSITION = `cd "$(mktemp -d)" && cat > pos.c <<'EOF'
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>

int	main(void)
{
	char	buf[4];
	ssize_t	r;
	off_t	pos;

	r = read(0, buf, 4);
	errno = 0;
	pos = lseek(0, 0, SEEK_CUR);
	if (pos < 0)
		printf("read -> %zd, lseek(0, 0, SEEK_CUR) -> -1 (%s)\\n", r, strerror(errno));
	else
		printf("read -> %zd, lseek(0, 0, SEEK_CUR) -> %lld\\n", r, (long long)pos);
	return (0);
}
EOF
cc -Wall -Wextra -Werror pos.c -o pos
printf 'ab\\ncd\\n' > f
./pos < f
printf 'ab\\ncd\\n' | ./pos`

const ECRIVAIN = `${BLOC}
(printf 'un\\n'; sleep 0.3; printf 'deux\\n') | ./bloc 100`

const MODIF = `cd "$(mktemp -d)" && cat > modif.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <fcntl.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	size_t	n;
	char	*b;
	ssize_t	r;
	int		w;
	int		fd;

	if (argc != 2)
		return (1);
	n = strtoul(argv[1], NULL, 10);
	b = malloc(n);
	w = open("f", O_WRONLY | O_CREAT | O_TRUNC, 0644);
	fd = open("f", O_RDONLY);
	if (b == NULL || w < 0 || fd < 0)
		return (1);
	if (write(w, "abc\\ndef\\n", 8) != 8)
		return (1);
	r = read(fd, b, n);
	printf("avant : read -> %zd [%.*s]\\n", r, (int)(r > 0 ? r : 0), b);
	if (ftruncate(w, 0) != 0)
		return (1);
	r = read(fd, b, n);
	printf("apres troncature : read -> %zd\\n", r);
	free(b);
	close(fd);
	close(w);
	return (0);
}
EOF
cc -Wall -Wextra -Werror modif.c -o modif
./modif 4
./modif 64`

const PAPIER = `${BLOC}
printf 'un\\n\\ndeux\\ntrois' > lignes
./bloc 4 < lignes`

const TRIPOUILLE = `${BLOC}
printf '%s\\n1' 01234567890123456789012345678901234567890 > 42_with_nl
./bloc 42 < 42_with_nl`

export const lireSansRevenirEnArriere: DocsPage = {
  projet: 'get_next_line',
  slug: 'lire-sans-revenir-en-arriere',
  titre: 'Lire peu, sans revenir en arrière',
  intro: `Après cette page, tu sauras pourquoi un \`read\` peut rendre plus que la ligne demandée, pourquoi ce qui a été lu ne peut pas être rendu au fd, et ce que veut dire «${N}lire peu${N}» pour le sujet et pour un tester. Elle se termine sur une question que tu devras résoudre toi-même.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'ligne-et-fin-de-fichier', titre: 'Ligne, dernière ligne et fichier vide' },
  mans: ['man 2 read', 'man 2 lseek'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demande le sujet' },
    {
      type: 'texte',
      texte: `Un encadré du sujet, à côté de \`BUFFER_SIZE\`${N}: «${N}Try to read as little as possible each time get_next_line() is called. If you encounter a new line, you have to return the current line. Don't read the whole file and then process each line.${N}» Trois phrases, trois idées. Lire peu à chaque appel. Rendre la ligne dès que son \`\\n\` est arrivé. Ne pas tout lire d'abord pour découper ensuite.`,
    },
    {
      type: 'texte',
      texte: `Or ce n'est pas toi qui décides où s'arrête un \`read\`. La page [File descriptors et read](/comprendre/get_next_line/fd-et-read) l'a montré${N}: \`read(fd, buf, BUFFER_SIZE)\` rend au plus \`BUFFER_SIZE\` octets, sans s'arrêter au \`\\n\`. Le programme \`bloc\` sert à toute la page. Il appelle \`read(0, buf, n)\` en boucle, avec le \`n\` donné en argument, et affiche chaque retour suivi des octets rendus, **tels quels**, entre crochets${N}: un \`\\n\` lu passe à la ligne à l'intérieur des crochets. Il s'arrête au premier 0 ou -1.`,
    },

    { type: 'titre', id: 'bloc', texte: "Un bloc peut contenir plus d'une ligne" },
    {
      type: 'texte',
      texte: `Le fichier \`f\` contient deux lignes de 3 octets, \`ab\\n\` et \`cd\\n\`. \`bloc\` le lit par morceaux de 4, comme ta fonction avec \`BUFFER_SIZE=4\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-lignes',
      terminal: 'bash',
      commande: DEUX_LIGNES,
      placeholder: `Que rend chaque read${N}?`,
      sortie: 'read -> 4 [ab\nc]\nread -> 2 [d\n]\nread -> 0 []',
      surligner: ['[ab\nc]'],
      explication: `Le premier \`read\` rend \`ab\\nc\`${N}: toute la première ligne, **et** le premier octet de la seconde. Le deuxième rend \`d\\n\`, le reste. Aucun des deux ne correspond à une ligne. Le premier appel à ta fonction doit rendre \`"ab\\n"\`, et rien de plus. Le \`c\`, lui, a déjà été lu${N}: le fd est passé derrière lui. Au deuxième appel, ta fonction doit rendre \`"cd\\n"\`, qui commence par ce \`c\`. Où est-il à ce moment-là${N}? Retiens la question${N}; la suite de la page montre seulement ce que tu ne peux pas faire.`,
      verif: { commande: DEUX_LIGNES, attendu: '(?<![\\s\\S])read -> 4 \\[ab\\nc\\]\\nread -> 2 \\[d\\n\\]\\nread -> 0 \\[\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Avec un \`BUFFER_SIZE\` plus grand, c'est pire${N}: le fichier \`lignes\` de la [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble) (\`un\\n\\ndeux\\ntrois\`, 14 octets) arrive en **un seul** \`read\` de 42, avec ses quatre lignes. Et avec un petit, une ligne peut être à cheval sur deux blocs, ou un bloc ne contenir aucun \`\\n\`. Ce que rend un \`read\` et ce que doit rendre ta fonction ne coïncident presque jamais.`,
    },

    { type: 'titre', id: 'arriere', texte: 'Pas de retour en arrière' },
    {
      type: 'texte',
      texte: `Le man de \`read\`${N}: «${N}On files that support seeking, the read operation commences at the file offset, and the file offset is incremented by the number of bytes read.${N}» Chaque \`read\` reprend là où le précédent s'est arrêté. Pour revenir en arrière, il existe \`lseek\`, mais le sujet est clair${N}: «${N}lseek() is forbidden.${N}» Et même s'il était permis, il ne marcherait pas partout. Ce programme lit 4 octets sur le fd 0, puis demande à \`lseek(0, 0, SEEK_CUR)\` la position courante, sans la changer. On le lance deux fois sur les mêmes 6 octets${N}: d'abord par une redirection (\`< f\`), puis par un pipe.`,
    },
    {
      type: 'prediction',
      id: 'position',
      terminal: 'bash',
      commande: POSITION,
      placeholder: `Quelle position après le read, dans chaque cas${N}?`,
      sortie: 'read -> 4, lseek(0, 0, SEEK_CUR) -> 4\nread -> 4, lseek(0, 0, SEEK_CUR) -> -1 (Illegal seek)',
      surligner: ['SEEK_CUR) -> 4', 'Illegal seek'],
      explication: `Sur le fichier, la position est **4**${N}: les 4 octets lus sont derrière. Sur le pipe, \`lseek\` échoue${N}: un pipe n'a pas de position, les octets lus en sont sortis et n'y reviendront pas. Le man de \`lseek\`, section ERRORS${N}: «${N}ESPIPE fd is associated with a pipe, socket, or FIFO.${N}» (\`Illegal seek\` est le message de ESPIPE.) Or ta fonction doit marcher sur stdin${N}: «${N}Make sure that your function works as expected both when reading a file and when reading from the standard input.${N}» Et stdin peut être un pipe. Le même man ajoute, sous Linux, «${N}using lseek() on a terminal device fails with the error ESPIPE${N}». Les deux sorties ont été mesurées à l'identique sur un Mac à puce Apple. Retiens${N}: ce que \`read\` a rendu ne peut pas être rendu au fd.`,
      verif: { commande: POSITION, attendu: '(?<![\\s\\S])read -> 4, lseek\\(0, 0, SEEK_CUR\\) -> 4\\nread -> 4, lseek\\(0, 0, SEEK_CUR\\) -> -1 \\(Illegal seek\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tout-lire', texte: "Pourquoi ne pas tout lire d'abord" },
    {
      type: 'texte',
      texte: `Tout lire au premier appel, puis rendre les lignes une à une, éviterait la question. Le sujet l'exclut${N}: «${N}Don't read the whole file and then process each line.${N}» Et sur un pipe, «${N}tout${N}» n'existe pas encore quand ta fonction est appelée. Ici, l'écrivain envoie \`un\` et son \`\\n\`, attend 0,3 seconde, puis envoie \`deux\` et son \`\\n\`.`,
    },
    {
      type: 'prediction',
      id: 'ecrivain',
      terminal: 'bash',
      commande: ECRIVAIN,
      placeholder: `Combien de read, et que rend chacun${N}?`,
      sortie: 'read -> 3 [un\n]\nread -> 5 [deux\n]\nread -> 0 []',
      surligner: ['read -> 3 [un\n]'],
      explication: `Le premier \`read\` rend \`un\\n\` alors que l'écrivain n'a pas fini${N}: la première ligne est complète, et le sujet dit «${N}If you encounter a new line, you have to return the current line.${N}» Une fonction qui attendrait le 0 de la fin avant de rendre \`un\\n\` ferait attendre son appelant aussi longtemps que l'écrivain${N}: 0,3 seconde ici, sans limite pour un programme qui écrit sans fin ou pour toi au clavier. Sur un fichier, la fin est déjà là${N}; sur stdin, rien ne la garantit.`,
      verif: { commande: ECRIVAIN, attendu: '(?<![\\s\\S])read -> 3 \\[un\\n\\]\\nread -> 5 \\[deux\\n\\]\\nread -> 0 \\[\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tripouille', texte: `«${N}Lire peu${N}» selon un tester` },
    {
      type: 'texte',
      texte: `Le sujet dit «${N}Try to${N}», pas «${N}must${N}». Le tester de Tripouille en fait pourtant un contrôle. Son fichier \`42_with_nl\` fait 43 octets${N}: 41 chiffres et un \`\\n\` (la première ligne, 42 octets), puis un \`1\` seul. Compilé avec \`BUFFER_SIZE=42\`, il appelle ta fonction et attend la première ligne${N}; puis il lit **lui-même** un octet sur le fd, avec \`read(fd, &c, 1)\`, et vérifie que c'est \`'1'\`${N}; enfin, il attend \`NULL\` de ta fonction. Avec un autre \`BUFFER_SIZE\`, il attend simplement \`"1"\` puis \`NULL\` de ta fonction.`,
    },
    {
      type: 'texte',
      texte: `Si ta fonction a lu ne serait-ce qu'un octet de plus que la première ligne avant de la rendre, le \`1\` n'est plus dans le fd et le \`read\` du tester ne le trouve pas. C'est l'**interprétation** d'un tester, pas une règle écrite dans le sujet${N}: elle s'appuie sur «${N}If you encounter a new line, you have to return the current line.${N}» Mieux vaut la respecter, et savoir dire pourquoi. Le cas d'une ligne qui fait exactement \`BUFFER_SIZE\` octets, ou un de plus, ou un de moins, revient à la page [BUFFER_SIZE](/comprendre/get_next_line/buffer-size).`,
    },

    { type: 'titre', id: 'modifie', texte: 'Un fichier modifié pendant la lecture' },
    {
      type: 'texte',
      texte: `\`read\` copie dans ton tampon ce que contient le fichier **au moment de l'appel**. Ce programme écrit \`abc\\ndef\\n\` (8 octets) dans \`f\`, l'ouvre en lecture, fait un \`read\` de \`n\` octets, puis tronque le fichier à 0 octet (\`ftruncate\`) et refait un \`read\`. On le lance avec \`n\` = 4, puis 64.`,
    },
    {
      type: 'prediction',
      id: 'troncature',
      terminal: 'bash',
      commande: MODIF,
      placeholder: `Que rend le read d'après la troncature, avec 4 et avec 64${N}?`,
      sortie: 'avant : read -> 4 [abc\n]\napres troncature : read -> 0\navant : read -> 8 [abc\ndef\n]\napres troncature : read -> 0',
      surligner: [],
      explication: `Après la troncature, \`read\` rend 0 dans les deux cas${N}: «${N}If the file offset is at or past the end of file, no bytes are read, and read() returns zero.${N}» Mais avec 4, \`def\\n\` n'avait jamais été lu${N}: il a disparu avec la troncature. Avec 64, il avait été copié dans le tampon **avant**, et la troncature n'y a rien changé. Même fichier, même modification au même moment${N}: les octets que le programme a en main dépendent de la taille de ses \`read\`. Les \`read\` du programme, eux, sont définis${N}; c'est pour cela que le sujet déclare un comportement indéfini pour get_next_line${N}: «${N}get_next_line() exhibits undefined behavior if the file associated with the file descriptor is modified after the last call, while read() has not yet reached the end of the file.${N}» Rien n'est exigé de ta fonction dans ce cas.`,
      verif: { commande: MODIF, attendu: '(?<![\\s\\S])avant : read -> 4 \\[abc\\n\\]\\napres troncature : read -> 0\\navant : read -> 8 \\[abc\\ndef\\n\\]\\napres troncature : read -> 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'question', texte: 'La question que tu dois résoudre' },
    {
      type: 'texte',
      texte: `Rassemble ce que tu as vu. Un \`read\` rend un bloc qui peut contenir la fin de la ligne demandée **et** le début de la suivante, ou plusieurs lignes entières. Ta fonction doit rendre une ligne, pas plus, dès que son \`\\n\` est arrivé. Ce qui a été lu ne retourne pas dans le fd${N}: \`lseek\` est interdit, et impossible sur un pipe. Et il ne faut pas lire plus que nécessaire.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Quand un bloc lu contient plus que la ligne demandée, où vont les octets en trop, et qui s'en souvient au prochain appel${N}?** Cette page ne répond pas, et aucune autre ne le fera${N}: ta réponse, c'est l'algorithme que ton README doit expliquer et justifier («${N}A detailed explanation and justification of the algorithm selected for this project must also be included.${N}»). Avant d'y répondre, lis [Les variables static](/comprendre/get_next_line/variables-static).`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 2 read\`, relis le deuxième paragraphe de DESCRIPTION (la position qui avance)${N}; dans \`man 2 lseek\`, lis ERRORS (ESPIPE) et NOTES. En ligne, la version du banc${N}: [read(2)](https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html), [lseek(2)](https://manpages.ubuntu.com/manpages/jammy/man2/lseek.2.html).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'papier', texte: 'Sur papier, avec BUFFER_SIZE = 4' },
    {
      type: 'texte',
      texte: `Prends le fichier \`lignes\`${N}: \`un\\n\\ndeux\\ntrois\`, 14 octets. Ta fonction doit rendre \`"un\\n"\`, \`"\\n"\`, \`"deux\\n"\`, \`"trois"\`, puis \`NULL\` (la page [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier) dit pourquoi). Avant de lancer quoi que ce soit, fais l'exercice sur une feuille.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Découpe le fichier en blocs', texte: `Écris ce que rend chaque \`read(fd, buf, 4)\`, jusqu'au 0.` },
        { titre: 'Place les lignes', texte: `Pour chaque ligne à rendre, entoure le bloc où se trouve son dernier octet. Quels blocs contiennent plus d'une fin de ligne${N}? Lequel n'en contient aucune${N}?` },
        { titre: 'Appel par appel', texte: `Pour chacun des cinq appels, note quels \`read\` ont déjà eu lieu, et si la ligne à rendre est déjà entièrement lue. Quand elle l'est, où sont ses octets${N}? C'est la question de la page${N}: réponds-y avant d'écrire ton code.` },
      ],
    },
    {
      type: 'prediction',
      id: 'blocs-lignes',
      terminal: 'bash',
      commande: PAPIER,
      placeholder: 'Les blocs que tu as écrits sur ta feuille',
      sortie: 'read -> 4 [un\n\n]\nread -> 4 [deux]\nread -> 4 [\ntro]\nread -> 2 [is]\nread -> 0 []',
      surligner: ['[un\n\n]', '[deux]'],
      explication: `Quatre blocs et un 0. Le premier contient **deux** lignes entières, \`un\\n\` et \`\\n\`. Le deuxième, \`deux\`, n'a aucun \`\\n\`${N}: la ligne \`deux\\n\` se termine dans le troisième, qui commence aussi \`trois\`. La dernière ligne s'achève avec le 0, sans \`\\n\`. Compare avec ta feuille${N}; si tu t'es trompé, recompte les \`\\n\`, ce sont des octets comme les autres. Puis relance avec \`./bloc 1\` et \`./bloc 42\`${N}: ta fonction devra rendre les mêmes cinq résultats dans les trois cas.`,
      verif: { commande: PAPIER, attendu: '(?<![\\s\\S])read -> 4 \\[un\\n\\n\\]\\nread -> 4 \\[deux\\]\\nread -> 4 \\[\\ntro\\]\\nread -> 2 \\[is\\]\\nread -> 0 \\[\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fichier-tripouille', texte: 'Le fichier de Tripouille' },
    {
      type: 'texte',
      texte: `Recrée \`42_with_nl\`, à l'octet près${N}: \`printf '%s\\n1'\` écrit les 41 chiffres, un \`\\n\`, puis le \`1\`. Lis-le par blocs de 42, comme ta fonction compilée avec \`-D BUFFER_SIZE=42\`.`,
    },
    {
      type: 'prediction',
      id: 'quarante-deux',
      terminal: 'bash',
      commande: TRIPOUILLE,
      placeholder: `Que rend le premier read, et que reste-t-il dans le fd${N}?`,
      sortie: 'read -> 42 [01234567890123456789012345678901234567890\n]\nread -> 1 [1]\nread -> 0 []',
      surligner: ['read -> 42', 'read -> 1 [1]'],
      explication: `Le premier bloc s'arrête **juste** après le \`\\n\`${N}: il contient la première ligne entière, rien de plus. Le \`1\` est encore dans le fd${N}; c'est lui que le \`read(fd, &c, 1)\` du tester doit trouver. Ta fonction passe-t-elle ce contrôle${N}? Lance le tester avec ton code, ou écris un \`main\` qui fait la même chose${N}: un appel à ta fonction, puis un \`read\` d'un octet, puis un second appel, qui doit rendre \`NULL\`.`,
      verif: { commande: TRIPOUILLE, attendu: '(?<![\\s\\S])read -> 42 \\[01234567890123456789012345678901234567890\\n\\]\\nread -> 1 \\[1\\]\\nread -> 0 \\[\\]\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Dans get_next_line, un \`read\` vient de rendre \`ab\\nc\`. Peux-tu remettre le \`c\` dans le fd${N}?`,
      options: [
        `Oui${N}: \`lseek(fd, -1, SEEK_CUR)\` recule d'un octet`,
        `Non${N}: le sujet interdit \`lseek\`, et \`read\` ne recule pas`,
        `Non${N}: un \`read\` rend toujours une ligne entière`,
      ],
      bonne: 1,
      explication: `«${N}lseek() is forbidden.${N}» Et le prochain \`read\` reprend après le \`c\`, jamais avant${N}: la position a avancé de 4. Et un \`read\` rend des octets, pas des lignes${N}: \`ab\\nc\` le montre.`,
      revoir: 'arriere',
    },
    {
      question: `stdin est un pipe. Que rend \`lseek(0, 0, SEEK_CUR)\`${N}?`,
      options: [
        `0, la position du début du pipe`,
        `Le nombre d'octets déjà lus sur le pipe`,
        `-1, avec \`errno\` à ESPIPE (Illegal seek)`,
      ],
      bonne: 2,
      explication: `«${N}ESPIPE fd is associated with a pipe, socket, or FIFO.${N}» Un pipe n'a pas de position${N}: \`strerror\` affiche «${N}Illegal seek${N}».`,
      revoir: 'arriere',
    },
    {
      question: `\`BUFFER_SIZE=42\`, la première ligne fait 42 octets, \`\\n\` compris, et le premier \`read\` les a rendus. Combien de \`read\` de plus faut-il avant de la rendre${N}?`,
      options: [
        `Aucun${N}: la ligne et son \`\\n\` sont déjà lus`,
        `Un${N}: pour voir ce qui suit le \`\\n\``,
        `Autant qu'il en faut pour qu'un \`read\` rende 0`,
      ],
      bonne: 0,
      explication: `«${N}If you encounter a new line, you have to return the current line.${N}» Un \`read\` de plus prendrait le \`1\` que le tester de Tripouille s'attend à lire lui-même.`,
      revoir: 'tripouille',
    },
    {
      question: `Pourquoi ne pas lire tout le fichier au premier appel${N}?`,
      options: [
        `\`read\` ne peut rendre qu'un seul bloc par fd`,
        `Le sujet l'interdit, et sur stdin la fin peut tarder`,
        `\`malloc\` refuse d'allouer la taille d'un fichier`,
      ],
      bonne: 1,
      explication: `«${N}Don't read the whole file and then process each line.${N}» Sur un pipe ou au clavier, la fin n'arrive que quand l'écrivain s'arrête${N}: attendre la fin, c'est faire attendre l'appelant.`,
      revoir: 'tout-lire',
    },
  ],
  defi: `Un entraînement, plus long qu'une modification de soutenance ordinaire (le sujet la veut faisable «${N}within a few minutes${N}»)${N}: ajoute une fonction qui rend la ligne suivante **sans la consommer**, si bien que l'appel suivant à get_next_line rend la même ligne. Fais-le sans IA, et chronomètre-toi. Ça marche aussi sur la dernière ligne sans \`\\n\`, sur un fichier vide, avec \`BUFFER_SIZE=1\` et avec \`BUFFER_SIZE=10000000\`${N}? Si tu dois réécrire une grande partie de ta fonction, demande-toi ce que ton choix de départ rendait difficile.`,
  precedent: { slug: 'ligne-et-fin-de-fichier', titre: 'Ligne, dernière ligne et fichier vide' },
  suivant: { slug: 'variables-static', titre: 'Les variables static' },
}
