// Page « Unicode et UTF-8 » : matiere dans docs/ressources/minitalk-carte.md, concept 9, sections 1.4, 2.1, 2.3, 5.A.12 et 5.B.4 (experience 11 de l'annexe A).
// Propres a cette page (pas dans la carte) : octets.c (strlen et chaque octet de « A€ » lu dans un char) et limite.c (`>= 128` sur un char refuse par -Wtype-limits sur x86_64).
// limite.c sur arm64 : deduit, verifie par `cc -funsigned-char` sur le banc amd64 (compile, le test vaut 1 pour é) ; jamais lance sur arm64.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, coreutils 8.32) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Toute commande `wc -m` fixe sa locale (LC_ALL=C.UTF-8 ou LC_ALL=C) : la sortie ne depend pas de la locale de l'hote. `od` et `wc -c` comptent des octets, sans locale.
// Citations : sujet v5.0 au mot pres (carte 1.4) ; la fiche (capture du 2022-12-23, carte 2.1) est etiquetee ; utf-8(7) relu dans le paquet manpages 5.10 de jammy (« Properties ») ; la section « Encoding » est seulement nommee.
// Limite anti-corrige (ruling 5.B.4) : « é ecrit en deux fois » est montre comme une propriete du terminal, suivi de « que faut-il changer ? » sans reponse ; aucune phrase ne relie les faits de la page a la reponse (ni recapitulatif, ni « pas du programme qui ecrit »), ni a la fin de message.
// Aucun decodage ni encodage d'UTF-8 (ni en C, ni en shell, ni en prose pas a pas) ; le tableau des formes d'octets n'est pas recopie (renvoi a man 7 utf-8) ; aucun lien entre bits et signaux ; la paire char / unsigned char n'est pas montree (renvoi a Octets et bits).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OCTETS = `for s in A é € 🙂; do printf '%s :' "$s"; printf '%s' "$s" | od -An -tx1; done`

const COMPTER = `printf 'é€🙂' | wc -c
printf 'é€🙂' | LC_ALL=C.UTF-8 wc -m
printf 'é€🙂' | LC_ALL=C wc -m`

const COUPE = `printf 'é€🙂' | head -c 4 | od -An -tx1
printf 'é€🙂' | head -c 4 | LC_ALL=C.UTF-8 wc -m`

const OCTETS_C = `cd "$(mktemp -d)" && cat > octets.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	size_t	i;

	if (argc != 2)
		return (1);
	printf("strlen = %zu\\n", strlen(argv[1]));
	i = 0;
	while (argv[1][i] != '\\0')
	{
		printf("%d\\n", argv[1][i]);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror octets.c -o octets && ./octets 'A€'`

const LIMITE = `cd "$(mktemp -d)" && cat > limite.c <<'EOF'
int	main(int argc, char **argv)
{
	(void)argc;
	return (argv[1][0] >= 128);
}
EOF
cc -Wall -Wextra -Werror -c limite.c 2>&1 | grep -o 'error: .*'`

const DEUX_FOIS = `printf '\\303'; printf '\\251'; printf '\\n'`

const OD_OCTAL = `printf 'é\\n' | LC_ALL=C od -An -tx1 -c`

const PHRASE = `printf 'ça va 🙂' | wc -c
printf 'ça va 🙂' | LC_ALL=C.UTF-8 wc -m`

