// Page « Vue d'ensemble » : matiere dans docs/ressources/cpp-carte.md, sections 1, 2, 5 et concept 1. Les sorties sont celles de l'image amd64 du banc (g++ 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.B.1 et 5.B.2) : aucune classe d'exercice, aucune sortie d'exemple des sujets ; les jouets sont `Lampe` et des fonctions sans rapport. Le message `multiple definition` de l'editeur de liens contient un chemin /tmp aleatoire : la commande n'en garde que la partie stable (grep -o).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const VERSION = `c++ -dM -E -x c++ /dev/null | grep __cplusplus
c++ -std=c++98 -dM -E -x c++ /dev/null | grep __cplusplus`

const C98 = `cd "$(mktemp -d)" && cat > c98.cpp <<'EOF'
#include <string>

int	main()
{
#if CAS == 1
	auto n = 42;
	return n - 42;
#elif CAS == 2
	int *p = nullptr;
	return p != 0;
#else
	std::string s = std::to_string(42);
	return s.size() != 2;
#endif
}
EOF
for c in 1 2 3; do c++ -Wall -Wextra -Werror -DCAS=$c c98.cpp && echo "CAS=$c : compile"; done
for c in 1 2 3; do c++ -Wall -Wextra -Werror -std=c++98 -DCAS=$c c98.cpp 2>&1 | grep -m1 'error'; done`

const ENTETE = `cd "$(mktemp -d)" && cat > outil.hpp <<'EOF'
#ifndef OUTIL_HPP
# define OUTIL_HPP

int	triple(int x) { return 3 * x; }

#endif
EOF
cat > un.cpp <<'EOF'
#include "outil.hpp"

int	un() { return triple(1); }
EOF
cat > main.cpp <<'EOF'
#include "outil.hpp"

int	un();

int	main() { return triple(un()) - 9; }
EOF
c++ -Wall -Wextra -Werror -std=c++98 un.cpp main.cpp 2>&1 | grep -oE 'multiple definition of [^;]*|ld returned 1 exit status'`

const GARDE = `cd "$(mktemp -d)" && cat > Lampe.hpp <<'EOF'
class Lampe
{
	int	_watts;
};
EOF
cat > main.cpp <<'EOF'
#include "Lampe.hpp"
#include "Lampe.hpp"

int	main() { return 0; }
EOF
c++ -Wall -Wextra -Werror -std=c++98 main.cpp 2>&1 | grep 'error'`

const FICHIER = `cd "$(mktemp -d)" && cat > fichier.cpp <<'EOF'
#include <fstream>
#include <iostream>
#include <string>

