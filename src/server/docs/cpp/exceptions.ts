// Page « Exceptions » : matiere dans docs/ressources/cpp-carte.md, concept 7 et annexe A (excfuite.cpp, ctorexc.cpp, what.cpp, terminate.cpp, adaptes) ; sorties du banc amd64 (g++ 11.4, valgrind 3.18), rejouees par npm run docs:verifier.
// Anti-corrige (carte 5.B.1 et 5.B.2) : aucun objet a niveau borne, aucune paire d'exceptions « trop haut / trop bas », aucun formulaire ni fabrique ; une seule classe d'exception imbriquee
// (Citerne::Debordement), lancee directement par main, sans test de borne ; le constructeur qui lance est montre sous l'angle du destructeur jamais appele et de la fuite (valgrind) ;
// terminate verifie par le code de sortie, pas par le texte de la libstdc++ ; la phrase du module 07 sur l'operateur [ ] n'est pas citee.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const REMONTEE = `cd "$(mktemp -d)" && cat > remontee.cpp <<'EOF'
#include <iostream>
#include <stdexcept>
#include <string>

class Trace
{
	std::string	_nom;
public:
	Trace(std::string const &nom) : _nom(nom) { std::cout << "+ " << _nom << std::endl; }
	~Trace() { std::cout << "- " << _nom << std::endl; }
};

void	etage2()
{
	Trace	t("etage2");

	throw std::runtime_error("panne");
	std::cout << "fin de etage2" << std::endl;
}

void	etage1()
{
	Trace	t("etage1");

	etage2();
	std::cout << "fin de etage1" << std::endl;
}

