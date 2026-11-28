// Page « Fonctions variadiques et va_* » : matiere dans docs/ressources/ft_printf-carte.md, concept 2 et §2.3 (va_list, va_copy).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les valeurs arm64 et macOS viennent de la carte (et d'un passage sur horizon-libft-verif:22.04 et Apple clang 17) : elles restent hors des `verif`.
// Decision de l'auteur (carte §5.11) : renvoi a `man 3 stdarg` pour les macros, jamais a sa section d'exemples ; les fonctions d'exemple ne sont pas des printf.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SOMME = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

int	somme(int n, ...)
{
	va_list	ap;
	int		total;

	total = 0;
	va_start(ap, n);
	while (n-- > 0)
		total += va_arg(ap, int);
	va_end(ap);
	return (total);
}

int	main(void)
{
	printf("%d\\n", somme(3, 10, 20, 12));
	printf("%d\\n", somme(2, 10, 20, 12));
	printf("%d\\n", somme(0));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const COPIE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

void	deux_passes(int n, ...)
{
	va_list	ap;
	va_list	copie;
	int		i;

	va_start(ap, n);
	va_copy(copie, ap);
	i = 0;
	while (i++ < n)
		printf("%d ", va_arg(ap, int));
	printf("| ");
	i = 0;
	while (i++ < n)
		printf("%d ", va_arg(copie, int));
	printf("\\n");
	va_end(copie);
	va_end(ap);
}

int	main(void)
{
	deux_passes(3, 1, 2, 3);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const VALEUR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

int	lire_un(va_list ap)
{
	return (va_arg(ap, int));
}

void	par_valeur(int n, ...)
{
	va_list	ap;
	int		a;
	int		b;

	va_start(ap, n);
	a = lire_un(ap);
	b = lire_un(ap);
	va_end(ap);
	printf("%d puis %d\\n", a, b);
}

int	main(void)
{
	printf("sizeof(va_list) = %zu\\n", sizeof(va_list));
	par_valeur(2, 10, 20);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ADRESSE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

int	lire_un(va_list *ap)
{
	return (va_arg(*ap, int));
}

void	par_adresse(int n, ...)
{
	va_list	ap;
	int		a;
	int		b;

	va_start(ap, n);
	a = lire_un(&ap);
	b = lire_un(&ap);
	va_end(ap);
	printf("%d puis %d\\n", a, b);
}

int	main(void)
{
	par_adresse(2, 10, 20);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

export const fonctionsVariadiques: DocsPage = {
  projet: 'ft_printf',
  slug: 'fonctions-variadiques',
  titre: 'Fonctions variadiques et va_*',
  intro: `Après cette page, tu sauras ce que veulent dire les trois points de \`int ft_printf(const char *, ...);\`, comment les quatre macros \`va_*\` lisent les arguments un par un, et pourquoi un \`va_list\` passé à une autre fonction ne se comporte pas pareil au cluster et sur un Mac à puce Apple.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man 3 stdarg'],
  comprendre: [
    { type: 'titre', id: 'trois-points', texte: 'Trois points, et la fonction ne sait rien' },
    {
      type: 'texte',
      texte: `Le prototype que le sujet te donne finit par \`...\`${N}: \`ft_printf\` est une **fonction variadique**. Elle a au moins un paramètre nommé (ici le format), puis un nombre quelconque d'arguments de types quelconques. La DESCRIPTION de \`man 3 stdarg\` le dit en une phrase${N}: ces macros servent à parcourir des arguments «${N}whose number and types are not known to the called function${N}».`,
    },
    {
      type: 'texte',
      texte: `C'est le point à retenir${N}: la fonction appelée **ne sait pas** combien d'arguments elle a reçus, ni de quel type. Rien dans le langage ne le lui dit. C'est le paramètre nommé qui porte cette information, selon une convention que la fonction choisit${N}: pour \`printf\`, le format${N}; pour une fonction qui fait une somme, un simple compteur. Si l'appelant ment, la fonction le croit.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Tu connais déjà une fonction variadique${N}: \`printf\` lui-même. Les exemples de cette page sont des **sommes**, pas des printf${N}: le but est de comprendre les macros, pas d'écrire ton projet à ta place.`,
    },

    { type: 'titre', id: 'macros', texte: 'Les quatre macros' },
    {
      type: 'texte',
      texte: `\`<stdarg.h>\` fournit un type, \`va_list\`, et quatre macros. Ce sont les quatre \`va_*\` de la liste des fonctions autorisées du sujet. Le détail est dans la DESCRIPTION de \`man 3 stdarg\`${N}; en résumé${N}:`,
    },
    {
      type: 'texte',
      texte: `- \`va_start(ap, last)\` prépare \`ap\`, où \`last\` est **le dernier paramètre nommé** («${N}the last argument of which the calling function knows the type${N}»). Il vient en premier.
- \`va_arg(ap, type)\` rend l'argument suivant, lu comme un \`type\`, et **avance**${N}: «${N}Each call to va_arg() modifies ap so that the next call returns the next argument.${N}» Pense à \`ap\` comme à un curseur qui ne recule jamais.
- \`va_end(ap)\` termine, et doit être appelé «${N}in the same function${N}» que le \`va_start\` correspondant.
- \`va_copy(dest, src)\` crée un second curseur, placé au même endroit que le premier.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Rien ne t'empêche de lire trop loin ni de lire le mauvais type. Le man est clair${N}: «${N}If there is no next argument, or if type is not compatible with the type of the actual next argument (as promoted according to the default argument promotions), random errors will occur.${N}» À l'exécution, rien ne le signale${N}: pas de valeur spéciale, pas de message, un comportement indéfini. Ce que veut dire «${N}as promoted${N}» est le sujet de la page suivante, [Ce qui arrive dans ...${N}: promotions et types](/comprendre/ft_printf/promotions-et-types).`,
    },

    { type: 'titre', id: 'copie', texte: 'Deux passes sur les mêmes arguments' },
    {
      type: 'texte',
      texte: `Le curseur ne recule pas. Pour relire les arguments, tu as deux options décrites par le man${N}: refaire un \`va_start\` après le \`va_end\` («${N}Multiple traversals of the list, each bracketed by va_start() and va_end() are possible.${N}»), ou faire une copie du curseur avec \`va_copy\`. Ce programme lit trois \`int\` avec \`ap\`, puis les relit avec une copie prise avant la première lecture.`,
    },
    {
      type: 'prediction',
      id: 'va-copy',
      terminal: 'bash',
      commande: COPIE,
      placeholder: 'Ce que deux_passes affiche de chaque côté de la barre',
      sortie: '1 2 3 | 1 2 3 ',
      surligner: ['| 1 2 3'],
      explication: `La copie a été prise **avant** que \`ap\` avance${N}: elle repart du premier argument, et les deux passes lisent \`1 2 3\`. Chaque \`va_copy\` a son propre \`va_end\`, dans la même fonction. Pourquoi ne pas écrire \`copie = ap;\`${N}? Parce que \`va_list\` n'est pas le même type partout${N}: le man cite des systèmes où c'est un **tableau**, et un tableau ne s'affecte pas. \`va_copy\` marche sur tous. Le sujet l'autorise, il ne t'oblige pas à t'en servir.`,
      verif: { commande: COPIE, attendu: '(?<![\\s\\S])1 2 3 \\| 1 2 3 \\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'passer', texte: 'Passer un va_list à une autre fonction' },
    {
      type: 'texte',
      texte: `Dès que ton code a plusieurs fonctions, la question se pose${N}: une fonction d'aide peut-elle lire des arguments dans le \`va_list\` de l'appelant${N}? Le man répond pour le cas où tu passes \`ap\` **par valeur**${N}: «${N}If ap is passed to a function that uses va_arg(ap,type), then the value of ap is undefined after the return of that function.${N}» Après l'appel, l'appelant ne peut plus compter sur son \`ap\`${N}: ni qu'il a avancé, ni qu'il n'a pas bougé.`,
    },
    {
      type: 'texte',
      texte: `Pourquoi «${N}undefined${N}» plutôt qu'une règle${N}? Parce que \`va_list\` n'a pas la même forme selon la machine. Voici ce qu'on mesure sur trois machines, avec \`sizeof(va_list)\`${N}:
- **Linux x86_64** (les postes du cluster)${N}: un **tableau** d'une structure, 24 octets. Passé en paramètre, un tableau devient un pointeur${N}: la fonction appelée travaille sur le curseur de l'appelant et le fait avancer.
- **Linux arm64**${N}: une **structure** de 32 octets, copiée à l'appel. La fonction appelée fait avancer sa copie${N}; celle de l'appelant ne bouge pas.
- **macOS** (Mac à puce Apple)${N}: un \`char *\` de 8 octets, copié lui aussi, avec le même effet.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Conséquence${N}: un code qui passe \`ap\` par valeur et compte sur son avancée **marche au cluster et casse sur un Mac à puce Apple**, ou l'inverse. Les deux comportements sont permis, puisque le résultat est indéfini. Le standard C, lui, autorise explicitement l'autre façon de faire${N}: passer **l'adresse** de la liste (un \`va_list *\`), après quoi l'appelant peut continuer à s'en servir (N1570, note 253 de la section 7.16). Tu le testes dans l'onglet Essaie.`,
    },
    {
      type: 'texte',
      texte: `Pour aller plus loin${N}: le chapitre [Variadic Functions du Beej's Guide to C](https://beej.us/guide/bgc/html/split/variadic-functions.html) refait tout ça sur une somme, et la page [va_copy de cppreference](https://en.cppreference.com/w/c/variadic/va_copy) donne les règles exactes du standard.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'curseur', texte: 'Le curseur, pas à pas' },
    {
      type: 'texte',
      texte: `Trois programmes, à prédire avant de les lancer. Ils s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais. Ce sont des sommes et des lectures d'\`int\`, rien qui ressemble à un printf.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Une somme',
          texte: `\`somme(n, ...)\` additionne \`n\` arguments \`int\`. Le deuxième appel passe trois nombres mais annonce \`n = 2\`${N}; le troisième n'en passe aucun.`,
          prediction: {
            id: 'somme',
            terminal: 'bash',
            commande: SOMME,
            placeholder: 'Les trois sommes, une par ligne',
            sortie: '42\n30\n0',
            surligner: ['30'],
            explication: `\`10 + 20 + 12 = 42\`. Avec \`n = 2\`, la fonction lit deux arguments et s'arrête${N}: \`30\`. Le \`12\` est bien passé, mais rien ne le signale à la fonction${N}; elle ne lit que ce que \`n\` lui dit. Avec \`n = 0\`, la boucle ne tourne pas et \`va_arg\` n'est jamais appelé. Le cas inverse, \`n\` plus grand que le nombre d'arguments, ferait lire au-delà du dernier${N}: «${N}random errors${N}».`,
            verif: { commande: SOMME, attendu: '(?<![\\s\\S])42\\n30\\n0\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Passer ap par valeur',
          texte: `\`lire_un(va_list ap)\` lit un \`int\` dans la liste qu'on lui donne. \`par_valeur\` l'appelle deux fois avec son propre \`ap\`, sur les arguments \`10\` et \`20\`. Le programme affiche aussi \`sizeof(va_list)\`. Prédis pour la machine où tu le lances.`,
          prediction: {
            id: 'par-valeur',
            terminal: 'bash',
            commande: VALEUR,
            placeholder: 'La taille de va_list, puis les deux valeurs lues',
            sortie: 'sizeof(va_list) = 24\n10 puis 20',
            surligner: ['24', '10 puis 20'],
            explication: `Sur Linux x86_64, \`va_list\` est un tableau de 24 octets${N}: \`lire_un\` reçoit en fait un pointeur vers le curseur de \`par_valeur\` et le fait avancer, donc le second appel lit \`20\`. Le même programme, lancé ailleurs, donne \`32\` et \`10 puis 10\` sur Linux arm64, \`8\` et \`10 puis 10\` sur un Mac à puce Apple${N}: chaque appel avance une copie, et l'original reste sur \`10\`. Aucune de ces sorties n'est «${N}la bonne${N}»${N}: le man dit que \`ap\` est indéfini après l'appel. \`10 puis 20\` ici est un résultat de plateforme, pas une garantie.`,
            verif: { commande: VALEUR, attendu: '(?<![\\s\\S])sizeof\\(va_list\\) = 24\\n10 puis 20\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: "Passer l'adresse de ap",
          texte: `Même programme, mais \`lire_un\` reçoit \`va_list *ap\` et lit avec \`va_arg(*ap, int)\`${N}; \`par_adresse\` lui passe \`&ap\`.`,
          prediction: {
            id: 'par-adresse',
            terminal: 'bash',
            commande: ADRESSE,
            placeholder: 'Les deux valeurs lues',
            sortie: '10 puis 20',
            surligner: ['10 puis 20'],
            explication: `\`lire_un\` fait avancer le curseur de \`par_adresse\` lui-même, pas une copie${N}: le second appel lit \`20\`. Ici, le résultat ne dépend plus de la forme de \`va_list\`${N}: on obtient \`10 puis 20\` sur Linux x86_64, Linux arm64 et macOS, et le standard permet ce passage par adresse. Compare avec l'étape précédente${N}: même sortie au cluster, mais une seule des deux versions est garantie.`,
            verif: { commande: ADRESSE, attendu: '(?<![\\s\\S])10 puis 20\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Si tu as un Mac à puce Apple, lance le programme de l'étape 2 dessus${N}: tu verras \`8\` et \`10 puis 10\`. C'est la meilleure façon de te souvenir qu'un test qui passe au cluster ne prouve pas qu'un code est correct.`,
    },
  ],
  verifie: [
    {
      question: `Comment \`somme(int n, ...)\` sait-elle combien d'arguments elle a reçus${N}?`,
      options: [
        `Par \`va_start\`${N}: il compte les arguments et range le nombre dans \`ap\``,
        `Elle ne le sait pas${N}: elle se fie à \`n\`, que l'appelant doit donner juste`,
        `Par \`va_arg\`${N}: il renvoie \`NULL\` après le dernier argument`,
        `Par le compilateur${N}: il ajoute un argument caché avec le nombre`,
      ],
      bonne: 1,
      explication: `«${N}whose number and types are not known to the called function${N}»${N}: rien ne dit à la fonction combien d'arguments elle a. Elle croit son paramètre nommé. Lire après le dernier argument ne renvoie rien de spécial${N}: c'est un comportement indéfini.`,
      revoir: 'trois-points',
    },
    {
      question: `Peut-on appeler \`va_end(ap)\` dans une autre fonction que celle qui a fait \`va_start(ap, ...)\`${N}?`,
      options: [
        `Non${N}: le man exige le \`va_end\` dans la même fonction que le \`va_start\``,
        `Oui${N}: il suffit de passer \`ap\` par adresse à cette autre fonction`,
        `Oui${N}: \`va_end\` est facultatif, son emplacement ne compte pas`,
        `Seulement sur Linux${N}: ailleurs, le compilateur le refuse`,
      ],
      bonne: 0,
      explication: `«${N}Each invocation of va_start() must be matched by a corresponding invocation of va_end() in the same function.${N}» La même règle vaut pour \`va_copy\` et son \`va_end\`.`,
      revoir: 'macros',
    },
    {
      question: `Une fonction d'aide reçoit \`va_list ap\` par valeur et fait \`va_arg\`. Au cluster, l'appelant voit sa liste avancer. Qu'en conclure${N}?`,
      options: [
        `Que c'est garanti${N}: le standard fait avancer la liste de l'appelant`,
        `Que c'est une erreur${N}: gcc la refuse sous \`-Werror\``,
        `Rien de général${N}: après l'appel, la liste de l'appelant est indéfinie`,
        `Que \`va_list\` est un \`char *\`${N}: un pointeur copié fait avancer l'original`,
      ],
      bonne: 2,
      explication: `Le man dit que \`ap\` est «${N}undefined after the return of that function${N}». Sur Linux x86_64, \`va_list\` est un tableau qui se passe comme un pointeur, d'où l'avancée${N}; sur un Mac à puce Apple, c'est un \`char *\` copié, et la liste de l'appelant ne bouge pas.`,
      revoir: 'passer',
    },
    {
      question: `Après \`va_copy(copie, ap)\`, où commence la lecture de \`copie\`${N}?`,
      options: [
        'Au premier argument variable, quoi que \`ap\` ait déjà lu',
        'Après le dernier argument, comme après un \`va_end\`',
        `Au point où était \`ap\` au moment de la copie`,
        `Au paramètre nommé`,
      ],
      bonne: 2,
      explication: `\`va_copy\` copie l'état du curseur${N}: le man le décrit comme un \`va_start\` suivi du même nombre de \`va_arg\` que pour atteindre l'état de \`ap\`. Dans \`deux_passes\`, la copie est prise avant toute lecture, d'où les deux \`1 2 3\`.`,
      revoir: 'copie',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter \`ft_dprintf(int fd, const char *, ...)\`, qui écrit la même chose que \`ft_printf\` mais sur le descripteur \`fd\`. Fais-le dans ton ft_printf, sans IA et sans dupliquer ton code${N}: combien de fonctions as-tu dû modifier pour que la liste d'arguments arrive au bon endroit, et ton code se comporterait-il pareil sur un Mac à puce Apple${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'promotions-et-types', titre: `Ce qui arrive dans ...${N}: promotions et types` },
}
