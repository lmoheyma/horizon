// Page « Vue d'ensemble » : matiere dans docs/ressources/netpractice-carte.md, sections 1, 2 et concept 1.
// Les sorties sont celles du banc (Ubuntu 22.04, bc 1.07.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.C) : l'interface, ses objectifs et ses logs sont decrits par leur structure, sans aucune valeur de niveau ;
// aucune page ne dit quel niveau illustre quel concept ; le code de l'interface n'est pas cite, ses messages le sont comme « messages de l'interface ».
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_VERS_BINAIRE = `echo 'obase=2; 200' | bc`

const BC_VERS_DECIMAL = `echo 'ibase=2; 11001000' | bc`

export const vueDEnsemble: DocsPage = {
  projet: 'netpractice',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 6.3 de NetPractice te demande, ce qui change par rapport aux projets en C, ce que tu rends, comment se passe la soutenance, comment se lisent l'interface d'entraînement et ses logs, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 6.3 demande' },
    {
      type: 'texte',
      texte: `Le sujet tient en une phrase${N}: «${N}Discover the basics of networking.${N}» Le chapitre IV précise${N}: «${N}You will configure small-scale networks. To do so, it is necessary to understand how TCP/IP addressing works, including concepts such as the subnet mask and the default gateway.${N}» Et le chapitre V${N}: «${N}This project involves solving networking problems to make a network function properly.${N}» Les réseaux ne sont pas réels${N}: «${N}In this activity, the networks you will work with are simulated and are not real networks. They will be available via a training interface that you will open in your web browser.${N}»`,
    },
    {
      type: 'texte',
      texte: `Il y a dix exercices, appelés niveaux${N}: «${N}You must complete 10 levels (i.e., 10 exercises) and submit them to your Git repository.${N}» Chaque niveau affiche un réseau qui ne marche pas${N}: «${N}For each level, a non-functioning network diagram is displayed.${N}» En haut, «${N}one or more objectives that you must achieve by adjusting the available configuration${N}». Ce qu'il faut faire tient en une ligne${N}: «${N}To succeed, modify the unshaded fields until your network configuration is correct.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux projets en C du tronc commun${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Rien à compiler, rien à coder', texte: `Pas de Makefile, pas de Norme, pas de fonction autorisée ou interdite, pas de bonus. Le chapitre des instructions communes aux projets en C n'existe pas${N}: il est remplacé par «${N}General guidelines${N}».` },
        { titre: 'Un rendu exporté, pas écrit', texte: `Tu rends ce que l'interface exporte pour chaque niveau, plus un \`README.md\`. Le détail est plus bas.` },
        { titre: 'Une soutenance en direct', texte: `Ce que tu as rendu ne suffit pas${N}: le jour de la soutenance, tu refais des niveaux devant ton correcteur, sans outil, en temps limité.` },
        { titre: 'IPv4 seulement', texte: `Le sujet ne parle que d'adresses IPv4, quatre nombres séparés par des points. Rien sur IPv6.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le sujet ne nomme que quelques notions${N}: «${N}TCP/IP addressing${N}», «${N}subnet mask${N}», «${N}default gateway${N}», «${N}routers and switches${N}». Il conseille de les apprendre avant${N}: «${N}Read about TCP/IP addressing to strengthen your understanding of these concepts.${N}» Les plages privées, \`127.0.0.0/8\`, l'adresse de broadcast, le chemin de retour${N}: le sujet n'en dit rien, mais l'interface les vérifie. Les pages qui suivent les expliquent sur des réseaux inventés, avec les RFC comme source.`,
    },

    { type: 'titre', id: 'interface', texte: "L'interface d'entraînement" },
    {
      type: 'texte',
      texte: `Tu télécharges l'archive jointe à la page du projet, tu l'extrais et tu lances \`run.sh\`${N}: «${N}This shell script will launch a web server and open your preferred web browser to the dedicated page.${N}» Si \`run.sh\` ne marche pas sur ton poste, le sujet donne une autre voie${N}: «${N}first run "python3 -m http.server 49242" (you may change the port number), then in your web browser navigate to the URL "http://localhost:49242"${N}». La commande se lance dans le dossier extrait.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'python3 -m http.server 49242' },
    {
      type: 'texte',
      texte: `La page d'accueil a deux onglets, «${N}Training${N}» et «${N}Evaluation${N}», et un champ «${N}Enter your intranet login${N}». Le sujet décrit les deux modes${N}: «${N}You can practice by entering your login in the field to use your personal configuration.${N}» et «${N}Alternatively, you can use the "evaluation" tab to generate a random configuration, also suitable for evaluations.${N}» L'accueil ajoute que les adresses des niveaux «${N}are fictitious and are not connected to real world configurations${N}».`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}It is very important that you enter your login in the interface.${N}» D'après l'interface, les valeurs de chaque niveau sont tirées à partir du numéro du niveau **et** de ton login${N}: deux étudiants n'ont pas les mêmes adresses, et un login vide donne un tirage libre, celui du mode évaluation. L'accueil précise «${N}Moulinette will use it to know your own configuration.${N}» Les fichiers que tu rends doivent donc venir de ton login.`,
    },
    {
      type: 'texte',
      texte: `Un niveau se lit comme un schéma. Les machines sont des **hosts** (des ordinateurs), des **routers**, parfois un **switch** ou un nœud **Internet**. Chaque host et chaque router a une ou plusieurs **interfaces**, chacune avec deux champs, \`IP\` et \`Mask\`, et un bloc **Routes** dont chaque ligne s'écrit \`destination => next hop\`. Des traits relient les interfaces. Les champs **grisés** ne se modifient pas${N}: ils font partie de l'énoncé. Les champs **blancs** sont les tiens.`,
    },
    {
      type: 'texte',
      texte: `Au-dessus du schéma, la barre d'objectifs. Chaque objectif a la forme «${N}Goal <n>: host <A> needs to communicate with host <B>${N}», suivie d'un statut, \`KO\` tant que ce n'est pas le cas. Deux boutons${N}: «${N}[Check again] to verify whether your configuration is correct.${N}» et «${N}[Get my config] to download your configuration whenever you need to; you will need it when submitting your assignment.${N}» Quand tous les objectifs sont atteints, un bouton «${N}Next level${N}» apparaît.`,
    },

    { type: 'titre', id: 'logs', texte: 'Les logs, ligne par ligne' },
    {
      type: 'texte',
      texte: `«${N}At the bottom of the page, you will see logs. They can help you understand why your configuration is incorrect, for example, if a gateway is missing or an IP address is invalid.${N}» Les logs racontent le trajet d'un paquet, une machine après l'autre. Leur forme, décrite sans aucune valeur${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une ligne de départ par sens', texte: `\`Forward way: <A> -> <B> (<adresse>)\` ouvre le trajet aller, de la machine qui envoie vers l'adresse visée. Le retour a sa propre ligne, \`Reverse way\`.` },
        { titre: 'Une ligne par machine traversée', texte: `Chaque ligne suivante commence par \`on <machine>:\`, puis dit ce que cette machine a fait du paquet${N}: par exemple «${N}packet accepted${N}» quand la machine prend le paquet (il lui est destiné, ou elle est la passerelle choisie).` },
        { titre: 'Les interfaces et les routes', texte: `D'autres lignes parlent des interfaces et des routes de la machine, par exemple «${N}destination does not match any interface. pass through routing table${N}» ou «${N}destination does not match any route${N}». Ce que chacune veut dire est expliqué dans la page [Méthode${N}: lire un niveau](/comprendre/netpractice/lire-un-niveau).` },
        { titre: 'Le verdict', texte: `D'après l'interface, l'objectif passe à «${N}OK - Congratulations!!${N}» seulement si l'aller **et** le retour aboutissent. Un aller qui arrive ne suffit pas.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Ces phrases sont des **messages de l'interface**, pas des messages de Linux. L'interface a ses propres règles, parfois plus strictes qu'un vrai réseau${N}: une adresse que Linux accepte sur une interface peut y être refusée. Quand une page parle d'une règle de l'interface, elle le dit («${N}d'après l'interface${N}»)${N}; quand elle montre une sortie de \`ip\` ou de \`bc\`, c'est le banc qui l'a produite. La page [Méthode${N}: lire un niveau](/comprendre/netpractice/lire-un-niveau) reprend chaque message sur un réseau inventé.`,
    },

    { type: 'titre', id: 'rendu', texte: 'Ce que tu rends' },
    {
      type: 'texte',
      texte: `Le chapitre VII${N}: «${N}Because there are 10 levels available in the training interface, you will have to submit 10 files in your repository (one file per level). Place them at the root of your repository. Don't forget to enter your login in the training interface. Export a file per level using the Get my config button.${N}» Le chapitre V le rappelle dans un encadré${N}: «${N}Before moving to the next level, don't forget to export your configuration using the Get my config button so you can add it to your Git repository.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit ni le nom ni le contenu d'un fichier exporté, seulement «${N}one file per level${N}». C'est l'interface qui choisit le nom${N}: \`levelN.json\`, de \`level1.json\` à \`level10.json\`. D'après l'interface, il ne contient que les champs modifiables du niveau.`,
    },
    {
      type: 'texte',
      texte: `Le README suit les règles communes du chapitre VI (\`README.md\` à la racine, première ligne en italique, sections Description, Instructions et Resources, usage de l'IA), avec des ajouts propres au projet${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les notions étudiées', texte: `«${N}The Resources section must explicitly mention the networking concepts studied, such as TCP/IP addressing, subnet masks, default gateways, routers and switches, OSI layers, etc.${N}»` },
        { titre: "Lancer l'interface et exporter", texte: `«${N}The Instructions section must explain how to run the training interface (e.g., using run.sh), how to export configurations, and submission requirements.${N}»` },
        { titre: 'Les dix fichiers', texte: `«${N}Submission details must state that 10 exported configuration files (one per level) must be placed at the repository root.${N}»` },
        { titre: 'En anglais', texte: `«${N}Your README must be written in English.${N}»` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `«${N}OSI layers${N}» n'apparaît que dans cette liste${N}: rien dans le projet ne les manipule. Pour situer en deux lignes${N}: tout ce que l'interface vérifie se passe au niveau des **adresses IP** et des routes (la couche 3, réseau)${N}; le switch, lui, relie des machines sans regarder leurs adresses IP (la couche 2, liaison). Le modèle n'a pas de page à lui.`,
    },

    { type: 'titre', id: 'soutenance', texte: 'La soutenance' },
    {
      type: 'texte',
      texte: `Le chapitre VII${N}: «${N}During the defense, you will have to successfully complete three random levels, as mentioned on the training platform. You will have a limited amount of time to do so.${N}» Puis un encadré${N}: «${N}You are not allowed to use external tools during your evaluation. The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Pas de calculateur de sous-réseau, pas d'\`ipcalc\`, pas d'internet${N}: tes calculs se font de tête ou avec \`bc\`.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit ni **quels** niveaux ni **combien** de temps. Deux sources, qui ne sont pas le sujet, le précisent. D'après un message de l'interface${N}: «${N}In this evaluation mode, three random levels from 6 to 10 will be offered to be solved in 15 minutes.${N}» D'après l'interface, l'onglet Evaluation affiche un seul compte à rebours pour les trois. La feuille de correction publique, plus ancienne que la 6.3, dit de même «${N}The evaluated student must solve correctly all of the levels in 15 minutes maximum.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Réussir ne suffit pas. La feuille de correction autorise le correcteur à t'interroger${N}: «${N}You can ask questions about the different levels to the evaluated student.${N}» Et chacun des trois blocs se termine par «${N}If something does not work as expected or is not clearly explained, the evaluation process ends now.${N}» Un niveau réussi que tu ne sais pas expliquer arrête l'évaluation. C'est aussi pourquoi une configuration obtenue d'une IA ne sert à rien${N}: le chapitre III demande «${N}Only use AI-generated content that you fully understand and can take responsibility for.${N}», et le jour J, il n'y a ni IA ni outil.`,
    },
    {
      type: 'texte',
      texte: `Ce que vérifie la [copie publique de la feuille de correction](https://github.com/wormav/42_eval/tree/main/Cursus/NetPractice), ajoutée en janvier 2025${N}: la présence de l'étudiant (rien rendu, ou un mauvais fichier, vaut 0)${N}; «${N}Ensure that 10 files (1 per level) are present at the root of the repository. Ensure that they are not empty.${N}»${N}; puis les trois niveaux tirés, en mode correction («${N}Leave the login field empty${N}»). Elle parle encore d'\`index.html\` là où la 6.3 dit \`run.sh\`, et ne mentionne pas le README${N}: celle de l'intra peut différer. Elle ne vérifie pas le contenu des fichiers, seulement qu'ils existent et ne sont pas vides.`,
    },

    { type: 'titre', id: 'bc', texte: "bc, l'outil du jour J" },
    {
      type: 'texte',
      texte: `\`bc\` est une calculatrice en ligne de commande. Par défaut elle lit et écrit en base 10${N}; la variable \`obase\` change la base de **sortie**, \`ibase\` la base d'**entrée**. C'est tout ce qu'il te faut pour passer un octet du décimal au binaire et retour. Que donne ce calcul${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-binaire',
      terminal: 'bash',
      commande: BC_VERS_BINAIRE,
      placeholder: '200 écrit en binaire',
      sortie: '11001000',
      surligner: ['11001000'],
      explication: `200 = 128 + 64 + 8, soit les bits de poids 128, 64 et 8 à 1, les autres à 0${N}: \`11001000\`, huit chiffres, un octet. Fais-le d'abord à la main, en retirant les puissances de 2 de la plus grande à la plus petite, puis vérifie avec \`bc\`. Attention, \`bc\` n'écrit jamais les zéros de tête${N}: pour un nombre plus petit que 128, il affiche moins de huit chiffres. La page [Une adresse IPv4, c'est 32 bits](/comprendre/netpractice/ipv4-et-binaire) y revient.`,
      verif: { commande: BC_VERS_BINAIRE, attendu: '(?<![\\s\\S])11001000\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dans l'autre sens, \`ibase=2\` fait lire le nombre en binaire${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-decimal',
      terminal: 'bash',
      commande: BC_VERS_DECIMAL,
      placeholder: '11001000 écrit en décimal',
      sortie: '200',
      surligner: ['200'],
      explication: `\`bc\` lit \`11001000\` en base 2 et l'écrit en base 10, puisque \`obase\` n'a pas changé${N}: 200. Le même octet, deux écritures. Toute la soutenance repose sur ce va-et-vient${N}: un masque, une adresse de réseau ou un découpage se comprennent en binaire et s'écrivent en décimal dans l'interface.`,
      verif: { commande: BC_VERS_DECIMAL, attendu: '(?<![\\s\\S])200\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les pages suivantes vérifient aussi leurs calculs avec \`ipcalc\` ou le module Python \`ipaddress\`. Ce sont des outils pour **contrôler** un calcul que tu as déjà fait à la main, chez toi. En soutenance, ils sont interdits${N}: seul \`bc\` est toléré.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts vont du plus petit au plus grand${N}: une adresse, puis un réseau, puis plusieurs réseaux reliés entre eux. Chaque page travaille sur des réseaux inventés pour elle, jamais sur un niveau${N}: le but est de savoir **pourquoi** une configuration marche, de quoi répondre au correcteur, pas de reproduire un geste. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: "Une adresse IPv4, c'est 32 bits", texte: `Quatre octets, le passage du décimal au binaire, et les zéros de tête que \`bc\` n'écrit pas. [Lire la page](/comprendre/netpractice/ipv4-et-binaire).` },
        { titre: 'Le masque et la notation /n', texte: `Pourquoi un masque est fait de 1 puis de 0, et comment \`/n\` et l'écriture pointée disent la même chose. [Lire la page](/comprendre/netpractice/masque-et-cidr).` },
        { titre: "Réseau, broadcast et nombre d'hôtes", texte: `Ce que le masque fait d'une adresse, et pourquoi deux adresses d'un réseau ne vont à aucune machine. [Lire la page](/comprendre/netpractice/reseau-broadcast-hotes).` },
        { titre: 'Adresses privées et réservées', texte: `Les plages que l'on ne voit pas sur Internet, et celles qui ne vont jamais sur une interface. [Lire la page](/comprendre/netpractice/plages-privees-reservees).` },
        { titre: 'Découper en sous-réseaux', texte: `Partager une plage entre plusieurs réseaux sans qu'ils se recouvrent. [Lire la page](/comprendre/netpractice/decouper-en-sous-reseaux).` },
        { titre: 'Switch et routeur', texte: `Ce que chacun relie, et pourquoi l'un a des adresses IP et l'autre non. [Lire la page](/comprendre/netpractice/switch-et-routeur).` },
        { titre: 'Passerelle et table de routage', texte: `Ce que veut dire \`destination => next hop\`, et ce qu'une machine fait d'un paquet qui n'est pas pour son réseau. [Lire la page](/comprendre/netpractice/passerelle-et-routage).` },
        { titre: 'Internet et chemin de retour', texte: `Pourquoi un paquet qui arrive ne suffit pas, et ce qu'Internet refuse de transporter. [Lire la page](/comprendre/netpractice/internet-et-retour).` },
        { titre: `Méthode${N}: lire un niveau`, texte: `Lire un schéma et ses logs sur un réseau inventé, et dire avec des mots pourquoi un paquet s'arrête. [Lire la page](/comprendre/netpractice/lire-un-niveau).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'premier-contact', texte: "Ouvrir l'interface sans rien toucher" },
    {
      type: 'texte',
      texte: `Avant toute page de calcul, regarde l'interface telle qu'elle est. Rien ici ne se vérifie au banc${N}: c'est ton propre poste et ta propre configuration, que personne d'autre n'a.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Lancer et saisir ton login', texte: `Lance \`run.sh\` (ou le serveur Python ci-dessus), saisis ton login dans le champ de l'accueil, onglet Training.` },
        { titre: 'Ouvrir le premier niveau, sans rien changer', texte: `Repère les hosts, les routers, les interfaces et leurs champs \`IP\` et \`Mask\`, les blocs Routes. Sépare les champs grisés des champs blancs.` },
        { titre: `Lire les objectifs, puis cliquer «${N}Check again${N}»`, texte: `Lis les logs du bas avec la grille de cette page${N}: où commence le trajet, sur quelle machine il s'arrête, quel message l'arrête. Ne cherche pas encore à corriger${N}: essaie de dire en une phrase ce que le message veut dire.` },
        { titre: "Jeter un œil à l'onglet Evaluation", texte: `D'après l'interface, sans login, il tire trois niveaux et lance le compte à rebours. Regarde seulement à quoi ressemble l'écran du jour J, puis reviens à Training.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Ta configuration ne regarde que toi. Ne la compare pas à celle d'un autre étudiant, et méfie-toi de ce qui circule en ligne${N}: un dépôt qui contient dix fichiers \`levelN.json\` ou des solutions niveau par niveau ne t'apprend rien que tu puisses refaire le jour J.`,
    },

    { type: 'titre', id: 'checklist', texte: 'Vérifier son rendu' },
    {
      type: 'texte',
      texte: `Avant de rendre, la feuille de correction et le sujet donnent une liste courte. Dans ton dépôt${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dix fichiers à la racine', texte: `Un par niveau, exportés avec «${N}Get my config${N}», ton login saisi. \`ls\` à la racine doit les montrer, pas dans un sous-dossier.` },
        { titre: 'Aucun fichier vide', texte: `«${N}Ensure that they are not empty.${N}» \`wc -c\` sur chacun doit afficher plus que 0.` },
        { titre: 'Un README.md en anglais', texte: `Avec la première ligne en italique, les notions étudiées dans Resources, et dans Instructions comment lancer l'interface et exporter.` },
        { titre: 'Savoir refaire', texte: `Prends l'onglet Evaluation, trois niveaux, \`bc\` seul, le chronomètre lancé. Si un niveau réussi chez toi ne se refait pas sans aide, c'est la page du concept qu'il faut relire, pas le niveau.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Que faut-il rendre pour NetPractice${N}?`,
      options: [
        `Un \`Makefile\` et les scripts qui configurent chaque réseau`,
        `Les dix fichiers exportés, un par niveau, à la racine, et un \`README.md\``,
        `Un seul fichier exporté, celui du dernier niveau réussi, et un \`README.md\``,
      ],
      bonne: 1,
      explication: `«${N}you will have to submit 10 files in your repository (one file per level). Place them at the root of your repository.${N}» Il n'y a rien à compiler. La feuille de correction vérifie qu'ils sont là et ne sont pas vides.`,
      revoir: 'rendu',
    },
    {
      question: `Pendant la soutenance, peut-on vérifier un masque avec \`ipcalc\`${N}?`,
      options: [
        `Non${N}: seul un calculateur simple comme \`bc\` est toléré`,
        `Oui${N}: c'est un outil installé sur le poste, pas un site internet`,
        `Oui${N}: si le correcteur l'accepte au début de la soutenance`,
      ],
      bonne: 0,
      explication: `«${N}You are not allowed to use external tools during your evaluation. The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» \`ipcalc\` sert à contrôler un calcul chez toi, jamais le jour J.`,
      revoir: 'soutenance',
    },
    {
      question: `En soutenance, tu réussis les trois niveaux dans le temps. Est-ce suffisant${N}?`,
      options: [
        `Oui${N}: les objectifs passés à OK sont la seule chose vérifiée`,
        `Oui${N}: à condition que les dix fichiers soient aussi dans le dépôt`,
        `Non${N}: le correcteur peut te demander d'expliquer, et une réponse floue arrête l'évaluation`,
      ],
      bonne: 2,
      explication: `La feuille de correction${N}: «${N}You can ask questions about the different levels to the evaluated student.${N}» et «${N}If something does not work as expected or is not clearly explained, the evaluation process ends now.${N}»`,
      revoir: 'soutenance',
    },
  ],
  defi: `Défi chrono${N}: en deux minutes, avec \`bc\` seulement, écris \`172.20.0.0\` et \`255.255.240.0\` en binaire, octet par octet, huit chiffres par octet. Question du correcteur${N}: «${N}Explique ce que veut dire la dernière ligne de tes logs.${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: null,
  suivant: { slug: 'ipv4-et-binaire', titre: "Une adresse IPv4, c'est 32 bits" },
}
