// Page « Mémoire, références et pointeurs » : matiere dans docs/ressources/cpp-carte.md, concept 3 et annexe A (ordre, deltab, deltab_int, newint, locale).
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4, valgrind 3.18, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.B.1 et 5.B.2) : jouet `Jeton` sans nom ni fonction qui l'annonce, aucune fonction qui le cree ; tableaux de `int` et de
// `std::string`, jamais d'objets nommes en serie ; reference et pointeur sur des `int`, sans adresse affichee ; la regle reference ou pointeur
// est donnee par les proprietes, pour des parametres, jamais pour un attribut ; aucun lien avec un exercice.
// Comportements indefinis (carte 5.A.9) : seules les lignes de valgrind et de la glibc sont verifiees, par des regex larges.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const JETON = `cd "$(mktemp -d)" && cat > jeton.cpp <<'EOF'
#include <iostream>

class Jeton
{
public:
	Jeton() { std::cout << "jeton pris" << std::endl; }
	~Jeton() { std::cout << "jeton rendu" << std::endl; }
};

int	main()
{
	Jeton	*garde;

	{
		Jeton	local;
		garde = new Jeton;
		std::cout << "-- fin du bloc" << std::endl;
	}
	std::cout << "-- apres le bloc" << std::endl;
#ifdef OUBLI
	(void)garde;
#else
	delete garde;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 jeton.cpp && ./a.out
echo "== OUBLI"
c++ -Wall -Wextra -Werror -std=c++98 -g -DOUBLI jeton.cpp && valgrind --leak-check=full ./a.out 2>&1 | grep -oE '^jeton .*|^-- .*|definitely lost: .*'`

const TABLEAU = `cd "$(mktemp -d)" && cat > tab.cpp <<'EOF'
#include <string>

int	main()
{
#ifdef CHAINES
	std::string	*t = new std::string[3];
#else
	int			*t = new int[3];
#endif
#ifdef BON
	delete[] t;
#else
	delete t;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -g tab.cpp && ./a.out && echo "exit $?"
valgrind ./a.out 2>&1 | grep -oE 'Mismatched free\\(\\) / delete / delete \\[\\]|ERROR SUMMARY: [0-9]+ errors'
c++ -Wall -Wextra -Werror -std=c++98 -DCHAINES tab.cpp 2>&1 | grep -o 'error: .*' | uniq
c++ -Wall -Wextra -Werror -std=c++98 -g -DBON tab.cpp && valgrind ./a.out 2>&1 | grep -oE 'All heap blocks were freed.*|ERROR SUMMARY: [0-9]+ errors'`

const NEWINT = `cd "$(mktemp -d)" && cat > newint.cpp <<'EOF'
#include <iostream>

int	main()
{
	int	*a = new int();

	std::cout << "new int() : " << *a << std::endl;
#ifdef SANS_PARENTHESES
	int	*b = new int;
	if (*b == 0)
		std::cout << "zero" << std::endl;
	delete b;
#endif
	delete a;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 newint.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -g -DSANS_PARENTHESES newint.cpp && valgrind ./a.out 2>&1 | grep -oE 'Conditional jump or move depends on uninitialised value\\(s\\)' | uniq`

const REFERENCE = `cd "$(mktemp -d)" && cat > ref.cpp <<'EOF'
#include <iostream>
#include <cstddef>

int	main()
{
	int	a = 1;
	int	b = 2;
	int	&r = a;
	int	*p = &a;

	r = b;
	p = &b;
	*p = 3;
	std::cout << "a=" << a << " b=" << b << " r=" << r << std::endl;
	p = NULL;
	if (p == NULL)
		std::cout << "p ne designe rien" << std::endl;
#ifdef SANS_INIT
	int	&s;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 ref.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DSANS_INIT ref.cpp 2>&1 | grep 'not initialized'`

const PROPRIETE = `cd "$(mktemp -d)" && cat > prop.cpp <<'EOF'
#include <iostream>

void	afficher(int *p)
{
	std::cout << "valeur : " << *p << std::endl;
#ifdef LIBERE
	delete p;
#endif
}

int	main()
{
	int	*n = new int(7);

	afficher(n);
	delete n;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 prop.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DLIBERE prop.cpp && ./a.out 2>&1; echo "exit $?"`

const LOCALE = `cd "$(mktemp -d)" && cat > locale.cpp <<'EOF'
int	*mauvais()
{
	int	x = 42;

	return (&x);
}

int	main() { return (mauvais() != 0); }
EOF
c++ -Wall -Wextra -Werror -std=c++98 locale.cpp 2>&1 | grep 'error'`

export const memoireReferencesPointeurs: DocsPage = {
  projet: 'cpp',
  slug: 'memoire-references-pointeurs',
  titre: 'Mémoire, références et pointeurs',
  intro: `Après cette page, tu sauras quand un objet est détruit selon qu'il vit sur la pile ou sur le tas, pourquoi \`new[]\` va avec \`delete[]\` et ce qui arrive quand on se trompe, ce que changent les parenthèses de \`new int()\`, ce qui distingue une référence d'un pointeur, et pourquoi chaque bloc alloué doit avoir un seul responsable de sa libération.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'classes-et-encapsulation', titre: 'Classes et encapsulation' },
  mans: ['man valgrind'],
  comprendre: [
    { type: 'titre', id: 'pile-et-tas', texte: 'La pile et le tas' },
    {
      type: 'texte',
      texte: `Le sous-titre du module 01 annonce le programme${N}: «${N}Memory allocation, pointers to members, references and switch statements${N}». Un objet déclaré dans un bloc (\`Jeton local;\`) vit sur la **pile**${N}: il est créé à sa déclaration et détruit automatiquement à la fin du bloc, destructeur compris. Un objet créé par \`new\` vit sur le **tas**${N}: il reste en vie jusqu'au \`delete\` qui le détruit, quel que soit le bloc où il a été créé. \`new\` remplace \`malloc\` et appelle le constructeur${N}; \`delete\` remplace \`free\` et appelle le destructeur. Ici, \`Jeton\` affiche une ligne à sa construction et une à sa destruction${N}; avec \`-DOUBLI\`, le \`delete\` disparaît.`,
    },
    {
      type: 'prediction',
      id: 'jeton',
      terminal: 'bash',
      commande: JETON,
      placeholder: "L'ordre des lignes, puis ce qui manque avec -DOUBLI",
      sortie: 'jeton pris\njeton pris\n-- fin du bloc\njeton rendu\n-- apres le bloc\njeton rendu\n== OUBLI\njeton pris\njeton pris\n-- fin du bloc\njeton rendu\n-- apres le bloc\ndefinitely lost: 1 bytes in 1 blocks',
      surligner: ['-- fin du bloc\njeton rendu', 'definitely lost'],
      explication: `Le jeton \`local\` est rendu dès la fin du bloc, sans qu'aucune ligne ne le demande. Celui du tas survit au bloc, alors que le pointeur \`garde\` est la seule chose qui le relie au programme${N}: il n'est rendu qu'au \`delete\`. Sans \`delete\`, son destructeur n'est **jamais** appelé, même à la fin du programme, et valgrind compte le bloc comme perdu (1 octet${N}: la taille d'une classe sans attribut). Le C++ ne ramasse rien à ta place${N}; le sujet le rappelle dès ses règles communes${N}: «${N}Memory leakage occurs in C++ too.${N}»`,
      verif: { commande: JETON, attendu: '(?<![\\s\\S])jeton pris\\njeton pris\\n-- fin du bloc\\njeton rendu\\n-- apres le bloc\\njeton rendu\\n== OUBLI\\njeton pris\\njeton pris\\n-- fin du bloc\\njeton rendu\\n-- apres le bloc\\ndefinitely lost: \\d+ bytes in 1 blocks\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Comment choisir${N}? Le tas quand l'objet doit survivre au bloc ou à la fonction qui le crée, ou quand sa taille n'est connue qu'à l'exécution. La pile sinon${N}: elle ne coûte rien, et la destruction y est garantie, même si tu oublies, même si la fonction sort plus tôt que prévu. Chaque \`new\` ajoute une question à laquelle il faudra répondre${N}: où est le \`delete\`${N}? En soutenance, un choix de pile ou de tas se justifie${N}; «${N}c'est comme ça qu'on alloue en C++${N}» n'est pas une justification.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La pile et le tas sont les mêmes qu'en C. La page [malloc, calloc et à qui appartient la mémoire](/comprendre/libft/allocation-et-propriete) de libft et la page [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) de get_next_line expliquent \`malloc\`, \`free\` et la lecture d'un rapport de valgrind. En C++, \`malloc\` et \`free\` ne construisent ni ne détruisent rien, et le sujet les interdit (voir la [Vue d'ensemble](/comprendre/cpp/vue-ensemble)).`,
    },

    { type: 'titre', id: 'tableaux', texte: 'new[] va avec delete[]' },
    {
      type: 'texte',
      texte: `\`new T[n]\` alloue \`n\` objets d'un seul bloc et construit chacun${N}; il se libère par \`delete[]\`, qui détruit chacun puis rend le bloc. \`new T\` se libère par \`delete\`. Les crochets ne sont pas décoratifs${N}: ils disent au programme qu'il y a plusieurs objets à détruire. Le programme alloue un tableau de trois \`int\` et le libère par \`delete\` sans crochets, d'abord seul, puis sous valgrind${N}; puis le même tableau en \`std::string\` (\`-DCHAINES\`)${N}; puis la bonne paire (\`-DBON\`).`,
    },
    {
      type: 'prediction',
      id: 'tab',
      terminal: 'bash',
      commande: TABLEAU,
      placeholder: 'Ce que montre chaque ligne de commande',
      sortie: "exit 0\nMismatched free() / delete / delete []\nERROR SUMMARY: 1 errors\nerror: 'void operator delete(void*)' called on pointer '<unknown>' with nonzero offset 8 [-Werror=free-nonheap-object]\nAll heap blocks were freed -- no leaks are possible\nERROR SUMMARY: 0 errors",
      surligner: ['exit 0', 'Mismatched free() / delete / delete []', 'nonzero offset 8'],
      explication: `Pour des \`int\`, la faute ne se voit pas${N}: la compilation passe avec \`-Wall -Wextra -Werror\`, le programme sort avec 0. Seul valgrind la signale. Pour des \`std::string\`, qui ont un destructeur, g++ refuse de compiler${N}: il voit que le pointeur passé à \`delete\` ne désigne pas le début du bloc alloué. Avec g++, \`new[]\` range le nombre d'éléments juste avant le tableau (les 8 octets du décalage), pour que \`delete[]\` sache combien de destructeurs appeler${N}; \`delete\` sans crochets ne le lit pas. Sans \`-Werror\`, le même programme s'arrête sur une erreur de la glibc. C'est un comportement indéfini dans les deux cas${N}: ne compte ni sur le silence, ni sur le message. La règle tient en une ligne${N}: autant de \`delete[]\` que de \`new[]\`, autant de \`delete\` que de \`new\`.`,
      verif: { commande: TABLEAU, attendu: "(?<![\\s\\S])exit 0\\nMismatched free\\(\\) / delete / delete \\[\\]\\nERROR SUMMARY: 1 errors\\nerror: 'void operator delete\\(void\\*\\)' called on pointer '<unknown>' with nonzero offset \\d+ \\[-Werror=free-nonheap-object\\]\\nAll heap blocks were freed -- no leaks are possible\\nERROR SUMMARY: 0 errors\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Lance valgrind avant la soutenance, pas pendant${N}: \`c++ -g\`, puis \`valgrind --leak-check=full ./a.out\`, et lis la fin du rapport.`,
    },

    { type: 'titre', id: 'new-int', texte: 'new int et new int()' },
    {
      type: 'texte',
      texte: `Le sujet du module 07 glisse une astuce${N}: «${N}Tip: Try to compile int * a = new int(); then display *a.${N}» Les parenthèses changent tout pour un type de base. \`new int\` réserve un \`int\` sans lui donner de valeur, comme une variable locale non initialisée${N}; \`new int()\` l'initialise à 0. Avec \`-DSANS_PARENTHESES\`, le programme lit un \`int\` alloué sans parenthèses.`,
    },
    {
      type: 'prediction',
      id: 'newint',
      terminal: 'bash',
      commande: NEWINT,
      placeholder: 'La valeur affichée, puis ce que dit valgrind',
      sortie: 'new int() : 0\nConditional jump or move depends on uninitialised value(s)',
      surligner: ['new int() : 0', 'uninitialised value(s)'],
      explication: `Avec parenthèses, 0, toujours. Sans, le compilateur ne dit rien, même avec \`-Werror\`${N}: il ne suit pas ce qui a été écrit dans le tas. Lire cette valeur est pourtant un comportement indéfini${N}: le programme peut afficher \`zero\` ou rien selon ce qui traînait en mémoire${N}; valgrind, lui, signale qu'un \`if\` a décidé sur une valeur jamais écrite. Pour une classe dont tu as écrit le constructeur par défaut, les parenthèses ne changent rien${N}: ce constructeur est appelé dans les deux cas.`,
      verif: { commande: NEWINT, attendu: '(?<![\\s\\S])new int\\(\\) : 0\\nConditional jump or move depends on uninitialised value\\(s\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'reference', texte: 'Référence contre pointeur' },
    {
      type: 'texte',
      texte: `Une **référence** est un autre nom pour un objet qui existe déjà${N}: \`int &r = a;\` fait de \`r\` un second nom de \`a\`. Le sujet du module 01 la présente ainsi${N}: «${N}this is simply another syntax for something you already do: address manipulation.${N}» Trois propriétés la séparent d'un pointeur${N}: elle doit être initialisée à sa déclaration${N}; elle ne peut pas désigner «${N}rien${N}»${N}; elle désigne le même objet jusqu'à sa disparition. Un pointeur peut valoir \`NULL\`, changer de cible, et doit être testé avant d'être suivi. Le programme fait les mêmes gestes avec les deux${N}: une affectation à la référence, puis une au pointeur, puis une écriture à travers le pointeur.`,
    },
    {
      type: 'prediction',
      id: 'ref',
      terminal: 'bash',
      commande: REFERENCE,
      placeholder: 'Les valeurs de a, b et r, puis ce que dit -DSANS_INIT',
      sortie: "a=2 b=3 r=2\np ne designe rien\nref.cpp:19:18: error: 's' declared as reference but not initialized",
      surligner: ['a=2 b=3 r=2', 'declared as reference but not initialized'],
      explication: `\`r = b;\` ne fait pas de \`r\` un nom de \`b\`${N}: il copie la **valeur** de \`b\` dans \`a\`, que \`r\` désigne toujours. Aucune syntaxe ne permet de réattacher une référence. \`p = &b;\`, au contraire, change la cible${N}: l'écriture suivante touche \`b\`. Le pointeur peut ensuite ne plus rien désigner, et le programme le vérifie${N}; une référence n'a pas d'état «${N}vide${N}» à tester. Sans initialisation, la référence est refusée dès la compilation. Dans une fonction, un paramètre \`int &x\` annonce que l'argument est un \`int\` qui existe et que la fonction peut le modifier${N}; \`int const &x\`, qu'elle le lit sans le copier${N}; \`int *x\`, que l'appelant peut aussi passer \`NULL\`, et la fonction doit alors le tester.`,
      verif: { commande: REFERENCE, attendu: "(?<![\\s\\S])a=2 b=3 r=2\\np ne designe rien\\nref\\.cpp:\\d+:\\d+: error: 's' declared as reference but not initialized\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Choisir entre les deux, c'est répondre à deux questions sur ce qui est désigné${N}: peut-il manquer${N}? doit-on pouvoir changer de cible en cours de route${N}? En soutenance, «${N}pourquoi ce choix${N}?${N}» attend une réponse tirée de ces propriétés, pas de l'habitude.`,
    },

    { type: 'titre', id: 'propriete', texte: 'Qui fait le delete' },
    {
      type: 'texte',
      texte: `Chaque bloc alloué doit avoir un **propriétaire**${N}: la partie du programme chargée d'appeler \`delete\`, une fois et une seule. Un pointeur ne dit rien de cela${N}: \`int *\` peut aussi bien désigner un bloc qu'on te confie qu'un bloc qu'on te prête. Une fonction ou une classe qui reçoit un pointeur doit donc savoir, et écrire en commentaire si besoin, si elle devient responsable de la libération. Ici, \`afficher\` reçoit un pointeur prêté${N}; avec \`-DLIBERE\`, elle le libère quand même, et \`main\` aussi.`,
    },
    {
      type: 'prediction',
      id: 'prop',
      terminal: 'bash',
      commande: PROPRIETE,
      placeholder: 'La sortie sans, puis avec -DLIBERE',
      sortie: 'valeur : 7\nvaleur : 7\nfree(): double free detected in tcache 2\nexit 134',
      surligner: ['double free detected', 'exit 134'],
      explication: `Deux propriétaires, deux \`delete\` sur le même bloc${N}: la glibc arrête le programme (exit 134, le signal \`SIGABRT\`). Le message exact dépend de la version de la glibc, et une double libération n'est pas toujours détectée${N}: c'est un comportement indéfini. Les deux fautes sont symétriques${N}: personne ne libère, c'est une fuite${N}; deux parties libèrent, c'est une double libération. La même erreur se cache dans une classe qui possède un pointeur et qu'on copie sans précaution${N}: la page [Forme canonique et opérateurs](/comprendre/cpp/forme-canonique-et-operateurs) la montre.`,
      verif: { commande: PROPRIETE, attendu: '(?<![\\s\\S])valeur : 7\\nvaleur : 7\\nfree\\(\\): double free detected[^\\n]*\\n(?:[^\\n]*Aborted[^\\n]*\\n)?exit 134\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Mettre le pointeur à \`NULL\` après \`delete\` ne protège que ce pointeur-là${N}: une copie de l'adresse ailleurs dans le programme désigne toujours un bloc rendu. Le remède est de savoir qui possède, pas d'effacer après coup. \`delete\` sur \`NULL\` ne fait rien, ce qui évite seulement de tester avant.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'variable-locale', texte: "L'adresse d'une variable locale" },
    {
      type: 'texte',
      texte: `Une fonction rend l'adresse de sa variable locale \`x\`. Avant de compiler, décide ce que vaudrait ce pointeur une fois la fonction terminée.`,
    },
    {
      type: 'prediction',
      id: 'locale',
      terminal: 'bash',
      commande: LOCALE,
      placeholder: 'Ce que dit le compilateur',
      sortie: "locale.cpp:5:17: error: address of local variable 'x' returned [-Werror=return-local-addr]\ncc1plus: all warnings being treated as errors",
      surligner: ['address of local variable'],
      explication: `\`x\` vit sur la pile de \`mauvais\`${N}: elle disparaît au retour, et l'adresse rendue ne désigne plus rien d'utilisable. g++ le voit ici parce que le cas est simple${N}; à travers un pointeur intermédiaire, il ne verrait rien. Même faute avec une fonction qui rend une **référence** vers une variable locale${N}: la référence survit, l'objet non. Si le résultat doit survivre à la fonction, rends une copie, ou alloue sur le tas et décide qui libérera.`,
      verif: { commande: LOCALE, attendu: "(?<![\\s\\S])locale\\.cpp:\\d+:\\d+: error: address of local variable 'x' returned \\[-Werror=return-local-addr\\]\\ncc1plus: all warnings being treated as errors\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'pile-ou-tas', texte: 'Pile ou tas, à toi de dire' },
    {
      type: 'texte',
      texte: `Pour chaque situation, décide pile ou tas, puis où se trouve le \`delete\` s'il en faut un${N}: un compteur utilisé dans une seule boucle${N}; un tampon de 64 octets utilisé dans une seule fonction${N}; une \`std::string\` lue sur l'entrée standard et gardée jusqu'à la fin de \`main\`. Reprends ensuite \`tab.cpp\`, remplace \`delete t;\` par \`delete[] t;\` sans \`-DBON\`, et vérifie sous valgrind que le rapport dit bien \`All heap blocks were freed\`.`,
    },
  ],
  verifie: [
    {
      question: `\`int *t = new int[10];\` Comment libérer ce tableau${N}?`,
      options: [`\`delete t;\``, `\`free(t);\``, `\`delete[] t;\``],
      bonne: 2,
      explication: `\`new[]\` va avec \`delete[]\`. \`delete t;\` compile sans un mot pour des \`int\`, et valgrind le signale («${N}Mismatched free() / delete / delete []${N}»).`,
      revoir: 'tableaux',
    },
    {
      question: `Un objet déclaré dans un bloc, sans \`new\`${N}: quand son destructeur est-il appelé${N}?`,
      options: [
        `À la fin du bloc, automatiquement`,
        `À la fin du programme`,
        `Jamais, sauf si on appelle \`delete\``,
      ],
      bonne: 0,
      explication: `Un objet de la pile est détruit à la fin de son bloc. C'est l'objet créé par \`new\` qui attend un \`delete\`, et qui n'est jamais détruit sans lui.`,
      revoir: 'pile-et-tas',
    },
    {
      question: `Que vaut \`*p\` après \`int *p = new int();\`${N}?`,
      options: [`Une valeur indéterminée`, `0`, `L'adresse de \`p\``],
      bonne: 1,
      explication: `Les parenthèses demandent une initialisation à 0. Sans elles, la valeur est indéterminée et valgrind signale sa lecture.`,
      revoir: 'new-int',
    },
    {
      question: `\`int &r = a;\` puis \`r = b;\`. Que s'est-il passé${N}?`,
      options: [
        `\`r\` désigne maintenant \`b\``,
        `La valeur de \`b\` a été copiée dans \`a\``,
        `Erreur de compilation${N}: une référence ne s'affecte pas`,
      ],
      bonne: 1,
      explication: `Une référence ne change jamais d'objet${N}: affecter à \`r\`, c'est affecter à \`a\`. Seul un pointeur peut changer de cible.`,
      revoir: 'reference',
    },
    {
      question: `Une fonction reçoit un \`int *\` alloué par l'appelant, qui le libère ensuite. La fonction appelle aussi \`delete\`${N}:`,
      options: [
        `Aucun problème, \`delete\` vérifie que le bloc est encore alloué`,
        `Une fuite`,
        `Une double libération, comportement indéfini`,
      ],
      bonne: 2,
      explication: `Deux propriétaires, deux \`delete\`${N}: au banc, «${N}double free detected${N}» et exit 134. Chaque bloc a un seul responsable de sa libération.`,
      revoir: 'propriete',
    },
  ],
  defi: `Le correcteur te montre une fonction qui alloue un \`int\` par \`new\`, s'en sert dans son corps et le libère avant de rendre la main. Réécris-la sans \`new\`${N}: qu'est-ce qui disparaît du code, et à quel moment la mémoire est-elle rendue maintenant${N}? Autre demande possible${N}: le correcteur remplace un \`delete[]\` par \`delete\` et te demande de prouver la faute, sans lire le code. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'classes-et-encapsulation', titre: 'Classes et encapsulation' },
  suivant: { slug: 'forme-canonique-et-operateurs', titre: 'Forme canonique et opérateurs' },
}