int	main(int argc, char **argv)
{
	std::string	nom = (argc > 1) ? argv[1] : "absent.txt";
#ifdef STRING
	std::ifstream	f(nom);
#else
	std::ifstream	f(nom.c_str());
#endif
	std::cout << nom << " : " << (f.is_open() ? "ouvert" : "echec d'ouverture") << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -DSTRING fichier.cpp 2>&1 | grep -m1 'error'
c++ -Wall -Wextra -Werror -std=c++98 fichier.cpp && ./a.out fichier.cpp && ./a.out absent.txt`

const EOF_CIN = `cd "$(mktemp -d)" && cat > eof.cpp <<'EOF'
#include <iostream>
#include <string>

int	main()
{
	std::string	s;

	for (int tour = 1; tour <= 4; tour++)
	{
		std::getline(std::cin, s);
		std::cout << "tour " << tour << " : [" << s << "] eof=" << std::cin.eof()
			<< " fail=" << std::cin.fail() << std::endl;
	}
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 eof.cpp && printf 'un\\ndeux\\n' | ./a.out`

const SETW = `cd "$(mktemp -d)" && cat > setw.cpp <<'EOF'
#include <iomanip>
#include <iostream>

int	main()
{
	std::cout << "[" << std::setw(6) << 42 << "]" << std::endl;
	std::cout << "[" << std::setw(6) << 42 << "][" << 42 << "]" << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 setw.cpp && ./a.out`

const NM_UC = `cd "$(mktemp -d)" && cat > t.cpp <<'EOF'
#include <cstdio>
#include <cstdlib>
#include <iostream>

int	essai(int n)
{
	int	*p = static_cast<int *>(std::malloc(sizeof(int)));

	*p = n;
	std::printf("%d\\n", *p);
	std::cout << *p << std::endl;
	std::free(p);
	int	*q = new int(n);
	delete q;
	return (n);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -c t.cpp && nm -uC t.o | grep -E 'printf|alloc|free|operator new|operator delete'`

export const vueDEnsemble: DocsPage = {
  projet: 'cpp',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras comment sont organisés les dix modules C++, quelles règles valent pour tous (C++98, interdits notés 0 ou -42, en-têtes, forme canonique dès le module 02), ce qui remplace en C++ les outils du C, ce que vérifie la feuille de correction, et dans quel ordre lire les concepts.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man g++', 'man nm'],
  comprendre: [
    { type: 'titre', id: 'modules', texte: 'Un projet, dix modules' },
    {
      type: 'texte',
      texte: `Sur l'intra, CPP00 à CPP09 sont **dix projets**, notés chacun à part. Ici, ils forment un seul projet, parce que leurs notions s'enchaînent${N}: ce que tu apprends au module 02 sert jusqu'au module 09. Chaque module a ses exercices, chacun dans son dossier${N}: «${N}The exercise directories will be named this way: ex00, ex01, ... , exn${N}». Chaque exercice se rend avec son Makefile. L'introduction fixe la norme du langage${N}: «${N}your code will follow the C++98 standard${N}». Ce qui change par rapport aux projets en C${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Plus de Norme', texte: `«${N}Goodbye Norminette! No coding style is enforced in the C++ modules.${N}» Mais la phrase continue${N}: «${N}code your peer evaluators can't understand is code they can't grade.${N}» Tu choisis ton style, tu dois pouvoir le faire lire.` },
        { titre: 'Des noms imposés', texte: `«${N}Write class names in UpperCamelCase format. Files containing class code will always be named according to the class name.${N}» Une classe \`Lampe\` vit dans \`Lampe.hpp\` et \`Lampe.cpp\`. Et «${N}Unless specified otherwise, every output message must end with a newline character and be displayed to the standard output.${N}»` },
        { titre: 'Des exercices facultatifs', texte: `Certains modules se valident sans leur dernier exercice. Module 00${N}: «${N}Completing exercise 02 is not mandatory to pass this module.${N}» Module 01${N}: «${N}You can pass this module without doing exercise 06.${N}» Modules 02 et 03${N}: «${N}You can pass this module without completing exercise 03.${N}» Module 04${N}: «${N}You can pass this module without doing exercise 03.${N}»` },
        { titre: 'Pas de README', texte: `Contrairement à get_next_line, aucun module n'en demande. Le chapitre «${N}Submission and peer-evaluation${N}» garde la modification en soutenance${N}: «${N}a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature${N}», «${N}feasible within a few minutes${N}».` },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `«${N}Read each module completely before starting! Really, do it.${N}» Et juste avant${N}: «${N}Sometimes, the guidelines of an exercise look short but the examples can show requirements that are not explicitly written in the instructions.${N}» Les sorties d'exemple d'un sujet font partie de la consigne${N}: compare la tienne à la leur, ligne par ligne.`,
    },

    { type: 'titre', id: 'cpp98', texte: 'C++98, même si ton compilateur accepte plus' },
    {
      type: 'texte',
      texte: `Le chapitre II, identique dans les dix sujets, pose deux lignes${N}: «${N}Compile your code with c++ and the flags -Wall -Wextra -Werror${N}» et «${N}Your code should still compile if you add the flag -std=c++98${N}». La seconde ne t'oblige pas à écrire \`-std=c++98\` dans ton Makefile${N}: elle t'oblige à écrire du C++98. La macro \`__cplusplus\` dit quelle norme le compilateur applique${N}:`,
    },
    {
      type: 'prediction',
      id: 'version',
      terminal: 'bash',
      commande: VERSION,
      placeholder: 'La valeur de __cplusplus, sans puis avec -std=c++98',
      sortie: '#define __cplusplus 201703L\n#define __cplusplus 199711L',
      surligner: ['201703L', '199711L'],
      explication: `Sans option, le g++ 11 d'Ubuntu compile en **C++17** (2017, mois 03). Avec \`-std=c++98\`, il revient à la norme de 1998 (\`199711L\`). Le compilateur ne te prévient donc pas quand tu écris du C++ plus récent que celui du sujet.`,
      verif: { commande: VERSION, attendu: '(?<![\\s\\S])#define __cplusplus 201703L\\n#define __cplusplus 199711L\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ce programme contient, selon la valeur de \`CAS\`, un des trois mots du C++11 que l'on croise le plus${N}: \`auto\` pour déduire un type, \`nullptr\`, et \`std::to_string\`. Il est compilé trois fois avec la ligne du sujet, puis trois fois avec \`-std=c++98\` en plus.`,
    },
    {
      type: 'prediction',
      id: 'c98',
      terminal: 'bash',
      commande: C98,
      placeholder: 'Quels cas compilent, sans puis avec -std=c++98',
      sortie: "CAS=1 : compile\nCAS=2 : compile\nCAS=3 : compile\nc98.cpp:6:9: error: 'auto' changes meaning in C++11; please remove it [-Werror=c++11-compat]\nc98.cpp:9:18: error: identifier 'nullptr' is a keyword in C++11 [-Werror=c++11-compat]\nc98.cpp:12:30: error: 'to_string' is not a member of 'std'; did you mean 'wstring'?",
      surligner: ['CAS=3 : compile', "'to_string' is not a member of 'std'"],
      explication: `Avec la seule ligne du sujet, les trois passent sans un avertissement. Avec \`-std=c++98\`, les trois échouent${N}: en C++98, \`auto\` existe mais veut dire autre chose, \`nullptr\` n'existe pas (on écrit \`NULL\` ou \`0\`), et \`std::to_string\` non plus. Le correcteur qui ajoute l'option voit ce que tu n'as pas vu. Le plus sûr, et c'est un **conseil**, pas une règle du sujet${N}: mets \`-std=c++98\` dans tes Makefile dès le module 00. Sur [cppreference](https://en.cppreference.com/w/cpp/language/rule_of_three), la mention «${N}(since C++11)${N}» signale ce qui t'est interdit.`,
      verif: { commande: C98, attendu: "(?<![\\s\\S])CAS=1 : compile\\nCAS=2 : compile\\nCAS=3 : compile\\nc98\\.cpp:\\d+:\\d+: error: 'auto' changes meaning in C\\+\\+11; please remove it \\[-Werror=c\\+\\+11-compat\\]\\nc98\\.cpp:\\d+:\\d+: error: identifier 'nullptr' is a keyword in C\\+\\+11 \\[-Werror=c\\+\\+11-compat\\]\\nc98\\.cpp:\\d+:\\d+: error: 'to_string' is not a member of 'std'; did you mean 'wstring'\\?\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'interdits', texte: 'Ce qui vaut 0, ce qui vaut -42' },
    {
      type: 'texte',
      texte: `Le sujet t'invite à quitter tes habitudes de C${N}: «${N}it would be smart to use the C++-ish versions of the C functions you are used to as much as possible.${N}» Puis il fixe deux barèmes. Le premier${N}: «${N}C++11 (and derived forms) and Boost libraries are forbidden. The following functions are forbidden too: *printf(), *alloc() and free(). If you use them, your grade will be 0 and that's it.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le second est pire que 0. «${N}Note that unless explicitly stated otherwise, the using namespace <ns_name> and friend keywords are forbidden. Otherwise, your grade will be -42.${N}» Et${N}: «${N}You are allowed to use the STL only in Modules 08 and 09. That means: no Containers (vector/list/map, and so forth) and no Algorithms (anything that requires including the <algorithm> header) until then. Otherwise, your grade will be -42.${N}» Un \`using namespace std;\` en haut d'un fichier, par réflexe, ou un \`std::vector\` au module 05${N}: -42.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`std::string\` n'est pas dans la liste des conteneurs interdits, et le sujet du module 00 renvoie à sa documentation${N}: tu peux t'en servir dès le module 00. Les flux (\`<iostream>\`, \`<fstream>\`, \`<iomanip>\`) ne sont pas visés non plus${N}: la règle ne nomme que les conteneurs et \`<algorithm>\`.`,
    },

    { type: 'titre', id: 'en-tetes', texte: 'Les en-têtes, autre source de 0' },
    {
      type: 'texte',
      texte: `Deux règles du chapitre II portent sur les fichiers \`.hpp\`. «${N}Any function implementation put in a header file (except for function templates) means 0 to the exercise.${N}» Et «${N}You should be able to use each of your headers independently from others. Thus, they must include all the dependencies they need. However, you must avoid the problem of double inclusion by adding include guards. Otherwise, your grade will be 0.${N}» Ici, une fonction libre est définie dans un en-tête, protégé par une garde, que deux \`.cpp\` incluent.`,
    },
    {
      type: 'prediction',
      id: 'entete',
      terminal: 'bash',
      commande: ENTETE,
      placeholder: "Ce que dit le compilateur ou l'éditeur de liens",
      sortie: "multiple definition of `triple(int)'\nld returned 1 exit status",
      surligner: ['multiple definition'],
      explication: `La garde n'y peut rien${N}: elle empêche l'inclusion double **dans un même** \`.cpp\`. Ici, chaque \`.cpp\` reçoit sa copie de \`triple\`, et l'éditeur de liens en trouve deux. Attention, l'inverse n'est pas vrai${N}: une fonction membre écrite dans le corps de la classe, dans le \`.hpp\`, passe l'édition de liens sans erreur (elle est implicitement \`inline\`), et vaut 0 si l'on applique la règle à la lettre («${N}Any function implementation put in a header file${N}»), qui ne distingue pas fonction libre et fonction membre. Seuls les templates ont le droit d'être définis dans un en-tête.`,
      verif: { commande: ENTETE, attendu: "(?<![\\s\\S])multiple definition of .triple\\(int\\)'\\nld returned 1 exit status\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Sans garde, c'est le compilateur qui refuse, dès qu'un \`.cpp\` inclut le même en-tête deux fois. Dans un vrai projet, ça arrive sans le voir${N}: deux en-têtes qui incluent chacun \`Lampe.hpp\`. Ici, l'inclusion double est écrite en clair.`,
    },
    {
      type: 'prediction',
      id: 'garde',
      terminal: 'bash',
      commande: GARDE,
      placeholder: 'Ce que dit le compilateur',
      sortie: "Lampe.hpp:1:7: error: redefinition of 'class Lampe'",
      surligner: ['redefinition'],
      explication: `La seconde inclusion recopie la classe une deuxième fois dans \`main.cpp\`. Avec \`#ifndef LAMPE_HPP\`, \`# define LAMPE_HPP\` en tête du fichier et \`#endif\` à la fin, la seconde copie est sautée. Un en-tête sans garde vaut 0 même s'il n'est inclus qu'une fois${N}: la règle demande la garde, pas l'erreur.`,
      verif: { commande: GARDE, attendu: "(?<![\\s\\S])Lampe\\.hpp:\\d+:\\d+: error: redefinition of 'class Lampe'\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le sujet du module 04 se contredit sur ce point. Deux interfaces qu'il impose définissent leur destructeur virtuel **dans la classe**, avec un corps vide \`{}\`, donc dans un en-tête${N}; la règle commune en fait un 0. La feuille de correction du module 04 demande des interfaces conformes au sujet. Cette page ne tranche pas${N}: vérifie sur la feuille de correction de l'intra, et prépare ta réponse si ton correcteur soulève la question.`,
    },

    { type: 'titre', id: 'forme-canonique', texte: 'La forme canonique, dès le module 02' },
    {
      type: 'texte',
      texte: `«${N}From Module 02 to Module 09, your classes must be designed in the Orthodox Canonical Form, except when explicitly stated otherwise.${N}» Le module 02 la détaille${N}: chaque classe a «${N}the four required member functions below: Default constructor, Copy constructor, Copy assignment operator, Destructor.${N}» et se répartit en deux fichiers, la définition dans le \`.hpp\`, l'implémentation dans le \`.cpp\`. Les exceptions sont écrites dans les sujets${N}: au module 05, «${N}exception classes do not have to be designed in Orthodox Canonical Form${N}»${N}; au module 06, l'exercice 02 en dispense ses quatre classes. La page [Forme canonique et opérateurs](/comprendre/cpp/forme-canonique-et-operateurs) explique ce que fait chacune des quatre fonctions. Autre règle de conception, la mémoire${N}: «${N}Memory leakage occurs in C++ too. When you allocate memory (by using the new keyword), you must avoid memory leaks.${N}» La feuille de correction vérifie les fuites avec «${N}leaks, valgrind, or e_fence${N}».`,
    },

    { type: 'titre', id: 'remplacer-le-c', texte: 'Ce qui remplace le C' },
    {
      type: 'texte',
      texte: `Les outils changent de nom${N}: \`std::cout\` et \`std::cerr\` au lieu de \`printf\`, \`std::cin\` et \`std::getline\` au lieu de \`read\`, \`std::string\` au lieu de \`char *\`, \`new\` et \`delete\` au lieu de \`malloc\` et \`free\`, \`std::ifstream\` et \`std::ofstream\` au lieu de \`open\`. Le module 01 l'écrit noir sur blanc pour les fichiers${N}: «${N}Using C file manipulation functions is forbidden and will be considered cheating.${N}» Trois pièges de ces outils en C++98, montrés sur des programmes jouets. Le premier${N}: ouvrir un fichier dont le nom est dans une \`std::string\`.`,
    },
    {
      type: 'prediction',
      id: 'ifstream',
      terminal: 'bash',
      commande: FICHIER,
      placeholder: 'La version -DSTRING compile-t-elle, et que voit la seconde',
      sortie: "fichier.cpp:9:30: error: no matching function for call to 'std::basic_ifstream<char>::basic_ifstream(std::string&)'\nfichier.cpp : ouvert\nabsent.txt : echec d'ouverture",
      surligner: ['no matching function', 'echec d\'ouverture'],
      explication: `En C++98, le constructeur de \`std::ifstream\` ne prend qu'un \`char const *\`${N}: celui qui accepte une \`std::string\` est venu en C++11. \`.c_str()\` donne la chaîne C d'une \`std::string\`. Un fichier absent ne fait pas planter le programme${N}: \`is_open()\` rend \`false\`, et c'est à toi de le tester.`,
      verif: { commande: FICHIER, attendu: "(?<![\\s\\S])fichier\\.cpp:\\d+:\\d+: error: no matching function for call to 'std::basic_ifstream<char>::basic_ifstream\\(std::string&\\)'\\nfichier\\.cpp : ouvert\\nabsent\\.txt : echec d'ouverture\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Le deuxième${N}: la fin de l'entrée. Quand l'utilisateur tape Ctrl-D, ou quand l'entrée vient d'un fichier qui s'achève, \`std::getline\` ne s'arrête pas pour toi. Ce programme lit quatre fois, sur une entrée de deux lignes.`,
    },
    {
      type: 'prediction',
      id: 'eof',
      terminal: 'bash',
      commande: EOF_CIN,
      placeholder: 'Ce que contiennent les tours 3 et 4',
      sortie: 'tour 1 : [un] eof=0 fail=0\ntour 2 : [deux] eof=0 fail=0\ntour 3 : [] eof=1 fail=1\ntour 4 : [] eof=1 fail=1',
      surligner: ['eof=1 fail=1'],
      explication: `Après la dernière ligne, chaque appel échoue aussitôt et laisse une chaîne vide. Une boucle de lecture qui ne teste pas le flux (\`if (!std::getline(std::cin, s))\`, ou \`std::cin.eof()\`) tourne donc sans fin sur Ctrl-D. La feuille de correction du module 00 laisse la gestion d'erreurs libre, puis ajoute${N}: «${N}A segfault is not!${N}»`,
      verif: { commande: EOF_CIN, attendu: '(?<![\\s\\S])tour 1 : \\[un\\] eof=0 fail=0\\ntour 2 : \\[deux\\] eof=0 fail=0\\ntour 3 : \\[\\] eof=1 fail=1\\ntour 4 : \\[\\] eof=1 fail=1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le troisième${N}: la mise en forme. \`<iomanip>\` fournit les manipulateurs, dont \`std::setw\`, qui fixe la largeur de la prochaine écriture.`,
    },
    {
      type: 'prediction',
      id: 'setw',
      terminal: 'bash',
      commande: SETW,
      placeholder: 'Les deux lignes, crochets compris',
      sortie: '[    42]\n[    42][42]',
      surligner: ['[    42]', '[42]'],
      explication: `\`std::setw(6)\` fixe la largeur de l'écriture suivante${N}: \`42\` est complété par des espaces, à gauche par défaut. Et \`setw\` ne vaut que pour l'écriture qui suit${N}: le second \`42\` de la deuxième ligne n'est pas complété.`,
      verif: { commande: SETW, attendu: '(?<![\\s\\S])\\[    42\\]\\n\\[    42\\]\\[42\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'parcours', texte: 'Par où continuer' },
    {
      type: 'texte',
      texte: `Les pages suivent l'ordre des modules${N}: chacune sert dans plusieurs, et dit lesquels. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Classes et encapsulation', texte: `\`private\` et \`public\`, fonctions membres \`const\`, membres \`static\`, listes d'initialisation. Sert dès le module 00. [Lire la page](/comprendre/cpp/classes-et-encapsulation).` },
        { titre: 'Mémoire, références et pointeurs', texte: `Pile ou tas, \`new\` et \`delete\`, \`new[]\` et \`delete[]\`, références. Sert dans les modules 01, 04 et 07. [Lire la page](/comprendre/cpp/memoire-references-pointeurs).` },
        { titre: 'Forme canonique et opérateurs', texte: `Les quatre fonctions, copie profonde, auto-affectation, surcharge d'opérateurs. Sert à partir du module 02. [Lire la page](/comprendre/cpp/forme-canonique-et-operateurs).` },
        { titre: 'Héritage', texte: `Ordre de construction et de destruction, \`protected\`, héritage multiple. Sert dans les modules 03 et 04. [Lire la page](/comprendre/cpp/heritage).` },
        { titre: 'Polymorphisme et classes abstraites', texte: `\`virtual\`, destructeur virtuel, classes abstraites et interfaces. Sert dans les modules 04 à 06. [Lire la page](/comprendre/cpp/polymorphisme).` },
        { titre: 'Exceptions', texte: `Lancer, rattraper, ne rien perdre en route. Sert dans les modules 05 à 09. [Lire la page](/comprendre/cpp/exceptions).` },
        { titre: 'Les quatre casts', texte: `Ce que chaque cast du C++ sait faire, et comment il échoue. Sert dans le module 06. [Lire la page](/comprendre/cpp/casts).` },
        { titre: 'Templates', texte: `Fonctions et classes paramétrées par un type, et pourquoi elles vivent dans l'en-tête. Sert dans les modules 07 et 08. [Lire la page](/comprendre/cpp/templates).` },
        { titre: 'Conteneurs, itérateurs et algorithmes', texte: `La STL, enfin permise${N}: familles de conteneurs, itérateurs, \`<algorithm>\`. Sert dans les modules 08 et 09. [Lire la page](/comprendre/cpp/stl).` },
      ],
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `Les seules copies publiques sont [des transcriptions de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus), une par module, datées de janvier à mars 2023 quand une capture permet de les dater (celles des modules 04, 05 et 08 ne le sont pas). Elles précèdent toutes les versions actuelles des sujets, et des écarts se voient${N}: titres d'exercices du module 03 qui ont changé, en-tête de la copie du module 00 qui annonce «${N}CPP Module 03${N}». Celle de l'intra peut différer${N}: ce qui suit vient de ces copies, pas du sujet.`,
    },
    {
      type: 'texte',
      texte: `Les dix commencent par les mêmes prérequis${N}: «${N}The code must compile with c++ and the flags -Wall -Wextra -Werror${N}» et «${N}Don't forget this project has to follow the C++98 standard. Thus, C++11 (and later) functions or containers are NOT expected.${N}» Un exercice n'est pas noté si «${N}A function is implemented in a header file (except for template functions).${N}» ou si «${N}A Makefile compiles without the required flags and/or another compiler than c++.${N}» Le flag «${N}Forbidden Function${N}» tombe pour «${N}Use of a "C" function (*alloc, *printf, free).${N}», pour une fonction que l'exercice n'autorise pas, pour «${N}Use of "using namespace <ns_name>" or the "friend" keyword.${N}» et pour «${N}features from versions other than C++98${N}».`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction ajoute aussi des exigences que le sujet n'écrit pas toujours, comme la forme canonique vérifiée classe par classe, avec des détails que le sujet ne donne pas, les classes d'interface en étant exemptées («${N}If any non-interface class is not in orthodox canonical class form, do not grade this exercise.${N}»). Pour chaque module, lis la feuille de correction de l'intra **avant** de rendre${N}: c'est elle que ton correcteur aura sous les yeux. Aucun tester public de référence n'est connu${N}: le correcteur teste tes classes avec ses propres \`main\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'fonctions-interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `\`nm -u\` liste les symboles qu'un fichier objet **utilise sans les définir**${N}: les fonctions qu'il appelle ailleurs. En C++, les noms sont encodés (\`_Znwm\` pour \`operator new\`)${N}; l'option \`-C\` les rend lisibles. Ce fichier mélange exprès du C et du C++, sans \`main\`${N}: il se compile avec \`-c\` en \`t.o\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-uc',
      terminal: 'bash',
      commande: NM_UC,
      placeholder: 'Les symboles affichés, et lesquels valent 0',
      sortie: '                 U operator delete(void*)\n                 U operator new(unsigned long)\n                 U free\n                 U malloc\n                 U printf',
      surligner: ['U free', 'U malloc', 'U printf'],
      explication: `\`operator new\` et \`operator delete\` sont ce que deviennent \`new\` et \`delete\`${N}: autorisés. \`free\`, \`malloc\` et \`printf\` valent 0 à l'exercice, même écrits \`std::malloc\` ou \`std::printf\` depuis \`<cstdlib>\` et \`<cstdio>\`${N}: le nom change, la fonction est la même. Lance \`nm -uC\` sur chacun de tes \`.o\` avant de rendre. Un \`using namespace\` ou un \`friend\`, eux, ne laissent aucun symbole${N}: \`grep -rn 'using namespace\\|friend'\` dans tes sources les trouve.`,
      verif: { commande: NM_UC, attendu: '(?<![\\s\\S])\\s*U operator delete\\(void\\*\\)\\n\\s*U operator new\\(unsigned long\\)\\n\\s*U free\\n\\s*U malloc\\n\\s*U printf\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'makefile', texte: 'Un Makefile qui compile comme le correcteur' },
    {
      type: 'texte',
      texte: `«${N}Regarding the Makefile for C++ projects, the same rules as in C apply${N}»${N}: mêmes règles qu'en C, mais avec \`c++\` comme compilateur. Pour chaque exercice, vérifie trois choses avant de rendre${N}: le Makefile appelle \`c++\` avec \`-Wall -Wextra -Werror\`${N}; \`make re\` passe encore quand tu ajoutes \`-std=c++98\` (ou mieux, il y est déjà)${N}; chaque \`.hpp\` compile seul. Pour ce dernier point, un fichier qui ne contient que \`#include "Lampe.hpp"\` doit passer \`c++ -Wall -Wextra -Werror -std=c++98 -c\`${N}: sinon, ton en-tête dépend d'un autre, et la règle «${N}they must include all the dependencies they need${N}» n'est pas respectée.`,
    },
  ],
  verifie: [
    {
      question: `Un \`using namespace std;\` en tête d'un \`.cpp\` du module 00${N}: quelle note${N}?`,
      options: [
        `0${N}: c'est une fonctionnalité interdite, comme \`printf\``,
        `-42${N}: le sujet l'interdit sous peine de -42`,
        `Aucune pénalité${N}: \`std\` est la bibliothèque standard, permise`,
      ],
      bonne: 1,
      explication: `«${N}the using namespace <ns_name> and friend keywords are forbidden. Otherwise, your grade will be -42.${N}» Le 0 est pour \`*printf\`, \`*alloc\`, \`free\`, une fonction dans un en-tête ou un en-tête sans garde.`,
      revoir: 'interdits',
    },
    {
      question: `Un \`std::vector\` dans un exercice du module 05${N}?`,
      options: [
        `Permis${N}: \`std::vector\` fait partie de la bibliothèque standard`,
        `Permis${N}: seuls les algorithmes de \`<algorithm>\` sont interdits avant le module 08`,
        `Interdit${N}: les conteneurs ne sont permis qu'aux modules 08 et 09, sinon -42`,
      ],
      bonne: 2,
      explication: `«${N}You are allowed to use the STL only in Modules 08 and 09. That means: no Containers (vector/list/map, and so forth) and no Algorithms (anything that requires including the <algorithm> header) until then. Otherwise, your grade will be -42.${N}» \`std::string\`, elle, n'est pas dans cette liste.`,
      revoir: 'interdits',
    },
    {
      question: `\`c++ -Wall -Wextra -Werror\` compile ton code, qui utilise \`nullptr\`. Est-il conforme${N}?`,
      options: [
        `Oui${N}: il compile avec la ligne exacte du sujet`,
        `Non${N}: il doit aussi compiler avec \`-std=c++98\`, qui refuse \`nullptr\``,
        `Oui${N}: \`nullptr\` est un mot du langage, pas une bibliothèque`,
      ],
      bonne: 1,
      explication: `«${N}Your code should still compile if you add the flag -std=c++98${N}». Sans cette option, g++ 11 compile en C++17 et accepte \`nullptr\`${N}; avec, c'est une erreur. En C++98, on écrit \`NULL\` ou \`0\`.`,
      revoir: 'cpp98',
    },
  ],
  defi: `Ton correcteur ajoute \`-std=c++98\` à l'un de tes Makefile et lance \`make re\`. Fais-le toi-même sur tout un module, sans IA, et chronomètre-toi${N}: combien d'exercices compilent encore, et saurais-tu remplacer chaque mot refusé par son équivalent C++98${N}?`,
  precedent: null,
  suivant: { slug: 'classes-et-encapsulation', titre: 'Classes et encapsulation' },
}