int	main()
{
	Trace	t("main");

	try
	{
		etage1();
	}
	catch (std::exception const &e)
	{
		std::cout << "rattrapee : " << e.what() << std::endl;
	}
	std::cout << "suite de main" << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 remontee.cpp && ./a.out`

const CITERNE_SRC = `cd "$(mktemp -d)" && cat > citerne.cpp <<'EOF'
#include <iostream>
#include <exception>

class Citerne
{
public:
	class Debordement : public std::exception
	{
	public:
#ifdef SANS_THROW
		char const	*what() const { return ("la citerne deborde"); }
#else
		char const	*what() const throw() { return ("la citerne deborde"); }
#endif
	};
};

int	main()
{
	try
	{
		throw Citerne::Debordement();
	}
	catch (std::exception &e)
	{
		std::cout << e.what() << std::endl;
	}
#ifdef VALEUR
	try
	{
		throw Citerne::Debordement();
	}
	catch (std::exception e)
	{
		std::cout << e.what() << std::endl;
	}
#endif
	return (0);
}
EOF`

const WHAT = `${CITERNE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 citerne.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DSANS_THROW citerne.cpp 2>&1 | grep -oE "error: [^[]*"`

const VALEUR = `${CITERNE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DVALEUR citerne.cpp 2>&1 | grep -oE "error: [^[]*"
c++ -Wall -Wextra -std=c++98 -DVALEUR citerne.cpp 2>/dev/null && ./a.out`

const FUITE = `cd "$(mktemp -d)" && cat > fuite.cpp <<'EOF'
#include <iostream>
#include <stdexcept>

class Tampon
{
	int	*_p;
public:
	Tampon() : _p(new int[100]) {}
	~Tampon() { delete[] _p; std::cout << "~Tampon" << std::endl; }
};

void	travail()
{
#ifdef RAII
	Tampon	t;
#else
	int		*p = new int[100];
#endif
	throw std::runtime_error("panne");
#ifndef RAII
	delete[] p;
#endif
}

int	main()
{
	try
	{
		travail();
	}
	catch (std::exception const &e)
	{
		std::cout << "rattrapee : " << e.what() << std::endl;
	}
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -g fuite.cpp && valgrind --leak-check=full ./a.out 2>&1 | grep -oE '^(rattrapee|~Tampon).*|definitely lost: .*|All heap blocks were freed.*'
c++ -Wall -Wextra -Werror -std=c++98 -g -DRAII fuite.cpp && valgrind --leak-check=full ./a.out 2>&1 | grep -oE '^(rattrapee|~Tampon).*|definitely lost: .*|All heap blocks were freed.*'`

const FUSEE = `cd "$(mktemp -d)" && cat > fusee.cpp <<'EOF'
#include <iostream>
#include <stdexcept>

class Moteur
{
public:
	Moteur() { std::cout << "Moteur()" << std::endl; }
	~Moteur() { std::cout << "~Moteur" << std::endl; }
};

class Fusee
{
	Moteur	_moteur;
	char	*_journal;
public:
	Fusee() : _journal(new char[32])
	{
		std::cout << "Fusee() lance" << std::endl;
		throw std::runtime_error("allumage");
	}
	~Fusee() { delete[] _journal; std::cout << "~Fusee" << std::endl; }
};

int	main()
{
	try
	{
		Fusee	f;
	}
	catch (std::exception const &e)
	{
		std::cout << "rattrapee : " << e.what() << std::endl;
	}
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -g fusee.cpp && valgrind --leak-check=full ./a.out 2>&1 | grep -oE '^(Moteur|Fusee|~|rattrapee).*|definitely lost: .*'`

const ORPHELINE = `cd "$(mktemp -d)" && cat > orpheline.cpp <<'EOF'
#include <stdexcept>

int	main()
{
	throw std::runtime_error("personne ne me rattrape");
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 orpheline.cpp && ./a.out 2>&1; echo "code de sortie : $?"`

const ORDRE = `cd "$(mktemp -d)" && cat > ordre.cpp <<'EOF'
#include <iostream>
#include <stdexcept>

int	main()
{
	try
	{
		throw std::runtime_error("panne");
	}
	catch (std::exception const &e)
	{
		std::cout << "std::exception : " << e.what() << std::endl;
	}
	catch (std::runtime_error const &e)
	{
		std::cout << "std::runtime_error : " << e.what() << std::endl;
	}
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 ordre.cpp 2>&1 | grep -oE "error: [^[]*"`

export const exceptions: DocsPage = {
  projet: 'cpp',
  slug: 'exceptions',
  titre: 'Exceptions',
  intro: `Après cette page, tu sauras ce que font \`throw\`, \`try\` et \`catch\`, dans quel ordre les objets locaux sont détruits quand une exception remonte, comment écrire une classe d'exception qui hérite de \`std::exception\` en C++98, pourquoi on rattrape par référence, ce qu'une exception fait perdre en mémoire, ce qu'il advient d'un objet dont le constructeur lance, et ce que vaut le code de sortie quand personne ne rattrape.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'polymorphisme', titre: 'Polymorphisme et classes abstraites' },
  mans: ['man g++', 'man valgrind', 'man 7 signal'],
  comprendre: [
    { type: 'titre', id: 'remontee', texte: 'throw, try, catch, la remontée' },
    {
      type: 'texte',
      texte: `Le module 05 s'intitule «${N}Repetition and Exceptions${N}». En C, une erreur remonte à la main${N}: chaque fonction renvoie un code, que l'appelant doit tester et transmettre. En C++, \`throw\` **lance** un objet, et l'exécution quitte aussitôt la fonction en cours, puis celle qui l'a appelée, et ainsi de suite, jusqu'au premier bloc \`try\` dont un \`catch\` accepte le type de l'objet lancé. Dans le programme, \`main\` appelle \`etage1\`, qui appelle \`etage2\`, qui lance un \`std::runtime_error\`. Chaque fonction crée un objet \`Trace\` qui affiche \`+\` à sa construction et \`-\` à sa destruction.`,
    },
    {
      type: 'prediction',
      id: 'etages',
      terminal: 'bash',
      commande: REMONTEE,
      placeholder: 'Les huit lignes, dans l\'ordre',
      sortie: '+ main\n+ etage1\n+ etage2\n- etage2\n- etage1\nrattrapee : panne\nsuite de main\n- main',
      surligner: ['- etage2\n- etage1\nrattrapee : panne'],
      explication: `Aucune des deux lignes «${N}fin de…${N}» ne s'affiche${N}: le code qui suit le \`throw\`, dans \`etage2\` comme dans \`etage1\`, est **sauté**. En quittant chaque fonction, l'exception détruit ses objets locaux, comme un \`return\` l'aurait fait${N}: c'est le **déroulement de la pile** (*stack unwinding*). Les destructeurs passent donc **avant** le \`catch\`, qui ne s'exécute qu'une fois arrivé dans \`main\`. Après le bloc \`catch\`, le programme reprend normalement à la ligne suivante, et \`t\` de \`main\` est détruit à la fin, comme d'habitude. \`std::runtime_error\` vient de \`<stdexcept>\`${N}; elle hérite de \`std::exception\`, et c'est pourquoi le \`catch\` sur \`std::exception const &\` l'accepte. La FAQ isocpp, page [Exceptions and Error Handling](https://isocpp.org/wiki/faq/exceptions), explique le mécanisme en détail.`,
      verif: { commande: REMONTEE, attendu: '(?<![\\s\\S])\\+ main\\n\\+ etage1\\n\\+ etage2\\n- etage2\\n- etage1\\nrattrapee : panne\\nsuite de main\\n- main\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'what', texte: 'Hériter de std::exception, redéfinir what()' },
    {
      type: 'texte',
      texte: `On peut lancer n'importe quel objet, même un \`int\`. L'usage est de lancer un objet d'une classe qui hérite de \`std::exception\` (\`<exception>\`)${N}: un seul \`catch\` sur \`std::exception\` rattrape alors aussi les exceptions de la bibliothèque standard. \`std::exception\` déclare une fonction virtuelle \`what\`, qui rend un message${N}; une dérivée la redéfinit. En C++98, sa déclaration dans la bibliothèque est \`virtual const char* what() const throw();\`. Le \`throw()\` final est une **spécification d'exception**${N}: il promet que \`what\` ne lance rien. Une classe peut en déclarer une autre à l'intérieur${N}; on la nomme alors \`Citerne::Debordement\`. Rien de plus qu'un nom rangé avec la classe qui s'en sert${N}: un objet \`Debordement\` n'a aucun objet \`Citerne\` à sa disposition. La seconde compilation, avec \`-DSANS_THROW\`, retire \`throw()\` de la redéfinition${N}: c'est une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'citerne',
      terminal: 'bash',
      commande: WHAT,
      placeholder: 'Ce qu\'affiche le programme, puis ce que dit le compilateur sans throw()',
      sortie: "la citerne deborde\nerror: looser exception specification on overriding virtual function 'virtual const char* Citerne::Debordement::what() const'",
      surligner: ['la citerne deborde', 'looser exception specification'],
      explication: `Le \`catch\` reçoit une référence sur \`std::exception\`, mais \`what\` est virtuelle${N}: c'est la version de \`Debordement\` qui répond, comme à la page précédente. Sans \`throw()\`, la redéfinition promet **moins** que la fonction de la base (elle pourrait lancer), et le compilateur refuse${N}: une dérivée ne peut pas affaiblir la promesse de sa base. Le texte de cppreference, page [std::exception::what](https://en.cppreference.com/w/cpp/error/exception/what), montre la déclaration «${N}(until C++11)${N}» avec \`throw()\`${N}; les versions suivantes écrivent \`noexcept\`, du C++11, donc interdit ici. Le sujet du module 05 précise aussi${N}: «${N}Please note that exception classes do not have to be designed in Orthodox Canonical Form. However, every other class must follow it.${N}»`,
      verif: { commande: WHAT, attendu: "(?<![\\s\\S])la citerne deborde\\nerror: looser exception specification on overriding virtual function 'virtual const char\\* Citerne::Debordement::what\\(\\) const'\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'reference', texte: 'Rattraper par référence' },
    {
      type: 'texte',
      texte: `Le sujet du module 05 demande des exceptions «${N}catchable using try and catch blocks${N}» et montre \`catch (std::exception & e)\`. Pourquoi une référence${N}? \`-DVALEUR\` ajoute un second bloc, identique, qui rattrape \`std::exception e\` **par valeur**. La première compilation garde les options habituelles${N}; la seconde retire \`-Werror\` et jette les avertissements, pour voir quand même ce que le programme affiche${N}: c'est une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'valeur',
      terminal: 'bash',
      commande: VALEUR,
      placeholder: 'Le refus du compilateur, puis les deux messages',
      sortie: "error: catching polymorphic type 'class std::exception' by value\nla citerne deborde\nstd::exception",
      surligner: ['by value', 'std::exception'],
      explication: `Rattraper par valeur, c'est construire un nouvel objet \`std::exception\` par copie de la partie \`std::exception\` de l'objet lancé${N}: le **slicing** de la page [Polymorphisme](/comprendre/cpp/polymorphisme). Le \`what\` appelé est celui de \`std::exception\`, qui rend ici son nom de classe, et le message de \`Debordement\` est perdu. Le [manuel de GCC](https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/C_002b_002b-Dialect-Options.html) range ce cas sous \`-Wcatch-value\`, activé par \`-Wall\`. Par référence, rien n'est copié et l'objet lancé garde son type réel. La même page de la FAQ isocpp le résume${N}: lancer par valeur, rattraper par référence.`,
      verif: { commande: VALEUR, attendu: "(?<![\\s\\S])error: catching polymorphic type 'class std::exception' by value\\s*\\nla citerne deborde\\nstd::exception\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'fuite', texte: 'Ce que le saut fait perdre' },
    {
      type: 'texte',
      texte: `Le code qui suit un \`throw\` est sauté, \`delete\` compris. Dans \`fuite.cpp\`, \`travail\` alloue 100 \`int\` par \`new[]\`, lance, puis libère. Avec \`-DRAII\`, le pointeur nu est remplacé par un objet local \`Tampon\`, qui alloue dans son constructeur et libère dans son destructeur. Les deux versions tournent sous valgrind${N}; seuls les messages du programme et le bilan sont gardés.`,
    },
    {
      type: 'prediction',
      id: 'tampon',
      terminal: 'bash',
      commande: FUITE,
      placeholder: 'Les messages et le bilan de valgrind, sans puis avec -DRAII',
      sortie: 'rattrapee : panne\ndefinitely lost: 400 bytes in 1 blocks\n~Tampon\nrattrapee : panne\nAll heap blocks were freed -- no leaks are possible',
      surligner: ['definitely lost: 400 bytes in 1 blocks', '~Tampon\nrattrapee : panne'],
      explication: `Sans \`Tampon\`, le \`delete[]\` n'est jamais atteint${N}: 100 \`int\` de 4 octets sont perdus, et l'exception, elle, a bien été rattrapée${N}: aucun message n'avertit. Avec \`Tampon\`, le déroulement de la pile détruit l'objet local en quittant \`travail\`, et son destructeur libère. D'où l'ordre${N}: \`~Tampon\` **avant** le message du \`catch\`, comme les \`Trace\` de la première expérience. Confier chaque ressource à un objet dont le destructeur la rend, c'est ce que la [FAQ de Stroustrup](https://www.stroustrup.com/bs_faq2.html) appelle *RAII* (*Resource Acquisition Is Initialization*). Le C++98 a bien \`std::auto_ptr\`, mais sa copie transfère la propriété et vide l'original${N}; \`std::unique_ptr\` est du C++11. Reste à se demander, pour chaque \`new\` d'un programme, ce qui le libère si une exception passe entre les deux.`,
      verif: { commande: FUITE, attendu: '(?<![\\s\\S])rattrapee : panne\\ndefinitely lost: 400 bytes in 1 blocks\\n~Tampon\\nrattrapee : panne\\nAll heap blocks were freed -- no leaks are possible\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'constructeur', texte: 'Un constructeur qui lance' },
    {
      type: 'texte',
      texte: `Un constructeur ne renvoie rien${N}: une exception est le moyen naturel de signaler un échec. Que devient alors l'objet à moitié construit${N}? \`Fusee\` a un attribut \`Moteur\`, alloue 32 octets dans sa liste d'initialisation, puis lance depuis le corps de son constructeur. Son destructeur libère ces 32 octets. Le programme tourne sous valgrind.`,
    },
    {
      type: 'prediction',
      id: 'fusee',
      terminal: 'bash',
      commande: FUSEE,
      placeholder: 'Quels constructeurs et destructeurs, puis le bilan',
      sortie: 'Moteur()\nFusee() lance\n~Moteur\nrattrapee : allumage\ndefinitely lost: 32 bytes in 1 blocks',
      surligner: ['~Moteur\nrattrapee', 'definitely lost: 32 bytes in 1 blocks'],
      explication: `\`~Fusee\` ne s'affiche jamais. Un objet n'existe qu'une fois son constructeur **terminé**${N}; celui de \`Fusee\` ne l'a pas été, il n'y a donc pas de \`Fusee\` à détruire, et son destructeur n'est pas appelé. L'attribut \`_moteur\`, lui, était entièrement construit${N}: il est détruit. Le \`char *\` aussi était construit, mais un pointeur nu n'a pas de destructeur qui libère${N}: ses 32 octets sont perdus. Libérer dans le destructeur ce que le constructeur a alloué avant de lancer ne marche donc pas. Que faudrait-il changer pour que ces 32 octets soient rendus${N}? La section précédente a déjà la réponse.`,
      verif: { commande: FUSEE, attendu: '(?<![\\s\\S])Moteur\\(\\)\\nFusee\\(\\) lance\\n~Moteur\\nrattrapee : allumage\\ndefinitely lost: 32 bytes in 1 blocks\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'terminate', texte: 'Quand personne ne rattrape' },
    {
      type: 'texte',
      texte: `Si l'exception remonte au-delà de \`main\` sans rencontrer de \`catch\` qui lui convienne, le programme appelle \`std::terminate\`, qui par défaut appelle \`abort\`. \`orpheline.cpp\` lance depuis \`main\`, sans \`try\`.`,
    },
    {
      type: 'prediction',
      id: 'orpheline',
      terminal: 'bash',
      commande: ORPHELINE,
      placeholder: 'Ce qui s\'affiche, et le code de sortie',
      sortie: "terminate called after throwing an instance of 'std::runtime_error'\n  what():  personne ne me rattrape\ncode de sortie : 134",
      surligner: ['code de sortie : 134'],
      explication: `Les deux premières lignes, sur la sortie d'erreur, sont écrites par la bibliothèque standard de g++ (la libstdc++)${N}; une autre bibliothèque les formule autrement. Le code de sortie, lui, ne dépend que du système${N}: \`abort\` envoie le signal \`SIGABRT\`, numéro 6, et le shell rend 128 + 6 = **134** pour un programme tué par un signal (\`man 7 signal\`). Que la pile soit déroulée ou non avant \`terminate\` est *implementation-defined* selon le standard${N}: ne compte pas sur les destructeurs dans ce cas. Pour qu'aucune exception n'échappe, \`catch (...)\` accepte tout objet lancé, sans donner accès à lui${N}; un \`catch (std::exception &e)\` placé avant lui garde le message. Voir la page [std::terminate](https://en.cppreference.com/w/cpp/error/terminate) de cppreference.`,
      verif: { commande: ORPHELINE, attendu: '(?<![\\s\\S])[\\s\\S]*?code de sortie : 134\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Lancer ou rendre une valeur d'erreur${N}? Le sujet du module 08 laisse le choix${N}: «${N}you can either throw an exception or return an error value of your choice. If you need some inspiration, analyze how standard containers behave.${N}» Une exception ne peut pas être ignorée par oubli, mais elle coûte une remontée et un \`try\` quelque part${N}; une valeur d'erreur est légère, mais l'appelant peut ne pas la tester. Pour chaque fonction, demande-toi${N}: l'échec est-il normal ou exceptionnel, et qui saura quoi en faire${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ordre-catch', texte: 'L\'ordre des catch' },
    {
      type: 'texte',
      texte: `Un \`try\` peut avoir plusieurs \`catch\`, essayés **dans l'ordre**. Ici, le premier attend \`std::exception\`, le second \`std::runtime_error\`, qui en hérite. Avant de lancer, demande-toi si le second pourra jamais servir.`,
    },
    {
      type: 'prediction',
      id: 'ordre',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: 'Ce que dit le compilateur',
      sortie: "error: exception of type 'std::runtime_error' will be caught by earlier handler",
      surligner: ['will be caught by earlier handler'],
      explication: `Le premier \`catch\` dont le type correspond gagne, et un \`std::runtime_error\` **est** un \`std::exception\`${N}: le second bloc ne servirait jamais. g++ le signale même sans \`-Wall\`, et \`-Werror\` en fait une erreur. Les \`catch\` les plus précis viennent donc en premier, le plus général en dernier, et \`catch (...)\` tout à la fin.`,
      verif: { commande: ORDRE, attendu: "(?<![\\s\\S])error: exception of type 'std::runtime_error' will be caught by earlier handler\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'relancer', texte: 'Relancer, et lancer pendant la remontée' },
    {
      type: 'texte',
      texte: `Dans \`remontee.cpp\`, ajoute un \`try\` dans \`etage1\` autour de l'appel à \`etage2\`, avec un \`catch\` qui affiche un message puis écrit \`throw;\` seul. Qui rattrape ensuite, et avec quel message${N}? Remplace \`throw;\` par \`throw e;\`, où \`e\` est un \`std::exception const &\`${N}: que devient le message dans \`main\`, et pourquoi${N}? Enfin, ajoute un \`throw\` dans le destructeur de \`Trace\`${N}: que dit g++, et pourquoi parle-t-il du C++11${N}? Si ce destructeur lançait pendant qu'une exception remonte déjà, que se passerait-il${N}? La page [std::terminate](https://en.cppreference.com/w/cpp/error/terminate) de cppreference répond.`,
    },
  ],
  verifie: [
    {
      question: `Une exception sort de \`main\` sans être rattrapée. Quel code de sortie le shell affiche-t-il${N}?`,
      options: ['0', '1', '134'],
      bonne: 2,
      explication: `\`std::terminate\` appelle \`abort\`, qui envoie \`SIGABRT\` (6)${N}: 128 + 6 = 134.`,
      revoir: 'terminate',
    },
    {
      question: `Pourquoi rattraper par \`std::exception &\` plutôt que par \`std::exception\`${N}?`,
      options: [`Par valeur, l'objet est tranché${N}: \`what()\` rend le message de \`std::exception\`, pas celui de la dérivée`, `Par valeur, le \`catch\` ne rattrape plus les dérivées`, `C'est une convention sans effet sur le programme`],
      bonne: 0,
      explication: `Le paramètre par valeur est une copie de la seule partie \`std::exception\`. Au banc, il affiche \`std::exception\`, et \`-Wall -Werror\` refuse de compiler.`,
      revoir: 'reference',
    },
    {
      question: `Le constructeur d'un objet lance une exception. Son destructeur est-il appelé${N}?`,
      options: [`Oui, au moment du déroulement de la pile`, `Non, l'objet n'a jamais fini d'être construit${N}; seuls les attributs déjà construits sont détruits`, `Oui, mais seulement si l'objet a été créé par \`new\``],
      bonne: 1,
      explication: `\`~Fusee\` ne s'affiche pas, \`~Moteur\` si. Ce que le constructeur a alloué dans un pointeur nu est perdu.`,
      revoir: 'constructeur',
    },
    {
      question: `En C++98, que faut-il ajouter à \`char const *what() const\` dans une classe dérivée de \`std::exception\`${N}?`,
      options: [`\`noexcept\``, `\`throw()\``, `\`virtual\`, sinon la redéfinition est refusée`],
      bonne: 1,
      explication: `La version de la base promet de ne rien lancer${N}; sans \`throw()\`, g++ refuse${N}: «${N}looser exception specification${N}». \`noexcept\` est du C++11.`,
      revoir: 'what',
    },
    {
      question: `Une fonction fait \`new\`, puis une ligne qui lance, puis le \`delete\`. L'exception est rattrapée dans \`main\`. Que montre valgrind${N}?`,
      options: [`Rien, le déroulement de la pile libère la mémoire`, `Un bloc perdu, car le \`delete\` a été sauté`, `Une erreur «${N}Invalid free${N}»`],
      bonne: 1,
      explication: `Le déroulement ne détruit que les objets locaux${N}; un pointeur nu n'a pas de destructeur qui libère. Il faut confier la mémoire à un objet local.`,
      revoir: 'fuite',
    },
  ],
  defi: `Le correcteur te demande d'ajouter une nouvelle classe d'exception à l'une de tes classes, de la lancer dans un cas précis et de la rattraper dans \`main\` par \`std::exception &\`. Autre demande possible${N}: faire afficher le message de toute exception non prévue au lieu de laisser le programme s'arrêter, puis expliquer ce qu'il se passait avant, code de sortie compris. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'polymorphisme', titre: 'Polymorphisme et classes abstraites' },
  suivant: { slug: 'casts', titre: 'Les quatre casts' },
}
