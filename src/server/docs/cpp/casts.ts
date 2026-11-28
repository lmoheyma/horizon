// Page « Les quatre casts » : matiere dans docs/ressources/cpp-carte.md, concept 8 et annexe A (casts.cpp, dyncast.cpp, dyncast_nonpoly.cpp, cstdint.cpp, adaptes) ; sorties du banc amd64 (g++ 11.4), rejouees par npm run docs:verifier.
// Anti-corrige (carte 5.B.1, 5.B.2, 5.A.10) : aucune conversion de scalaires (un seul static_cast<int>(3.99) en dur), aucune detection de type d'un litteral ; aucun aller-retour pointeur <-> entier,
// uintptr_t montre par son seul en-tete ; une seule derivee (Vehicule/Velo, qui redefinit la fonction virtuelle roues, jamais appelee), dynamic_cast montre une fois en pointeur (NULL) et une fois en reference (std::bad_cast non rattrapee, code 134 explique sur place, sans renvoi a la page exceptions),
// sans fonction qui examine un pointeur de base ; l'en-tete de std::bad_cast n'est pas nomme ; aucun lien entre un cast et un exercice du module 06.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OUTIL = `cd "$(mktemp -d)" && cat > outil.cpp <<'EOF'
#include <iostream>

int	main()
{
	double	d = 3.99;

	std::cout << static_cast<int>(d) << std::endl;
#ifdef POINTEUR
	float	*f = static_cast<float *>(&d);
#elif defined(STYLE_C)
	float	*f = (float *)&d;
#endif
#if defined(POINTEUR) || defined(STYLE_C)
	(void)f;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 outil.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DPOINTEUR outil.cpp 2>&1 | grep -oE "error: [^[]*"
c++ -Wall -Wextra -Werror -std=c++98 -DSTYLE_C outil.cpp && echo "style C : compile"
c++ -Wall -Wextra -Werror -std=c++98 -Wold-style-cast -DSTYLE_C outil.cpp 2>&1 | grep -oE "error: [^[]*"`

const VELO_SRC = `cd "$(mktemp -d)" && cat > velo.cpp <<'EOF'
#include <iostream>

class Vehicule
{
public:
#ifndef SANS_VIRTUEL
	virtual ~Vehicule() {}
	virtual int	roues() const { return (4); }
#endif
};

class Velo : public Vehicule
{
#ifndef SANS_VIRTUEL
public:
	int	roues() const { return (2); }
#endif
};

int	main()
{
	Velo		velo;
	Vehicule	vehicule;
	Vehicule	*v1 = &velo;
	Vehicule	*v2 = &vehicule;

#ifndef REFERENCE
	std::cout << "un Velo, dynamic_cast : " << (dynamic_cast<Velo *>(v1) ? "adresse" : "NULL") << std::endl;
	std::cout << "un Vehicule, dynamic_cast : " << (dynamic_cast<Velo *>(v2) ? "adresse" : "NULL") << std::endl;
	std::cout << "un Vehicule, static_cast : " << (static_cast<Velo *>(v2) ? "adresse" : "NULL") << std::endl;
#else
	std::cout << "avant" << std::endl;
	Velo	&r = dynamic_cast<Velo &>(*v2);
	(void)r;
	(void)v1;
	std::cout << "apres" << std::endl;
#endif
	return (0);
}
EOF`

const POINTEUR = `${VELO_SRC}
c++ -Wall -Wextra -Werror -std=c++98 velo.cpp && ./a.out`

const REFERENCE = `${VELO_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DREFERENCE velo.cpp && ./a.out 2>&1; echo "code de sortie : $?"`

const NON_POLY = `${VELO_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DSANS_VIRTUEL velo.cpp 2>&1 | grep -oE "error: [^[]*"`

const OCTETS = `cd "$(mktemp -d)" && cat > octets.cpp <<'EOF'
#include <iostream>

int	main()
{
	int				n = 258;
	unsigned char	*o = reinterpret_cast<unsigned char *>(&n);

	std::cout << static_cast<int>(o[0]) << " " << static_cast<int>(o[1]) << std::endl;
#ifdef NOMBRE
	double	d = reinterpret_cast<double>(n);
	(void)d;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 octets.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DNOMBRE octets.cpp 2>&1 | grep -oE "error: [^[]*"`

const TAILLE = `cd "$(mktemp -d)" && cat > taille.cpp <<'EOF'
#ifdef CPP11
# include <cstdint>
#else
# include <stdint.h>
#endif
#include <iostream>

int	main()
{
	uintptr_t	n = 42;

	std::cout << n << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 taille.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DCPP11 taille.cpp 2>&1 | grep -oE "error: #error [^.]*"`

const CONSTANT = `cd "$(mktemp -d)" && cat > constant.cpp <<'EOF'
#include <iostream>

void	affiche(char *s)
{
	std::cout << s << std::endl;
}

int	main()
{
	char const	*texte = "lecture seule";

#ifdef SANS_CAST
	affiche(texte);
#elif defined(STATIQUE)
	affiche(static_cast<char *>(texte));
#else
	affiche(const_cast<char *>(texte));
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 constant.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DSANS_CAST constant.cpp 2>&1 | grep -oE "error: [^[]*"
c++ -Wall -Wextra -Werror -std=c++98 -DSTATIQUE constant.cpp 2>&1 | grep -oE "error: [^[]*"`

export const casts: DocsPage = {
  projet: 'cpp',
  slug: 'casts',
  titre: 'Les quatre casts',
  intro: `Après cette page, tu sauras pourquoi le C++ remplace le cast du C par quatre opérateurs, ce que chacun accepte et refuse (\`static_cast\`, \`dynamic_cast\`, \`reinterpret_cast\`, \`const_cast\`), comment un \`dynamic_cast\` échoue sur un pointeur et sur une référence, et d'où vient \`uintptr_t\` en C++98.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'exceptions', titre: 'Exceptions' },
  mans: ['man g++'],
  comprendre: [
    { type: 'titre', id: 'style-c', texte: 'Le cast du C, découpé en quatre' },
    {
      type: 'texte',
      texte: `Le module 06 s'intitule «${N}C++ casts${N}» et pose une règle pour tout le module${N}: «${N}For each exercise, type conversion must be handled using a specific type of casting. Your choice will be reviewed during the defense.${N}» En C, \`(int)x\` convertit à peu près n'importe quoi en n'importe quoi, sans dire ce qu'il fait. Le C++ garde cette écriture, mais propose quatre opérateurs qui ont chacun un **domaine**${N}: le compilateur refuse ce qui en sort. Le premier, \`static_cast\`, couvre les conversions que le compilateur sait faire à partir des seuls types${N}: entre types numériques, vers et depuis \`void *\`, d'un pointeur de classe de base vers une dérivée. Dans \`outil.cpp\`, il tronque un \`double\`${N}; \`-DPOINTEUR\` lui demande de faire d'un \`double *\` un \`float *\`, \`-DSTYLE_C\` écrit la même chose avec le cast du C. Les compilations refusées sont des démonstrations d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'outil',
      terminal: 'bash',
      commande: OUTIL,
      placeholder: 'La valeur, puis ce que disent les trois compilations suivantes',
      sortie: "3\nerror: invalid 'static_cast' from type 'double*' to type 'float*'\nstyle C : compile\nerror: use of old-style cast to 'float*'",
      surligner: ["invalid 'static_cast'", 'style C : compile'],
      explication: `La conversion d'un \`double\` en \`int\` **tronque**${N}: 3.99 donne 3, pas 4. Un \`double *\` et un \`float *\` désignent des objets sans rapport${N}: lire un \`double\` comme un \`float\` n'est pas une conversion que \`static_cast\` sait faire, il refuse. Le cast du C, lui, compile sans un mot. D'après cppreference (page «${N}Explicit type conversion${N}»), \`(T)x\` essaie en substance \`const_cast\`, puis \`static_cast\`, puis \`reinterpret_cast\` (chacun éventuellement suivi d'un \`const_cast\`), et prend le premier qui passe${N}: ici le dernier, le plus dangereux, sans que rien ne le montre dans le code. L'option \`-Wold-style-cast\` de g++ ([manuel de GCC](https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/C_002b_002b-Dialect-Options.html)) signale chaque cast du C vers un type autre que \`void\`${N}; avec \`-Werror\`, c'est une erreur. Écrire le cast C++, c'est annoncer au lecteur, et au compilateur, ce qu'on veut faire.`,
      verif: { commande: OUTIL, attendu: "(?<![\\s\\S])3\\nerror: invalid 'static_cast' from type 'double\\*' to type 'float\\*'\\s*\\nstyle C : compile\\nerror: use of old-style cast to 'float\\*'\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'dynamic', texte: 'dynamic_cast, vérifié à l\'exécution' },
    {
      type: 'texte',
      texte: `Un \`Vehicule *\` peut désigner un \`Vehicule\` ou un \`Velo\`${N}: à la compilation, rien ne permet de savoir lequel. \`static_cast<Velo *>\` accepte la conversion vers la dérivée, mais **sans vérifier**. \`dynamic_cast\` vérifie, pendant l'exécution, le type réel de l'objet désigné. Dans \`velo.cpp\`, \`Velo\` dérive de \`Vehicule\` et redéfinit sa fonction virtuelle \`roues\`${N}; \`v1\` pointe un \`Velo\`, \`v2\` un simple \`Vehicule\`${N}; le programme affiche si chaque cast rend une adresse ou \`NULL\`.`,
    },
    {
      type: 'prediction',
      id: 'pointeur',
      terminal: 'bash',
      commande: POINTEUR,
      placeholder: 'Adresse ou NULL, pour chacune des trois lignes',
      sortie: 'un Velo, dynamic_cast : adresse\nun Vehicule, dynamic_cast : NULL\nun Vehicule, static_cast : adresse',
      surligner: ['dynamic_cast : NULL', 'static_cast : adresse'],
      explication: `Sur un \`Velo\`, \`dynamic_cast\` réussit. Sur un objet qui n'est pas un \`Velo\`, il rend \`NULL\`${N}: c'est ainsi qu'un \`dynamic_cast\` de **pointeur** signale son échec, et il faut tester le résultat avant de s'en servir. La norme ne définit pas le résultat de ce \`static_cast\` quand l'objet n'est pas un \`Velo\`${N}: g++ rend ici l'adresse inchangée, sans rien vérifier. Le \`Velo *\` obtenu ne désigne pas un \`Velo\`. \`static_cast\` vers une dérivée ne convient donc que si l'on **sait** déjà le type réel. La page [dynamic_cast](https://en.cppreference.com/w/cpp/language/dynamic_cast) de cppreference donne toutes les règles.`,
      verif: { commande: POINTEUR, attendu: '(?<![\\s\\S])un Velo, dynamic_cast : adresse\\nun Vehicule, dynamic_cast : NULL\\nun Vehicule, static_cast : adresse\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une référence, elle, ne peut pas valoir \`NULL\` (page [Mémoire, références et pointeurs](/comprendre/cpp/memoire-references-pointeurs)). Que fait alors un \`dynamic_cast\` de **référence** qui échoue${N}? Avec \`-DREFERENCE\`, le programme demande une \`Velo &\` sur \`v2\`, entre deux messages, sans \`try\`.`,
    },
    {
      type: 'prediction',
      id: 'reference',
      terminal: 'bash',
      commande: REFERENCE,
      placeholder: 'Les messages affichés, et le code de sortie',
      sortie: "avant\nterminate called after throwing an instance of 'std::bad_cast'\n  what():  std::bad_cast\ncode de sortie : 134",
      surligner: ["'std::bad_cast'", 'code de sortie : 134'],
      explication: `«${N}apres${N}» ne s'affiche jamais. Faute de pouvoir rendre une référence vide, le \`dynamic_cast\` **lance** une exception de type \`std::bad_cast\`. Personne ne la rattrape${N}: la bibliothèque appelle \`std::terminate\`, qui appelle \`abort\`. \`abort\` envoie le signal \`SIGABRT\`, numéro 6, et le shell rend 128 + 6 = 134 pour un programme tué par un signal (\`man 7 signal\`). Les deux lignes du milieu sont écrites par la libstdc++ et nomment le type lancé.`,
      verif: { commande: REFERENCE, attendu: "(?<![\\s\\S])avant\\n[\\s\\S]*?code de sortie : 134\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'reinterpret', texte: 'reinterpret_cast, les mêmes bits' },
    {
      type: 'texte',
      texte: `\`reinterpret_cast\` ne convertit pas une valeur${N}: il fait lire les mêmes bits comme s'ils étaient d'un autre type. Son domaine${N}: entre types de pointeurs (et vers ou depuis des entiers, voir cppreference). Il ne vérifie rien. Dans \`octets.cpp\`, un \`int\` valant 258 est lu octet par octet, à travers un \`unsigned char *\`. \`-DNOMBRE\` lui demande de faire d'un \`int\` un \`double\`${N}: une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'octets',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: 'Les deux premiers octets de 258, puis le refus',
      sortie: "2 1\nerror: invalid cast from type 'int' to type 'double'",
      surligner: ['2 1', 'invalid cast'],
      explication: `258 vaut 1 × 256 + 2. Le banc tourne sur un processeur *little-endian*${N}: l'octet de poids faible est rangé en premier, d'où \`2 1\`. Sur une machine *big-endian*, le même programme afficherait \`0 0\`${N}: \`reinterpret_cast\` donne un accès aux octets tels qu'ils sont en mémoire, et ce qu'on y lit dépend de la machine. En revanche, \`reinterpret_cast\` ne fait **aucune** conversion numérique${N}: d'un \`int\` vers un \`double\`, c'est le domaine de \`static_cast\`. La page [reinterpret_cast](https://en.cppreference.com/w/cpp/language/reinterpret_cast) de cppreference liste les seules conversions permises, et ce qu'on peut faire du résultat.`,
      verif: { commande: OCTETS, attendu: "(?<![\\s\\S])2 1\\nerror: invalid cast from type 'int' to type 'double'\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'const', texte: 'const_cast, et lui seul' },
    {
      type: 'texte',
      texte: `Le dernier ne fait qu'une chose${N}: ajouter ou retirer \`const\` (ou \`volatile\`). Son usage légitime${N}: appeler une fonction qui ne modifie pas son paramètre mais l'a déclaré sans \`const\`, souvent une vieille fonction écrite en C. \`affiche\` prend un \`char *\`${N}; le programme lui passe un \`char const *\`, avec \`const_cast\`, puis sans cast (\`-DSANS_CAST\`), puis avec \`static_cast\` (\`-DSTATIQUE\`).`,
    },
    {
      type: 'prediction',
      id: 'constant',
      terminal: 'bash',
      commande: CONSTANT,
      placeholder: 'Ce qu\'affiche le programme, puis les deux refus',
      sortie: "lecture seule\nerror: invalid conversion from 'const char*' to 'char*'\nerror: invalid 'static_cast' from type 'const char*' to type 'char*'",
      surligner: ['lecture seule', "invalid 'static_cast'"],
      explication: `Sans cast, la conversion implicite qui perd \`const\` est refusée. \`static_cast\` refuse aussi${N}: retirer \`const\` n'est pas dans son domaine, et seul \`const_cast\` le fait. Ce cast ne rend pas l'objet modifiable pour autant. \`texte\` désigne une chaîne littérale, réellement constante${N}; si \`affiche\` écrivait dans \`s\`, le comportement serait indéfini (cppreference, page [const_cast](https://en.cppreference.com/w/cpp/language/const_cast)). \`const_cast\` ne fait que taire le compilateur${N}: c'est au programmeur de savoir que personne n'écrira.`,
      verif: { commande: CONSTANT, attendu: "(?<![\\s\\S])lecture seule\\nerror: invalid conversion from 'const char\\*' to 'char\\*'\\s*\\nerror: invalid 'static_cast' from type 'const char\\*' to type 'char\\*'\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'uintptr', texte: 'uintptr_t en C++98' },
    {
      type: 'texte',
      texte: `Le sujet du module 06 nomme le type \`uintptr_t\`. La norme C99 le définit dans l'en-tête \`<stdint.h>\`, qui n'appartient pas au C++98. Le C++ l'a repris dans \`<cstdint>\`, mais seulement en C++11${N}: la page de cppreference s'intitule «${N}Standard library header <cstdint> (C++11)${N}». \`taille.cpp\` déclare un \`uintptr_t\` et l'affiche${N}; \`-DCPP11\` remplace \`<stdint.h>\` par \`<cstdint>\`, une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'taille',
      terminal: 'bash',
      commande: TAILLE,
      placeholder: 'Ce qu’affiche le programme, puis ce que dit g++ avec <cstdint>',
      sortie: '42\nerror: #error This file requires compiler and library support for the ISO C++ 2011 standard',
      surligner: ['ISO C++ 2011 standard'],
      explication: `Avec \`<stdint.h>\`, le programme compile en C++98. \`<cstdint>\` existe bien dans la bibliothèque de g++, mais il s'arrête sur une directive \`#error\` dès qu'on compile en C++98. En C++98, \`uintptr_t\` vient donc de l'en-tête **C** \`<stdint.h>\`. Cet en-tête n'appartient pas à la norme C++98, mais la bibliothèque C du système le fournit et g++ l'accepte. La norme C déclare d'ailleurs \`uintptr_t\` facultatif${N}: une implémentation peut ne pas le fournir.`,
      verif: { commande: TAILLE, attendu: '(?<![\\s\\S])42\\nerror: #error This file requires compiler and library support for the ISO C\\+\\+ 2011 standard\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Choisir un cast, c'est se poser trois questions${N}: la conversion change-t-elle la **valeur**, ou seulement la façon de lire les mêmes bits${N}? Le type réel est-il connu à la compilation, ou faut-il le vérifier à l'exécution${N}? Touche-t-elle à \`const\`${N}? Le sujet du module 06 dit que ce choix «${N}will be reviewed during the defense${N}»${N}: pour chaque cast de ton code, sache dire pourquoi les trois autres ne conviennent pas. La FAQ isocpp, page [Const Correctness](https://isocpp.org/wiki/faq/const-correctness), discute aussi des usages de \`const_cast\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'non-polymorphe', texte: 'Sans fonction virtuelle' },
    {
      type: 'texte',
      texte: `\`dynamic_cast\` lit le type réel de l'objet pendant l'exécution. Avec \`-DSANS_VIRTUEL\`, \`Vehicule\` perd son destructeur virtuel et sa fonction virtuelle \`roues\`, que \`Velo\` ne redéfinit plus${N}: il n'a plus aucune fonction virtuelle. Avant de lancer, demande-toi d'où \`dynamic_cast\` tirerait alors l'information.`,
    },
    {
      type: 'prediction',
      id: 'sans-virtuel',
      terminal: 'bash',
      commande: NON_POLY,
      placeholder: 'Ce que dit le compilateur',
      sortie: "error: cannot 'dynamic_cast' 'v1' (of type 'class Vehicule*') to type 'class Velo*' (source type is not polymorphic)\nerror: cannot 'dynamic_cast' 'v2' (of type 'class Vehicule*') to type 'class Velo*' (source type is not polymorphic)",
      surligner: ['source type is not polymorphic'],
      explication: `Le type réel se lit grâce aux informations que le compilateur ajoute aux classes **polymorphes**, celles qui ont au moins une fonction virtuelle (page [Polymorphisme](/comprendre/cpp/polymorphisme)). Sans elles, \`dynamic_cast\` vers une dérivée est refusé dès la compilation.`,
      verif: { commande: NON_POLY, attendu: "(?<![\\s\\S])error: cannot 'dynamic_cast' 'v1' \\(of type 'class Vehicule\\*'\\) to type 'class Velo\\*' \\(source type is not polymorphic\\)\\s*\\nerror: cannot 'dynamic_cast' 'v2' \\(of type 'class Vehicule\\*'\\) to type 'class Velo\\*' \\(source type is not polymorphic\\)\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'echanger', texte: 'Échanger les casts' },
    {
      type: 'texte',
      texte: `Dans \`outil.cpp\`, remplace le \`static_cast<float *>\` refusé par un \`reinterpret_cast\`${N}: compile-t-il, et que promet la norme sur \`*f\`${N}? Dans \`octets.cpp\`, essaie \`static_cast<unsigned char *>(&n)\`${N}: pourquoi le refus${N}? Dans \`velo.cpp\`, remplace le \`dynamic_cast\` de \`v2\` par un \`reinterpret_cast\`${N}: qu'affiche la ligne, et qu'est-ce qui a disparu${N}? Enfin, compile un de tes propres exercices avec \`-Wold-style-cast\`${N}: pour chaque cast du C signalé, lequel des quatre aurait-il fallu écrire${N}?`,
    },
  ],
  verifie: [
    {
      question: `Quel cast vérifie le type réel de l'objet pendant l'exécution${N}?`,
      options: ['`dynamic_cast`', '`static_cast`', '`reinterpret_cast`'],
      bonne: 0,
      explication: `\`static_cast\` vers une dérivée accepte sans vérifier${N}; \`dynamic_cast\` rend \`NULL\` ou lance si l'objet n'est pas du type demandé.`,
      revoir: 'dynamic',
    },
    {
      question: `Un \`dynamic_cast\` vers une **référence** échoue. Que se passe-t-il${N}?`,
      options: [`Il rend une référence nulle`, `Il lance une exception \`std::bad_cast\``, `Le programme ne compile pas`],
      bonne: 1,
      explication: `Une référence ne peut pas être vide${N}: l'échec passe par une exception. Non rattrapée, elle termine le programme (code 134).`,
      revoir: 'dynamic',
    },
    {
      question: `\`static_cast<float *>(&d)\`, où \`d\` est un \`double\`, compile-t-il${N}?`,
      options: [`Oui, et \`*f\` vaut la même valeur que \`d\``, `Oui, mais seulement avec \`-Wno-error\``, `Non${N}: deux types pointés sans rapport`],
      bonne: 2,
      explication: `g++${N}: «${N}invalid 'static_cast' from type 'double*' to type 'float*'${N}». Le cast du C, lui, compile, en se rabattant sur \`reinterpret_cast\`.`,
      revoir: 'style-c',
    },
    {
      question: `Au banc, en C++98, quel en-tête déclare \`uintptr_t\`${N}?`,
      options: ['`<cstdint>`', '`<stdint.h>`', '`<cstddef>`'],
      bonne: 1,
      explication: `\`<cstdint>\` est du C++11 et s'arrête sur un \`#error\` en C++98${N}; \`<stdint.h>\` est l'en-tête C99.`,
      revoir: 'uintptr',
    },
    {
      question: `Lequel des quatre casts peut retirer \`const\`${N}?`,
      options: ['`static_cast`', '`const_cast`, et lui seul', 'Les quatre'],
      bonne: 1,
      explication: `\`static_cast\` le refuse au banc. Et écrire ensuite dans un objet réellement constant reste indéfini.`,
      revoir: 'const',
    },
  ],
  defi: `Le correcteur montre un cast de ton code et te demande de le remplacer par un autre des quatre, puis d'expliquer avant de compiler pourquoi le compilateur va accepter ou refuser, et ce qui changerait à l'exécution. Autre demande possible${N}: expliquer ce que fait un \`dynamic_cast\` qui échoue, sur un pointeur puis sur une référence. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'exceptions', titre: 'Exceptions' },
  suivant: { slug: 'templates', titre: 'Templates' },
}
