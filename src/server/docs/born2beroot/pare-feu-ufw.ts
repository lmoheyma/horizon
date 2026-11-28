// Page « Le pare-feu UFW » : matiere dans docs/ressources/born2beroot-carte.md, concept 9, §1.2 (SSH et pare-feu, images p. 11), §2.1 (fiche : UFW / Firewalld), §2.3 (UFW sans proto, regles et pare-feu actif, politique par defaut, active ≠ lance), §5.B.6 et §5.C ; annexe A (B50, B51, B52).
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, ufw 0.36.2, iptables 1.8.11 nf_tables) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Le banc n'a pas CAP_NET_ADMIN : `ufw status` et `ufw enable` y echouent (montre et verifie). `ufw --dry-run` n'ecrit rien ; `ufw allow`/`delete` sans --dry-run ecrivent /etc/ufw/user.rules et user6.rules **du conteneur jetable** (sur stderr, « WARN: initcaps » et l'erreur iptables, masques par 2>/dev/null et dits dans la page). `ufw delete NUM` demande confirmation sans terminal : `--force` au banc.
// Ce que le banc verifie : l'echec de `ufw status` (code 1), la politique de /etc/default/ufw, ENABLED=no, ufw.service active au demarrage et la ligne de ufw-init qui sort sans rien faire si ENABLED=no, les regles iptables de `--dry-run` pour 2222/tcp et 8443 (tcp et udp), `show added` et les tuples de user.rules, `delete allow`, `delete NUM` qui ne retire que la regle IPv4, la regle en double ignoree.
// Citations : sujet v5.2 et fiche publique de 2023 ; ufw(8) DESCRIPTION des commandes (enable, disable, delete), RULE SYNTAX, REMOTE MANAGEMENT (man page de l'image, rendue par mandoc) ; commentaires de /etc/ufw/ufw.conf.
// Limite anti-corrige (carte §5.C) : ports jouet 8443 et 2222, 4242 seulement dans la citation du sujet, le port de la fiche jamais ecrit ; la regle du sujet jamais ecrite, ni la suite « autoriser le port SSH puis enable » sur un port reel ; `ufw allow 8443` contre `8443/tcp` montre sans trancher ; ajouter et retirer une regle : outils donnes, le geste de la fiche reste un defi ; firewalld seulement en comparaison (commandes de lecture des images du sujet).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const STATUS = `exec 2>&1
ufw status; echo "code $?"`

const DEFAUTS = `grep -E "^(IPV6|DEFAULT_[A-Z]+_POLICY)=" /etc/default/ufw
grep "^ENABLED" /etc/ufw/ufw.conf`

const DEMARRAGE = `systemctl is-enabled ufw
grep -E "^(ExecStart|WantedBy)=" /usr/lib/systemd/system/ufw.service
sed -n 36,38p /usr/lib/ufw/ufw-init`

const DRY_TCP = `ufw --dry-run allow 2222/tcp | grep 2222`

const DRY_TOUT = `ufw --dry-run allow 8443 | grep 8443`

const AJOUT = `ufw allow 2222/tcp >/dev/null 2>&1
ufw allow 8443 >/dev/null 2>&1
ufw show added 2>/dev/null
grep -A3 "### tuple" /etc/ufw/user.rules`

const RETRAIT = `ufw allow 2222/tcp >/dev/null 2>&1
ufw allow 8443 >/dev/null 2>&1
ufw delete allow 8443 2>/dev/null
ufw show added 2>/dev/null`

const NUMERO = `ufw allow 2222/tcp >/dev/null 2>&1
ufw allow 8443 >/dev/null 2>&1
ufw --force delete 1 2>/dev/null
grep -H "^### tuple" /etc/ufw/user.rules /etc/ufw/user6.rules`

const DOUBLON = `ufw allow 8443/tcp 2>/dev/null
ufw allow 8443/tcp 2>/dev/null`

const LIRE_VM = `sudo ufw status verbose
grep "^ENABLED" /etc/ufw/ufw.conf
systemctl is-enabled ufw
systemctl is-active ufw`

const NUMERO_VM = `sudo ufw allow 8443
sudo ufw status numbered
sudo ufw delete NUM
sudo ufw status numbered
sudo ufw delete allow 8443`

const ACTIVER_VM = `sudo ufw status
grep "^ENABLED" /etc/ufw/ufw.conf
sudo ufw enable
grep "^ENABLED" /etc/ufw/ufw.conf
sudo ufw status verbose`

export const pareFeuUfw: DocsPage = {
  projet: 'born2beroot',
  slug: 'pare-feu-ufw',
  titre: 'Le pare-feu UFW',
  intro: `Après cette page, tu sauras ce qu'un pare-feu filtre et où, lire la politique par défaut d'UFW, distinguer une règle ajoutée d'un pare-feu actif et d'un pare-feu qui redémarre avec la machine, prédire ce que \`ufw allow\` ouvre selon que tu écris le protocole ou non, et retirer une règle des deux façons, en sachant ce que chacune laisse derrière elle.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'ssh', titre: 'SSH' },
  mans: ['man 8 ufw'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Une phrase et un encadré${N}: «${N}You have to configure your operating system with the UFW firewall (or firewalld for Rocky) firewall and leave only port 4242 open in your virtual machine.${N}» puis «${N}Your firewall must be active when you launch your virtual machine.${N}» L'image de la page 11 montre \`/usr/sbin/ufw status\` avec «${N}Status: active${N}» et une règle, en IPv4 et en IPv6, écrite sans protocole. La fiche de 2023 ajoute${N}: UFW installé et lancé, tu l'expliques, tu listes les règles actives, puis le correcteur te fait ajouter une règle pour un autre port, la voir, et la supprimer.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit ni la politique par défaut ni comment l'activer. Cette page s'entraîne sur les ports **8443** et **2222** (celui de la page [SSH](/comprendre/born2beroot/ssh))${N}: la règle du sujet, c'est toi qui l'écris, et tu dois pouvoir prouver ce qu'elle ouvre.`,
    },

    { type: 'titre', id: 'filtrer', texte: 'Ce que filtre un pare-feu' },
    {
      type: 'texte',
      texte: `Un pare-feu laisse passer ou rejette des **paquets** selon des règles${N}: d'où ils viennent, vers quel port, en TCP ou en UDP. Sous Linux, ce tri se fait dans le noyau (netfilter)${N}; les règles s'écrivent avec \`iptables\` (ou \`nft\`), dans une syntaxe peu amicale. UFW, «${N}Uncomplicated Firewall${N}», est une couche au-dessus${N}: tu écris \`ufw allow 2222/tcp\`, il écrit les règles iptables à ta place. Le banc te les montre plus bas.`,
    },
    {
      type: 'texte',
      texte: `Un port n'est «${N}ouvert${N}» que si **deux** choses sont vraies${N}: un service écoute dessus (\`ss -tln\`, page [SSH](/comprendre/born2beroot/ssh)), et le pare-feu laisse entrer les paquets qui lui sont destinés. Une règle \`allow\` sur un port où rien n'écoute n'ouvre rien d'utile${N}; un service qui écoute derrière un pare-feu qui refuse est injoignable.`,
    },

    { type: 'titre', id: 'politique', texte: 'La politique par défaut' },
    {
      type: 'texte',
      texte: `Un paquet qui ne correspond à **aucune** règle suit la politique par défaut. Sur Debian 13, \`/etc/default/ufw\` règle l'entrant à \`DROP\` et le sortant à \`ACCEPT\` (vérifié au banc)${N}: une fois UFW actif, rien n'entre sauf ce qu'une règle \`allow\` autorise, et ta VM peut toujours sortir (mises à jour, résolution de noms). \`DROP\` jette le paquet sans répondre${N}; \`REJECT\` répondrait un refus. On change la politique avec \`ufw default allow|deny|reject incoming|outgoing\`, et \`ufw(8)\` prévient${N}: «${N}existing rules will have to be migrated manually when changing the default policy.${N}»`,
    },

    { type: 'titre', id: 'trois-etats', texte: 'Règle ajoutée, pare-feu actif, pare-feu au démarrage' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Ajouter une règle', texte: `\`ufw allow …\` écrit la règle dans \`/etc/ufw/user.rules\` (et \`user6.rules\` pour IPv6). Pare-feu inactif, elle est enregistrée, et ne filtre rien${N}: UFW le dit lui-même, «${N}see 'ufw status' for running firewall${N}».` },
        { titre: 'Activer', texte: `\`ufw(8)\`${N}: «${N}enable reloads firewall and enables firewall on boot.${N}» Les règles sont chargées dans le noyau, et \`ENABLED=yes\` est écrit dans \`/etc/ufw/ufw.conf\`. \`disable\` fait l'inverse${N}: «${N}unloads firewall and disables firewall on boot${N}».` },
        { titre: 'Au démarrage', texte: `Le service \`ufw.service\` est activé dès l'installation et lance \`ufw-init start quiet\` à chaque démarrage. Mais ce script lit \`ufw.conf\`, et s'arrête tout de suite si \`ENABLED=no\`, la valeur d'installation. systemd le marque actif (\`active (exited)\`, unité oneshot avec \`RemainAfterExit=yes\`) et le pare-feu ne filtre rien${N}: \`systemctl\` ne suffit pas à prouver qu'il est actif, \`ufw status\` oui.` },
      ],
    },

    { type: 'titre', id: 'protocole', texte: 'Avec ou sans protocole' },
    {
      type: 'texte',
      texte: `\`ufw(8)\`, section RULE SYNTAX${N}: «${N}ufw allow 53${N}» puis «${N}This rule will allow tcp and udp port 53 to any address on this host. To specify a protocol, append '/protocol' to the port.${N}» Sans protocole, une règle ouvre **les deux**${N}; avec \`/tcp\`, seulement TCP. Et chaque règle vaut pour IPv4 et IPv6 (\`IPV6=yes\` dans \`/etc/default/ufw\`), d'où les lignes \`(v6)\` de \`ufw status\`.`,
    },
    {
      type: 'texte',
      texte: `SSH ne parle que TCP. L'image du sujet montre une règle sans protocole. Les deux écritures ouvrent ton port SSH${N}; elles n'ouvrent pas la même chose. Laquelle répond le mieux à «${N}leave only port … open${N}», c'est à toi de le décider et de le défendre${N}: le banc te montre seulement, ligne par ligne, ce que chacune ouvre.`,
    },

    { type: 'titre', id: 'retirer', texte: 'Lister et retirer une règle' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'ufw status', texte: `Les règles **chargées**, et si le pare-feu est actif. \`status verbose\` ajoute la politique par défaut${N}; \`status numbered\` numérote chaque règle, et compte à part chaque ligne \`(v6)\`. Pare-feu inactif, \`status\` répond «${N}Status: inactive${N}» et ne liste rien${N}: \`ufw show added\` montre alors les règles enregistrées.` },
        { titre: 'ufw delete RÈGLE', texte: `«${N}To delete a rule, simply prefix the original rule with delete${N}»${N}: \`ufw delete allow 8443\` retire \`allow 8443\`, en IPv4 et en IPv6. La règle doit être réécrite telle qu'elle a été ajoutée${N}: \`8443\` et \`8443/tcp\` sont deux règles différentes.` },
        { titre: 'ufw delete NUM', texte: `Le numéro lu dans \`status numbered\`. La man page prévient${N}: «${N}deleting by rule number will delete only the specified rule. To delete both with one command, prefix the original rule with delete.${N}» Par numéro, la ligne \`(v6)\` reste. La suppression par numéro demande confirmation${N}; \`--force\` la saute.` },
      ],
    },

    { type: 'titre', id: 'a-distance', texte: 'Activer sans se couper de sa VM' },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`ufw(8)\`, REMOTE MANAGEMENT${N}: «${N}When running ufw enable or starting ufw via its initscript, ufw will flush its chains. This is required so ufw can maintain a consistent state, but it may drop existing connections (eg ssh). ufw does support adding rules before enabling the firewall…${N}» Connecté en SSH, un \`ufw enable\` sans règle pour **le port sur lequel ton service SSH écoute** peut couper ta session en cours, et la politique \`DROP\` refusera toute **nouvelle** connexion SSH. UFW le sait et demande confirmation sous SSH. Le commentaire de \`/etc/ufw/ufw.conf\` dit la même chose. Le réflexe${N}: activer depuis la **console** de la VM, ou garder la console ouverte à côté, et vérifier avec \`ss -tln\` (page [SSH](/comprendre/born2beroot/ssh)) quel port ta règle doit couvrir.`,
    },

    { type: 'titre', id: 'firewalld', texte: 'Et firewalld, sur Rocky' },
    {
      type: 'texte',
      texte: `Même rôle, autre logique${N}: firewalld range les interfaces dans des **zones**, et ouvre des **services** nommés (\`ssh\`) ou des ports, avec leur protocole (l'image du sujet l'écrit). Les commandes de lecture du sujet pour Rocky${N}: \`firewall-cmd --state\`, \`firewall-cmd --list-service\`, \`firewall-cmd --list-port\`. La comparaison UFW et firewalld est demandée dans ton README${N}; la [documentation de Rocky Linux](https://docs.rockylinux.org/) décrit firewalld.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'banc-limite', texte: 'Ce que le banc ne peut pas' },
    {
      type: 'texte',
      texte: `Le banc est un conteneur Debian 13 où \`ufw\` est installé. Tu y es root, mais le conteneur n'a pas le droit de toucher au filtrage du noyau (la capacité \`CAP_NET_ADMIN\`).`,
    },
    {
      type: 'prediction',
      id: 'status-banc',
      terminal: 'bash',
      commande: STATUS,
      placeholder: `Root dans le conteneur${N}: que répond ufw status${N}?`,
      sortie: `ERROR: problem running iptables: iptables v1.8.11 (nf_tables): Could not fetch rule set generation id: Permission denied (you must be root)\n\n\ncode 1`,
      surligner: ['Permission denied (you must be root)', 'code 1'],
      explication: `Un refus, alors que tu es root${N}: «${N}you must be root${N}» veut dire ici «${N}il te manque le droit de lire les règles du noyau${N}». \`ufw status\` interroge le noyau, pas un fichier. Au banc, \`ufw enable\` échoue de la même façon. Tout ce qui suit lit ou écrit des **fichiers**${N}: un pare-feu actif, c'est sur ta VM.`,
      verif: { commande: STATUS, attendu: '(?<![\\s\\S])ERROR: problem running iptables: iptables v1\\.8\\.\\d+ \\(nf_tables\\): Could not fetch rule set generation id: Permission denied \\(you must be root\\)\\s*code 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'defauts-banc', texte: 'Politique et activation, au banc' },
    {
      type: 'prediction',
      id: 'defauts',
      terminal: 'bash',
      commande: DEFAUTS,
      placeholder: `Entrant, sortant${N}: quelle politique${N}? Et UFW est-il activé${N}?`,
      sortie: 'IPV6=yes\nDEFAULT_INPUT_POLICY="DROP"\nDEFAULT_OUTPUT_POLICY="ACCEPT"\nDEFAULT_FORWARD_POLICY="DROP"\nDEFAULT_APPLICATION_POLICY="SKIP"\nENABLED=no',
      surligner: ['DEFAULT_INPUT_POLICY="DROP"', 'DEFAULT_OUTPUT_POLICY="ACCEPT"', 'ENABLED=no'],
      explication: `L'entrant est jeté, le sortant passe${N}; \`FORWARD\` concerne les paquets que la machine relaierait pour d'autres (elle n'est pas un routeur). Et \`ENABLED=no\`${N}: installer \`ufw\` ne l'active pas. Ce sont les valeurs de Debian 13 telles qu'installées${N}; les garder ou non, c'est ton choix, à justifier.`,
      verif: { commande: DEFAUTS, attendu: '(?<![\\s\\S])IPV6=yes\\nDEFAULT_INPUT_POLICY="DROP"\\nDEFAULT_OUTPUT_POLICY="ACCEPT"\\nDEFAULT_FORWARD_POLICY="DROP"\\nDEFAULT_APPLICATION_POLICY="SKIP"\\nENABLED=no\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'demarrage',
      terminal: 'bash',
      commande: DEMARRAGE,
      placeholder: `Le service est activé. Le pare-feu démarrera-t-il pour autant${N}?`,
      sortie: 'enabled\nExecStart=/usr/lib/ufw/ufw-init start quiet\nWantedBy=multi-user.target\nif [ "$1" = "start" ] && [ "$2" = "quiet" ] && [ "$ENABLED" = "no" ]; then\n    exit 0\nfi',
      surligner: ['enabled', '[ "$ENABLED" = "no" ]', 'exit 0'],
      explication: `Le service est lancé à chaque démarrage, et son script sort aussitôt, sans erreur, tant que \`ENABLED=no\`. C'est \`ufw enable\` qui écrit \`ENABLED=yes\`${N}: «${N}Set to yes to start on boot${N}», dit le commentaire de \`ufw.conf\`. Sur ta VM, \`systemctl is-active ufw\` peut donc répondre \`active\` alors que rien n'est filtré.`,
      verif: { commande: DEMARRAGE, attendu: '(?<![\\s\\S])enabled\\nExecStart=/usr/lib/ufw/ufw-init start quiet\\nWantedBy=multi-user\\.target\\nif \\[ "\\$1" = "start" \\] && \\[ "\\$2" = "quiet" \\] && \\[ "\\$ENABLED" = "no" \\]; then\\n    exit 0\\nfi\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'protocole-banc', texte: 'tcp, ou tcp et udp' },
    {
      type: 'texte',
      texte: `\`--dry-run\`${N}: «${N}don't modify anything, just show the changes${N}». UFW affiche les règles iptables qu'il écrirait, sans rien écrire. Le \`grep\` garde les lignes du port.`,
    },
    {
      type: 'prediction',
      id: 'dry-tcp',
      terminal: 'bash',
      commande: DRY_TCP,
      placeholder: `Combien de règles iptables pour 2222/tcp${N}?`,
      sortie: '### tuple ### allow tcp 2222 0.0.0.0/0 any 0.0.0.0/0 in\n-A ufw-user-input -p tcp --dport 2222 -j ACCEPT\n### tuple ### allow tcp 2222 ::/0 any ::/0 in\n-A ufw6-user-input -p tcp --dport 2222 -j ACCEPT',
      surligner: ['-p tcp --dport 2222 -j ACCEPT'],
      explication: `Deux${N}: une pour IPv4 (\`ufw-user-input\`, toute adresse \`0.0.0.0/0\`), une pour IPv6 (\`ufw6-user-input\`, \`::/0\`). Chacune accepte (\`-j ACCEPT\`) le TCP (\`-p tcp\`) à destination du port 2222 (\`--dport\`). La ligne \`### tuple ###\` est le résumé qu'UFW garde pour lui-même.`,
      verif: { commande: DRY_TCP, attendu: '(?<![\\s\\S])### tuple ### allow tcp 2222 0\\.0\\.0\\.0/0 any 0\\.0\\.0\\.0/0 in\\n-A ufw-user-input -p tcp --dport 2222 -j ACCEPT\\n### tuple ### allow tcp 2222 ::/0 any ::/0 in\\n-A ufw6-user-input -p tcp --dport 2222 -j ACCEPT\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'dry-tout',
      terminal: 'bash',
      commande: DRY_TOUT,
      placeholder: `Et pour 8443, sans protocole${N}?`,
      sortie: '### tuple ### allow any 8443 0.0.0.0/0 any 0.0.0.0/0 in\n-A ufw-user-input -p tcp --dport 8443 -j ACCEPT\n-A ufw-user-input -p udp --dport 8443 -j ACCEPT\n### tuple ### allow any 8443 ::/0 any ::/0 in\n-A ufw6-user-input -p tcp --dport 8443 -j ACCEPT\n-A ufw6-user-input -p udp --dport 8443 -j ACCEPT',
      surligner: ['allow any 8443', '-p udp --dport 8443 -j ACCEPT'],
      explication: `Quatre${N}: \`any\` dans le tuple, et une règle TCP **plus** une règle UDP, pour IPv4 et pour IPv6. C'est la phrase de la man page, vue de l'intérieur. Garde ces deux sorties en tête quand tu choisiras comment écrire ta règle.`,
      verif: { commande: DRY_TOUT, attendu: '(?<![\\s\\S])### tuple ### allow any 8443 0\\.0\\.0\\.0/0 any 0\\.0\\.0\\.0/0 in\\n-A ufw-user-input -p tcp --dport 8443 -j ACCEPT\\n-A ufw-user-input -p udp --dport 8443 -j ACCEPT\\n### tuple ### allow any 8443 ::/0 any ::/0 in\\n-A ufw6-user-input -p tcp --dport 8443 -j ACCEPT\\n-A ufw6-user-input -p udp --dport 8443 -j ACCEPT\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'regles-banc', texte: 'Ajouter et retirer, au banc' },
    {
      type: 'texte',
      texte: `Sans \`--dry-run\`, \`ufw allow\` écrit vraiment dans \`/etc/ufw/user.rules\`, celui du conteneur, qui disparaît après chaque essai. Au banc, il se plaint aussi sur la sortie d'erreur (\`WARN: initcaps\` et l'erreur iptables vue plus haut)${N}: \`2>/dev/null\` la masque. Sur ta VM, ces messages n'apparaissent pas.`,
    },
    {
      type: 'prediction',
      id: 'ajout',
      terminal: 'bash',
      commande: AJOUT,
      placeholder: `Les règles sont-elles enregistrées${N}? Filtrent-elles quelque chose${N}?`,
      sortie: 'Added user rules (see \'ufw status\' for running firewall):\nufw allow 2222/tcp\nufw allow 8443\n### tuple ### allow tcp 2222 0.0.0.0/0 any 0.0.0.0/0 in\n-A ufw-user-input -p tcp --dport 2222 -j ACCEPT\n\n### tuple ### allow any 8443 0.0.0.0/0 any 0.0.0.0/0 in\n-A ufw-user-input -p tcp --dport 8443 -j ACCEPT\n-A ufw-user-input -p udp --dport 8443 -j ACCEPT',
      surligner: ['see \'ufw status\' for running firewall', '-p udp --dport 8443'],
      explication: `Enregistrées, oui${N}: \`show added\` les relit, et le fichier contient les mêmes lignes que le \`--dry-run\`. Filtrer, non${N}: le pare-feu n'est pas actif, et UFW le rappelle dans son en-tête. Une règle ajoutée n'est pas un pare-feu actif.`,
      verif: { commande: AJOUT, attendu: '(?<![\\s\\S])Added user rules \\(see \'ufw status\' for running firewall\\):\\nufw allow 2222/tcp\\nufw allow 8443\\n### tuple ### allow tcp 2222 0\\.0\\.0\\.0/0 any 0\\.0\\.0\\.0/0 in\\n-A ufw-user-input -p tcp --dport 2222 -j ACCEPT\\n\\n### tuple ### allow any 8443 0\\.0\\.0\\.0/0 any 0\\.0\\.0\\.0/0 in\\n-A ufw-user-input -p tcp --dport 8443 -j ACCEPT\\n-A ufw-user-input -p udp --dport 8443 -j ACCEPT\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'retrait',
      terminal: 'bash',
      commande: RETRAIT,
      placeholder: `Que reste-t-il${N}?`,
      sortie: 'Rules updated\nRules updated (v6)\nAdded user rules (see \'ufw status\' for running firewall):\nufw allow 2222/tcp',
      surligner: ['Rules updated (v6)', 'ufw allow 2222/tcp'],
      explication: `\`delete allow 8443\` répète la règle d'origine${N}: les deux fichiers sont mis à jour (\`(v6)\`), il ne reste que \`2222/tcp\`.`,
      verif: { commande: RETRAIT, attendu: '(?<![\\s\\S])Rules updated\\nRules updated \\(v6\\)\\nAdded user rules \\(see \'ufw status\' for running firewall\\):\\nufw allow 2222/tcp\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Maintenant par numéro. Au banc, il n'y a pas de \`status numbered\` à lire${N}: on regarde ce que \`delete 1\` laisse dans **les deux** fichiers, IPv4 et IPv6. Sans terminal, la confirmation répondrait «${N}Aborted${N}»${N}: d'où \`--force\`.`,
    },
    {
      type: 'prediction',
      id: 'numero',
      terminal: 'bash',
      commande: NUMERO,
      placeholder: `2222/tcp a-t-il disparu des deux fichiers${N}?`,
      sortie: 'Rules updated\n/etc/ufw/user.rules:### tuple ### allow any 8443 0.0.0.0/0 any 0.0.0.0/0 in\n/etc/ufw/user6.rules:### tuple ### allow tcp 2222 ::/0 any ::/0 in\n/etc/ufw/user6.rules:### tuple ### allow any 8443 ::/0 any ::/0 in',
      surligner: ['Rules updated', '/etc/ufw/user6.rules:### tuple ### allow tcp 2222'],
      explication: `Non${N}: un seul «${N}Rules updated${N}», sans \`(v6)\`, et \`2222\` est toujours dans \`user6.rules\`. Le numéro 1 désignait la règle IPv4 seule, comme la man page le dit. Sur ta VM, \`status numbered\` te montre les lignes \`(v6)\` avec leur propre numéro${N}: relis la liste après chaque suppression, les numéros se décalent.`,
      verif: { commande: NUMERO, attendu: '(?<![\\s\\S])Rules updated\\n/etc/ufw/user\\.rules:### tuple ### allow any 8443 0\\.0\\.0\\.0/0 any 0\\.0\\.0\\.0/0 in\\n/etc/ufw/user6\\.rules:### tuple ### allow tcp 2222 ::/0 any ::/0 in\\n/etc/ufw/user6\\.rules:### tuple ### allow any 8443 ::/0 any ::/0 in\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'doublon',
      terminal: 'bash',
      commande: DOUBLON,
      placeholder: `La même règle deux fois${N}: deux règles${N}?`,
      sortie: 'Rules updated\nRules updated (v6)\nSkipping adding existing rule\nSkipping adding existing rule (v6)',
      surligner: ['Skipping adding existing rule'],
      explication: `Une seule${N}: UFW reconnaît une règle déjà présente et l'ignore. Mais \`ufw allow 8443\` après \`8443/tcp\` serait une **autre** règle, et la retirer demanderait de réécrire \`8443\`, pas \`8443/tcp\`.`,
      verif: { commande: DOUBLON, attendu: '(?<![\\s\\S])Rules updated\\nRules updated \\(v6\\)\\nSkipping adding existing rule\\nSkipping adding existing rule \\(v6\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'texte',
      texte: `La suite se lance sur **ta machine virtuelle**${N}: le banc ne peut ni lire ni charger les règles du noyau. Aucune sortie n'est montrée${N}: ce serait inventer celle de ta machine. Cette page a été vérifiée sur Debian 13 (ufw 0.36.2)${N}; sur une Debian 12 (\`cat /etc/debian_version\`), lance \`ufw version\` et relis \`/etc/default/ufw\` plutôt que de supposer. Rappel${N}: tout essai sur ta VM après le calcul de la signature la rend fausse.`,
    },
    {
      type: 'prediction',
      id: 'lire-vm',
      terminal: 'ta VM',
      commande: LIRE_VM,
      placeholder: `Actif, activé au démarrage${N}: les quatre réponses sont-elles d'accord${N}?`,
      sortie: null,
      surligner: [],
      explication: `\`status verbose\` dit si le pare-feu filtre **maintenant**, avec sa politique et ses règles chargées. \`ENABLED\` dit s'il sera chargé au prochain démarrage. \`is-enabled\` et \`is-active\` parlent du service, pas du filtrage${N}: avec \`ENABLED=no\`, ils peuvent répondre \`enabled\` et \`active\` sans qu'aucun paquet soit filtré.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`ufw status\` échoue faute de \`CAP_NET_ADMIN\` (vérifié plus haut) et systemd ne tourne pas. Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'numero-vm',
      terminal: 'ta VM',
      commande: NUMERO_VM,
      placeholder: `Combien de lignes pour 8443${N}? Et après delete NUM${N}?`,
      sortie: null,
      surligner: [],
      explication: `Avant la deuxième commande, prédis combien de lignes 8443 \`status numbered\` affichera. Remplace \`NUM\` par le numéro de **l'une** d'elles, et prédis ce qui reste. Vérifie que \`NUM\` désigne une ligne 8443, jamais celle de ton port SSH${N}: la session ouverte tiendrait, mais la prochaine connexion échouerait. La dernière commande retire ce qui reste, en IPv4 et en IPv6. Pare-feu inactif, \`status numbered\` ne liste rien${N}: lis \`sudo ufw show added\` à la place, sans activer quoi que ce soit pour cet essai.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: le banc n'a pas de \`status numbered\` (il lit le noyau). Aucune sortie montrée. Ressource jetable${N}: le port 8443, où rien n'écoute. **Retour en arrière**${N}: \`sudo ufw delete allow 8443\` (dernière ligne), puis \`sudo ufw show added\`, qui ne doit plus contenir 8443. Si tu as retiré la règle de ton port SSH, réécris-la depuis la console de la VM.`,
    },
    {
      type: 'prediction',
      id: 'activer-vm',
      terminal: 'ta VM',
      commande: ACTIVER_VM,
      placeholder: `ENABLED change-t-il${N}? Quelle politique affiche verbose${N}?`,
      sortie: null,
      surligner: [],
      explication: `Seulement si ta première ligne répond «${N}Status: inactive${N}»${N}; sinon lis-la et passe. Lance-la depuis la **console** de la VM, pas en SSH${N}: relis l'encadré «${N}Activer sans se couper de sa VM${N}». Prédis la valeur d'\`ENABLED\` avant et après \`enable\`, et ce que \`status verbose\` dira de l'entrant. Puis, d'une autre machine ou de ton poste, essaie de te connecter en SSH${N}: le résultat dépend des règles que tu as écrites, et c'est exactement ce que tu dois savoir expliquer.`,
      verif: null,
      noteVerif: `À faire sur ta VM, depuis sa console${N}: \`ufw enable\` échoue au banc (vérifié). Aucune sortie montrée. **Retour en arrière**${N}: si le pare-feu était inactif avant, \`sudo ufw disable\` le décharge et remet \`ENABLED=no\`${N}; vérifie avec \`grep "^ENABLED" /etc/ufw/ufw.conf\` et \`sudo ufw status\`.`,
    },
  ],
  verifie: [
    {
      question: `\`sudo ufw allow 8443\` ouvre-t-il le port 8443 en UDP${N}?`,
      options: [
        `Non${N}: UFW ouvre TCP par défaut`,
        `Oui${N}: sans protocole, la règle vaut pour TCP et UDP`,
        `Seulement en IPv6`,
      ],
      bonne: 1,
      explication: `«${N}This rule will allow tcp and udp port 53${N}» pour \`ufw allow 53\`. Le \`--dry-run\` du banc l'a montré${N}: \`-p tcp\` et \`-p udp\`, en IPv4 et en IPv6. \`8443/tcp\` n'ouvre que TCP.`,
      revoir: 'protocole',
    },
    {
      question: `UFW est installé mais pas activé. Tu ajoutes \`ufw allow 8443/tcp\`. Que filtre le pare-feu${N}?`,
      options: [
        `Rien${N}: la règle est enregistrée, mais le pare-feu n'est pas chargé`,
        `Tout sauf 8443, puisque l'entrant est à DROP`,
        `Seulement 8443`,
      ],
      bonne: 0,
      explication: `\`ufw allow\` écrit \`user.rules\`${N}; tant qu'\`enable\` n'a pas chargé les règles, rien n'est filtré, politique \`DROP\` comprise. UFW le rappelle${N}: «${N}see 'ufw status' for running firewall${N}».`,
      revoir: 'trois-etats',
    },
    {
      question: `Sur Debian 13, sans rien changer, que devient un paquet entrant qu'aucune règle n'autorise, une fois UFW actif${N}?`,
      options: [
        `Il passe${N}: la politique entrante est ACCEPT`,
        `Il est refusé avec une réponse (REJECT)`,
        `Il est jeté sans réponse (DROP)`,
      ],
      bonne: 2,
      explication: `\`DEFAULT_INPUT_POLICY="DROP"\` dans \`/etc/default/ufw\`, lu au banc. Le sortant, lui, est à \`ACCEPT\`.`,
      revoir: 'politique',
    },
    {
      question: `\`status numbered\` montre \`[ 2] 8443/tcp\` et \`[ 4] 8443/tcp (v6)\`. Tu tapes \`sudo ufw delete 2\`. Que reste-t-il pour 8443${N}?`,
      options: [
        `Rien${N}: la règle est retirée partout`,
        `La règle (v6), qui porte maintenant le numéro 3`,
        `La règle IPv4, car (v6) avait le numéro 2`,
      ],
      bonne: 1,
      explication: `«${N}deleting by rule number will delete only the specified rule${N}». La ligne (v6) reste, et les numéros suivants se décalent. \`sudo ufw delete allow 8443/tcp\` retire les deux d'un coup.`,
      revoir: 'retirer',
    },
    {
      question: `\`systemctl is-enabled ufw\` répond \`enabled\`. Le pare-feu filtrera-t-il au prochain démarrage${N}?`,
      options: [
        `Oui, c'est ce que veut dire enabled`,
        `Pas forcément${N}: si \`ENABLED=no\` dans \`ufw.conf\`, le script de démarrage sort sans rien charger`,
        `Non, il faut aussi \`systemctl start ufw\` à chaque démarrage`,
      ],
      bonne: 1,
      explication: `Le service est activé dès l'installation${N}; \`ufw-init start quiet\` lit \`ENABLED\` et fait \`exit 0\` s'il vaut \`no\`. C'est \`ufw enable\` qui écrit \`yes\`, et \`ufw status\` qui prouve que le pare-feu est actif.`,
      revoir: 'trois-etats',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: ouvre le port 8443 en **TCP seulement**, montre la règle (IPv4 et IPv6) avec la commande qui convient selon que ton pare-feu est actif ou non, puis supprime-la **en une seule commande**, et prouve qu'il ne reste rien. Ensuite, explique à voix haute, sans la lancer, pourquoi \`ufw enable\` tapé en SSH sur une VM sans règle pour ton port SSH serait une mauvaise idée, et ce que tu ferais à la place. Question bonus${N}: ta règle pour le port SSH est-elle écrite avec ou sans protocole${N}? Montre, avec \`--dry-run\`, ce qu'elle ouvre, et dis pourquoi tu l'as écrite ainsi.`,
  precedent: { slug: 'ssh', titre: 'SSH' },
  suivant: { slug: 'cron-et-wall', titre: 'cron et wall' },
}
