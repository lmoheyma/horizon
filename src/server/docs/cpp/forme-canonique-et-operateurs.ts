// Page « Forme canonique et opérateurs » : matiere dans docs/ressources/cpp-carte.md, concept 4 et annexe A (canon, copie, autoaff, incr).
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4, valgrind 3.18, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.B.1 et 5.B.2), relecture stricte : jouets `Trace`, `Carnet`, `Etiquette`, `Signet` ; messages neutres (la signature du membre
// appele), jamais la sortie d'un sujet ; operateurs montres sur un compteur de pages, deux seulement (`++` et `<<`), sans liste des autres ;
// virgule fixe sur un seul nombre (5,25, decalage de 4 bits) par un awk aux valeurs en dur, sans classe, sans conversion inverse ni arrondi ecrits.
// La remarque du sujet CPP02 ex00 (« This line may be missing ») n'est pas reliee a l'elision : elle depend de l'implementation de l'exercice.
// Comportements indefinis (carte 5.A.9) : seules les lignes de valgrind et de la glibc sont verifiees, par des regex larges.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const TRACE_SRC = `cd "$(mktemp -d)" && cat > trace.cpp <<'EOF'
#include <iostream>

class Trace
{
public:
	Trace() { std::cout << "  Trace()" << std::endl; }
	Trace(Trace const &) { std::cout << "  Trace(Trace const &)" << std::endl; }
	Trace	&operator=(Trace const &) { std::cout << "  operator=" << std::endl; return (*this); }
	~Trace() { std::cout << "  ~Trace()" << std::endl; }
};

Trace	fabrique() { return (Trace()); }

int	main()
{
	std::cout << "Trace a;" << std::endl;
	Trace	a;
	std::cout << "Trace b(a);" << std::endl;
	Trace	b(a);
	std::cout << "Trace c = a;" << std::endl;
	Trace	c = a;
	std::cout << "c = b;" << std::endl;
	c = b;
	std::cout << "Trace d = fabrique();" << std::endl;
	Trace	d = fabrique();
	std::cout << "fin de main" << std::endl;
	return (0);
}
EOF`

const TRACE = `${TRACE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 trace.cpp && ./a.out`

const ELISION = `${TRACE_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -fno-elide-constructors trace.cpp && ./a.out | sed -n '/fabrique/,/fin/p'`

const COPIE = `cd "$(mktemp -d)" && cat > carnet.cpp <<'EOF'
#include <iostream>

class Carnet
{
	int	*_pages;
public:
	Carnet() : _pages(new int[4]) {}
	~Carnet() { delete[] _pages; }
	int	*pages() const { return (_pages); }
};

int	main()
{
	Carnet	a;
	{
		Carnet	b(a);
		std::cout << (a.pages() == b.pages() ? "meme bloc" : "blocs differents") << std::endl;
	}
	std::cout << "fin de main" << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -g carnet.cpp && ./a.out 2>&1; echo "exit $?"
valgrind ./a.out 2>&1 | grep -oE 'Invalid free\\(\\) / delete / delete\\[\\] / realloc\\(\\)|ERROR SUMMARY: [0-9]+ errors' | uniq`

const AUTOAFF = `cd "$(mktemp -d)" && cat > etiquette.cpp <<'EOF'
#include <iostream>
#include <cstring>

class Etiquette
{
	char	*_txt;
public:
	Etiquette(char const *s) : _txt(new char[std::strlen(s) + 1]) { std::strcpy(_txt, s); }
	~Etiquette() { delete[] _txt; }
	Etiquette	&operator=(Etiquette const &autre)
	{
		delete[] _txt;
		_txt = new char[std::strlen(autre._txt) + 1];
		std::strcpy(_txt, autre._txt);
		return (*this);
	}
	char const	*txt() const { return (_txt); }
};

int	main()
{
	Etiquette	e("bonjour");
	Etiquette	&meme = e;

	e = meme;
	std::cout << e.txt() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 -g etiquette.cpp && valgrind ./a.out 2>vg.txt >/dev/null
grep -m1 -oE 'Invalid read of size [0-9]+' vg.txt
grep -oE 'ERROR SUMMARY: [0-9]+ errors' vg.txt`

const SIGNET = `cd "$(mktemp -d)" && cat > signet.cpp <<'EOF'
#include <iostream>

class Signet
{
	int	_page;
public:
	Signet(int page) : _page(page) {}
	Signet	&operator++() { _page++; return (*this); }
	Signet	operator++(int) { Signet avant(*this); _page++; return (avant); }
	int		page() const { return (_page); }
};

std::ostream	&operator<<(std::ostream &o, Signet const &s)
{
	return (o << "page " << s.page());
}

int	main()
{
	Signet	s(10);

	std::cout << ++s << std::endl;
	std::cout << s++ << std::endl;
	std::cout << s << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 signet.cpp && ./a.out`

const FIXE = `awk 'BEGIN { print 5.25 * 2^4 }'`

const PASSAGE = `cd "$(mktemp -d)" && cat > passage.cpp <<'EOF'
#include <iostream>

class Trace
{
public:
	Trace() {}
	Trace(Trace const &) { std::cout << "  Trace(Trace const &)" << std::endl; }
	~Trace() { std::cout << "  ~Trace()" << std::endl; }
};

void	parValeur(Trace t) { (void)t; }
void	parReference(Trace const &t) { (void)t; }

int	main()
{
	Trace	a;

	std::cout << "parValeur(a);" << std::endl;
	parValeur(a);
	std::cout << "parReference(a);" << std::endl;
	parReference(a);
	std::cout << "fin de main" << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 passage.cpp && ./a.out`

export const formeCanoniqueEtOperateurs: DocsPage = {
  projet: 'cpp',
  slug: 'forme-canonique-et-operateurs',
  titre: 'Forme canonique et opérateurs',
  intro: `Après cette page, tu sauras quelle fonction de la forme canonique est appelée par chaque ligne d'un programme, pourquoi la copie fournie par le compilateur casse une classe qui possède un pointeur, ce que l'affectation d'un objet à lui-même révèle d'un \`operator=\`, comment se distinguent \`++x\` et \`x++\` quand on les écrit soi-même, pourquoi \`operator<<\` n'est pas un membre, et comment un nombre à virgule s'écrit en virgule fixe, calculé à la main.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'memoire-references-pointeurs', titre: 'Mémoire, références et pointeurs' },
  mans: ['man g++', 'man valgrind'],
  comprendre: [
    { type: 'titre', id: 'quatre-fonctions', texte: 'Les quatre fonctions' },
    {
      type: 'texte',
      texte: `Le module 02 s'intitule «${N}Ad-hoc polymorphism, operator overloading and the Orthodox Canonical class form${N}» et pose une règle qui vaudra jusqu'au module 09${N}: «${N}all your classes must be designed in the Orthodox Canonical Form, unless explicitly stated otherwise. They will then implement the four required member functions below${N}». Les quatre${N}: le constructeur par défaut, le constructeur par copie, l'opérateur d'affectation par copie et le destructeur. cppreference les range sous la «${N}rule of three${N}» (copie, affectation, destructeur), à laquelle la forme canonique ajoute le constructeur par défaut. La difficulté n'est pas de les écrire, c'est de savoir laquelle une ligne appelle. La classe \`Trace\` n'a que ces quatre membres, et chacun affiche sa propre signature.`,
    },
    {
      type: 'prediction',
      id: 'trace',
      terminal: 'bash',
      commande: TRACE,
      placeholder: 'Sous chaque ligne de main, le membre appelé',
      sortie: 'Trace a;\n  Trace()\nTrace b(a);\n  Trace(Trace const &)\nTrace c = a;\n  Trace(Trace const &)\nc = b;\n  operator=\nTrace d = fabrique();\n  Trace()\nfin de main\n  ~Trace()\n  ~Trace()\n  ~Trace()\n  ~Trace()',
      surligner: ['Trace c = a;\n  Trace(Trace const &)', 'c = b;\n  operator='],
      explication: `\`Trace c = a;\` contient un \`=\` mais appelle le constructeur par **copie**${N}: \`c\` naît à cette ligne, il n'y a rien à quoi affecter. \`c = b;\` appelle l'**affectation**, parce que \`c\` existe déjà. Le critère est donc l'existence de l'objet de gauche, pas la présence du signe. Les quatre objets sont détruits à la fin de \`main\`, dans l'ordre inverse de leur création. Reste la dernière ligne${N}: \`fabrique\` construit un \`Trace\` et le rend par valeur, et pourtant aucune copie n'apparaît.`,
      verif: { commande: TRACE, attendu: '(?<![\\s\\S])Trace a;\\n  Trace\\(\\)\\nTrace b\\(a\\);\\n  Trace\\(Trace const &\\)\\nTrace c = a;\\n  Trace\\(Trace const &\\)\\nc = b;\\n  operator=\\nTrace d = fabrique\\(\\);\\n  Trace\\(\\)\\nfin de main\\n(?:  ~Trace\\(\\)\\n){3}  ~Trace\\(\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'elision', texte: 'Une copie que le compilateur supprime' },
    {
      type: 'texte',
      texte: `Rendre un objet par valeur demande en principe deux copies${N}: du temporaire construit dans le \`return\` vers la valeur rendue, puis de cette valeur vers \`d\`. Le C++98 permet au compilateur de les supprimer et de construire l'objet directement à sa place définitive${N}: c'est l'**élision de copie** (cppreference, «${N}copy elision${N}»). g++ le fait par défaut${N}; l'option \`-fno-elide-constructors\` l'en empêche. La commande recompile \`trace.cpp\` avec cette option et n'affiche que la fin.`,
    },
    {
      type: 'prediction',
      id: 'fabrique',
      terminal: 'bash',
      commande: ELISION,
      placeholder: 'Combien de copies sous Trace d = fabrique(); cette fois',
      sortie: 'Trace d = fabrique();\n  Trace()\n  Trace(Trace const &)\n  ~Trace()\n  Trace(Trace const &)\n  ~Trace()\nfin de main',
      surligner: ['  Trace(Trace const &)\n  ~Trace()\n  Trace(Trace const &)\n  ~Trace()'],
      explication: `Les deux copies réapparaissent, chacune suivie de la destruction de l'objet copié. Le compilateur a le droit de sauter une copie même si le constructeur par copie affiche quelque chose${N}: un programme ne doit donc pas compter sur le nombre de fois où ce constructeur est appelé. Si ta trace compte une ligne de moins que ce que tu attendais, demande-toi d'abord si une copie a été élidée. Hors d'un \`return\`, seule une copie faite à partir d'un temporaire peut être supprimée${N}: la copie d'un objet nommé, comme \`Trace b(a);\`, et une affectation ont toujours lieu.`,
      verif: { commande: ELISION, attendu: '(?<![\\s\\S])Trace d = fabrique\\(\\);\\n  Trace\\(\\)\\n  Trace\\(Trace const &\\)\\n  ~Trace\\(\\)\\n  Trace\\(Trace const &\\)\\n  ~Trace\\(\\)\\nfin de main\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'copie-superficielle', texte: 'La copie qui casse' },
    {
      type: 'texte',
      texte: `Si tu n'écris pas le constructeur par copie ni l'opérateur d'affectation, le compilateur en fournit une version qui copie chaque attribut, un par un. Pour un \`int\` ou une \`std::string\`, c'est ce qu'on veut. Pour un pointeur, c'est l'**adresse** qui est copiée, pas ce qu'elle désigne${N}: la copie est **superficielle**. \`Carnet\` alloue un tableau dans son constructeur et le libère dans son destructeur, mais laisse le compilateur écrire sa copie. \`b\`, copie de \`a\`, vit dans un bloc intérieur.`,
    },
    {
      type: 'prediction',
      id: 'carnet',
      terminal: 'bash',
      commande: COPIE,
      placeholder: 'Même bloc ou non, puis ce qui se passe aux destructions',
      sortie: 'meme bloc\nfin de main\nfree(): double free detected in tcache 2\nexit 134\nInvalid free() / delete / delete[] / realloc()\nERROR SUMMARY: 1 errors',
      surligner: ['meme bloc', 'double free detected', 'Invalid free()'],
      explication: `Deux objets, un seul tableau. À la fin du bloc, \`b\` est détruit et libère le tableau${N}; \`a\` désigne désormais un bloc rendu sans le savoir. À la fin de \`main\`, \`a\` le libère une seconde fois${N}: la glibc arrête le programme (exit 134), valgrind signale un \`delete[]\` sur un bloc déjà libéré. C'est la double libération de la page [Mémoire, références et pointeurs](/comprendre/cpp/memoire-references-pointeurs), cachée cette fois dans une copie que personne n'a écrite. Le message dépend de la version de la glibc${N}: le comportement est indéfini. Une classe qui possède une ressource doit en faire une **copie profonde**${N}: un nouveau bloc pour la copie, avec le même contenu. Les modules suivants le rappellent, le module 04 par exemple${N}: «${N}mustn't be shallow${N}».`,
      verif: { commande: COPIE, attendu: '(?<![\\s\\S])meme bloc\\nfin de main\\nfree\\(\\): double free detected[^\\n]*\\n(?:[^\\n]*Aborted[^\\n]*\\n)?exit 134\\nInvalid free\\(\\) / delete / delete\\[\\] / realloc\\(\\)\\nERROR SUMMARY: \\d+ errors\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le constructeur par copie, l'opérateur d'affectation et le destructeur vont ensemble${N}: si l'un des trois doit faire autre chose que la version du compilateur, les deux autres aussi, presque toujours. Un destructeur qui libère annonce une copie et une affectation à écrire. C'est tout le sens de la «${N}rule of three${N}».`,
    },

    { type: 'titre', id: 'auto-affectation', texte: "S'affecter à soi-même" },
    {
      type: 'texte',
      texte: `L'opérateur d'affectation a un travail de plus que le constructeur par copie${N}: l'objet de gauche existe déjà et possède peut-être déjà un bloc, qu'il faut rendre avant d'en prendre un autre. L'\`operator=\` d'\`Etiquette\` le fait dans l'ordre le plus naturel${N}: libérer l'ancien texte, allouer, copier. Il rend \`*this\` par référence, ce qui permet d'enchaîner \`a = b = c;\` comme avec des \`int\`. Le programme affecte une étiquette à elle-même, à travers une référence, comme le ferait un \`t[i] = t[j]\` où \`i\` vaut \`j\`. Les octets affichés changent d'une machine à l'autre${N}: la commande ne garde que le rapport de valgrind.`,
    },
    {
      type: 'prediction',
      id: 'etiquette',
      terminal: 'bash',
      commande: AUTOAFF,
      placeholder: 'Ce que valgrind reproche à e = meme;',
      sortie: 'Invalid read of size 1\nERROR SUMMARY: 10 errors',
      surligner: ['Invalid read of size 1'],
      explication: `Quand \`autre\` et \`*this\` sont le même objet, le \`delete[]\` de la première ligne détruit aussi le texte à copier${N}: \`strlen\` lit ensuite un bloc rendu. Sans valgrind, le programme peut afficher \`bonjour\`, des octets au hasard ou rien${N}: comportement indéfini. Un \`operator=\` doit donc rester correct quand on lui passe l'objet courant. Comment le tien s'en assure-t-il${N}? La FAQ isocpp consacre une question à ce cas, «${N}Why should I worry about "self assignment"?${N}», dans sa section [Assignment operators](https://isocpp.org/wiki/faq/assignment-operators)${N}: compare ce qu'elle propose avec ce que fait ton code.`,
      verif: { commande: AUTOAFF, attendu: '(?<![\\s\\S])Invalid read of size \\d+\\nERROR SUMMARY: \\d+ errors\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'operateurs', texte: 'Surcharger un opérateur' },
    {
      type: 'texte',
      texte: `Pour un objet, \`a + b\` est une façon d'écrire un appel de fonction${N}: \`a.operator+(b)\` si la fonction est membre, \`operator+(a, b)\` sinon. Surcharger un opérateur, c'est écrire cette fonction${N}; la priorité et le nombre d'opérandes restent ceux du langage. \`Signet\`, un marque-page, en montre deux. \`++\` d'abord, qui existe en deux versions${N}: \`++s\` (préfixe) s'écrit \`Signet &operator++()\`, \`s++\` (suffixe) s'écrit \`Signet operator++(int)\`. Le paramètre \`int\` ne sert à rien d'autre qu'à distinguer les deux signatures${N}; on ne lui donne pas de nom. Ensuite \`<<\`, pour écrire un \`Signet\` dans un flux comme on y écrit un \`int\`.`,
    },
    {
      type: 'prediction',
      id: 'signet',
      terminal: 'bash',
      commande: SIGNET,
      placeholder: 'Les trois lignes affichées',
      sortie: 'page 11\npage 11\npage 12',
      surligner: ['page 11\npage 11'],
      explication: `\`++s\` avance puis rend le signet lui-même, par référence${N}: on voit \`page 11\`. \`s++\` avance aussi, mais rend une **copie** faite avant, par valeur${N}: on voit encore \`page 11\`, alors que \`s\` est déjà à la page 12. C'est la règle des \`int\`, que l'utilisateur de la classe attend${N}: un \`x++\` qui rendrait la nouvelle valeur compilerait sans un mot et surprendrait tout le monde. Le suffixe coûte une copie, ce qui explique qu'on préfère \`++i\` quand la valeur rendue ne sert pas. \`operator<<\` n'est pas un membre de \`Signet\`${N}: dans \`std::cout << s\`, l'opérande de gauche est le flux, et une fonction membre aurait l'objet à gauche. Il rend le flux reçu, pour que \`<< std::endl\` s'enchaîne. Le mot-clé \`friend\` est interdit par les sujets${N}: la fonction passe donc par un accesseur public.`,
      verif: { commande: SIGNET, attendu: '(?<![\\s\\S])page 11\\npage 11\\npage 12\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Les autres opérateurs suivent le même schéma${N}: une fonction au nom \`operator\` suivi du symbole, membre ou non, avec un type de retour à choisir. Pour chacun, pose-toi les questions qu'on vient de poser pour \`++\` et \`<<\`${N}: l'opérateur modifie-t-il l'objet${N}? doit-il rendre une référence ou une nouvelle valeur${N}? que fait-il pour un \`int\`${N}? La page «${N}operator overloading${N}» de cppreference donne la forme habituelle de chacun.`,
    },

    { type: 'titre', id: 'virgule-fixe', texte: 'Un nombre en virgule fixe, à la main' },
    {
      type: 'texte',
      texte: `Le sujet du module 02 présente les nombres à virgule fixe comme un compromis${N}: «${N}fixed-point numbers offer a valuable balance between performance, accuracy, range and precision.${N}» L'idée tient en une phrase${N}: on choisit une fois pour toutes un nombre de bits réservés à la partie fractionnaire, et on range le nombre multiplié par 2 puissance ce nombre de bits, dans un simple entier. Avec 4 bits fractionnaires, une valeur choisie pour l'exemple, et le nombre 5,25, l'entier à stocker est 5,25 × 2⁴, soit 5,25 × 16.`,
    },
    {
      type: 'prediction',
      id: 'fixe',
      terminal: 'bash',
      commande: FIXE,
      placeholder: "L'entier stocké pour 5,25",
      sortie: '84',
      surligner: ['84'],
      explication: `84 en binaire s'écrit \`1010100\`${N}: 64 + 16 + 4. Mets une virgule avant les 4 derniers bits${N}: \`101,0100\`. À gauche, \`101\` vaut 5${N}; à droite, \`0100\` vaut 0,25, le bit allumé étant celui du quart. La virgule n'est écrite nulle part dans l'entier${N}: c'est la convention des 4 bits qui la place, toujours au même endroit, d'où le nom.`,
      verif: { commande: FIXE, attendu: '(?<![\\s\\S])84\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `5,25 tombe juste${N}: 5,25 × 16 donne un entier. Ce n'est pas le cas de tous les nombres. Que donne le même calcul pour 5,3${N}? Que faut-il faire du résultat pour obtenir un entier, et quelle erreur cela introduit-il${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'valeur-ou-reference', texte: 'Par valeur ou par référence' },
    {
      type: 'texte',
      texte: `Deux fonctions reçoivent le même objet, l'une par valeur, l'autre par référence \`const\`. Le constructeur par copie et le destructeur de \`Trace\` affichent toujours leur signature. Avant de lancer, décide ce qui s'affiche sous chaque appel.`,
    },
    {
      type: 'prediction',
      id: 'passage',
      terminal: 'bash',
      commande: PASSAGE,
      placeholder: 'Sous chaque appel, ce qui est construit et détruit',
      sortie: 'parValeur(a);\n  Trace(Trace const &)\n  ~Trace()\nparReference(a);\nfin de main\n  ~Trace()',
      surligner: ['parValeur(a);\n  Trace(Trace const &)\n  ~Trace()', 'parReference(a);\nfin de main'],
      explication: `Passer par valeur, c'est construire le paramètre par copie à l'entrée de la fonction, et le détruire à sa sortie. Par référence, rien n'est construit${N}: le paramètre est un autre nom de \`a\`. Avec \`Carnet\`, l'appel par valeur suffirait à provoquer la double libération, sans aucune copie visible dans \`main\`. C'est aussi pour cela que le constructeur par copie reçoit son argument par référence${N}: par valeur, il devrait se copier lui-même pour être appelé.`,
      verif: { commande: PASSAGE, attendu: '(?<![\\s\\S])parValeur\\(a\\);\\n  Trace\\(Trace const &\\)\\n  ~Trace\\(\\)\\nparReference\\(a\\);\\nfin de main\\n  ~Trace\\(\\)\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'copie-profonde', texte: 'Rends Carnet copiable' },
    {
      type: 'texte',
      texte: `Reprends \`carnet.cpp\` et écris le constructeur par copie de \`Carnet\` pour que le programme affiche \`blocs differents\`, et que valgrind termine par \`All heap blocks were freed\` et \`ERROR SUMMARY: 0 errors\`. Ajoute ensuite un troisième carnet et une affectation entre deux carnets qui existent déjà${N}: que doit faire l'opérateur d'affectation de plus que le constructeur par copie${N}? Que se passe-t-il si tu l'appliques à \`x = x;\`${N}? Vérifie chaque réponse sous valgrind, pas à l'œil.`,
    },
  ],
  verifie: [
    {
      question: `\`Trace b = a;\` appelle-t-il l'opérateur d'affectation${N}?`,
      options: [`Oui, à cause du signe \`=\``, `Non, le constructeur par copie`, `Non, le constructeur par défaut puis l'affectation`],
      bonne: 1,
      explication: `\`b\` naît à cette ligne${N}: c'est une construction par copie. L'affectation ne concerne qu'un objet qui existe déjà, comme dans \`b = a;\` sur une ligne à part.`,
      revoir: 'quatre-fonctions',
    },
    {
      question: `Une classe alloue un tableau avec \`new[]\` dans son constructeur et le libère dans son destructeur, sans constructeur par copie écrit. Que se passe-t-il quand une copie et l'original sont détruits${N}?`,
      options: [`Rien de particulier`, `Une fuite de mémoire`, `Une double libération du même tableau`],
      bonne: 2,
      explication: `La copie du compilateur recopie l'adresse${N}: les deux objets partagent un bloc, et les deux destructeurs le libèrent. Au banc, «${N}double free detected${N}» et exit 134.`,
      revoir: 'copie-superficielle',
    },
    {
      question: `Un \`operator=\` libère l'ancien bloc, puis copie celui de l'objet reçu. Que se passe-t-il pour \`x = x;\`${N}?`,
      options: [`Rien, l'objet est inchangé`, `Il lit un bloc qu'il vient de libérer`, `Le compilateur refuse l'affectation`],
      bonne: 1,
      explication: `L'objet reçu est l'objet courant${N}: le premier \`delete[]\` détruit aussi ce qu'il fallait copier. Valgrind signale «${N}Invalid read${N}»${N}; le programme, lui, peut sembler marcher.`,
      revoir: 'auto-affectation',
    },
    {
      question: `Que rend \`x++\` sur une classe dont l'opérateur suffixe est bien écrit${N}?`,
      options: [`La valeur d'avant l'incrémentation`, `L'objet incrémenté, par référence`, `Rien, il ne fait qu'incrémenter`],
      bonne: 0,
      explication: `Comme pour un \`int\`${N}: \`x++\` rend une copie faite avant d'incrémenter. C'est \`++x\` qui rend l'objet lui-même, par référence.`,
      revoir: 'operateurs',
    },
    {
      question: `Pourquoi \`operator<<\` vers un \`std::ostream\` n'est-il pas une fonction membre de ta classe${N}?`,
      options: [`Parce que l'opérande de gauche est le flux, pas ton objet`, `Parce qu'un opérateur ne peut jamais être membre`, `Parce que \`friend\` l'impose`],
      bonne: 0,
      explication: `Une fonction membre a l'objet comme opérande de gauche. Dans \`std::cout << s\`, c'est le flux${N}: la fonction est libre, et passe par les accesseurs publics.`,
      revoir: 'operateurs',
    },
    {
      question: `Une fonction rend un objet par valeur, et le programme compilé avec g++ n'affiche aucun appel au constructeur par copie. Pourquoi${N}?`,
      options: [`Le constructeur par copie est défectueux`, `Un objet rendu par valeur n'est jamais copié`, `Le compilateur a élidé la copie`],
      bonne: 2,
      explication: `Le C++98 permet de supprimer une copie faite à partir d'un temporaire, et g++ le fait par défaut. Avec \`-fno-elide-constructors\`, les copies réapparaissent.`,
      revoir: 'elision',
    },
  ],
  defi: `Le correcteur ajoute à une de tes classes canoniques un attribut qui pointe vers un tableau alloué sur le tas, et te demande que la copie et l'affectation restent profondes. Autre demande possible${N}: il écrit \`x = x;\` dans ton \`main\` et te demande de prouver, valgrind à l'appui, que rien ne casse. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'memoire-references-pointeurs', titre: 'Mémoire, références et pointeurs' },
  suivant: { slug: 'heritage', titre: 'Héritage' },
}
