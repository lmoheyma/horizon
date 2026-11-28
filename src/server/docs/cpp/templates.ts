// Page « Templates » : matiere dans docs/ressources/cpp-carte.md, concept 9 et annexe A (tpl/doubler.hpp, doubler.cpp, main.cpp, adaptes) ; sorties du banc amd64 (g++ 11.4), rejouees par npm run docs:verifier.
// Anti-corrige (carte 5.B.1 et 5.B.2) : templates de fonction montres sur double_de et est_entre, ni swap, ni min, ni max, ni fonction appliquee a chaque element d'un tableau ;
// template de classe montre sur Boite<T> a un seul element (ni operator[], ni taille, ni exception, ni copie profonde) ; aucune recherche dans un conteneur ;
// l'astuce new int() du module 07, deja citee par la page memoire-references-pointeurs, n'est pas reprise ; ::swap non evoque ; const pose en question, sans demonstration.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const PATRON = `cd "$(mktemp -d)" && cat > patron.cpp <<'EOF'
#include <iostream>
#include <string>

template <typename T>
T	double_de(T x)
{
	return (x + x);
}

int	main()
{
	std::cout << double_de(21) << std::endl;
	std::cout << double_de(1.25) << std::endl;
	std::cout << double_de(std::string("ab")) << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 patron.cpp && ./a.out
nm -C a.out | grep -oE 'double_de<.*' | sed 's/(.*//' | sort`

const LIEN_SRC = `cd "$(mktemp -d)" && cat > double_de.hpp <<'EOF'
#ifndef DOUBLE_DE_HPP
# define DOUBLE_DE_HPP

template <typename T>
T	double_de(T x);

# ifdef DANS_HPP
template <typename T>
T	double_de(T x) { return (x + x); }
# endif

#endif
EOF
cat > double_de.cpp <<'EOF'
#include "double_de.hpp"

#ifndef DANS_HPP
template <typename T>
T	double_de(T x) { return (x + x); }
#endif
EOF
cat > autre.cpp <<'EOF'
#include "double_de.hpp"

int	autre() { return (double_de(5)); }
EOF
cat > main.cpp <<'EOF'
#include <iostream>
#include "double_de.hpp"

int	main()
{
	std::cout << double_de(21) << std::endl;
	return (0);
}
EOF`

const LIEN_CPP = `${LIEN_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -c double_de.cpp && echo "symboles de double_de.o : $(nm double_de.o | wc -l)"
c++ -Wall -Wextra -Werror -std=c++98 double_de.cpp main.cpp 2>&1 | grep -oE "undefined reference to [^)]*\\)'|ld returned 1 exit status"`

const LIEN_HPP = `${LIEN_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DDANS_HPP -c autre.cpp main.cpp && echo "double_de<int> dans autre.o et main.o : $(nm -C autre.o main.o | grep -c 'double_de<int>')"
c++ -Wall -Wextra -Werror -std=c++98 autre.o main.o && ./a.out`

const TPP = `cd "$(mktemp -d)" && cat > double_de.hpp <<'EOF'
#ifndef DOUBLE_DE_HPP
# define DOUBLE_DE_HPP

template <typename T>
T	double_de(T x);

# include "double_de.tpp"

#endif
EOF
cat > double_de.tpp <<'EOF'
template <typename T>
T	double_de(T x)
{
	return (x + x);
}
EOF
cat > main.cpp <<'EOF'
#include <iostream>
#include "double_de.hpp"

int	main()
{
	std::cout << double_de(21) << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 main.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 main.cpp double_de.tpp 2>&1 | grep -oE "double_de.tpp: [^:]*: [a-z ]*|ld returned 1 exit status"`

const BORNE_SRC = `cd "$(mktemp -d)" && cat > borne.cpp <<'EOF'
#include <iostream>
#include <string>

template <typename T>
bool	est_entre(T const &bas, T const &x, T const &haut)
{
	return (!(x < bas) && !(haut < x));
}

class Note
{
public:
	Note(int v) : _v(v) {}
private:
	int	_v;
};

int	main()
{
	std::cout << est_entre(1, 5, 10) << " " << est_entre(std::string("a"), std::string("m"), std::string("f")) << std::endl;
#ifdef MELANGE
	std::cout << est_entre(1, 2.5, 3) << std::endl;
#endif
#ifdef EXPLICITE
	std::cout << est_entre<double>(1, 2.5, 3) << std::endl;
#endif
#ifdef NOTE
	std::cout << est_entre(Note(1), Note(5), Note(10)) << std::endl;
#endif
	return (0);
}
EOF`

const DEDUCTION = `${BORNE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 borne.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DMELANGE borne.cpp 2>&1 | grep -oE "error: [^[]*|note: +deduced [^[]*"
c++ -Wall -Wextra -Werror -std=c++98 -DEXPLICITE borne.cpp && ./a.out`

const CONTRAINTE = `${BORNE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DNOTE borne.cpp 2>&1 | grep -oE "In instantiation of [^:]*\\]'|required from here|error: [^[]*" | uniq`

const BOITE_SRC = `cd "$(mktemp -d)" && cat > boite.cpp <<'EOF'
#include <iostream>
#include <string>

template <typename T>
class Boite
{
public:
	Boite(T const &contenu) : _contenu(contenu) {}
	void	montre() const { std::cout << "[" << _contenu << "]" << std::endl; }
private:
	T	_contenu;
};

class Note
{
};

int	main()
{
	Boite<int>			b(42);
	Boite<std::string>	s("abc");
	Boite<Note>			n = Note();

	b.montre();
	s.montre();
#ifdef MELANGE
	b = s;
#endif
#ifdef MONTRE
	n.montre();
#else
	(void)n;
#endif
	return (0);
}
EOF`

const BOITE = `${BOITE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 boite.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DMELANGE boite.cpp 2>&1 | grep -oE "error: [^[]*"`

const MONTRE = `${BOITE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DMONTRE boite.cpp 2>&1 | grep -oE "In instantiation of '[^']*'|error: no match for '[^']*'" | uniq
c++ -Wall -Wextra -Werror -std=c++98 -DMONTRE boite.cpp 2>&1 | wc -l`

export const templates: DocsPage = {
  projet: 'cpp',
  slug: 'templates',
  titre: 'Templates',
  intro: `Après cette page, tu sauras ce que le compilateur fabrique à partir d'un template, pourquoi sa définition doit être visible dans l'en-tête (et ce que dit l'éditeur de liens sinon), à quoi sert un fichier \`.tpp\`, et comment se manifeste un type qui ne sait pas faire ce que le template lui demande.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'casts', titre: 'Les quatre casts' },
  mans: ['man nm'],
  comprendre: [
    { type: 'titre', id: 'patron', texte: 'Un patron, pas une fonction' },
    {
      type: 'texte',
      texte: `Le module 07 s'intitule «${N}C++ templates${N}». Un template de fonction s'écrit comme une fonction précédée de \`template <typename T>\`, où \`T\` désigne un type encore inconnu. Ce n'est pas une fonction${N}: c'est un **patron**. Chaque fois que le code l'appelle avec un nouveau type, le compilateur en fabrique une vraie fonction, en remplaçant \`T\` par ce type${N}: on dit qu'il **instancie** le template. \`patron.cpp\` appelle \`double_de\` avec un \`int\`, un \`double\` et une \`std::string\`, puis la commande \`nm -C\` liste les fonctions \`double_de\` présentes dans l'exécutable.`,
    },
    {
      type: 'prediction',
      id: 'instances',
      terminal: 'bash',
      commande: PATRON,
      placeholder: 'Les trois valeurs, puis combien de fonctions double_de dans l\'exécutable',
      sortie: '42\n2.5\nabab\ndouble_de<double>\ndouble_de<int>\ndouble_de<std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> > >',
      surligner: ['abab', 'double_de<int>'],
      explication: `Pour une \`std::string\`, \`x + x\` est une concaténation${N}: \`"ab"\` donne \`abab\`. Le même texte source a donné **trois** fonctions distinctes, une par type, chacune compilée comme si on l'avait écrite à la main. Le compilateur a déduit \`T\` du type de l'argument${N}; on peut aussi le donner soi-même, \`double_de<long>(21)\`. La dernière ligne montre au passage que \`std::string\` est elle-même l'instance d'un template, \`std::basic_string<char>\`. Un template jamais appelé, lui, ne produit aucun code. La FAQ isocpp, page [Templates](https://isocpp.org/wiki/faq/templates), développe cette idée de patron.`,
      verif: { commande: PATRON, attendu: '(?<![\\s\\S])42\\n2\\.5\\nabab\\ndouble_de<double>\\ndouble_de<int>\\ndouble_de<std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> > >\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'entete', texte: 'Pourquoi la définition va dans l\'en-tête' },
    {
      type: 'texte',
      texte: `Pour une fonction ordinaire, la règle est connue${N}: la déclaration dans le \`.hpp\`, la définition dans un \`.cpp\`. Le sujet du module 07 l'interdit pour les templates${N}: «${N}Templates must be defined in the header files.${N}» Que se passe-t-il si on fait quand même comme d'habitude${N}? Ici, \`double_de.hpp\` ne fait que déclarer le template, \`double_de.cpp\` le définit, \`main.cpp\` l'appelle avec 21. La commande compte d'abord les symboles de \`double_de.o\`, puis tente de construire l'exécutable.`,
    },
    {
      type: 'prediction',
      id: 'lien-cpp',
      terminal: 'bash',
      commande: LIEN_CPP,
      placeholder: 'Le nombre de symboles, puis ce que dit la construction',
      sortie: "symboles de double_de.o : 0\nundefined reference to `int double_de<int>(int)'\nld returned 1 exit status",
      surligner: ['symboles de double_de.o : 0', 'undefined reference'],
      explication: `Chaque \`.cpp\` est compilé seul. En compilant \`double_de.cpp\`, le compilateur voit le patron mais aucun appel${N}: il ne fabrique rien, et \`double_de.o\` est vide. En compilant \`main.cpp\`, il voit l'appel \`double_de(21)\`, donc le besoin de \`double_de<int>\`, mais seulement la déclaration${N}: il laisse un appel à résoudre plus tard. L'éditeur de liens cherche alors \`double_de<int>\` dans tous les \`.o\` et ne la trouve nulle part. La compilation de chaque fichier a réussi${N}: c'est une erreur d'**édition de liens**, pas de syntaxe.`,
      verif: { commande: LIEN_CPP, attendu: "(?<![\\s\\S])symboles de double_de\\.o : 0\\nundefined reference to `int double_de<int>\\(int\\)'\\nld returned 1 exit status\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `La page [Vue d'ensemble](/comprendre/cpp/vue-ensemble) a montré l'inverse pour une fonction ordinaire définie dans un en-tête inclus par deux \`.cpp\`${N}: \`multiple definition\`. C'est pourquoi la règle commune des modules met les templates à part${N}: «${N}Any function implementation put in a header file (except for function templates) means 0 to the exercise.${N}» Avec \`-DDANS_HPP\`, la définition passe dans le \`.hpp\`, inclus par \`autre.cpp\` et par \`main.cpp\`, qui appellent tous deux \`double_de\` avec un \`int\`.`,
    },
    {
      type: 'prediction',
      id: 'lien-hpp',
      terminal: 'bash',
      commande: LIEN_HPP,
      placeholder: 'Combien de copies de double_de<int>, et l\'éditeur de liens accepte-t-il',
      sortie: 'double_de<int> dans autre.o et main.o : 2\n42',
      surligner: ['autre.o et main.o : 2', '42'],
      explication: `Chaque \`.cpp\` voit maintenant la définition et fabrique sa propre \`double_de<int>\`${N}: deux copies, une par \`.o\`. Pour une fonction ordinaire, ce serait \`multiple definition\`. Pour une instance de template, la norme autorise une définition par \`.cpp\`, à condition qu'elles soient identiques${N}: l'éditeur de liens n'en garde qu'une. La FAQ isocpp consacre une question à ce sujet${N}: «${N}Why can't I separate the definition of my templates class from its declaration and put it inside a .cpp file?${N}»`,
      verif: { commande: LIEN_HPP, attendu: '(?<![\\s\\S])double_de<int> dans autre\\.o et main\\.o : 2\\n42\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'tpp', texte: 'Le fichier .tpp' },
    {
      type: 'texte',
      texte: `Un en-tête plein de définitions se lit mal. Le sujet du module 08 propose une autre présentation${N}: «${N}You can define your templates in the header files as usual. Or, if you want to, you can write your template declarations in the header files and write their implementations in .tpp files. In any case, the header files are mandatory while the .tpp files are optional.${N}» Le \`.tpp\` n'a rien de spécial pour le compilateur${N}: c'est un fichier que le \`.hpp\` **inclut**, à la fin, à l'intérieur de sa garde. Ci-dessous, \`main.cpp\` est compilé seul, puis avec le \`.tpp\` ajouté à la ligne de commande, comme s'il figurait dans les sources du Makefile.`,
    },
    {
      type: 'prediction',
      id: 'tpp-inclus',
      terminal: 'bash',
      commande: TPP,
      placeholder: 'Ce qu\'affiche le programme, puis ce que devient la deuxième commande',
      sortie: '42\ndouble_de.tpp: file not recognized: file format not recognized\nld returned 1 exit status',
      surligner: ['42', 'file format not recognized'],
      explication: `Pour \`main.cpp\`, tout se passe comme si la définition était écrite dans le \`.hpp\`${N}: le préprocesseur a recopié le \`.tpp\` à la place du \`#include\`. Le \`.tpp\` ne se compile donc **jamais** seul. \`c++\` reconnaît un fichier source à son extension (\`.cpp\`, \`.cc\`…)${N}; il ne connaît pas \`.tpp\`, le transmet tel quel à l'éditeur de liens, qui ne sait qu'en faire. Dans un Makefile, le \`.tpp\` n'a pas sa place parmi les fichiers à compiler, mais parmi les dépendances qui doivent provoquer une recompilation quand ils changent.`,
      verif: { commande: TPP, attendu: '(?<![\\s\\S])42\\ndouble_de\\.tpp: file not recognized: file format not recognized\\nld returned 1 exit status\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'deduction', texte: 'Déduire T' },
    {
      type: 'texte',
      texte: `\`est_entre(bas, x, haut)\` dit si \`x\` se trouve entre deux bornes, avec le seul opérateur \`<\`. Ses trois paramètres sont du même type \`T\`. Le programme l'appelle avec trois \`int\`, puis trois \`std::string\`${N}; \`-DMELANGE\` passe un \`double\` au milieu de deux \`int\` (une démonstration d'erreur), \`-DEXPLICITE\` fait le même appel en écrivant \`est_entre<double>\`.`,
    },
    {
      type: 'prediction',
      id: 'melange',
      terminal: 'bash',
      commande: DEDUCTION,
      placeholder: 'Les deux réponses, puis l\'appel mélangé, puis l\'appel explicite',
      sortie: "1 0\nerror: no matching function for call to 'est_entre(int, double, int)'\nnote:   deduced conflicting types for parameter 'const T' ('int' and 'double')\n1 0\n1",
      surligner: ['deduced conflicting types', '1 0\n1'],
      explication: `\`std::cout\` affiche un \`bool\` en \`1\` ou \`0\`. Pour les chaînes, \`<\` compare dans l'ordre alphabétique${N}: \`"m"\` vient après \`"f"\`, d'où \`0\`. Avec \`(1, 2.5, 3)\`, le compilateur déduit \`T\` de chaque argument séparément${N}: \`int\`, puis \`double\`. Les deux ne concordent pas, et la déduction **ne convertit pas**${N}: il refuse plutôt que de choisir. Écrire \`est_entre<double>\` supprime la déduction${N}: \`T\` est fixé, et les \`int\` sont convertis comme pour une fonction ordinaire. La page [Function template](https://en.cppreference.com/w/cpp/language/function_template) de cppreference décrit la déduction en détail.`,
      verif: { commande: DEDUCTION, attendu: "(?<![\\s\\S])1 0\\nerror: no matching function for call to 'est_entre\\(int, double, int\\)'\\s*\\nnote: +deduced conflicting types for parameter 'const T' \\('int' and 'double'\\)\\s*\\n1 0\\n1\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'contraintes', texte: 'Ce que T doit savoir faire' },
    {
      type: 'texte',
      texte: `Rien, dans \`template <typename T>\`, ne dit ce que \`T\` doit savoir faire. C'est le corps qui le dit${N}: \`double_de\` exige un \`+\`, \`est_entre\` un \`<\`, et tous deux la copie. Le sujet du module 07 l'écrit${N}: les arguments «${N}must support all the comparison operators${N}». Avec \`-DNOTE\`, \`est_entre\` reçoit trois objets d'une petite classe \`Note\` qui ne définit aucun opérateur. Une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'contrainte',
      terminal: 'bash',
      commande: CONTRAINTE,
      placeholder: `Où le compilateur situe-t-il l'erreur${N}?`,
      sortie: "In instantiation of 'bool est_entre(const T&, const T&, const T&) [with T = Note]'\nrequired from here\nerror: no match for 'operator<' (operand types are 'const Note' and 'const Note')",
      surligner: ['[with T = Note]', "no match for 'operator<'"],
      explication: `L'erreur n'apparaît qu'à l'**instanciation**, et g++ la raconte en deux temps${N}: d'abord quelle instance il fabriquait (\`T = Note\`) et la ligne de l'appel qui l'a demandée (\`required from here\`), puis la ligne du template où \`<\` manque. Le template lui-même compilait très bien${N}; c'est le couple template + type qui échoue. Pour lire une telle erreur, on cherche d'abord la ligne \`required from here\`${N}: c'est dans **son** code qu'on a choisi le type. Ce qui manque à \`Note\` est une question de l'essai (page [Forme canonique et opérateurs](/comprendre/cpp/forme-canonique-et-operateurs)).`,
      verif: { commande: CONTRAINTE, attendu: "(?<![\\s\\S])In instantiation of 'bool est_entre\\(const T&, const T&, const T&\\) \\[with T = Note\\]'\\nrequired from here\\nerror: no match for 'operator<' \\(operand types are 'const Note' and 'const Note'\\)\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'classe', texte: 'Template de classe' },
    {
      type: 'texte',
      texte: `Une classe peut aussi être paramétrée par un type. \`Boite<T>\` garde un seul objet de type \`T\` et sait l'afficher entre crochets. Ici, le type ne se déduit pas${N}: on l'écrit, \`Boite<int>\`. Chaque fonction membre est elle-même un template, défini avec la classe. Le programme crée une \`Boite<int>\` et une \`Boite<std::string>\`${N}; \`-DMELANGE\` tente d'affecter l'une à l'autre (une démonstration d'erreur).`,
    },
    {
      type: 'prediction',
      id: 'boite',
      terminal: 'bash',
      commande: BOITE,
      placeholder: 'Les deux affichages, puis l\'affectation',
      sortie: "[42]\n[abc]\nerror: no match for 'operator=' (operand types are 'Boite<int>' and 'Boite<std::__cxx11::basic_string<char> >')",
      surligner: ["no match for 'operator='"],
      explication: `\`Boite<int>\` et \`Boite<std::string>\` sont **deux classes sans rapport**, fabriquées à partir du même patron${N}: aucune conversion de l'une vers l'autre, et l'opérateur d'affectation que le compilateur a généré pour \`Boite<int>\` n'accepte qu'une \`Boite<int>\`. Ce n'est pas de l'héritage${N}: rien ne permet de ranger les deux sous un même type de base. \`Boite<int>\` est un nom de type complet, qu'on peut passer, copier, mettre dans une autre \`Boite\`.`,
      verif: { commande: BOITE, attendu: "(?<![\\s\\S])\\[42\\]\\n\\[abc\\]\\nerror: no match for 'operator=' \\(operand types are 'Boite<int>' and 'Boite<std::__cxx11::basic_string<char> >'\\)\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Devant un template, trois questions${N}: où est sa **définition**, et chaque \`.cpp\` qui l'utilise la voit-il${N}? Quels opérateurs et quelles fonctions le corps demande-t-il à \`T\`${N}? Avec quels types l'as-tu réellement instancié${N}? Un template qui n'a été essayé qu'avec \`int\` n'a été vérifié que pour \`int\`${N}: une classe à toi, qui ne fournit que le strict nécessaire, en dit beaucoup plus.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'a-la-demande', texte: 'Instancié à la demande' },
    {
      type: 'texte',
      texte: `\`boite.cpp\` crée aussi une \`Boite<Note>\`, où \`Note\` est une classe vide${N}: \`montre\` ne peut pas l'afficher, faute d'\`operator<<\`. Pourtant, le programme compile. Avec \`-DMONTRE\`, \`main\` appelle \`n.montre()\`. Avant de lancer, demande-toi pourquoi la première version compilait, et devine la longueur du message, en lignes.`,
    },
    {
      type: 'prediction',
      id: 'montre',
      terminal: 'bash',
      commande: MONTRE,
      placeholder: 'L\'instance en cause, l\'erreur, et le nombre de lignes du message',
      sortie: "In instantiation of 'void Boite<T>::montre() const [with T = Note]'\nerror: no match for 'operator<<'\n227",
      surligner: ['[with T = Note]', '227'],
      explication: `Une fonction membre d'un template de classe n'est instanciée que si elle est **appelée**${N}: tant que personne n'appelle \`montre\` sur une \`Boite<Note>\`, son corps n'est jamais compilé pour \`Note\`. Le message, lui, fait plus de deux cents lignes au banc${N}: g++ énumère tous les \`operator<<\` qu'il connaît et explique pourquoi aucun ne convient. Le nombre exact dépend de la version de la bibliothèque, pas la méthode de lecture${N}: la première ligne \`In instantiation of\`, puis la première \`error\`, et le reste seulement si besoin.`,
      verif: { commande: MONTRE, attendu: "(?<![\\s\\S])In instantiation of 'void Boite<T>::montre\\(\\) const \\[with T = Note\\]'\\nerror: no match for 'operator<<'\\n[0-9]+\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'pistes', texte: 'À toi de modifier' },
    {
      type: 'texte',
      texte: `Dans \`borne.cpp\`, quelle fonction membre faut-il ajouter à \`Note\`, et avec quel qualificatif, pour que \`-DNOTE\` compile${N}? Ajoute-la, puis retire ce qualificatif${N}: que dit g++, et pourquoi, sachant que \`est_entre\` reçoit des \`T const &\`${N}? Dans \`patron.cpp\`, ajoute un appel \`double_de<long>(21)\` et relance \`nm\`${N}: combien de lignes${N}?`,
    },
  ],
  verifie: [
    {
      question: `Un template est déclaré dans un \`.hpp\` et défini dans un \`.cpp\`${N}; un autre \`.cpp\` l'appelle. Quelle erreur${N}?`,
      options: ['Une erreur de syntaxe à la compilation', '`undefined reference` à l\'édition de liens', '`multiple definition` à l\'édition de liens'],
      bonne: 1,
      explication: `Le \`.cpp\` qui le définit ne l'appelle pas et ne fabrique aucune instance${N}; celui qui l'appelle ne voit pas la définition. L'éditeur de liens ne trouve donc l'instance nulle part.`,
      revoir: 'entete',
    },
    {
      question: `Définir un template de fonction dans un \`.hpp\`, est-ce interdit comme pour les autres fonctions${N}?`,
      options: [`Oui, 0 à l'exercice`, `Non${N}: la règle commune fait une exception pour les templates`, `Seulement s'il est dans un \`.tpp\``],
      bonne: 1,
      explication: `«${N}except for function templates${N}». Le sujet du module 07 l'exige même${N}: «${N}Templates must be defined in the header files.${N}»`,
      revoir: 'entete',
    },
    {
      question: `\`Boite<int>\` et \`Boite<std::string>\` sont-ils le même type${N}?`,
      options: [`Oui, une seule classe \`Boite\``, `Oui, \`Boite<std::string>\` hérite de \`Boite<int>\``, `Non, deux classes sans rapport`],
      bonne: 2,
      explication: `Chaque argument de template donne une classe distincte${N}: au banc, affecter l'une à l'autre ne compile pas.`,
      revoir: 'classe',
    },
    {
      question: `À quoi sert un fichier \`.tpp\`${N}?`,
      options: [`À ranger les définitions des templates, incluses par le \`.hpp\``, `À compiler les templates à part, comme un \`.cpp\``, `À rien en C++98`],
      bonne: 0,
      explication: `Il n'est jamais compilé seul${N}: le \`.hpp\` l'inclut, et le préprocesseur le recopie. Donné à \`c++\`, il est refusé («${N}file format not recognized${N}»).`,
      revoir: 'tpp',
    },
    {
      question: `\`est_entre\` est appelé avec une classe sans \`operator<\`. Quand l'erreur apparaît-elle${N}?`,
      options: [`Dès la définition du template`, `À l'exécution`, `À l'instanciation, avec le type en cause`],
      bonne: 2,
      explication: `Le template seul compile${N}; c'est l'instance \`[with T = Note]\` qui échoue, et g++ indique la ligne de l'appel (\`required from here\`).`,
      revoir: 'contraintes',
    },
  ],
  defi: `Le correcteur te demande de faire marcher un de tes templates avec un type que tu définis devant lui, une petite classe, puis de dire, avant de compiler, ce qu'elle doit fournir pour que le template l'accepte. Autre question possible${N}: pourquoi ton template est-il dans le \`.hpp\`, et que se passerait-il s'il était dans un \`.cpp\`${N}? Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'casts', titre: 'Les quatre casts' },
  suivant: { slug: 'stl', titre: 'Conteneurs, itérateurs et algorithmes' },
}
