// Page « Classes et encapsulation » : matiere dans docs/ressources/cpp-carte.md, concept 2 et annexe A (constmeth, membres, statique, ptrmembre).
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.B.1 et 5.B.2) : jouets `Carnet`, `Thermometre`, `Badge`, `Ticket`, `Etagere`, `Radio`, `Compteur` ; le pointeur sur fonction membre
// est montre seul, reaffecte, sans tableau, sans `switch` et sans chaine a comparer ; aucun lien avec un exercice.
// L'editeur de liens repete `undefined reference` une fois par usage : la commande n'en garde qu'une (grep -o | uniq).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const PRIVE = `cd "$(mktemp -d)" && cat > carnet.cpp <<'EOF'
#include <iostream>

class Carnet
{
private:
	int	_pages;
public:
	Carnet() : _pages(48) {}
	int	pages() const { return (_pages); }
};

int	main()
{
	Carnet	c;
#ifdef DIRECT
	c._pages = 0;
#endif
	std::cout << "pages : " << c.pages() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -DDIRECT carnet.cpp 2>&1 | grep 'error'
c++ -Wall -Wextra -Werror -std=c++98 carnet.cpp && ./a.out`

const CONST = `cd "$(mktemp -d)" && cat > thermo.cpp <<'EOF'
class Thermometre
{
	int	_lectures;
public:
	Thermometre() : _lectures(0) {}
#if CAS == 1
	int	lire() const { _lectures++; return (20); }
#else
	int	lire() { _lectures++; return (20); }
#endif
};

int	afficher(Thermometre const &t) { return (t.lire()); }

int	main()
{
	Thermometre	t;
	return (afficher(t) - 20);
}
EOF
for c in 1 2; do c++ -Wall -Wextra -Werror -std=c++98 -DCAS=$c thermo.cpp 2>&1 | grep 'error'; done`

const INIT = `cd "$(mktemp -d)" && cat > badge.cpp <<'EOF'
class Badge
{
	int const	_numero;
	int			&_compteur;
public:
#if CAS == 1
	Badge(int n, int &c) : _compteur(c) { _numero = n; }
#elif CAS == 2
	Badge(int n, int &c) : _numero(n) { (void)c; }
#elif CAS == 3
	Badge(int n, int &c) : _compteur(c), _numero(n) {}
#else
	Badge(int n, int &c) : _numero(n), _compteur(c) {}
#endif
	int	numero() const { return (_numero + _compteur); }
};

int	main() { int c = 0; Badge b(7, c); return (b.numero() - 7); }
EOF
for c in 1 2 3; do echo "CAS=$c"; c++ -Wall -Wextra -Werror -std=c++98 -DCAS=$c badge.cpp 2>&1 | grep 'error'; done
c++ -Wall -Wextra -Werror -std=c++98 badge.cpp && ./a.out && echo "sans CAS : exit $?"`

const STATIQUE = `cd "$(mktemp -d)" && cat > ticket.cpp <<'EOF'
#include <iostream>

class Ticket
{
	static int	_emis;
public:
	Ticket() { _emis++; }
	static int	emis() { return (_emis); }
};

#ifndef OUBLI
int	Ticket::_emis = 0;
#endif

int	main()
{
	Ticket	a;
	Ticket	b;
	{
		Ticket	c;
	}
	std::cout << "emis : " << Ticket::emis() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 ticket.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DOUBLI ticket.cpp 2>&1 | grep -oE "undefined reference to .Ticket::_emis.|ld returned 1 exit status" | uniq`

const STATIQUE_CONST = `cd "$(mktemp -d)" && cat > etagere.cpp <<'EOF'
#include <iostream>

class Etagere
{
public:
	static int const	_max = 10;
};

#ifdef DEFINI
int const	Etagere::_max;
#endif

int	triple(int const &n) { return (n * 3); }

int	main()
{
	std::cout << "max : " << Etagere::_max << std::endl;
	std::cout << "triple : " << triple(Etagere::_max) << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 etagere.cpp 2>&1 | grep -oE "undefined reference to .Etagere::_max.|ld returned 1 exit status" | uniq
c++ -Wall -Wextra -Werror -std=c++98 -DDEFINI etagere.cpp && ./a.out`

const POINTEUR = `cd "$(mktemp -d)" && cat > radio.cpp <<'EOF'
#include <iostream>

class Radio
{
public:
	void	allumer() { std::cout << "allumee" << std::endl; }
	void	eteindre() { std::cout << "eteinte" << std::endl; }
};

int	main()
{
	void	(Radio::*action)() = &Radio::allumer;
	Radio	r;
	Radio	*p = &r;

	(r.*action)();
	action = &Radio::eteindre;
	(p->*action)();
#ifdef SANS_OBJET
	action();
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 radio.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DSANS_OBJET radio.cpp 2>&1 | grep 'error'`

const SANS_THIS = `cd "$(mktemp -d)" && cat > compteur.cpp <<'EOF'
class Compteur
{
	int			_valeur;
	static int	_total;
public:
	Compteur() : _valeur(0) {}
	static int	total() { return (_total + _valeur); }
};

int	Compteur::_total = 0;

int	main() { return (Compteur::total()); }
EOF
c++ -Wall -Wextra -Werror -std=c++98 compteur.cpp 2>&1 | grep 'error'`

export const classesEtEncapsulation: DocsPage = {
  projet: 'cpp',
  slug: 'classes-et-encapsulation',
  titre: 'Classes et encapsulation',
  intro: `Après cette page, tu sauras ce que cachent \`private\` et \`public\`, ce que promet une fonction membre \`const\`, pourquoi certains membres ne s'initialisent que dans la liste d'initialisation, à quoi sert un membre \`static\` et pourquoi il faut le définir dans un \`.cpp\`, et comment appeler une fonction membre par un pointeur.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man g++'],
  comprendre: [
    { type: 'titre', id: 'encapsulation', texte: 'Ce que la classe cache' },
    {
      type: 'texte',
      texte: `Une classe regroupe des données (les **attributs**) et les fonctions qui les manipulent (les **fonctions membres**). Le sous-titre du module 00 annonce la suite${N}: «${N}Namespaces, classes, member functions, stdio streams, initialization lists, static, const, and some other basic stuff${N}». Le sujet du même module donne la règle de partage${N}: «${N}anything that will always be used inside a class is private, and that anything that can be used outside a class is public.${N}» Ce qui suit \`private:\` n'est accessible qu'aux fonctions membres de la classe${N}; ce qui suit \`public:\`, à tout le monde. Dans une \`class\`, tout ce qui précède la première étiquette est \`private\`${N}; dans une \`struct\`, \`public\`.`,
    },
    {
      type: 'texte',
      texte: `\`Carnet\` garde son nombre de pages en privé et le donne par une fonction membre publique, un **accesseur**. Avec \`-DDIRECT\`, \`main\` essaie d'écrire l'attribut lui-même.`,
    },
    {
      type: 'prediction',
      id: 'prive',
      terminal: 'bash',
      commande: PRIVE,
      placeholder: 'Ce que dit le compilateur avec -DDIRECT, puis la sortie sans',
      sortie: "carnet.cpp:16:11: error: 'int Carnet::_pages' is private within this context\npages : 48",
      surligner: ['is private within this context'],
      explication: `Le refus vient du compilateur, pas de l'exécution${N}: un attribut privé ne coûte rien, il interdit seulement d'y toucher depuis l'extérieur. Lire passe par \`pages()\`${N}; s'il faut modifier, une fonction membre qui vérifie la valeur avant de l'écrire. La feuille de correction du module 00 le dit pour le correcteur${N}: «${N}Beginners tend to to make everything public. That's what you need to check here.${N}» (la faute de frappe est dans la copie).`,
      verif: { commande: PRIVE, attendu: "(?<![\\s\\S])carnet\\.cpp:\\d+:\\d+: error: 'int Carnet::_pages' is private within this context\\npages : 48\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Un accesseur pour chaque attribut, ce n'est pas de l'encapsulation${N}: c'est un attribut public écrit en plus long. Avant d'écrire \`setX\`, demande-toi qui a besoin de modifier \`X\` depuis l'extérieur, et à quelle condition.`,
    },

    { type: 'titre', id: 'const', texte: 'Une fonction membre const' },
    {
      type: 'texte',
      texte: `Le mot \`const\` **après** les parenthèses (\`int lire() const;\`) promet que la fonction ne modifie pas l'objet sur lequel elle est appelée. Le compilateur tient la promesse à ta place, dans les deux sens${N}: il refuse qu'une fonction \`const\` modifie un attribut, et il refuse d'appeler une fonction non \`const\` sur un objet \`const\`, ou par une référence \`const\`. Ici, \`afficher\` reçoit le thermomètre par \`Thermometre const &\`. Avec \`CAS=1\`, \`lire\` est \`const\` mais compte ses lectures${N}; avec \`CAS=2\`, elle compte et n'est plus \`const\`.`,
    },
    {
      type: 'prediction',
      id: 'thermo',
      terminal: 'bash',
      commande: CONST,
      placeholder: "L'erreur de chaque cas",
      sortie: "thermo.cpp:7:32: error: increment of member 'Thermometre::_lectures' in read-only object\nthermo.cpp:13:56: error: passing 'const Thermometre' as 'this' argument discards qualifiers [-fpermissive]",
      surligner: ['read-only object', 'discards qualifiers'],
      explication: `Dans une fonction \`const\`, \`this\` pointe vers un objet \`const\`${N}: \`_lectures++\` y est refusé. Retirer \`const\` ne règle rien, l'erreur change de ligne${N}: \`afficher\` n'a qu'une référence \`const\`, et «${N}discards qualifiers${N}» veut dire que l'appel jetterait ce \`const\`. Le bon réflexe${N}: toute fonction membre qui ne fait que lire est \`const\`, dès qu'elle est écrite. Sinon, ta classe devient inutilisable le jour où quelqu'un la passe par référence \`const\`, ce que fait toute fonction qui reçoit un objet sans vouloir le copier ni le modifier.`,
      verif: { commande: CONST, attendu: "(?<![\\s\\S])thermo\\.cpp:\\d+:\\d+: error: increment of member 'Thermometre::_lectures' in read-only object\\nthermo\\.cpp:\\d+:\\d+: error: passing 'const Thermometre' as 'this' argument discards qualifiers \\[-fpermissive\\]\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'initialisation', texte: "La liste d'initialisation" },
    {
      type: 'texte',
      texte: `Entre la parenthèse fermante d'un constructeur et son corps, la **liste d'initialisation** (\`: _numero(n), _compteur(c)\`) donne leur valeur aux attributs **avant** que le corps ne commence. Dans le corps, il est trop tard${N}: les attributs existent déjà, on ne peut plus que leur **affecter** une valeur. Pour un \`int\`, la différence ne se voit pas. Pour deux sortes d'attributs, elle est tout${N}: un attribut \`const\` et une **référence** doivent recevoir leur valeur à leur création, et ne peuvent plus en changer. \`Badge\` en a un de chaque${N}; le constructeur est écrit de quatre façons.`,
    },
    {
      type: 'prediction',
      id: 'badge',
      terminal: 'bash',
      commande: INIT,
      placeholder: 'Quels cas compilent, et pourquoi le cas 3 échoue',
      sortie: "CAS=1\nbadge.cpp:7:9: error: uninitialized const member in 'const int' [-fpermissive]\nbadge.cpp:7:55: error: assignment of read-only member 'Badge::_numero'\nCAS=2\nbadge.cpp:9:9: error: uninitialized reference member in 'int&' [-fpermissive]\nCAS=3\nbadge.cpp:4:34: error: 'Badge::_compteur' will be initialized after [-Werror=reorder]\nbadge.cpp:3:25: error:   'const int Badge::_numero' [-Werror=reorder]\nbadge.cpp:11:9: error:   when initialized here [-Werror=reorder]\ncc1plus: all warnings being treated as errors\nsans CAS : exit 0",
      surligner: ['uninitialized const member', 'uninitialized reference member', 'will be initialized after'],
      explication: `Cas 1${N}: \`_numero\` n'est pas dans la liste, puis le corps essaie de l'écrire, deux erreurs. Cas 2${N}: la référence n'est attachée à rien. Le cas 3 surprend${N}: les deux attributs sont dans la liste, mais pas dans l'ordre de leur déclaration. Les attributs sont **toujours** initialisés dans l'ordre où la classe les déclare, quel que soit l'ordre de la liste${N}; \`-Wall\` contient \`-Wreorder\`, qui le signale, et \`-Werror\` en fait une erreur. Le danger est réel${N}: un attribut initialisé à partir d'un autre peut lire une valeur pas encore posée. Écris la liste dans l'ordre de la déclaration.`,
      verif: { commande: INIT, attendu: "(?<![\\s\\S])CAS=1\\nbadge\\.cpp:\\d+:\\d+: error: uninitialized const member in 'const int' \\[-fpermissive\\]\\nbadge\\.cpp:\\d+:\\d+: error: assignment of read-only member 'Badge::_numero'\\nCAS=2\\nbadge\\.cpp:\\d+:\\d+: error: uninitialized reference member in 'int&' \\[-fpermissive\\]\\nCAS=3\\nbadge\\.cpp:\\d+:\\d+: error: 'Badge::_compteur' will be initialized after \\[-Werror=reorder\\]\\nbadge\\.cpp:\\d+:\\d+: error:   'const int Badge::_numero' \\[-Werror=reorder\\]\\nbadge\\.cpp:\\d+:\\d+: error:   when initialized here \\[-Werror=reorder\\]\\ncc1plus: all warnings being treated as errors\\nsans CAS : exit 0\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Même quand le corps suffirait, prends l'habitude de la liste pour tous les attributs${N}: une seule étape au lieu de deux, et une seule règle à retenir. En soutenance, «${N}pourquoi cet attribut est-il dans la liste${N}?${N}» a une réponse courte${N}: parce qu'il est \`const\` ou référence, ou parce que c'est là qu'on initialise.`,
    },

    { type: 'titre', id: 'static', texte: 'Un membre static, partagé par toute la classe' },
    {
      type: 'texte',
      texte: `Un attribut \`static\` n'appartient à aucun objet${N}: il en existe un seul pour toute la classe, partagé par tous les objets, et il vit du début à la fin du programme. Dans la classe, il est seulement **déclaré**${N}; en C++98, il faut le **définir** une fois, dans un seul \`.cpp\` (\`int Ticket::_emis = 0;\`), sinon il n'existe nulle part en mémoire. Une fonction membre \`static\` s'appelle sans objet${N}: \`Ticket::emis()\`. Ici, le constructeur de \`Ticket\` incrémente un compteur partagé, et trois tickets sont créés, dont un dans un bloc qui se termine aussitôt.`,
    },
    {
      type: 'prediction',
      id: 'ticket',
      terminal: 'bash',
      commande: STATIQUE,
      placeholder: 'La valeur affichée, puis ce que dit -DOUBLI',
      sortie: "emis : 3\nundefined reference to `Ticket::_emis'\nld returned 1 exit status",
      surligner: ['emis : 3', 'undefined reference'],
      explication: `Le ticket \`c\` est détruit à la fin de son bloc, mais le compteur n'est jamais décrémenté${N}: il compte les tickets **émis**, pas ceux encore en vie. Sans la définition, le compilateur ne dit rien${N}: la déclaration lui suffit. C'est l'éditeur de liens qui cherche la variable et ne la trouve pas. Il le répète une fois par usage${N}; la commande n'en garde qu'une.`,
      verif: { commande: STATIQUE, attendu: "(?<![\\s\\S])emis : 3\\nundefined reference to .Ticket::_emis'\\nld returned 1 exit status\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Exception${N}: un attribut \`static const\` de type entier peut recevoir sa valeur dans la classe même (\`static int const _max = 10;\`). La définition hors de la classe n'a alors plus de valeur à donner, mais elle reste nécessaire dès que le programme prend l'adresse de l'attribut ou le lie à une référence. C'est le cas quand on le passe à une fonction qui reçoit \`int const &\`, comme \`triple\` ici, ou \`std::min\` aux modules 08 et 09. Le programme est compilé sans la ligne \`int const Etagere::_max;\`, puis avec.`,
    },
    {
      type: 'prediction',
      id: 'etagere',
      terminal: 'bash',
      commande: STATIQUE_CONST,
      placeholder: "Ce que dit l'éditeur de liens sans la définition, puis la sortie avec",
      sortie: "undefined reference to `Etagere::_max'\nld returned 1 exit status\nmax : 10\ntriple : 30",
      surligner: ['undefined reference'],
      explication: `Afficher \`Etagere::_max\` ne demande que sa valeur, que le compilateur connaît${N}: il la recopie. Une référence, elle, doit désigner une variable en mémoire, et sans la définition il n'y en a pas. La ligne \`int const Etagere::_max;\` se met dans un seul \`.cpp\`, sans répéter la valeur.`,
      verif: { commande: STATIQUE_CONST, attendu: "(?<![\\s\\S])undefined reference to .Etagere::_max'\\nld returned 1 exit status\\nmax : 10\\ntriple : 30\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le mot est le même qu'en C, le sens voisin${N}: une variable \`static\` dans une fonction C vit aussi tout le programme, mais elle n'est visible que dans sa fonction. Un attribut \`static\` est visible partout où la classe le permet (\`private\` ou \`public\`). La page [Les variables static](/comprendre/get_next_line/variables-static) de get_next_line explique la durée de vie.`,
    },

    { type: 'titre', id: 'pointeur-membre', texte: 'Un pointeur sur fonction membre' },
    {
      type: 'texte',
      texte: `Le sous-titre du module 01 annonce «${N}pointers to members${N}». En C, un pointeur de fonction suffit pour appeler la fonction. Une fonction membre, elle, travaille sur un objet${N}: le pointeur la désigne, mais l'appel demande un objet en plus. La déclaration porte le nom de la classe${N}: \`void (Radio::*action)()\` est un pointeur vers une fonction membre de \`Radio\` qui ne prend rien et ne rend rien. On le remplit avec \`&Radio::allumer\` (le \`&\` et le nom de la classe sont obligatoires), et on l'appelle avec \`.*\` sur un objet, \`->*\` sur un pointeur d'objet. Avec \`-DSANS_OBJET\`, le programme essaie de l'appeler comme une fonction ordinaire.`,
    },
    {
      type: 'prediction',
      id: 'radio',
      terminal: 'bash',
      commande: POINTEUR,
      placeholder: 'Les deux lignes affichées, puis ce que dit -DSANS_OBJET',
      sortie: "allumee\neteinte\nradio.cpp:20:15: error: must use '.*' or '->*' to call pointer-to-member function in 'action (...)', e.g. '(... ->* action) (...)'",
      surligner: ['(... ->* action) (...)'],
      explication: `Le même pointeur a désigné deux fonctions membres, et le même objet les a exécutées. Les parenthèses autour de \`r.*action\` sont obligatoires${N}: \`.*\` est moins prioritaire que l'appel, et \`r.*action()\` se lirait \`r.*(action())\`. Sans objet, aucun appel n'est possible${N}: le compilateur ne saurait pas sur quel \`this\` travailler. Le type du pointeur fixe la signature${N}: \`&Radio::allumer\` n'entre que dans un pointeur vers une fonction membre de \`Radio\` qui a les mêmes paramètres et le même retour. Choisir **quelle** fonction mettre dans le pointeur, et quand, c'est une question de conception${N}: le mécanisme ne la tranche pas.`,
      verif: { commande: POINTEUR, attendu: "(?<![\\s\\S])allumee\\neteinte\\nradio\\.cpp:\\d+:\\d+: error: must use '\\.\\*' or '->\\*' to call pointer-to-member function in 'action \\(\\.\\.\\.\\)', e\\.g\\. '\\(\\.\\.\\. ->\\* action\\) \\(\\.\\.\\.\\)'\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une fonction membre \`private\` reste privée à travers un pointeur${N}: \`&Radio::allumer\` ne s'écrit que là où \`allumer\` est accessible. Une fonction membre de la classe peut donc prendre l'adresse d'une fonction privée${N}; \`main\` ne le peut pas.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'static-sans-this', texte: 'Une fonction static et les attributs' },
    {
      type: 'texte',
      texte: `Une fonction membre \`static\` s'appelle sans objet${N}: elle n'a donc pas de \`this\`. Ici, \`total\` lit l'attribut partagé \`_total\` et l'attribut \`_valeur\`, qui appartient à chaque objet. Avant de lancer, décide lequel des deux pose problème.`,
    },
    {
      type: 'prediction',
      id: 'sans-this',
      terminal: 'bash',
      commande: SANS_THIS,
      placeholder: 'Ce que dit le compilateur',
      sortie: "compteur.cpp:7:52: error: invalid use of member 'Compteur::_valeur' in static member function",
      surligner: ['in static member function'],
      explication: `\`_total\` existe une fois pour toute la classe${N}: la fonction \`static\` y a accès. \`_valeur\` existe une fois **par objet**, et la fonction n'en a aucun sous la main${N}: \`Compteur::total()\` peut être appelé avant qu'un seul \`Compteur\` n'existe. L'inverse est permis${N}: une fonction membre ordinaire lit les attributs \`static\` sans rien de spécial.`,
      verif: { commande: SANS_THIS, attendu: "(?<![\\s\\S])compteur\\.cpp:\\d+:\\d+: error: invalid use of member 'Compteur::_valeur' in static member function\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'qui-voit-quoi', texte: 'Qui voit quoi' },
    {
      type: 'texte',
      texte: `Reprends \`Carnet\` et ajoute-lui un attribut privé \`static int _imprimes;\`, défini hors de la classe, et un attribut \`int const _format;\`, initialisé dans la liste. Pour chacune de ces lignes, prédis si elle compile, puis vérifie avec \`c++ -Wall -Wextra -Werror -std=c++98\`${N}: \`_format = 5;\` dans le corps du constructeur${N}; \`_imprimes++;\` dans \`pages() const\`${N}; \`c.pages();\` sur un \`Carnet const c;\` déclaré dans \`main\`${N}; \`Carnet::_imprimes = 0;\` dans \`main\`. Une de ces lignes passe alors qu'elle semble violer une promesse${N}: laquelle, et pourquoi${N}?`,
    },
  ],
  verifie: [
    {
      question: `Peut-on appeler une fonction membre non \`const\` sur un objet reçu par \`Thermometre const &\`${N}?`,
      options: [
        `Oui, si la fonction ne modifie rien en pratique`,
        `Non${N}: le compilateur refuse, l'appel jetterait le \`const\``,
        `Oui, mais seulement si l'attribut modifié est \`private\``,
      ],
      bonne: 1,
      explication: `Le compilateur ne regarde pas ce que fait la fonction, seulement sa déclaration${N}: «${N}discards qualifiers${N}». Une fonction qui ne fait que lire doit être déclarée \`const\`.`,
      revoir: 'const',
    },
    {
      question: `Où initialiser un attribut \`int const _id;\`${N}?`,
      options: [
        `Dans la liste d'initialisation du constructeur`,
        `Dans le corps du constructeur, avant toute autre instruction`,
        `N'importe où, tant que ce n'est fait qu'une fois`,
      ],
      bonne: 0,
      explication: `Dans le corps, l'attribut existe déjà${N}: on ne pourrait que lui affecter une valeur, ce qu'un \`const\` refuse («${N}assignment of read-only member${N}»). Même règle pour une référence.`,
      revoir: 'initialisation',
    },
    {
      question: `La liste d'initialisation est \`: _b(1), _a(2)\`, la classe déclare \`_a\` puis \`_b\`. Dans quel ordre sont-ils initialisés${N}?`,
      options: [
        `\`_b\` puis \`_a\`, l'ordre de la liste`,
        `L'ordre n'est pas défini`,
        `\`_a\` puis \`_b\`, l'ordre de la déclaration`,
      ],
      bonne: 2,
      explication: `Toujours l'ordre de la déclaration. \`-Wreorder\`, compris dans \`-Wall\`, signale l'écart, et \`-Werror\` le rend bloquant.`,
      revoir: 'initialisation',
    },
    {
      question: `Trois objets créés, un détruit. Un compteur \`static\` que seul le constructeur incrémente vaut${N}:`,
      options: [`2`, `3`, `Cela dépend de l'ordre des destructions`],
      bonne: 1,
      explication: `Le destructeur ne touche pas au compteur${N}: il compte les créations.`,
      revoir: 'static',
    },
    {
      question: `Faut-il un objet pour appeler une fonction par un pointeur sur fonction membre${N}?`,
      options: [
        `Oui${N}: \`(objet.*pointeur)()\` ou \`(adresse->*pointeur)()\``,
        `Non, le pointeur contient tout ce qu'il faut`,
        `Seulement si la fonction est \`const\``,
      ],
      bonne: 0,
      explication: `Sans objet, le compilateur refuse («${N}must use '.*' or '->*'${N}»)${N}: une fonction membre travaille toujours sur un \`this\`.`,
      revoir: 'pointeur-membre',
    },
  ],
  defi: `Ajoute à l'une de tes classes un compteur des objets **encore vivants**, et affiche-le à la fin du programme${N}: combien de lignes, et où${N}? Autre demande possible${N}: rends \`const\` toutes les fonctions membres qui peuvent l'être, recompile, et explique chaque erreur qui apparaît. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'memoire-references-pointeurs', titre: 'Mémoire, références et pointeurs' },
}