export const unicodeUtf8: DocsPage = {
  projet: 'minitalk',
  slug: 'unicode-utf8',
  titre: 'Unicode et UTF-8',
  intro: `Après cette page, tu sauras lire les octets d'un caractère accentué ou d'un emoji, dire pourquoi \`wc -c\` et \`wc -m\` ne donnent pas le même nombre, pourquoi aucun octet nul ne se cache au milieu d'un caractère, et quelle question le bonus Unicode te pose.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'octets-et-bits', titre: 'Octets et bits' },
  mans: ['man 7 utf-8', 'man 7 unicode', 'man 7 locale', 'man 1 wc'],
  comprendre: [
    { type: 'titre', id: 'octets', texte: 'Un caractère, de un à quatre octets' },
    {
      type: 'texte',
      texte: `Le bonus du sujet tient en une ligne${N}: «${N}Unicode characters support!${N}» La feuille de correction (capture publique du 2022-12-23) précise${N}: «${N}Unicode characters are supported both by the client and the server.${N}» Avant de te demander ce que ça change pour ton projet, regarde ce qu'est un caractère Unicode une fois écrit dans un fichier ou passé en argument.`,
    },
    {
      type: 'texte',
      texte: `**Unicode** donne un numéro à chaque caractère${N}: \`U+0041\` pour \`A\`, \`U+00E9\` pour \`é\`, \`U+20AC\` pour \`€\`, \`U+1F642\` pour \`🙂\` (\`man 7 unicode\`). **UTF-8** est une façon d'écrire ces numéros avec des octets, celle de ton terminal et de presque tous les fichiers que tu ouvres. La page [Octets et bits](/comprendre/minitalk/octets-et-bits) a montré que \`é\` prend deux octets${N}; regarde les quatre caractères ci-dessus avec \`od\`.`,
    },
    {
      type: 'prediction',
      id: 'quatre-caracteres',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: 'Les octets de chaque caractère, en hexadécimal',
      sortie: 'A : 41\né : c3 a9\n€ : e2 82 ac\n🙂 : f0 9f 99 82',
      surligner: ['41', 'c3 a9', 'e2 82 ac', 'f0 9f 99 82'],
      explication: `Un, deux, trois et quatre octets. \`A\` garde son octet ASCII, \`41\`${N}: un fichier qui ne contient que de l'ASCII est déjà de l'UTF-8. Les trois autres n'ont que des octets de \`80\` ou plus, c'est-à-dire de 128 ou plus. Quatre, c'est le maximum pour Unicode${N}: «${N}Unicode characters can be only up to four bytes long in UTF-8${N}» (\`man 7 utf-8\`). Le \`printf '%s'\` ne met pas de retour à la ligne${N}: \`od\` ne voit que les octets du caractère.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])A :\\s*41\\né :\\s*c3 a9\\n€ :\\s*e2 82 ac\\n🙂 :\\s*f0 9f 99 82\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La section «${N}Encoding${N}» de \`man 7 utf-8\` donne le tableau des formes d'octets, dont la RFC 3629 garde les quatre premières pour Unicode. C'est une référence${N}: tu n'en as pas besoin pour lire les sorties de cette page.`,
    },

    { type: 'titre', id: 'compter', texte: 'Compter des octets ou des caractères' },
    {
      type: 'texte',
      texte: `\`wc\` sait compter les deux${N}: \`-c\` donne «${N}the byte counts${N}», \`-m\` «${N}the character counts${N}» (\`man 1 wc\`). Mais qu'est-ce qu'un caractère pour \`wc\`${N}? Il le demande à la **locale**, le réglage de langue de ton shell (\`man 7 locale\`). \`LC_ALL=C.UTF-8\` devant une commande la lance en UTF-8, \`LC_ALL=C\` dans la locale «${N}C${N}», où un octet est un caractère. Prédis les trois nombres pour \`é€🙂\`.`,
    },
    {
      type: 'prediction',
      id: 'wc-c-m',
      terminal: 'bash',
      commande: COMPTER,
      placeholder: 'Trois nombres : octets, caractères en UTF-8, caractères en locale C',
      sortie: '9\n3\n9',
      surligner: ['9', '3'],
      explication: `2 + 3 + 4 = 9 octets, que \`wc -c\` compte toujours de la même façon. En \`C.UTF-8\`, \`wc -m\` reconnaît 3 caractères. En locale \`C\`, il en compte 9${N}: il ne sait plus que ces octets vont ensemble. Le même fichier, la même commande, deux réponses${N}: «${N}combien de caractères${N}» n'a de sens qu'avec une locale. Sans \`LC_ALL\`, \`wc -m\` prend celle de ton terminal${N}; celle des postes du cluster, regarde-la toi-même (dernière partie de la page).`,
      verif: { commande: COMPTER, attendu: '(?<![\\s\\S])\\s*9\\n\\s*3\\n\\s*9\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un programme C qui n'appelle pas \`setlocale\` tourne dans la locale «${N}C${N}», comme le dit la page [Octets et classification](/comprendre/libft/octets-et-classification) de libft. Et \`strlen\`, lui, compte des octets.`,
    },
    {
      type: 'texte',
      texte: `Et si une suite d'octets est incomplète${N}? \`head -c 4\` ne garde que les 4 premiers octets de \`é€🙂\`${N}: les deux de \`é\`, puis les deux premiers des trois de \`€\`. Prédis ce que voient \`od\`, puis \`wc -m\` en UTF-8.`,
    },
    {
      type: 'prediction',
      id: 'coupe',
      terminal: 'bash',
      commande: COUPE,
      placeholder: 'Les 4 octets, puis le nombre de caractères en UTF-8',
      sortie: ' c3 a9 e2 82\n1',
      surligner: ['e2 82'],
      explication: `\`od\` montre les 4 octets${N}: rien n'a disparu. Mais \`wc -m\` ne compte qu'**un** caractère${N}: \`é\` est complet, \`e2 82\` n'est le début d'aucun caractère entier, et \`wc\` ne le compte pas. Un octet qui manque n'efface pas seulement un caractère${N}: il laisse des octets qui ne forment plus rien. Ce que ton terminal en affiche dépend de lui.`,
      verif: { commande: COUPE, attendu: '(?<![\\s\\S])\\s*c3 a9 e2 82\\n\\s*1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'nul', texte: 'Aucun octet nul au milieu' },
    {
      type: 'texte',
      texte: `Une chaîne C s'arrête au premier octet nul, \`'\\0'\`. Si un caractère UTF-8 pouvait contenir un octet \`00\`, \`strlen\` couperait la chaîne au milieu de ce caractère. \`man 7 utf-8\` répond${N}: les caractères au-delà de l'ASCII sont écrits avec des octets de \`0x80\` ou plus, «${N}so no ASCII byte can appear as part of another character and there are no problems with, for example, '\\0' or '/'.${N}» Vérifie-le avec \`octets.c\`, qui affiche \`strlen\` de son argument, puis la valeur de chaque octet rangé dans un \`char\`.`,
    },
    {
      type: 'prediction',
      id: 'octets-c',
      terminal: 'bash',
      commande: OCTETS_C,
      placeholder: 'strlen, puis la valeur de chaque octet de A€ dans un char',
      sortie: 'strlen = 4\n65\n-30\n-126\n-84',
      surligner: ['strlen = 4', '-30'],
      explication: `\`strlen\` vaut 4${N}: un octet pour \`A\`, trois pour \`€\`, et le \`'\\0'\` de fin n'est pas compté. Aucun octet de \`€\` ne vaut 0, la boucle les voit tous. \`strlen\` donne le même nombre que \`wc -c\`${N}: des octets, jamais des caractères. Le programme utilise \`printf\`, interdit dans ton rendu${N}: c'est un outil d'expérience.`,
      verif: { commande: OCTETS_C, attendu: '(?<![\\s\\S])strlen = 4\\n65\\n-30\\n-126\\n-84\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'signe', texte: 'Des octets négatifs' },
    {
      type: 'texte',
      texte: `Regarde les valeurs affichées par \`octets.c\`${N}: les trois octets de \`€\` y sont négatifs. Sur un Linux x86_64, la machine du cluster, \`char\` est signé, et un octet de 128 à 255 y vaut sa valeur moins 256${N}: \`e2\`, 226, y vaut 226 − 256 = −30. C'est vrai de **tous** les octets d'un caractère non ASCII, puisqu'ils valent tous \`0x80\` ou plus. Les pages [Octets et bits](/comprendre/minitalk/octets-et-bits) et [Octets et classification](/comprendre/libft/octets-et-classification) montrent la même chose avec \`é\`. Ici, une conséquence${N}: que pense gcc d'un test \`>= 128\` sur un \`char\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'limite',
      terminal: 'bash',
      commande: LIMITE,
      placeholder: 'Le programme compile-t-il avec -Wall -Wextra -Werror ?',
      sortie: 'error: comparison is always false due to limited range of data type [-Werror=type-limits]',
      surligner: ['comparison is always false'],
      explication: `gcc refuse de compiler${N}: un \`char\` signé va de −128 à 127, il n'atteint jamais 128, et \`-Wextra\` active l'avertissement \`-Wtype-limits\`, que \`-Werror\` change en erreur. Sur un Linux arm64, \`char\` est non signé. L'option \`-funsigned-char\` de gcc imite ce choix${N}: au banc amd64, le même fichier compile alors, et le test vaut 1 pour \`é\`. On peut s'attendre au même résultat sur un vrai arm64, sans l'y avoir lancé. Un même code source, deux comportements.`,
      verif: { commande: LIMITE, attendu: 'comparison is always false due to limited range of data type' },
    },

    { type: 'titre', id: 'terminal', texte: 'Le terminal assemble les octets' },
    {
      type: 'texte',
      texte: `Qui transforme \`c3 a9\` en \`é\` à l'écran${N}? C'est ton **terminal**, qui lit les octets et dessine les caractères. Pour le voir, écris les deux octets de \`é\` en deux fois, avec deux \`printf\` séparés. \`\\303\` et \`\\251\` sont \`c3\` et \`a9\` en octal${N}: chaque \`printf\` n'écrit qu'un seul octet, qui n'est pas à lui seul un caractère.`,
    },
    {
      type: 'prediction',
      id: 'deux-fois',
      terminal: 'bash',
      commande: DEUX_FOIS,
      placeholder: 'Ce qui s\'affiche, après deux écritures d\'un octet chacune',
      sortie: 'é',
      surligner: ['é'],
      explication: `Un \`é\` entier. Le terminal a reçu \`c3\`, a attendu la suite, puis a reçu \`a9\` et a dessiné le caractère. Il ne sait pas que les deux octets viennent de deux écritures${N}: il voit un flux d'octets, et c'est lui qui les regroupe. C'est une propriété du terminal. La vérification de cette page, elle, lit la sortie par un tube${N}: elle ne voit que les octets \`c3 a9\`, et c'est dans ton terminal que tu verras le \`é\`.`,
      verif: { commande: DEUX_FOIS, attendu: '(?<![\\s\\S])é\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'questions', texte: 'La question du bonus' },
    {
      type: 'texte',
      texte: `Le bonus demande que les caractères Unicode soient «${N}supported both by the client and the server${N}». Cette page te laisse les questions, sans réponse${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Caractères ou octets', texte: `Ton programme traite-t-il des caractères ou des octets${N}? Relis ton client et ton serveur avec cette question, ligne par ligne.` },
        { titre: 'Que faut-il changer', texte: `Que faut-il changer pour qu'un emoji arrive intact${N}? Réponds-toi avant de modifier une seule ligne.` },
        { titre: 'Le signe', texte: `Que se passe-t-il dans ton code pour un octet de 128 ou plus${N}?` },
        { titre: 'Le test', texte: `Avec quels messages le prouves-tu${N}? Un accent, un \`€\`, un emoji, puis un long message qui les mélange${N}; le [minitalk-Tester](https://github.com/ThibaudM13/minitalk-Tester) en envoie avec son option \`-b\`, à lancer **après** tes propres essais.` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'ta-locale', texte: 'La locale de ton terminal' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Lis ta locale',
          texte: `Sur ton poste du cluster puis sur ton ordinateur, affiche la locale de ton shell. Une valeur qui finit par \`UTF-8\` (ou \`utf8\`) veut dire que \`wc -m\` comptera des caractères UTF-8${N}; \`C\`, \`POSIX\` ou rien du tout, des octets.`,
          commande: { terminal: 'bash', commande: 'echo "LANG=$LANG LC_ALL=$LC_ALL"' },
        },
        {
          titre: 'Compte sans fixer la locale',
          texte: `Lance \`wc -m\` sans \`LC_ALL\` devant. Le résultat dépend de la ligne précédente${N}: 1 en UTF-8, 2 en locale «${N}C${N}». Que donne ton poste${N}? Ton correcteur aura-t-il la même locale que toi${N}?`,
          commande: { terminal: 'bash', commande: `printf 'é' | wc -m` },
        },
      ],
    },

    { type: 'titre', id: 'tes-messages', texte: 'Compter tes messages de test' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Une phrase mélangée',
          texte: `Prédis le nombre d'octets, puis de caractères, de \`ça va 🙂\` (deux espaces compris), en t'aidant des tailles vues plus haut.`,
          prediction: {
            id: 'phrase',
            terminal: 'bash',
            commande: PHRASE,
            placeholder: 'Deux nombres : octets, puis caractères en UTF-8',
            sortie: '11\n7',
            surligner: ['11', '7'],
            explication: `\`ç\` prend 2 octets, comme \`é\`${N}; \`a\`, \`v\`, \`a\` et les deux espaces en prennent 1 chacun${N}; \`🙂\` en prend 4${N}: 2 + 5 + 4 = 11 octets, pour 7 caractères. Garde ces deux nombres pour tes messages de test.`,
            verif: { commande: PHRASE, attendu: '(?<![\\s\\S])\\s*11\\n\\s*7\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Les octets d\'un emoji à toi',
          texte: `Choisis un emoji ou un caractère d'une autre écriture (\`ñ\`, \`ß\`, \`ж\`, \`中\`) et lis ses octets. Combien en a-t-il${N}?`,
          commande: { terminal: 'bash', commande: `printf '%s' '中' | od -An -tx1` },
        },
        {
          titre: 'Les mêmes octets en octal',
          texte: `\`od -c\` écrit chaque octet comme un caractère quand il peut, en octal sinon. En locale «${N}C${N}», prédis ses deux lignes pour \`é\` suivi d'un retour à la ligne, et retrouve les \`\\303\` et \`\\251\` de l'écriture en deux fois.`,
          prediction: {
            id: 'od-octal',
            terminal: 'bash',
            commande: OD_OCTAL,
            placeholder: 'Trois octets en hexadécimal, puis les mêmes avec -c',
            sortie: '  c3  a9  0a\n 303 251  \\n',
            surligner: ['303 251'],
            explication: `\`c3\` vaut 195, soit \`303\` en octal, et \`a9\` vaut 169, soit \`251\`${N}: ni l'un ni l'autre n'est un caractère imprimable à lui seul, \`od -c\` les écrit donc en octal. Le retour à la ligne, lui, a un nom, \`\\n\`. C'est la même écriture que celle de \`printf '\\303'\`.`,
            verif: { commande: OD_OCTAL, attendu: '(?<![\\s\\S])\\s*c3\\s+a9\\s+0a\\n\\s*303\\s+251\\s+\\\\n\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Combien d'octets pour \`€\` en UTF-8${N}?`,
      options: ['1', '2', '3'],
      bonne: 2,
      explication: `\`e2 82 ac\`${N}: trois octets, tous de \`0x80\` ou plus. \`é\` en prend 2, \`🙂\` 4.`,
      revoir: 'octets',
    },
    {
      question: `Que donne \`printf 'é€🙂' | wc -c\`${N}?`,
      options: ['3', '9', 'Ça dépend de la locale'],
      bonne: 1,
      explication: `2 + 3 + 4 = 9. \`wc -c\` compte des octets, quelle que soit la locale. C'est \`wc -m\` qui en dépend${N}: 3 en \`C.UTF-8\`, 9 en \`C\`.`,
      revoir: 'compter',
    },
    {
      question: `Un caractère non ASCII peut-il contenir l'octet \`0x00\` en UTF-8${N}?`,
      options: [`Oui, pour certains emojis`, `Non${N}: ses octets valent tous 0x80 ou plus`, `Oui, c'est ainsi que se termine un caractère de 4 octets`],
      bonne: 1,
      explication: `«${N}no ASCII byte can appear as part of another character and there are no problems with, for example, '\\0' or '/'.${N}» \`strlen\` voit donc toute la chaîne.`,
      revoir: 'nul',
    },
    {
      question: `Que vaut \`strlen("é€")\` dans un fichier source enregistré en UTF-8${N}?`,
      options: ['2', '5', 'Ça dépend de la locale du programme'],
      bonne: 1,
      explication: `\`strlen\` compte des octets jusqu'au \`'\\0'\`${N}: 2 pour \`é\`, 3 pour \`€\`. La locale change ce que \`wc -m\` appelle un caractère, pas le nombre d'octets d'une chaîne.`,
      revoir: 'nul',
    },
    {
      question: `Sur un Linux x86_64, avec \`char c\` qui contient un octet de \`€\`, que vaut le test \`c >= 128\`${N}?`,
      options: [`Toujours faux, et gcc le refuse en -Wall -Wextra -Werror`, `Toujours vrai`, `Vrai pour le premier octet seulement`],
      bonne: 0,
      explication: `Un \`char\` signé va de −128 à 127${N}: \`e2\` y vaut −30. \`-Wtype-limits\` le signale, \`-Werror\` en fait une erreur. Sur un Linux arm64, \`char\` est non signé et le test peut être vrai.`,
      revoir: 'signe',
    },
    {
      question: `\`printf '\\303'; printf '\\251'\` affiche \`é\`. Qui assemble les deux octets${N}?`,
      options: [`Le second \`printf\`, qui relit le premier`, `Le noyau, qui fusionne les deux écritures`, `Le terminal, qui lit un flux d'octets`],
      bonne: 2,
      explication: `Le terminal reçoit \`c3\`, attend la suite, reçoit \`a9\`, et dessine \`é\`.`,
      revoir: 'terminal',
    },
  ],
  defi: `Si tu as fait le bonus${N}: ton correcteur te demande que le serveur affiche, après chaque message, son nombre d'octets et son nombre de caractères. Fais-le dans ton minitalk, sans IA et sans \`printf\`, et chronomètre-toi${N}: pour \`é€🙂\`, tes deux nombres sont-ils ceux de \`wc -c\` et de \`LC_ALL=C.UTF-8 wc -m\`${N}?`,
  precedent: { slug: 'synchronisation-accuse-reception', titre: 'Se synchroniser' },
  suivant: null,
}
