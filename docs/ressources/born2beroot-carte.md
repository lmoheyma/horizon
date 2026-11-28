# Born2beroot : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes (machine virtuelle, LVM, AppArmor, utilisateurs et groupes, PAM, `sudoers`, `sshd_config`, UFW, cron, mesures du système) et on les fait manipuler **avec des valeurs différentes de celles du sujet** (port 2222, `minlen = 14`, `passwd_tries=2`, `*/5`…). On ne donne **jamais** la configuration demandée : ni le fichier `sudoers` du sujet, ni les lignes de `pwquality.conf` ou de `login.defs` aux valeurs du sujet, ni le `sshd_config` final, ni les règles UFW finales, ni la ligne de crontab, et **jamais `monitoring.sh`**, même partiel : au plus une commande isolée qui mesure **une** chose, jamais deux commandes assemblées, jamais une ligne formatée comme la sortie attendue (`#Memory Usage: …`). Voir §5.C « Règle anti-corrigé ».
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v5.2** fourni par l'auteur (version de l'intra, 18 pages, md5 `414e2fd6821c70744de200ffae819c78`, créé le 2026-02-02). Le PDF de l'auteur est **identique octet pour octet** aux sept copies publiques v5.2 trouvées (1.1) : aucun écart à signaler entre l'intra et les copies publiques v5.2.
> - **[fiche]** : lu dans les copies publiques de la feuille de correction (capture du 2023-03-15 et transcription de 2025, voir 2.1). **À revérifier sur l'intra** : aucune copie ne mentionne le README ni la modification en soutenance de la v5.2.
> - **[man]** : lu dans une man page de Debian 13 (paquets du banc, versions ci-dessous), ou dans un manuel officiel (lien en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous, dans les conditions des pages (`docker run --rm IMAGE bash --posix -c '…'`, sans privilège ni capacité ajoutée, limite 20 s). Les sorties brutes sont rangées par numéro (`B10`, `B23`…) en Annexe A.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07.
>
> **Banc de test** : image `horizon-docs-verif-born2beroot:13`, construite par `scripts/verifier-docs-born2beroot.Dockerfile` à partir de `debian:13.7` (Debian **13.7** « trixie », image figée à la relecture finale, M4), **native arm64** (aarch64) sur un Mac à puce Apple.
> - **Pourquoi Debian 13** : le sujet demande « the latest stable version of Debian (no testing/unstable) » [sujet]. Debian 13 est sortie le 2025-08-09 ; la 13.7 date du 2026-09-12 (<https://www.debian.org/News/2026/20260912>). La v5.2 du sujet date du 2026-02-02, donc après la sortie de trixie : « latest stable » = 13 [déduit]. Un étudiant qui a installé sa VM avant août 2025 a une Debian 12 (§5.A.2).
> - **Pourquoi le banc n'est pas figé sur amd64 comme les cartes C** : presque rien de ce qui est testé ici ne dépend de l'architecture (syntaxe `sudoers`, PAM, `sshd -T`, `useradd`, `chage`) ; `uname -m`, `lscpu` et `/proc/cpuinfo` changent, et **`crontab` aussi** : avec le même cron 3.0pl1-197, le banc construit en `--platform linux/amd64` répond « bad minute » / « bad day-of-week » et refuse des lignes que l'arm64 accepte (relecture finale, §5.A.14, §5.A.17). Le banc n'est pas figé sur une architecture : les `verif` qui en dépendent sont écrites par motif pour passer sur les deux (§5.B.11). Les sorties de `uname -m` et `lscpu` dépendent de toute façon de la machine. La VM tourne sur le poste de l'étudiant (VirtualBox sur le cluster, donc x86_64 ; UTM sur un Mac à puce Apple, donc aarch64) [déduit]. L'émulation Rosetta n'apporterait que des artefacts (carte gnl, « Rosetta et les fd »).
> - **Paquets** : `sudo libpam-pwquality libpwquality-tools openssh-server ufw cron lvm2 cracklib-runtime procps iproute2 passwd login util-linux apparmor-utils bsdextrautils wtmpdb`, installés avec `--no-install-recommends`. `cracklib-runtime` est ajouté à la main : sans lui, le dictionnaire de cracklib manque et chaque contrôle de mot de passe affiche « error loading dictionary » [testé B15] ; sur une vraie Debian, `apt install` installe les paquets recommandés et le dictionnaire avec [déduit, à vérifier sur une VM]. `wtmpdb` fournit `last` sur Debian 13 (1.2, 5.A.6).
> - **Versions exactes** [testé B01, Annexe A] : bash **5.2.37**, sudo **1.9.16p2** (`1.9.16p2-3+deb13u2`), OpenSSH **10.0p2** (`openssh-server 1:10.0p1-7+deb13u4`), ufw **0.36.2**, iptables 1.8.11 (nf_tables), libpwquality **1.4.5** (`libpam-pwquality 1.4.5-5`), PAM **1.7.0**, shadow (`passwd`) **4.17.4**, cron **3.0pl1-197**, lvm2 **2.03.31**, apparmor-utils **4.1.0**, procps **4.0.4**, iproute2 **6.15.0**, util-linux **2.41.5**, coreutils 9.7, apt **3.0.4**. Noyau du banc : `6.12.69-linuxkit` (celui de la VM Docker Desktop, pas celui de Debian).
> - **Conditions réelles du banc** [testé B00] : uid 0 (root) **dans** le conteneur, mais capacités Docker par défaut seulement (`CapEff: 00000000a80425fb` : ni `CAP_NET_ADMIN` ni `CAP_SYS_ADMIN`) ; PID 1 = `bash`, **pas de systemd** ; **pas de terminal** (`tty` → `not a tty`) ; pas de AppArmor, pas de device-mapper. D'où la liste de ce qui **ne marche pas au banc** (encadré ci-dessous) : ces points deviennent des explications avec `verif: null`, à faire sur la VM de l'étudiant.
> - **Man pages** : présentes dans l'image pour la plupart des paquets (pas de commande `man` ; rendues sur l'hôte avec `mandoc`). `login.defs(5)`, `chage(1)`, `useradd(8)`, `usermod(8)` n'existent qu'en traduction dans l'image : citées depuis manpages.debian.org/trixie (même version).
>
> **Ce qui marche au banc / ce qui n'y marche pas** (synthèse ; détail par concept) :
>
> | Marche (`verif` possible) | Ne marche pas (`verif: null`, à faire sur la VM) |
> |---|---|
> | `visudo -c` et `visudo -c -f fichier` (OK, erreur avec ligne et colonne) | `ufw status`, `ufw enable` : « Could not fetch rule set generation id: Permission denied (you must be root) » (pas de `CAP_NET_ADMIN`) |
> | `sudo -S` par un utilisateur créé (`runuser -u t -- sudo -S -k …`) : `passwd_tries`, `badpass_message`, `logfile`, `log_output` + `sudoreplay`, `requiretty`, `secure_path` | `hostname nouveau` : « you must be root to change the host name » ; `hostnamectl` : « System has not been booted with systemd » |
> | `pwscore`, `pwmake`, modifier `/etc/security/pwquality.conf` puis relancer `pwscore` | `systemctl status`/`start` (pas de systemd) ; mais `systemctl is-enabled ssh` marche (lit les liens) |
> | `chpasswd` (root) avec ou sans `enforce_for_root` ; `passwd` par un utilisateur, mot de passe passé sur stdin (`difok`, `PASS_MIN_DAYS`) | `pvs`, `lvs` : « /dev/mapper/control: open failed: Operation not permitted » ; `lsblk` montre les disques **de la VM Docker** (`vda`, `nbd*`), pas une VM d'étudiant : sortie instable |
> | `useradd`, `groupadd`, `usermod -aG`, `gpasswd -a`, `id`, `groups`, `getent`, `chage -l`, `chage -M/-m/-W`, `passwd -S` | `aa-status` : « apparmor not present. » ; `aa-enabled` : « No - not available on this system. » |
> | `sshd -t -f`, `sshd -T`, `sshd -T -C user=…` ; lancer `/usr/sbin/sshd -p 2222` puis `ss -tlnp` | Se connecter en SSH depuis une autre machine (le client `ssh` est bien dans l'image, `/usr/bin/ssh` [testé tâche 13], mais pas de seconde machine) ; `PermitRootLogin` en action |
> | `ufw --dry-run allow …`, `ufw allow …` hors ligne puis `ufw show added`, `ufw delete …`, lecture de `/etc/ufw/user.rules` | Un pare-feu actif, une connexion refusée |
> | `crontab -` (installation, refus « bad command » quand rien ne suit le champ faux, « missing newline »), `crontab -l`, `crontab -u`, `crontab -r` | cron qui **exécute** une tâche : rien n'a tourné en 72 s (hors banc, `cron -f -L 15`), cause non établie (5.A.7) ; `@reboot` |
> | `sha1sum` d'un fichier, avant et après modification | `wall` : sort 0 mais n'affiche rien (aucun terminal ouvert, `who` vide) |
> | Commandes de mesure isolées : `uname`, `nproc`, `/proc/cpuinfo`, `lscpu`, `free -m`, `df -h`, `/proc/stat`, `/proc/loadavg`, `uptime -s`, `who -b`, `ss -ta`, `ip`, `/sys/class/net/*/address`, `hostname -I` (valeurs propres au banc : `verif` par motif, jamais par valeur) | `last` : « Cannot open database (/var/log/wtmp.db) » ; `journalctl` : rien ; un vrai démarrage |

---

## 1. Sujet

### 1.0 Version de l'intra : 5.2 (PDF fourni par l'auteur) [sujet]

Le PDF fait 18 pages. Titre « Born2beRoot », « Summary: This document is a System Administration related exercise. », « Version: 5.2 ».

| Chapitre | Titre | Page |
|---|---|---|
| I | Preamble | 2 |
| II | Introduction | 3 |
| III | AI Instructions | 4 |
| IV | General guidelines | 6 |
| V | Mandatory part | 7 |
| VI | Readme Requirements | 12 |
| VII | Bonus part | 14 |
| VIII | Submission and peer-evaluation | 16 |

Le chapitre I (Preamble) n'a pas de texte (une image). Le PDF contient **cinq images qui portent du contenu** : l'exemple de partitionnement obligatoire (p. 8), deux captures de « commands you can use to check some of the subject's requirements » (p. 11, Rocky et Debian), l'exemple de partitionnement bonus (p. 15). Leur contenu est transcrit en 1.2 et 1.4 (lu sur les images extraites par `pdfimages`).

**Ce qui change par rapport aux projets C (à dire en tête de la Vue d'ensemble)** :
- **On ne rend pas de code** : le dépôt contient `signature.txt` et `README.md`, rien d'autre (« You only need to submit the expected README.md file, and a signature.txt file at the root of your Git repository ») [sujet]. Ni Makefile, ni Norme.
- **Ce qui est évalué, c'est une machine** qui tourne pendant la soutenance, et ce que l'étudiant sait en expliquer [sujet ; fiche].
- **Une seule exception écrite** : `monitoring.sh`, « written in bash » [sujet].

### 1.1 Version (copies publiques) et historique

- **Sept copies publiques identiques à l'intra** (même md5 `414e2f…`, « Version: 5.2 », PDF créé le 2026-02-02) : <https://github.com/edu-s-a/42-MILESTONE_2-Born2beroot> (`Born2beroot.pdf`), <https://github.com/mxbgn/Born2beroot> (`docs/subject.pdf`), <https://github.com/Mao925/Born2BeRoot>, <https://github.com/A-chem/42-Cursus-Born2beroot>, <https://github.com/JaybinL33/b2br> (`en.subject.pdf`), <https://github.com/eylulzehrakablan/born2beroot>, <https://github.com/norabino/Born2beroot>. Lues le 2026-11-07. Elles ne servent plus qu'à recouper ; **aucun écart** avec le PDF de l'auteur (`diff` du texte vide, md5 identique).
- **Versions antérieures trouvées** (pour savoir ce qu'un étudiant plus ancien ou un tutoriel peut avoir lu) :
  - **v3.2**, PDF du 2024-03-19 (<https://github.com/Vikingu-del/Born2beRoot>, `subject.pdf`), 14 pages : pas de chapitre AI Instructions, pas de README, pas de modification en soutenance ; « Below is an example of the **expected** partitioning » ; signature : « you can duplicate your virtual machine or use save state ».
  - **v5.0**, PDF du 2025-12-01 (<https://github.com/petandk/born2beroot>), 17 pages ; **v5.1**, PDF du 2025-12-11 (<https://github.com/alemdaar/Born2beroot>), 18 pages. De 5.0 à 5.1 : ajout de « English is recommended; alternatively, you may use the main language of your campus. » (README). De 5.1 à 5.2 : reformulations, sauf **les snapshots** : 5.1 « The use of snapshots is prohibited. » → 5.2 « No snapshots may exist at the beginning of each evaluation. » [lu ; `diff`].
- **Ce que la v5.x ajoute à la v3.2** [lu] : chapitre III AI Instructions ; chapitre VI Readme Requirements (avec comparaisons Debian/Rocky, AppArmor/SELinux, UFW/firewalld, VirtualBox/UTM) ; « Wayland » dans l'interdiction des serveurs graphiques ; l'exemple de partitionnement devient « a **possible** partitioning » avec « The example shows arbitrary disk sizes. You need to determine the appropriate size for each partition » ; la règle des snapshots ; le paragraphe de modification en soutenance (chapitre VIII).
- **Incohérence interne au sujet** [sujet ; déduit] : le texte exige « the latest stable version », mais les captures datent : la capture Debian montre `PRETTY_NAME="Debian GNU/Linux 10 (buster)"`, la capture Rocky `VERSION="8.7 (Green Obsidian)"`, l'exemple de `monitoring.sh` un noyau `4.19.0-16-amd64` de 2021. Ce sont des illustrations, pas la version attendue. Aujourd'hui : Debian 13, Rocky 10 [à vérifier pour Rocky, non installé].

### 1.2 Partie obligatoire (v5.2) [sujet]

Citations mot pour mot, dans l'ordre du chapitre V.

**Cadre (chapitres II et IV)** :
- « You will create your first machine in VirtualBox (or UTM if you cannot use VirtualBox) using specific instructions. »
- « The use of VirtualBox (or UTM if you can't use VirtualBox) is mandatory. »
- « You only have to submit a signature.txt file at the root of your repository. You must paste the signature of your machine's virtual disk in it. »
- « No snapshots may exist at the beginning of each evaluation. »

**Système** :
- Encadré : « Since it is a matter of setting up a server, you will install a minimal set of services. For this reason, a graphical interface is of no use here. It is therefore forbidden to install X.org, Wayland, or any other equivalent graphics server. Otherwise, your grade will be 0. »
- « You must choose as your operating system either the latest stable version of Debian (no testing/unstable) or the latest stable version of Rocky. Debian is highly recommended if you are new to system administration. »
- Encadré : « Setting up Rocky is quite complex. Therefore, you do not have to set up KDump. However, SELinux must be running at startup and its configuration has to be adapted for the project's needs. AppArmor for Debian must be running at startup too. »
- Encadré : « During the defense, you will be asked a few questions about the operating system you chose. For instance, you should know the differences between aptitude and apt, or what SELinux or AppArmor is. In short, understand what you use! »

**Partitions** :
- « You must create at least 2 encrypted partitions using LVM. Below is an example of a possible partitioning: »
- Image p. 8 (transcrite) : `lsblk` de l'utilisateur `wil` : `sda` 8G disk ; `sda1` 487M part `/boot` ; `sda2` 1K part ; `sda5` 7.5G part ; dessous `sda5_crypt` 7.5G **crypt** ; dessous trois **lvm** : `wil--vg-root` 2.8G `/`, `wil--vg-swap_1` 976M `[SWAP]`, `wil--vg-home` 3.8G `/home` ; `sr0` 1024M rom.
- Encadré : « The example shows arbitrary disk sizes. You need to determine the appropriate size for each partition to ensure proper operation while avoiding unnecessary disk usage. »

**SSH et pare-feu** :
- « An SSH service must be running on port 4242 in your virtual machine. For security reasons, it must not be possible to connect using SSH as root. »
- Encadré : « The use of SSH will be tested during the defense by setting up a new account. You must therefore understand how it works. »
- « You have to configure your operating system with the UFW firewall (or firewalld for Rocky) firewall and leave only port 4242 open in your virtual machine. »
- Encadré : « Your firewall must be active when you launch your virtual machine. For Rocky, you have to use firewalld instead of UFW. »

**Machine et utilisateurs** :
- « The hostname of your virtual machine must be your login ending with 42 (e.g., wil42). You will have to modify this hostname during your peer review. »
- « You have to implement a strong password policy. »
- « You have to install and configure sudo following strict rules. »
- « In addition to the root user, a user with your login as the username has to be present. »
- « This user has to belong to the user42 and sudo groups. »
- Encadré : « During your peer review, you will have to create a new user and assign it to a group. »

**Politique de mots de passe** (liste exacte) :
- « Your password has to expire every 30 days. »
- « The minimum number of days between password changes must be set to 2. »
- « The user has to receive a warning message 7 days before their password expires. »
- « Your password must be at least 10 characters long. It must contain an uppercase letter, a lowercase letter, and a number. Also, it must not contain more than 3 consecutive identical characters. »
- « The password must not include the name of the user. »
- « The following rule does not apply to the root password: the password must contain at least 7 characters that were not part of the previous password. »
- « Of course, your root password has to comply with this policy. »
- Encadré : « After setting up your configuration files, you will have to change all the passwords of the accounts present on the virtual machine, including the root account. »

**sudo** (liste exacte) :
- « Authentication using sudo has to be limited to 3 attempts in the event of an incorrect password. »
- « A custom message of your choice has to be displayed if an incorrect password is entered when using sudo. »
- « Each action performed with sudo has to be logged, including both inputs and outputs. The log file has to be saved in the /var/log/sudo/ folder. »
- « The TTY mode has to be enabled for security reasons. »
- « For security reasons, the paths that can be used by sudo must also be restricted. Example: /usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin »

**monitoring.sh** :
- « Finally, you have to create a simple script called monitoring.sh. It must be written in bash. »
- « At server startup, the script will display the information listed below on all terminals, and every 10 minutes (take a look at wall). The banner is optional. No errors should be displayed. »
- « Your script must always be able to display the following information: » architecture et version du noyau ; « The number of physical processors. » ; « The number of virtual processors. » ; « The currently available RAM on your server and its utilization rate as a percentage. » ; « The currently available storage on your server and its utilization rate as a percentage. » ; « The current CPU utilization rate as a percentage. » ; « The date and time of the last reboot. » ; « Whether LVM is active or not. » ; « The number of active connections. » ; « The number of users using the server. » ; « The IPv4 address of your server and its MAC (Media Access Control) address. » ; « The number of commands executed with the sudo program. »
- Encadré : « During your peer review, you will be asked to explain how this script works. You will also have to interrupt it without modifying it. Take a look at cron. »
- Un exemple de sortie (« Broadcast message from root@wil (tty1) (Sun Apr 25 15:45:00 2021) », douze lignes `#Architecture:` … `#Sudo: 42 cmd`). **Les pages ne reproduisent pas cet exemple** (§5.C.6) ; elles renvoient au sujet.

**Commandes de vérification données par le sujet** (images p. 11, transcrites) :
- Debian : `head -n 2 /etc/os-release` ; `/usr/sbin/aa-status` (« apparmor module is loaded. ») ; `ss -tunlp` (deux lignes `LISTEN` sur `0.0.0.0:4242` et `[::]:4242`, processus `sshd`) ; `/usr/sbin/ufw status` (« Status: active », règles `4242 ALLOW Anywhere` et `4242 (v6) ALLOW Anywhere (v6)`).
- Rocky : `head -n 2 /etc/os-release` ; `sestatus` (« SELinux status: enabled », « Current mode: enforcing », « Loaded policy name: targeted ») ; `ss -tunlp` ; `firewall-cmd --list-service` (`ssh`) ; `firewall-cmd --list-port` (`4242/tcp`) ; `firewall-cmd --state` (`running`).
- Ces commandes sont **citables telles quelles** : ce sont des commandes de lecture, données par le sujet [déduit].

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- Ni nom ni nombre minimal de volumes logiques au-delà de « at least 2 encrypted partitions using LVM » ; ni taille ; ni système de fichiers.
- Ni comment obtenir les « inputs and outputs » de sudo, ni le nom du fichier dans `/var/log/sudo/`.
- Ni l'outil pour le pare-feu au-delà de UFW ; ni la politique par défaut (entrant, sortant).
- Ni si la règle des mots de passe doit s'appliquer aux comptes **existants** : seulement l'encadré qui demande de **changer** tous les mots de passe après la configuration. Les règles d'expiration posées dans `login.defs` ne touchent que les comptes créés ensuite (concept 6, [testé B32]) : c'est le piège derrière l'encadré [déduit].
- Ni ce que « TTY mode » veut dire en termes de `sudoers` (concept 7).
- Ni comment `monitoring.sh` doit compter les « physical processors » sur une VM, ni ce qu'est une « active connection » (TCP établies ? toutes ?) : l'exemple montre « TCP Connections: 1 ESTABLISHED ». L'étudiant choisit et justifie [déduit].
- Ni l'emplacement de `monitoring.sh`.

### 1.3 Bonus (chapitre VII) [sujet]

- « Set up the partitions correctly so that you obtain a structure similar to the one below: » Image p. 15 (transcrite) : `sda` 30.8G ; `sda1` 500M `/boot` ; `sda2` 1K ; `sda5` 30.3G ; `sda5_crypt` 30.3G crypt ; sept **lvm** : `LVMGroup-root` 10G `/`, `LVMGroup-swap` 2.3G `[SWAP]`, `LVMGroup-home` 5G `/home`, `LVMGroup-var` 3G `/var`, `LVMGroup-srv` 3G `/srv`, `LVMGroup-tmp` 3G `/tmp`, `LVMGroup-var--log` 4G `/var/log`.
- « Set up a functional WordPress website with the following services: lighttpd, MariaDB, and PHP. »
- « Set up a service of your choice that you think is useful (NGINX / Apache2 excluded!). During the defense, you will have to justify your choice. »
- Encadrés : mêmes « arbitrary disk sizes » ; « To complete the bonus part, you have the possibility to set up extra services. In this case, you may open more ports to suit your needs. Of course, the UFW/firewalld rules have to be adapted accordingly. » ; « The bonus part will only be assessed if the mandatory part is PERFECT. »
- **Debian 13 et `/tmp`** : « From trixie, the default is for the /tmp/ directory to be stored in memory using a tmpfs(5) filesystem » ; « Systems with a separate /tmp partition in /etc/fstab are unaffected » (notes de version trixie, §5.1.6, <https://www.debian.org/releases/trixie/release-notes/issues.en.html>). Un volume `/tmp` séparé, comme dans l'exemple bonus, remplace donc le tmpfs [déduit ; à vérifier sur une VM].

### 1.4 Chapitres III, VI, VIII [sujet]

- **III « AI Instructions »** : même texte que libft, ft_printf et get_next_line (« You should not ask for direct answers to the AI », bonne et mauvaise pratique). Rien de propre au projet.
- **VI « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). Ajout propre : « A Project description section must also explain your choice of operating system (Debian or Rocky), including their respective advantages and disadvantages. It must describe the main design choices made during the setup (partitioning, security policies, user management, services installed) and provide a comparison between: Debian vs Rocky Linux, AppArmor vs SELinux, UFW vs firewalld, VirtualBox vs UTM ». Encadré : « English is recommended; alternatively, you may use the main language of your campus. »
- **VIII « Submission and peer-evaluation »** :
  - Dossiers des VM : « Windows: %HOMEDRIVE%%HOMEPATH%\VirtualBox VMs\ », « Linux: ~/VirtualBox VMs/ », « MacM1: ~/Library/Containers/com.utmapp.UTM/Data/Documents/ », « MacOS: ~/VirtualBox VMs/ ».
  - « retrieve the signature from the ".vdi" file (or ".qcow2" for UTM users) of your virtual machine in sha1 format » ; exemples `certUtil -hashfile rocky_serv.vdi sha1`, `sha1sum rocky_serv.vdi`, `shasum rocky.utm/Images/disk-0.qcow2`, `shasum rocky_serv.vdi` ; sortie d'exemple `6e657c4619944be17df3c31faa030c25e43e40af`.
  - Encadré : « Please note that your virtual machine's signature will be altered as soon as you start the virtual machine again. To allow signature verification for all your evaluations, you can either duplicate the virtual machine disk file, or use a snapshots for each evaluation. »
  - Encadré : « It is of course FORBIDDEN to include your virtual machine in your Git repository. During the defense, the signature of the signature.txt file will be compared with the one of your virtual machine. If the two of them are not identical, your grade will be 0. »
  - Encadré : « The use of snapshots is restricted. Each defense must start without any snapshots. A snapshot dedicated to the defense will then be created and deleted at the end of the defense. You are encouraged to make tests with the snapshot features before submitting your project. »
  - Paragraphe de modification en soutenance (identique aux projets C) : « a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature » ; « you must be prepared for it if it is mentioned in the evaluation guidelines » ; « You can, for example, be asked to make a small update to a function or script, modify a display… ».
- **Tension dans le sujet sur les snapshots** [sujet ; déduit] : « use a snapshots for each evaluation » d'un côté, « Each defense must start without any snapshots » de l'autre. Lecture cohérente : pas de snapshot **présent** au début ; le correcteur en crée un pour la soutenance et le supprime à la fin ; dupliquer le fichier disque reste la voie sûre. À confirmer avec l'auteur ou le staff (§5.A.1).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Deux copies publiques **du même texte**, en anglais :
- **wormav/42_eval**, dossier `Cursus/Born2beroot` (<https://github.com/wormav/42_eval/tree/main/Cursus/Born2beroot>) : une capture d'écran `img/all.jpg` (540 × 11009) dont les métadonnées EXIF datent du **2023-03-15**, plus une transcription `index.html` ; ajoutées au dépôt le 2025-01-30.
- **Chahalor/40-to-home**, `rank-1/Born2BeRoot/Born2BeRoot-Evaluation-Sheet.md` (<https://github.com/Chahalor/40-to-home/blob/main/rank-1/Born2BeRoot/Born2BeRoot-Evaluation-Sheet.md>), commit du 2025-02-03 ; mêmes blocs, traduction légèrement différente.

Les deux **précèdent la v5.x** : aucune ne parle du README, ni de la modification en soutenance, ni des snapshots. **À revérifier sur la fiche de l'intra quand l'auteur la fournit.** Contenu [fiche] :

- **Preliminaries / General Instructions** : `signature.txt` à la racine ; « Ensure that the signature contained in "signature.txt" matches that of the ".vdi" file of the virtual machine being evaluated. A simple diff should allow you to compare the two signatures. » ; « As a precaution, you may duplicate the original virtual machine to keep a copy. » ; si les signatures diffèrent, l'évaluation s'arrête.
- **Project Overview** : expliquer « The basic functioning of their virtual machine », « Their choice of operating system », « The basic differences between Rocky and Debian », « The benefits of virtual machines » ; Rocky : « what SELinux and DNF are » ; Debian : « the difference between aptitude and apt, and what APPArmor is ». « During the defense, a script must display information every 10 minutes. »
- **Simple Configuration** : pas d'environnement graphique ; un mot de passe est demandé avant toute connexion ; connexion avec un utilisateur **non root** dont le mot de passe respecte la politique ; l'OS est Debian ou Rocky ; « The UFW service is properly launched » ; « The SSH service is properly launched ».
- **User** : l'utilisateur au login de l'étudiant existe et appartient à `sudo` et `user42` ; le correcteur **crée un nouvel utilisateur** avec un mot de passe conforme ; l'étudiant explique comment il a mis en place la politique (« Normally, one or two files would have been modified. ») ; l'étudiant **crée un groupe `evaluating`** devant le correcteur et y met le nouvel utilisateur ; puis explique « the purpose of this password policy, as well as the advantages and disadvantages of its implementation. Of course, answering that it is because the subject requires it does not count. »
- **Hostname and Partitions** : hostname `login42` ; le correcteur **change le hostname** (son login à la place), **redémarre**, vérifie, puis restaure l'original ; « Ask the evaluated person how to display the partitions » et comparer à l'exemple du sujet (bonus : l'exemple bonus) ; « a brief explanation of how LVM works and why it's beneficial ».
- **SUDO** : `sudo` installé ; l'étudiant **ajoute le nouvel utilisateur au groupe `sudo`** ; explique sudo « with examples of their choice » puis montre les règles ; `/var/log/sudo/` existe et contient au moins un fichier avec l'historique ; lancer une commande avec sudo et vérifier que le(s) fichier(s) ont été mis à jour.
- **UFW / Firewalld** : installé, fonctionne ; explication ; lister les règles actives (une pour 4242) ; **ajouter une règle pour le port 8080**, la voir, puis **la supprimer**.
- **SSH** : installé, fonctionne ; explication ; « Verify that the SSH service uses only port 4242 » ; se connecter en SSH **avec le nouvel utilisateur** (clé ou mot de passe) ; vérifier qu'on ne peut pas se connecter en `root`.
- **Script Monitoring** : montrer le code et l'expliquer ; « What "cron" is » ; comment il tourne toutes les 10 minutes « from server launch » ; puis le faire tourner **toutes les minutes** ; « You can launch whatever you wish to ensure that the script runs correctly with dynamic values » ; enfin, faire en sorte qu'il **ne tourne plus au démarrage sans modifier le script** ; redémarrer ; vérifier que le script est au même endroit, avec les mêmes droits, non modifié.
- **Bonus** : partitions 2 points ; WordPress « with only the services listed in the subject » 2 points ; service libre 1 point (« NGINX and Apache2 are forbidden »).
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Cheat, Crash, Concerning situation, Can't support / explain code.

Conséquences [déduit] :
- **Les actions demandées par la fiche sont les défis « modification en soutenance » naturels de ce projet** : créer un utilisateur, un groupe `evaluating`, l'ajouter à `sudo` ; changer le hostname et redémarrer ; ajouter puis retirer une règle 8080 ; passer cron à chaque minute ; empêcher le script de tourner au démarrage sans le toucher. Les pages les reprennent **avec d'autres noms et d'autres valeurs** (groupe `jouet42`, port 8443…), jamais avec la réponse.
- « Normally, one or two files would have been modified » pour la politique de mots de passe : sur Debian 13, les deux candidats naturels sont `/etc/login.defs` (expiration) et `/etc/security/pwquality.conf` ou `/etc/pam.d/common-password` (qualité) [déduit ; man]. Les pages expliquent le rôle de chacun, pas leur contenu final.
- « from server launch » + « every 10 minutes » : cron ne compte pas « 10 minutes depuis le démarrage » ; `*/10` tombe aux minutes 0, 10, 20… de l'horloge [man crontab(5)]. Le sujet dit « At server startup … and every 10 minutes » : deux déclencheurs, à expliquer (concept 10).
- « Compare the output with the example » (fiche, 2023) contre « The example shows arbitrary disk sizes » (sujet v5.x) : on compare la **structure** (chiffré, LVM, volumes), pas les tailles [déduit].

### 2.2 Outils de vérification publics

Pas de tester au sens des projets C. Ce qui existe :

| Outil | URL | Ce qu'il fait | Remarques |
|---|---|---|---|
| Commandes du sujet (p. 11) | sujet | `head -n 2 /etc/os-release`, `aa-status`, `ss -tunlp`, `ufw status` | La référence. `ss -tunlp` lancé au banc avec un `sshd` sur 2222 : deux `LISTEN`, `0.0.0.0:2222` et `[::]:2222`, `users:(("sshd",pid=9,fd=6))` [testé B91]. |
| `visudo -c` | man visudo(8) | Vérifie la syntaxe de `/etc/sudoers` et de tout `sudoers.d` | [testé B10-B12]. À lancer après **chaque** modification. |
| `sshd -t`, `sshd -T` | man sshd(8) | Vérifie `sshd_config` ; `-T` affiche la configuration **effective** | [testé B40-B44]. Lève le doute « quelle ligne gagne ? ». |
| `pwscore` | man pwscore(1) | Note un mot de passe avec les règles de `pwquality.conf` | [testé B23-B27]. Ne lit pas `login.defs`. |
| `chage -l` | man chage(1) | Affiche l'expiration d'un compte | [testé B32]. |
| crontab.guru | <https://crontab.guru/> | Traduit une ligne de crontab en phrase | Outil en ligne connu ; à utiliser sur **d'autres** lignes que celle du sujet. |
| Scripts de correction « b2br-tester » sur GitHub | (nombreux) | Lisent la configuration et la comparent aux valeurs du sujet | **Écartés** : ils contiennent les valeurs et les fichiers attendus, donc la solution (3.2). |

### 2.3 Pièges récurrents : confirmés ou infirmés

Toutes les lignes marquées [testé] viennent du banc (Annexe A). Les lignes sur la VM (démarrage, AppArmor, pare-feu actif) sont [man] ou [déduit].

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| `passwd_tries` par défaut | `sudo -V` (root) : « Number of tries to enter a password: 3 » ; man : « The default is 3. » [testé B14 ; man sudoers(5)] | La règle « 3 attempts » est **déjà** le comportement par défaut. En soutenance, « montre où c'est réglé » appelle une réponse : défaut documenté, ou ligne explicite. À l'étudiant de choisir et de savoir le dire (§5.B.4). |
| Message d'erreur par défaut | « Incorrect password message: Sorry, try again. » [testé B14] ; avec `badpass_message="Rate, encore une fois"` : la phrase s'affiche à la place [testé B17] | Mécanisme d'un `Defaults` à valeur texte, entre guillemets. |
| `secure_path` de Debian | Déjà dans `/etc/sudoers` : `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin` [testé B12] ; un utilisateur avec `PATH=/tmp/x:/usr/bin` lance `sudo sh -c 'echo $PATH'` → le `secure_path`, pas son `PATH` [testé B19] | L'exemple du sujet = le défaut Debian **plus** `/snap/bin`. Savoir ce que fait `secure_path` (man : « sudo will use this value in place of the user's PATH ») compte plus que la ligne. |
| `use_pty` de Debian | Déjà dans `/etc/sudoers` (`Defaults use_pty`) [testé B12] | « TTY mode » peut se lire `use_pty` (lancer dans un pseudo-terminal) **ou** `requiretty` (refuser sans terminal). Ce n'est pas la même chose (concept 7, §5.B.5). |
| `requiretty` sans terminal | Avec `Defaults:t requiretty`, `sudo` lancé sans tty → « sudo: sorry, you must have a tty to run sudo », exit 1 [testé B18] | Le banc n'a pas de terminal : c'est exactement la situation de cron. Un `sudo` dans une tâche cron échoue si `requiretty` est posé [man sudoers(5) : « sudo can only be run from a login session and not via other means such as cron(8) »]. |
| Deux journaux différents | `logfile=/tmp/journal-sudo` → une entrée par commande (`t : PWD=/w ; USER=root ; COMMAND=/usr/bin/whoami`) [testé B16], repliée sur plusieurs lignes au-delà de 80 caractères (`loglinelen`, `sudo -V` : « Length at which to wrap log file lines (0 for no wrap): 80 ») : un `ls -d` de trois chemins écrit trois lignes [testé, relecture finale] ; `log_output` + `iolog_dir=/tmp/io` → un **répertoire** par session (`00/00/01/log`, `stdout`, `ttyout`…), relu par `sudoreplay` [testé B16b] | « inputs and outputs » = journal d'E/S (`log_input`, `log_output`, `iolog_dir`), pas le `logfile`. Le défaut de `iolog_dir` est `/var/log/sudo-io` [man], **pas** `/var/log/sudo/` : le sujet impose un autre dossier. |
| Erreur dans `sudoers` | `visudo -c -f` : « /tmp/jouet:3:16: syntax error » avec la ligne et un `^~~` [testé B11] ; valeur invalide : « value "abc" is invalid for option "timestamp_timeout" » ; faute de frappe : « unknown defaults entry "timestamp_timeot" », exit 1 [testé B11b] | Éditer `/etc/sudoers` sans `visudo` et se tromper peut couper l'accès à sudo [déduit ; man visudo(8)]. `visudo -c` ne signale que la **première** erreur de syntaxe du fichier [testé B11 : l'erreur de valeur de la ligne 2 n'apparaît pas]. |
| Droits et nom dans `sudoers.d` | Les fichiers fournis sont `-r--r----- root root` (0440) [testé B12]. Un fichier en 0666 : `visudo -c` → « bad permissions, should be mode 0440 », exit 1 ; `sudo` → « is world writable », et la règle est ignorée (« t is not in the sudoers file. »). Le même fichier en 0440 mais nommé `jouet.conf` : ignoré aussi [testé B12b] | `@includedir` saute les fichiers dont le nom contient un `.` ou finit par `~` [man sudoers(5), « Including other files from within sudoers »]. Une règle qui « ne marche pas » est souvent dans un fichier ignoré. |
| `login.defs` et les comptes existants | `PASS_MAX_DAYS` passé de 99999 à 45 : `chage -l bob` (créé avant) reste à 99999 ; `eve` (créé après) a 45 [testé B32] | La cause de l'encadré « change all the passwords » et des comptes `root` et `login` qui restent « never » en soutenance. `chage` règle un compte existant [testé B32 : `chage -M 60 -m 1 -W 5 bob` → « Password expires : Jan 06, 2027 »]. |
| `PASS_WARN_AGE` par défaut | `login.defs` de Debian 13 : `PASS_MAX_DAYS 99999`, `PASS_MIN_DAYS 0`, `PASS_WARN_AGE 7` [testé B22] | Une des trois valeurs du sujet est déjà là ; les deux autres non. |
| `minlen` et les crédits | libpwquality 1.4.5 : `dcredit`, `ucredit`… valent **0** par défaut [man pwquality.conf(5) « (default 0) »] ; avec `minlen = 12` seul, un mot de 11 caractères est refusé quel que soit son contenu ; avec `dcredit = 1` et `ucredit = 1`, `qwmzvKplr7` (10 caractères) passe (score 11) [testé B25, B27b] | La phrase de la man page « plus one if credits are not disabled which is the default » est un reste de `pam_cracklib` : avec les défauts actuels, `minlen` est une longueur littérale. Un crédit **positif** abaisse la longueur exigée ; un crédit **négatif** est un minimum (`ocredit = -2` : « The password contains less than 2 non-alphanumeric characters ») [testé B27]. |
| `maxrepeat`, `minclass`, `usercheck` | `maxrepeat = 2` : « contains more than 2 same characters consecutively » ; `minclass = 3` : « contains less than 3 character classes » ; `usercheck` (défaut 1) : `xkcd-Tr0mbone-alice` pour l'utilisateur `alice` → « contains the user name in some form » [testé B23, B24] | Sans configuration, `Tr0mbone-Luuuune` (quatre `u`) passe avec 100 [testé B23] : rien n'est limité par défaut. `usercheck` est déjà actif par défaut. |
| Root et la politique | Sans `enforce_for_root`, `chpasswd` (root) accepte `court` avec un simple « BAD PASSWORD: The password is shorter than 8 characters », exit 0 ; avec `enforce_for_root` : refus, « Have exhausted maximum number of retries », exit 1 [testé B28] | « your root password has to comply with this policy » : par défaut, root est **prévenu**, pas **bloqué** [man pwquality.conf(5)]. |
| `difok` et root | man : « root is not asked for an old password so the checks that compare the old and new password are not performed » [man pwquality.conf(5), `enforce_for_root`] ; un utilisateur avec `difok = 5` : « The password is too similar to the old one » [testé B33] | Explique la phrase du sujet « does not apply to the root password » : pour root, PAM n'a pas l'ancien mot de passe à comparer. |
| `PASS_MIN_DAYS` en action | `chage -m 4 t`, puis `t` lance `passwd` : « You must wait longer to change your password. » [testé B34] | Le « minimum number of days » empêche l'utilisateur de changer, pas root (`chpasswd` passe [testé B32]). |
| Le dictionnaire | Sans `cracklib-runtime` : « error loading dictionary » ; avec : `password`, `azertyuiop` → « it is based on a dictionary word » [testé B15, B23] | Un contrôle qu'on n'a pas demandé, actif par défaut (`dictcheck = 1`). |
| `usermod -G` sans `-a` | `usermod -aG jouet42 bob` puis `usermod -G sudo bob` : `bob` **perd** `jouet42` (`groups=1001(bob),27(sudo)`) [testé B31] | Piège classique de la soutenance « ajoute ton utilisateur à evaluating ». `gpasswd -a` ajoute sans retirer [testé B31]. |
| Groupe `sudo` | `getent group sudo` → `sudo:x:27:` ; `/etc/sudoers` contient `%sudo ALL=(ALL:ALL) ALL` [testé B12, B35] | Être dans le groupe `sudo` suffit pour avoir sudo sur Debian : c'est le `%sudo` du fichier. Les groupes d'un utilisateur déjà connecté ne changent qu'à sa prochaine connexion [déduit ; à vérifier sur la VM]. |
| SSH : root par défaut | `sshd -T` sur Debian 13 : `permitrootlogin without-password` ; man : « The default is prohibit-password » [testé B40 ; man sshd_config(5)] | **Par défaut, root peut se connecter avec une clé.** Le sujet veut qu'il ne puisse pas du tout. `without-password` est l'ancien nom de `prohibit-password`. |
| SSH : plusieurs `Port` | `Port 2222` dans `sshd_config.d/a.conf` et `Port 3333` à la fin de `sshd_config` → `sshd -T` affiche `port 2222` **et** `port 3333` [testé B42] | man : « Multiple options of this type are permitted. » Un ancien `Port 22` resté actif quelque part = le service écoute aussi sur 22 ; la fiche vérifie « uses only port 4242 ». |
| SSH : « first obtained value » | `X11Forwarding no` dans `sshd_config.d/a.conf` ; `sshd_config` a `Include` à la ligne 12 et `X11Forwarding yes` à la ligne 92 → effectif `no` ; deux `MaxAuthTries` (2 puis 9) → `2` [testé B44] | man : « for each keyword, the first obtained value will be used ». Modifier une ligne plus bas qu'une valeur déjà lue ne change rien. `sshd -T` tranche. |
| SSH : option mal écrite | `PermitRootLogin peutetre` → « unsupported option "peutetre" », exit 255 [testé B42] | Après une erreur, le service ne redémarre pas [déduit] : toujours `sshd -t` avant `systemctl restart ssh`. |
| SSH : `Match` | `sshd -T -C user=bob,…` avec `Match User bob` / `PasswordAuthentication no` → `no` ; pour `eve` → `yes` [testé B43] | `-C` simule une connexion : on vérifie une règle **par utilisateur** sans se connecter. |
| UFW sans proto | `ufw allow 8443` (sans `/tcp`) → deux règles iptables, `-p tcp --dport 8443` **et** `-p udp --dport 8443` [testé B51] | « leave only port 4242 open » : `ufw allow 4242` ouvre aussi l'UDP [déduit]. L'image du sujet montre `4242 ALLOW Anywhere` sans `/tcp`. À trancher par l'étudiant (§5.B.6). |
| UFW : règles et pare-feu actif | Hors privilège, `ufw allow 2222/tcp` écrit `/etc/ufw/user.rules` (« Rules updated ») et `ufw show added` liste la règle, mais `ufw status` et `ufw enable` échouent [testé B50, B51] | Ajouter une règle ≠ activer le pare-feu. `ENABLED=no` dans `/etc/ufw/ufw.conf` à l'installation [testé B50] ; le sujet veut un pare-feu actif au démarrage. |
| UFW : politique par défaut | `/etc/default/ufw` : `DEFAULT_INPUT_POLICY="DROP"`, `DEFAULT_OUTPUT_POLICY="ACCEPT"` [testé B50] | Une fois actif, tout ce qui entre est refusé sauf les règles `allow` : d'où « leave only port 4242 open » avec une seule règle [déduit]. Activer UFW **avant** d'autoriser le port SSH coupe une session SSH en cours [déduit ; à vérifier sur la VM]. |
| Services : activé ≠ lancé | `systemctl is-enabled ssh` → `enabled` alors que rien ne tourne (pas de systemd) ; liens dans `/etc/systemd/system/multi-user.target.wants/` : `cron.service`, `ssh.service`, `ufw.service` [testé B84] | « enabled » = démarrera au prochain boot ; « active » = tourne maintenant. La fiche vérifie « properly launched ». |
| crontab : ligne invalide | `61 * * * * date` → « "-":1: bad command / errors in crontab file, can't install. », exit 1 ; quatre champs de date au lieu de cinq (`*/5 * * * date` : `date` est lu comme jour de semaine, plus de commande) → même message ; sans fin de ligne → « new crontab file is missing newline before EOF, can't install. » [testé B60]. **Erratum (tâches 11 et 13)** : le refus dépend de ce qui suit le champ faux. `*/5 * * * date >> /tmp/heure`, `61 * * * * date -u`, `61 * * * * /usr/bin/date` et `* * * * 8 date` sont **acceptés** (exit 0, `crontab -n` compris) [testé]. **Erratum (relecture finale)** : tout cela est **propre à arm64**. Le même paquet sur le banc amd64 (émulation sur Mac Apple) répond « "-":0: bad minute » pour `61 * * * * date` et « "-":1: bad day-of-week » pour `*/5 * * * date`, et refuse `*/5 * * * date >> /tmp/heure`, `crontab -n` compris [testé, à confirmer sur une vraie VM x86_64, §5.A.17] | Une ligne acceptée n'est pas une ligne juste : `crontab` regarde la forme des champs, pas la commande (`*/5 * * * * dtae >> /tmp/heure` est accepté sur les deux architectures [testé]) ; il faut relire les champs et tester la commande soi-même. Ne promettre ni message précis ni ligne à quatre champs acceptée. |
| crontab de qui ? | `crontab -u bob -` installe pour `bob` ; `crontab -l` (root) → « no crontab for root » [testé B61] | La crontab de root, celle d'un utilisateur et `/etc/crontab` (qui a un champ **utilisateur** en plus, [testé B62]) sont trois endroits différents. |
| `*/10` | man : « Steps are also permitted after an asterisk, so if you want to say "every two hours", just use "*/2" » [man crontab(5)] | Aligné sur l'horloge, pas sur le démarrage (2.1). |
| `@reboot` | man : « startup, as far as @reboot is concerned, is the time when the cron(8) daemon startup » [man crontab(5)] | « At server startup » : `@reboot` est **un** moyen ; il dépend de cron, pas du démarrage de la machine. |
| `wall` sans terminal | `echo "message de test" \| wall` → exit 0, rien d'affiché ; `who` vide [testé B70] | `wall` écrit sur les terminaux **ouverts** ; sans session, personne ne reçoit rien. En soutenance, il faut une session ouverte pour voir le message [déduit]. |
| `last` sur Debian 13 | `last` → « Cannot open database (/var/log/wtmp.db) » au banc ; notes de version : « The util-linux package no longer provides the last or lastb commands » (remplacé par `wtmpdb`) [testé B70 ; notes trixie §5.1.9] | Les tutoriels écrits pour Debian 11-12 utilisent `last` ou `/var/log/wtmp` ; sur Debian 13, ce n'est plus la même chose. `who -b` marche au banc (« system boot Nov 7 09:35 ») [testé B70]. |
| Outils absents | `mpstat`, `ifconfig`, `netstat`, `aptitude` : absents d'une Debian minimale (banc) [testé B00, B93] | Un script qui compte sur eux affiche des erreurs (« No errors should be displayed »). |
| La signature change | `sha1sum` d'un fichier `disque` puis après ajout d'un octet : deux empreintes différentes (`da5a37ab…` → `6f3f2bb6…`) ; `touch` seul ne change pas l'empreinte [testé B83] | Démarrer la VM modifie le `.vdi` (journaux, horloge…) [déduit] : la signature ne correspond plus. D'où « duplicate the virtual machine disk file » [sujet]. |
| Hostname | Au banc, `hostname essai42` → « you must be root to change the host name » (uid 0 mais sans `CAP_SYS_ADMIN`) ; `hostnamectl` → « System has not been booted with systemd » [testé B81] | Sur la VM, `hostname` seul ne survit pas au redémarrage ; `/etc/hostname` et `/etc/hosts` [déduit ; man hostname(1), hostnamectl(1)]. La fiche **redémarre** pour le vérifier. |
| LVM au banc | `pvs`/`lvs` → « /dev/mapper/control: open failed: Operation not permitted » ; `lsblk` montre `vda` et des `nbd*` de la VM Docker [testé B80] | Rien à expérimenter au banc : tout LVM se fait sur la VM. |
| AppArmor au banc | `aa-status` → « apparmor not present. », exit 1 [testé B82] | Idem : `aa-status` est une commande du sujet, à lancer sur la VM. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet Born2beroot v5.2 | PDF de l'intra (fourni par l'auteur) ; copies identiques en 1.1 | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copies wormav 2023-03-15 et Chahalor 2025-02) | <https://github.com/wormav/42_eval/tree/main/Cursus/Born2beroot>, <https://github.com/Chahalor/40-to-home/blob/main/rank-1/Born2BeRoot/Born2BeRoot-Evaluation-Sheet.md> | Ce que le correcteur fait faire : utilisateur, groupe `evaluating`, hostname, 8080, cron à la minute | Seules copies publiques ; antérieures à la v5.x. |
| R3 | Debian « trixie » Release Information | <https://www.debian.org/releases/trixie/> | Version stable actuelle | Fonde « latest stable » = 13. |
| R4 | Notes de version trixie, « Issues to be aware of » | <https://www.debian.org/releases/trixie/release-notes/issues.en.html> | `/tmp` en tmpfs (§5.1.6), `last` remplacé par `wtmpdb` (§5.1.9), DSA retiré d'OpenSSH (§5.1.8) | Ce qui a changé depuis les tutoriels Debian 11-12. |
| R5 | Debian Administrator's Handbook | <https://www.debian.org/doc/manuals/debian-handbook/> | Installation, partitionnement et LVM, APT, utilisateurs, PAM, services | Manuel officiel, libre, sans rapport avec 42. |
| R6 | FAQ Debian, outils de paquets ; wiki Aptitude ; `apt(8)`, `aptitude(8)` | <https://www.debian.org/doc/manuals/debian-faq/pkgtools.en.html>, <https://wiki.debian.org/Aptitude>, <https://manpages.debian.org/trixie/apt/apt.8.en.html>, <https://manpages.debian.org/trixie/aptitude/aptitude.8.en.html> | apt vs aptitude, sources primaires | Question explicite du sujet et de la fiche. |
| R7 | Wiki Debian LVM ; `lvm(8)`, `lvs(8)`, `lsblk(8)` | <https://wiki.debian.org/LVM>, <https://manpages.debian.org/trixie/lvm2/lvm.8.en.html>, <https://manpages.debian.org/trixie/lvm2/lvs.8.en.html>, <https://manpages.debian.org/trixie/util-linux/lsblk.8.en.html> | PV, VG, LV ; lire `lsblk` | « how LVM works and why it's beneficial » (fiche). |
| R8 | `cryptsetup(8)` ; FAQ cryptsetup | <https://manpages.debian.org/trixie/cryptsetup-bin/cryptsetup.8.en.html>, <https://gitlab.com/cryptsetup/cryptsetup/-/wikis/FrequentlyAskedQuestions> | LUKS, phrase de passe, `sda5_crypt` | Comprendre la couche `crypt` de `lsblk`. |
| R9 | Wiki Debian AppArmor ; `apparmor(7)`, `aa-status(8)` | <https://wiki.debian.org/AppArmor/HowToUse>, <https://manpages.debian.org/trixie/apparmor/aa-status.8.en.html> | Profils, modes enforce/complain | Question explicite du sujet. |
| R10 | Rocky Linux documentation | <https://docs.rockylinux.org/> | SELinux, DNF, firewalld côté Rocky | Pour comparer (README, fiche « basic differences »), pas pour faire. |
| R11 | `useradd(8)`, `usermod(8)`, `groupadd(8)` | <https://manpages.debian.org/trixie/passwd/useradd.8.en.html>, <https://manpages.debian.org/trixie/passwd/usermod.8.en.html>, <https://manpages.debian.org/trixie/passwd/groupadd.8.en.html> | `-aG`, `-G`, `-m` | Soutenance : nouvel utilisateur, groupe `evaluating`. |
| R12 | `login.defs(5)`, `chage(1)` | <https://manpages.debian.org/trixie/login.defs/login.defs.5.en.html>, <https://manpages.debian.org/trixie/passwd/chage.1.en.html> | `PASS_MAX_DAYS`… valent pour les comptes **créés ensuite** ; `chage` pour les autres | Le piège principal de la politique. |
| R13 | `pwquality.conf(5)`, `pam_pwquality(8)`, `pwscore(1)` | <https://manpages.debian.org/trixie/libpwquality-common/pwquality.conf.5.en.html>, <https://manpages.debian.org/trixie/libpam-pwquality/pam_pwquality.8.en.html>, <https://manpages.debian.org/trixie/libpwquality-tools/pwscore.1.en.html> | Chaque option, ses défauts, `enforce_for_root`, crédits | Source primaire ; banc conforme [testé]. Attention : la section EXAMPLES de `pam_pwquality(8)` montre des lignes `common-password` complètes avec crédits négatifs : les pages renvoient à OPTIONS, pas à EXAMPLES (comme la section EXAMPLE de `getline(3)` dans la carte gnl). |
| R14 | `sudoers(5)`, `visudo(8)`, `sudoreplay(8)` (Debian) ; manuel sudo.ws | <https://manpages.debian.org/trixie/sudo/sudoers.5.en.html>, <https://manpages.debian.org/trixie/sudo/visudo.8.en.html>, <https://manpages.debian.org/trixie/sudo/sudoreplay.8.en.html>, <https://www.sudo.ws/docs/man/sudoers.man/> | Syntaxe des `Defaults`, `passwd_tries`, `badpass_message`, `requiretty`, `use_pty`, `log_input`, `log_output`, `iolog_dir`, `logfile`, `secure_path` | Toutes les options du sujet y sont, avec leur défaut. |
| R15 | Wiki Debian sudo | <https://wiki.debian.org/sudo> | Groupe `sudo`, `sudoers.d` | Vue d'ensemble courte. |
| R16 | `sshd_config(5)`, `sshd(8)` ; manuel OpenSSH | <https://manpages.debian.org/trixie/openssh-server/sshd_config.5.en.html>, <https://manpages.debian.org/trixie/openssh-server/sshd.8.en.html>, <https://www.openssh.com/manual.html> | `Port`, `PermitRootLogin`, « first obtained value », `-t`, `-T`, `-C` | Source primaire. |
| R17 | `ufw(8)` ; wiki Debian UFW ; Ubuntu community UFW | <https://manpages.debian.org/trixie/ufw/ufw.8.en.html>, <https://wiki.debian.org/Uncomplicated%20Firewall%20%28ufw%29>, <https://help.ubuntu.com/community/UFW> | `allow`, `delete`, `status numbered`, `enable` | Soutenance : 8080 ajouté puis retiré. |
| R18 | `crontab(5)`, `crontab(1)`, `cron(8)` | <https://manpages.debian.org/trixie/cron/crontab.5.en.html>, <https://manpages.debian.org/trixie/cron/cron.8.en.html> | Cinq champs, `*/n`, `@reboot`, `-u`, `-r` | Source primaire. |
| R19 | crontab.guru | <https://crontab.guru/> | Lire une ligne de crontab | Outil, pas tutoriel. |
| R20 | `wall(1)` | <https://manpages.debian.org/trixie/bsdutils/wall.1.en.html> | Écrire sur tous les terminaux | Commande citée par le sujet. |
| R21 | `ss(8)`, `free(1)`, `nproc(1)`, `proc_stat(5)`, `sha1sum(1)` | <https://manpages.debian.org/trixie/iproute2/ss.8.en.html>, <https://manpages.debian.org/trixie/procps/free.1.en.html>, <https://manpages.debian.org/trixie/coreutils/nproc.1.en.html>, <https://manpages.debian.org/trixie/manpages/proc_stat.5.en.html>, <https://manpages.debian.org/trixie/coreutils/sha1sum.1.en.html> | Lire ce que chaque commande mesure | Pour le concept « mesurer », **une commande à la fois**. |
| R22 | `hostnamectl(1)` ; `wtmpdb(8)` | <https://manpages.debian.org/trixie/systemd/hostnamectl.1.en.html>, <https://manpages.debian.org/trixie/wtmpdb/wtmpdb.8.en.html> | Hostname persistant ; `last` sur Debian 13 | Soutenance hostname ; dernier démarrage. |
| R23 | Manuel VirtualBox ; documentation UTM | <https://www.virtualbox.org/manual/>, <https://docs.getutm.app/> | VM, disque `.vdi`/`.qcow2`, snapshots, clone | « The basic functioning of their virtual machine » ; signature. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Tutoriels étudiants complets (gemartin99/Born2beroot-Tutorial, pasqualerossi/Born2BeRoot-Guide, et la plupart des README de dépôts « Born2beroot ») | <https://github.com/gemartin99/Born2beroot-Tutorial>, <https://github.com/pasqualerossi/Born2BeRoot-Guide> | Donnent les lignes exactes de `sudoers`, `pwquality.conf`, `login.defs`, `sshd_config` et un `monitoring.sh` complet : des corrigés. Écrits pour Debian 11-12 (`last`, `/var/log/wtmp`, `netstat`), donc en partie faux sur Debian 13 [déduit, non relus ligne à ligne]. |
| Scripts « b2br tester » | (nombreux) | Contiennent les valeurs attendues. |
| Copie coréenne v5.2 « full » et « guide » (JaybinL33/b2br, `docs/ko/`) | <https://github.com/JaybinL33/b2br> | Traduction et guide non officiels ; le guide est une solution. |
| `Chichu51/born2beRoot`, `memo_born2beroot.pdf` ; `mowardan/Born2beRoot.pdf` | — | Notes personnelles d'étudiants (mowardan : un résumé d'une page). |
| Articles Medium « Born2beroot guide » | — | Mêmes défauts que les tutoriels ; écartés sans être listés. |

---

## 4. Concepts

Découpage en **11 pages**. L'ordre suit l'installation : la machine, le disque, le système de sécurité, puis les comptes, leurs mots de passe, sudo, l'accès à distance, le pare-feu, et enfin ce qui tourne tout seul (cron, `wall`) et ce qu'on mesure. Chaque page répond à au moins un piège de 2.3.

Pour chaque concept : la **matière** (À comprendre), les **expériences** au banc ou sur la VM, et **ce qu'on ne montre pas**. Les expériences marquées [testé] ont tourné dans les conditions des pages ; celles marquées **`verif: null`** se font sur la VM de l'étudiant (le banc ne peut pas : 2.3, encadré du banc). Les sorties qui dépendent de la machine (date, identifiant de conteneur, adresse MAC, nombre de CPU) sont vérifiables **par motif**, jamais par valeur.

Toutes les expériences se font sur une **copie** de la configuration ou dans le banc, avec des valeurs **différentes** du sujet (§5.C). Quand une expérience se fait sur la VM, elle utilise un utilisateur, un groupe, un port **jetables** (`bob`, `jouet42`, 2222, 8443) et dit comment revenir en arrière.

**Atelier interactif** : le type `atelier` n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ».

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de Born2beroot v5.2 | Rendre une signature et un README, pas du code ; ce que la fiche fait faire ; ordre conseillé ; ce que le sujet ne dit pas. |
| 2 | `machine-virtuelle-et-debian` | La machine virtuelle, Debian ou Rocky, apt ou aptitude | VM, hyperviseur, disque `.vdi`/`.qcow2`, signature qui change, snapshots ; « latest stable » ; apt vs aptitude ; pas d'interface graphique. |
| 3 | `partitions-lvm-chiffrement` | Partitions, chiffrement LUKS et LVM | Lire un `lsblk` : partition, `crypt`, PV, VG, LV ; pourquoi LVM ; `/boot` en clair ; `/tmp` en tmpfs sur Debian 13. |
| 4 | `apparmor` | AppArmor (et SELinux) : contrôle d'accès obligatoire | DAC vs MAC, profils, enforce/complain, `aa-status` ; comparaison avec SELinux. |
| 5 | `utilisateurs-groupes-hostname` | Utilisateurs, groupes et hostname | `useradd`, `groupadd`, `usermod -aG` (et le piège sans `-a`), `id`, `getent` ; groupe `sudo` ; hostname persistant. |
| 6 | `politique-mots-de-passe` | Politique de mots de passe : `login.defs`, `chage` et `pam_pwquality` | Expiration (comptes nouveaux vs existants) ; qualité (PAM, crédits, root, `difok`) ; mesurer avec `pwscore`. |
| 7 | `sudo` | sudo et `sudoers` : `Defaults`, `visudo` et journaux | Ce que fait sudo ; syntaxe ; options du sujet et leurs défauts ; deux journaux ; `requiretty` vs `use_pty`. |
| 8 | `ssh` | SSH : le service, le port et root | Client/serveur, clé ou mot de passe, `sshd_config`, « first obtained value », plusieurs `Port`, `PermitRootLogin`, `sshd -T`, `ss`. |
| 9 | `pare-feu-ufw` | Le pare-feu : UFW (et firewalld) | Politique par défaut, règles, tcp et udp, activé au démarrage, ajouter et retirer une règle. |
| 10 | `cron-et-wall` | cron et `wall` : lancer une commande à heure fixe | Cinq champs, `*/n`, `@reboot`, crontabs (root, utilisateur, `/etc/crontab`, `cron.d`), arrêter sans modifier, `wall`. |
| 11 | `mesurer-le-systeme` | Mesurer le système : CPU, mémoire, disque, réseau | Où Linux expose chaque mesure (`/proc`, `/sys`, `free`, `df`, `ss`, `ip`, `who`) ; une commande à la fois ; ce qu'est un « processeur physique » dans une VM. |

Le bonus (partitions, WordPress, service libre) n'a pas de page propre : le partitionnement bonus est dans le concept 3, l'ouverture d'un port supplémentaire dans le concept 9. Une page WordPress (lighttpd, MariaDB, PHP) est une décision à prendre (§5.B.9).

---

### Concept 1 : Vue d'ensemble de Born2beroot v5.2

**À comprendre**
1. On rend **deux fichiers** : `signature.txt` (l'empreinte SHA-1 du disque virtuel) et `README.md` [sujet]. Ce qui est évalué, c'est la **machine** et les **explications** : la fiche s'arrête au premier point « not clearly explained » [fiche].
2. Le sujet impose des **résultats** (port 4242, root interdit en SSH, mot de passe de 10 caractères, 3 essais sudo…), pas des fichiers : à l'étudiant de trouver **où** chaque règle se règle, et de le montrer [sujet ; fiche : « Normally, one or two files would have been modified »].
3. Debian 13 « trixie » est la « latest stable » au moment de la v5.2 [déduit, R3]. Les captures du sujet montrent Debian 10 et Rocky 8.7 : ce sont des illustrations [sujet].
4. Interdits : tout serveur graphique (« X.org, Wayland ») sous peine de 0 [sujet].
5. Ce que fait le correcteur (fiche) : créer un utilisateur et un groupe, l'ajouter à `sudo`, changer le hostname et redémarrer, ajouter puis retirer une règle de pare-feu, se connecter en SSH avec le nouvel utilisateur, faire tourner le script à la minute, puis l'empêcher de démarrer sans le modifier [fiche]. **Il faut savoir faire chacun de ces gestes à la main, devant quelqu'un.**
6. README : justifier le choix de l'OS et comparer Debian/Rocky, AppArmor/SELinux, UFW/firewalld, VirtualBox/UTM [sujet].
7. Signature : elle change dès que la VM redémarre ; il faut dupliquer le disque, ou utiliser un snapshot par soutenance, sans en laisser au début [sujet] (concept 2).

**Man pages** : aucune ; les commandes de vérification du sujet (p. 11).

**Expériences**
1. Lire le sujet, puis faire la liste des règles du chapitre V en trois colonnes : « la règle », « l'outil qui la porte », « la commande qui la vérifie ». Ne remplir la deuxième colonne qu'après avoir lu le concept correspondant. [à faire par l'étudiant]
2. Sur la VM, lancer les quatre commandes du sujet (`head -n 2 /etc/os-release`, `/usr/sbin/aa-status`, `ss -tunlp`, `/usr/sbin/ufw status`) et comparer aux captures. **`verif: null`** (VM). Au banc, `head -n 2 /etc/os-release` → `PRETTY_NAME="Debian GNU/Linux 13 (trixie)"` et `NAME="Debian GNU/Linux"` [testé B01].

**Atelier interactif** : pas utile. Une checklist par bloc de la fiche suffit.

**Quiz**
1. *Que rend-on dans le dépôt Git ?* `signature.txt` et `README.md`. Jamais la VM.
2. *Quelle version de Debian ?* La dernière stable (13 aujourd'hui), pas testing ni unstable.
3. *Peut-on installer un environnement graphique « juste pour l'installation » ?* **Non** : note 0 [sujet].
4. *Le correcteur change le hostname : que fait-il juste après ?* Il **redémarre** et vérifie [fiche].

**Défi modification en soutenance** : « Ajoute un utilisateur `bob`, crée un groupe `jouet42`, mets `bob` dedans sans le retirer de ses autres groupes, puis prouve-le. » (le geste de la fiche, avec d'autres noms).

**Ce qu'on ne montre pas** : la liste « règle → fichier → ligne » remplie.

**Ressources** : R1, R2, R3, R4.

---

### Concept 2 : La machine virtuelle, Debian ou Rocky, apt ou aptitude

**À comprendre**
1. Une **machine virtuelle** est un ordinateur simulé par un logiciel (l'**hyperviseur** : VirtualBox, ou UTM sur Mac à puce Apple) ; elle a son propre disque (un fichier `.vdi` ou `.qcow2` sur l'hôte), sa mémoire, ses CPU virtuels, sa carte réseau [R23 ; déduit]. Le sujet l'impose : « The use of VirtualBox (or UTM if you can't use VirtualBox) is mandatory » [sujet].
2. Intérêts d'une VM (question de la fiche, « The benefits of virtual machines ») : isolation de l'hôte, essais sans risque, retour en arrière (snapshot, copie du disque), plusieurs systèmes sur une machine [déduit ; R23].
3. **La signature** : `sha1sum` lit **tout** le fichier ; un octet change, l'empreinte change [testé B83]. Démarrer la VM écrit sur son disque [déduit] : la signature de `signature.txt` ne correspond plus. Le sujet : « will be altered as soon as you start the virtual machine again » ; d'où la copie du disque [sujet].
4. **Snapshots** : v5.2 : aucun au début de la soutenance ; un snapshot de soutenance est créé puis supprimé [sujet] (tension notée en 1.4).
5. **Debian vs Rocky** (fiche, README) : Debian = communautaire, `.deb`, `apt`, AppArmor par défaut ; Rocky = reconstruction de Red Hat Enterprise Linux, `.rpm`, `dnf`, SELinux [R5, R10 ; déduit]. Le sujet recommande Debian aux débutants [sujet].
6. **apt vs aptitude** : deux interfaces au-dessus de la même base de paquets (dpkg) ; `apt` est l'outil en ligne de commande « pour l'utilisateur », installé par défaut (apt 3.0.4 au banc) ; `aptitude` a une interface texte plein écran et un résolveur de dépendances différent ; il **n'est pas installé** par défaut (`aptitude absent` au banc ; « Candidate: (none) » n'a pas de sens ici, l'image a vidé ses listes de paquets) [testé B93 ; R6 ; « pas installé sur une Debian minimale » à vérifier sur une VM].
7. Pas d'interface graphique : un serveur se gère par la console et SSH ; « minimal set of services » [sujet].

**Man pages** : `apt(8)` (DESCRIPTION), `aptitude(8)` (DESCRIPTION), `sha1sum(1)`.

**Expériences**
1. `printf "disque" > /tmp/d.vdi; sha1sum /tmp/d.vdi; printf "x" >> /tmp/d.vdi; sha1sum /tmp/d.vdi` : deux empreintes différentes. Prédire avant : et avec `touch` seul ? (Même empreinte : `touch` change la date, pas le contenu.) [testé B83]
2. `apt --version` et `command -v aptitude` : apt présent, aptitude absent. [testé B93]
3. Sur l'hôte : copier le `.vdi` (ou cloner la VM), calculer les deux empreintes, démarrer la **copie**, recalculer. **`verif: null`** (hôte).

**Atelier interactif** : « La signature ». Un disque dessiné en blocs ; démarrer la VM colore quelques blocs modifiés et l'empreinte affichée change ; un bouton « dupliquer avant » garde une copie dont l'empreinte reste. À défaut, l'expérience 1.

**Quiz**
1. *Pourquoi la signature change-t-elle après un démarrage ?* Le système écrit sur son disque ; l'empreinte porte sur tout le fichier.
2. *`aptitude` est-il installé sur une Debian minimale ?* **Non**.
3. *Quel système de contrôle d'accès est actif par défaut sur Debian ? Sur Rocky ?* AppArmor ; SELinux.
4. *Un snapshot peut-il exister au début de la soutenance (v5.2) ?* **Non**.

**Défi modification en soutenance** : « Montre-moi comment tu as obtenu ta signature et prouve qu'elle correspond à ta VM. »

**Ce qu'on ne montre pas** : une procédure d'installation pas à pas (choix de l'installateur Debian écran par écran).

**Ressources** : R5, R6, R10, R23, R1 (chapitre VIII).

---

### Concept 3 : Partitions, chiffrement LUKS et LVM

**À comprendre**
1. Lire l'exemple du sujet de bas en haut : un disque `sda` ; des **partitions** (`sda1` pour `/boot`, `sda2` de 1K = partition étendue, `sda5` logique) ; sur `sda5`, une couche **`crypt`** (`sda5_crypt`, LUKS) ; dedans, des **volumes logiques** `lvm` montés sur `/`, `/home`, swap [sujet ; R7, R8].
2. **LVM** : des volumes physiques (PV, ici le volume chiffré) forment un groupe de volumes (VG, `wil-vg` ou `LVMGroup`) découpé en volumes logiques (LV). Intérêt : agrandir, réduire, ajouter un disque sans repartitionner [R7]. C'est la question de la fiche (« how LVM works and why it's beneficial ») [fiche].
3. **Le nom `wil--vg-root`** : device-mapper écrit `VG-LV`, et double un tiret présent **dans** un nom : VG `wil-vg`, LV `root` → `wil--vg-root` ; LV `var-log` → `LVMGroup-var--log` [déduit de l'image ; à vérifier sur une VM avec `lvs`].
4. **Chiffrement** : LUKS demande une phrase de passe au démarrage (« A password will be requested before any connection attempt » dans la fiche) ; `/boot` reste en clair, sinon le noyau ne pourrait pas démarrer pour la demander [R8 ; déduit].
5. « at least 2 encrypted partitions using LVM » : dans l'exemple, le chiffrement est sous LVM ; tous les LV en héritent [sujet ; déduit].
6. Tailles : « arbitrary » dans le sujet ; à choisir et à justifier (le disque, la swap, `/var/log` qui grossit) [sujet].
7. Bonus : `/var`, `/srv`, `/tmp`, `/var/log` séparés [sujet]. Debian 13 met `/tmp` en mémoire (tmpfs) par défaut, sauf partition `/tmp` dans `/etc/fstab` [R4].

**Man pages** : `lsblk(8)` (colonne TYPE), `lvm(8)` (DESCRIPTION), `lvs(8)`, `cryptsetup(8)` (premiers paragraphes).

**Expériences**
1. Sur la VM : `lsblk`, puis comparer à l'image du sujet : quelles lignes sont `part`, `crypt`, `lvm` ? **`verif: null`** (au banc, `lsblk` montre les disques de la VM Docker [testé B80]).
2. Sur la VM : `sudo pvs`, `sudo vgs`, `sudo lvs` : retrouver dans `lvs` les noms de `lsblk`. **`verif: null`** (au banc : « /dev/mapper/control: open failed: Operation not permitted » [testé B80]).
3. Sur la VM : `df -h /` puis `findmnt /tmp` (Debian 13 : tmpfs ou LV ?). **`verif: null`**.

**Atelier interactif** : « Les poupées russes ». Un disque qu'on découpe en partitions, dont une qu'on « chiffre » (cadenas) et qu'on donne à LVM ; on crée des LV, on les monte, et l'arbre `lsblk` se construit en direct ; un bouton « agrandir /home » montre ce que LVM permet et une partition classique non. À défaut, lecture guidée des deux images du sujet.

**Quiz**
1. *Dans l'exemple, quelle couche demande la phrase de passe ?* `sda5_crypt` (LUKS).
2. *Pourquoi `/boot` n'est-il pas chiffré ?* Le chargeur et le noyau doivent être lisibles pour demander la phrase de passe.
3. *Que veut dire `--` dans `LVMGroup-var--log` ?* Un tiret dans le nom du LV (`var-log`), doublé par device-mapper.
4. *Les tailles de l'exemple doivent-elles être reproduites ?* **Non** (« arbitrary disk sizes »).

**Défi modification en soutenance** : « Montre les partitions et explique chaque ligne. » (fiche) ; « Combien d'espace reste libre dans ton VG ? » (`vgs`).

**Ce qu'on ne montre pas** : la suite de choix de l'installateur ni de commandes `pvcreate`/`vgcreate`/`lvcreate` qui reproduit le partitionnement demandé.

**Ressources** : R7, R8, R4, R5.

---

### Concept 4 : AppArmor (et SELinux) : contrôle d'accès obligatoire

**À comprendre**
1. Les droits Unix classiques (propriétaire, groupe, `rwx`) sont **discrétionnaires** (DAC) : le propriétaire décide. AppArmor ajoute un contrôle **obligatoire** (MAC) : un **profil** par programme dit ce qu'il a le droit de lire, écrire, exécuter, même s'il tourne en root [R9 ; man apparmor(7)].
2. Modes d'un profil : **enforce** (refuse et journalise), **complain** (journalise seulement) [man apparmor(7) ; R9].
3. `aa-status` liste le module, les profils chargés et leur mode ; c'est la commande du sujet (« apparmor module is loaded. ») [sujet ; man aa-status(8)].
4. « must be running at startup » : sur Debian, AppArmor est actif par défaut [R9 ; à vérifier sur une VM Debian 13 fraîche].
5. **SELinux** (Rocky) : même idée (MAC), autre modèle : étiquettes (contextes) sur chaque fichier et processus, politique `targeted`, modes `enforcing`/`permissive` (capture `sestatus` du sujet) [sujet ; R10]. AppArmor raisonne par **chemins**, SELinux par **étiquettes** [R9, R10 ; déduit]. C'est une des comparaisons du README [sujet].

**Man pages** : `apparmor(7)` (DESCRIPTION), `aa-status(8)`.

**Expériences**
1. Sur la VM : `sudo aa-status` : combien de profils, combien en enforce ? **`verif: null`** (au banc : « apparmor not present. » [testé B82]).
2. Sur la VM : `ls /etc/apparmor.d/` et ouvrir un profil court (par exemple celui d'un outil installé) ; repérer une règle de chemin. **`verif: null`**. Au banc, `/etc/apparmor.d` existe et contient des profils (`abstractions`, `Xorg`, `brave`…) fournis par le paquet `apparmor` [testé B82].

**Atelier interactif** : « Le videur ». Un programme tente d'ouvrir des fichiers ; à gauche les droits `rwx`, à droite le profil AppArmor ; le verdict dépend des deux ; un interrupteur enforce/complain. À défaut, lecture de `aa-status`.

**Quiz**
1. *Un processus root peut-il être bloqué par AppArmor ?* **Oui** : c'est l'intérêt du MAC.
2. *Quelle commande du sujet vérifie AppArmor ?* `aa-status`.
3. *En mode complain, l'accès interdit est-il bloqué ?* **Non**, seulement journalisé.

**Défi modification en soutenance** : « Montre-moi que AppArmor tourne et dis-moi en une phrase ce que fait un profil. »

**Ce qu'on ne montre pas** : écrire ou modifier un profil (hors sujet).

**Ressources** : R9, R10.

---

### Concept 5 : Utilisateurs, groupes et hostname

**À comprendre**
1. Un utilisateur = une ligne de `/etc/passwd` (nom, uid, gid principal, répertoire, shell) ; son mot de passe chiffré et ses dates sont dans `/etc/shadow` [man ; testé B31 : `bob:x:1000:1001::/home/bob:/bin/bash`].
2. Un groupe = une ligne de `/etc/group` ; un utilisateur a **un** groupe principal et des groupes **secondaires** [R11 ; testé B31].
3. `useradd -m` crée l'utilisateur et son répertoire (`drwx------`) ; `groupadd` crée un groupe ; `usermod -aG groupe user` **ajoute** un groupe secondaire ; **sans `-a`**, `-G` **remplace** la liste [R11 ; testé B31]. `gpasswd -a user groupe` ajoute aussi [testé B31].
4. `id`, `groups`, `getent group` : lire le résultat [testé B31].
5. Le groupe `sudo` existe sur Debian (`sudo:x:27:`) et `/etc/sudoers` donne tout pouvoir à `%sudo` : être dans le groupe suffit [testé B12, B35].
6. Un utilisateur déjà connecté ne voit ses nouveaux groupes qu'à sa prochaine connexion [déduit ; à vérifier sur la VM].
7. **Hostname** : `hostname nom` change le nom **maintenant**, pas au redémarrage ; le nom persistant est dans `/etc/hostname` ; `hostnamectl set-hostname` fait les deux sur un système avec systemd [man hostname(1), hostnamectl(1)]. `/etc/hosts` associe souvent ce nom à `127.0.1.1` sur Debian [à vérifier sur la VM] ; s'il n'est pas mis à jour, sudo peut se plaindre de ne pas résoudre le nom [à vérifier].

**Man pages** : `useradd(8)`, `usermod(8)` (`-a`, `-G`), `groupadd(8)`, `hostnamectl(1)`.

**Expériences**
1. `groupadd jouet42; useradd -m -s /bin/bash bob; usermod -aG jouet42 bob; id bob` → `uid=1000(bob) gid=1001(bob) groups=1001(bob),1000(jouet42)`. [testé B31]
2. Puis `usermod -G sudo bob; id bob` : **prédire** avant. → `groups=1001(bob),27(sudo)` : `jouet42` a disparu. [testé B31]
3. `gpasswd -a bob jouet42; id bob` → les deux groupes. [testé B31]
4. Sur la VM : `hostnamectl set-hostname essai42`, `cat /etc/hostname`, redémarrer, `hostname` ; puis revenir. **`verif: null`** (au banc : « you must be root to change the host name » malgré uid 0, pas de `CAP_SYS_ADMIN` ; `hostnamectl` : pas de systemd [testé B81]).

**Atelier interactif** : « Les badges ». Des utilisateurs et des groupes ; glisser un badge ajoute un groupe ; un interrupteur « avec `-a` / sans `-a` » montre `usermod` qui ajoute ou remplace. À défaut, expériences 1 à 3.

**Quiz**
1. *`usermod -G sudo bob` sur un `bob` qui était dans `jouet42` : que devient `jouet42` ?* Retiré.
2. *Où est stocké le hostname persistant ?* `/etc/hostname`.
3. *Faut-il un fichier `sudoers` à soi pour qu'un membre de `sudo` ait sudo sur Debian ?* **Non** : `%sudo` est déjà dans `/etc/sudoers`.

**Défi modification en soutenance** : « Crée l'utilisateur `bob`, un groupe `jouet42`, mets `bob` dedans, puis donne-lui sudo, sans qu'il perde `jouet42`. » ; « Change le hostname pour `essai42`, redémarre, prouve-le, reviens. »

**Ce qu'on ne montre pas** : la création de l'utilisateur au login de l'étudiant et du groupe `user42` (les noms du sujet).

**Ressources** : R11, R15, R22.

---

### Concept 6 : Politique de mots de passe : `login.defs`, `chage` et `pam_pwquality`

**À comprendre**
1. Deux familles de règles, deux mécanismes :
   - **l'âge** (expiration, délai minimal, avertissement) : stocké **par compte** dans `/etc/shadow` ; `login.defs` fournit les valeurs **pour les comptes créés ensuite** ; `chage` règle un compte existant [R12 ; testé B32] ;
   - **la qualité** (longueur, classes, répétitions, nom de l'utilisateur, différence avec l'ancien) : vérifiée par le module PAM `pam_pwquality` au **moment du changement** de mot de passe, réglée dans `/etc/security/pwquality.conf` ou en arguments dans `/etc/pam.d/common-password` [R13 ; testé B21 : `password requisite pam_pwquality.so retry=3`].
2. **Comptes existants** : changer `PASS_MAX_DAYS` dans `login.defs` ne change **rien** pour `root` ni pour l'utilisateur déjà créé [testé B32]. D'où l'encadré du sujet « change all the passwords » ; mais changer le mot de passe ne règle pas non plus l'âge des comptes existants : `chage -l` le montre [testé B32 ; déduit].
3. Défauts Debian 13 : `PASS_MAX_DAYS 99999`, `PASS_MIN_DAYS 0`, `PASS_WARN_AGE 7` [testé B22] ; `pwquality.conf` entièrement commenté (défauts de la bibliothèque) [testé B20].
4. **Crédits** : avec libpwquality 1.4.5, `dcredit`, `ucredit`, `lcredit`, `ocredit` valent 0 par défaut : `minlen` est une longueur littérale [man ; testé B25]. Positif = un bonus de longueur par caractère de la classe ; **négatif = un minimum** de caractères de la classe [man ; testé B27, B27b].
5. Options utiles (valeurs à choisir par l'étudiant) : `minlen`, `dcredit`/`ucredit`/`lcredit`/`ocredit`, `minclass`, `maxrepeat`, `usercheck` (défaut 1), `difok`, `enforce_for_root`, `retry` [man pwquality.conf(5)].
6. **Root** : sans `enforce_for_root`, root est **prévenu** (« BAD PASSWORD ») mais le changement passe ; avec, il est refusé [testé B28]. Et pour root, les contrôles qui comparent à l'ancien mot de passe (`difok`) ne sont pas faits : « root is not asked for an old password » [man]. C'est le sens de la phrase du sujet sur les 7 caractères [déduit].
7. `pwscore` note un mot de passe avec les règles de `pwquality.conf` ; il ne regarde pas `enforcing` [man pwquality.conf(5)] ni `login.defs` [déduit].

**Man pages** : `pwquality.conf(5)` (toutes les options, défauts, `enforce_for_root`), `pam_pwquality(8)`, `login.defs(5)` (« PASS_MAX_DAYS »), `chage(1)`.

**Expériences** (valeurs volontairement **différentes** du sujet)
1. `for p in abc password "Tr0mbone-Lune" "Tr0mbone-Luuuune" "xkcd-Tr0mbone-alice"; do printf "%s -> " "$p"; echo "$p" | pwscore alice; done` : refusés pour longueur, dictionnaire, nom d'utilisateur ; `Tr0mbone-Luuuune` passe (100). [testé B23]
2. `printf "minlen = 14\nminclass = 3\nmaxrepeat = 2\n" > /etc/security/pwquality.conf` puis les mêmes mots : « shorter than 14 characters », « less than 3 character classes », « more than 2 same characters consecutively » ; `Tr0mbone-Lune-xy` → 48. [testé B24]
3. Crédits : `printf "minlen = 12\ndcredit = 1\nucredit = 1\n" > …` : `qwmzvkplr` (9) refusé, `qwmzvKplr7` (10) accepté (score 11) ; puis `ocredit = -2` : `Tr0mbone-Lune` refusé (« less than 2 non-alphanumeric characters »), `Tr0mbone-Lune!` → 100. [testé B27, B27b]
4. Root : `useradd -m t; echo "t:court" | chpasswd; echo "exit=$?"` → « BAD PASSWORD », `exit=0` . [testé B28] (L'essai avec `enforce_for_root` a été mesuré mais n'est pas montré dans les pages : ruling §5.B.14.)
5. Ancien mot de passe : `difok = 5`, puis `t` change son mot de passe de `Correct-Horse-9` en `Correct-Horse-8x` (passés sur stdin à `runuser -u t -- passwd`) → « The password is too similar to the old one ». [testé B33]
6. Âge : `sed -i "s/^PASS_MAX_DAYS.*/PASS_MAX_DAYS\t45/" /etc/login.defs`, puis `chage -l` d'un compte créé avant (99999) et d'un compte créé après (45). [testé B32]
7. `chage -M 60 -m 1 -W 5 bob; chage -l bob` ; puis `chage -m 4 t` et `t` tente `passwd` → « You must wait longer to change your password. » [testé B32, B34 ; la date d'expiration dépend du jour : vérifier par motif]

**Atelier interactif** : « Le videur de mots de passe ». Des curseurs (`minlen`, crédits, `minclass`, `maxrepeat`, `difok`, `enforce_for_root`) et un champ mot de passe : verdict de pwquality en direct, avec la phrase exacte de la bibliothèque ; un interrupteur « je suis root ». Les curseurs ne proposent **pas** la combinaison du sujet comme préréglage. À défaut, expériences 1 à 5.

**Quiz**
1. *On met `PASS_MAX_DAYS 45` dans `login.defs`. `chage -l root` change-t-il ?* **Non**.
2. *Avec les défauts de libpwquality 1.4.5 et `minlen = 12`, un mot de passe de 11 caractères avec chiffres et majuscules passe-t-il ?* **Non** (crédits à 0).
3. *Que veut dire `ocredit = -2` ?* Au moins 2 caractères « autres ».
4. *Sans `enforce_for_root`, root peut-il poser un mot de passe trop court ?* **Oui**, avec un avertissement.
5. *Pourquoi `difok` ne s'applique-t-il pas quand root change un mot de passe ?* PAM ne demande pas l'ancien à root.

**Défi modification en soutenance** : « Change ta politique pour exiger au moins 2 caractères spéciaux, puis prouve-le avec `pwscore`. » ; « Fais que ton utilisateur doive changer son mot de passe à la prochaine connexion » (`chage -d 0` : « password must be changed » [testé B35]).

**Ce qu'on ne montre pas** : les valeurs du sujet (30, 2, 7, 10, majuscule/minuscule/chiffre, 3, 7) mises en ligne dans `login.defs`, `pwquality.conf` ou `common-password`, ni la liste des comptes à repasser avec `chage`.

**Ressources** : R12, R13.

---

### Concept 7 : sudo et `sudoers` : `Defaults`, `visudo` et journaux

**À comprendre**
1. `sudo` lance une commande avec les droits d'un autre utilisateur (root par défaut) après avoir vérifié **qui** a le droit de faire **quoi**, et demande le mot de passe **de l'utilisateur** (pas celui de root) [R14 ; testé B15].
2. La politique est dans `/etc/sudoers` et `/etc/sudoers.d/*` ; une règle `qui OÙ=(QUI_DEVENIR) QUOI` ; `%sudo ALL=(ALL:ALL) ALL` = tout membre du groupe `sudo` peut tout [testé B12 ; man sudoers(5)].
3. **`Defaults`** règle des options : `Defaults option` (booléen), `Defaults option=valeur`, `Defaults:utilisateur option` (pour un seul utilisateur) [man sudoers(5) « Defaults » ; testé B15b-B18].
4. **`visudo`** édite avec verrou et vérification ; `visudo -c` vérifie tout ; `visudo -c -f fichier` un fichier ; ligne et colonne de l'erreur [man visudo(8) ; testé B10-B12]. Les fichiers de `sudoers.d` : 0440, nom **sans point** [testé B12b].
5. Les options qui correspondent aux phrases du sujet, avec leur **défaut** [man sudoers(5) ; testé B14] :
   - essais : `passwd_tries` (défaut 3) ;
   - message : `badpass_message` (défaut « Sorry, try again. ») ;
   - journal des commandes : `logfile` (défaut : syslog seulement) ;
   - journal des **entrées et sorties** : `log_input`, `log_output`, rangés sous `iolog_dir` (défaut `/var/log/sudo-io`), relus par `sudoreplay` ;
   - terminal : `requiretty` (refuser sans terminal, désactivé par défaut) et `use_pty` (lancer dans un pseudo-terminal, déjà posé par Debian) ;
   - chemins : `secure_path` (déjà posé par Debian, sans `/snap/bin`).
6. « TTY mode » : `requiretty` empêche sudo hors d'une vraie session, donc **aussi depuis cron** [man ; testé B18]. `use_pty` protège le terminal de l'utilisateur contre un programme lancé avec sudo [man]. Lequel est attendu : le sujet ne le dit pas (§5.B.5).
7. `log_input` : « anything sent to the standard input will be consumed » (section « I/O logging pitfalls ») et les entrées peuvent contenir des secrets tapés [man sudoers(5) ; déduit].

**Man pages** : `sudoers(5)` (« SUDOERS OPTIONS », « I/O LOGGING », « Including other files from within sudoers »), `visudo(8)` (`-c`, `-f`), `sudoreplay(8)`.

**Expériences** (valeurs **différentes** du sujet ; un utilisateur jetable `t` dont on connaît le mot de passe)
1. `visudo -c` → `/etc/sudoers: parsed OK`, `/etc/sudoers.d/README: parsed OK` ; puis lire `/etc/sudoers` : `env_reset`, `mail_badpass`, `secure_path`, `use_pty`, `%sudo`. [testé B12]
2. Un fichier jouet avec une erreur à la ligne 3 → `/tmp/jouet:3:16: syntax error` et la ligne soulignée ; une valeur invalide → « value "abc" is invalid for option "timestamp_timeout" » ; une faute de frappe → « unknown defaults entry ». [testé B11, B11b]
3. `sudo -V | grep -iE "tries|incorrect"` (root) : « Number of tries to enter a password: 3 », « Incorrect password message: Sorry, try again. ». [testé B14]
4. `Defaults:t passwd_tries=2` dans `sudoers.d/jouet`, puis trois mauvais mots de passe sur stdin (`runuser -u t -- sudo -S -k true`) → « Sorry, try again. » puis « sudo: 2 incorrect password attempts », exit 1. [testé B15b]
5. `Defaults:t badpass_message="Rate, encore une fois"` → la phrase remplace « Sorry, try again. ». [testé B17]
6. `Defaults:t logfile=/tmp/journal-sudo` → une ligne `t : PWD=/w ; USER=root ; COMMAND=/usr/bin/whoami`. [testé B16]
7. `Defaults:t log_output, iolog_dir=/tmp/io`, `sudo echo bonjour`, puis `find /tmp/io`, `sudoreplay -d /tmp/io -l` (`TSID=000001 ; COMMAND=/usr/bin/echo bonjour`) et `sudoreplay -d /tmp/io 000001` (rejoue « bonjour »). [testé B16b ; voir §5.B.3 sur l'usage de `log_output` dans une page]
8. `Defaults:t requiretty` → « sudo: sorry, you must have a tty to run sudo » (le banc n'a pas de terminal). [testé B18]
9. `env PATH=/tmp/x:/usr/bin sudo -S sh -c 'echo $PATH'` → le `secure_path`. [testé B19]
10. Droits : un fichier `sudoers.d` en 0666 → « bad permissions, should be mode 0440 » et règle ignorée ; nommé `jouet.conf` → ignoré. [testé B12b]
11. Sur la VM : `sudo -l` (ce que j'ai le droit de faire), et vérifier le dossier de journal après une commande. **`verif: null`**.

**Atelier interactif** : « Le contrôleur sudo ». Une ligne de commande `sudo …` jouée par un utilisateur ; des interrupteurs d'options (`passwd_tries`, `requiretty`, `log_output`, `secure_path`) avec des valeurs jouet ; on voit ce que sudo affiche, ce qu'il écrit dans le journal et dans le dossier d'E/S. À défaut, expériences 4 à 9.

**Quiz**
1. *Quel mot de passe sudo demande-t-il ?* Celui de l'utilisateur qui lance sudo.
2. *Combien d'essais sudo donne-t-il par défaut ?* **3**.
3. *`logfile` enregistre-t-il ce que la commande affiche ?* **Non** : une entrée par commande (repliée au-delà de 80 caractères) ; les sorties, c'est `log_output`.
4. *Où sudo range-t-il les journaux d'E/S par défaut ?* `/var/log/sudo-io`.
5. *Avec `requiretty`, une tâche cron peut-elle utiliser sudo ?* **Non**.
6. *Un fichier `/etc/sudoers.d/regles.conf` est-il lu ?* **Non** (point dans le nom).

**Défi modification en soutenance** : « Change le message d'erreur de sudo et montre-le. » ; « Lance une commande avec sudo et montre où elle a été enregistrée, entrées et sorties comprises. » (fiche).

**Ce qu'on ne montre pas** : le bloc `Defaults` complet du sujet, ni `iolog_dir`/`logfile` pointant vers `/var/log/sudo/`, ni `passwd_tries=3` écrit comme réponse, ni le `secure_path` du sujet.

**Ressources** : R14, R15.

---

### Concept 8 : SSH : le service, le port et root

**À comprendre**
1. SSH = un **client** (`ssh`) se connecte à un **serveur** (`sshd`) qui écoute sur un port TCP (22 par défaut) ; la session est chiffrée ; on s'authentifie par mot de passe ou par **clé** (privée chez soi, publique dans `~/.ssh/authorized_keys` sur le serveur) [R16].
2. `sshd` lit `/etc/ssh/sshd_config`, qui commence (Debian 13) par `Include /etc/ssh/sshd_config.d/*.conf` [testé B40].
3. **« the first obtained value will be used »** : pour la plupart des mots-clés, la **première** valeur lue gagne, et les fichiers inclus sont lus **avant** la suite du fichier principal [man sshd_config(5) ; testé B44].
4. **Exception `Port`** : « Multiple options of this type are permitted » : chaque `Port` **ajoute** un port [man ; testé B42].
5. **`PermitRootLogin`** : `yes`, `prohibit-password` (alias `without-password`), `forced-commands-only`, `no` ; **défaut `prohibit-password`** : root peut entrer **avec une clé** [man ; testé B40 : `permitrootlogin without-password`].
6. **Vérifier sans redémarrer** : `sshd -t` (syntaxe), `sshd -T` (configuration effective), `sshd -T -C user=…` (avec les blocs `Match`) [man sshd(8) ; testé B41-B43]. Après une modification, le service doit être **redémarré** pour la prendre en compte [déduit].
7. Qui écoute ? `ss -tlnp` (commande du sujet : `ss -tunlp`) montre l'adresse, le port et le processus [testé B91].
8. Sur la VM, se connecter depuis l'hôte demande une **redirection de port** dans l'hyperviseur (NAT de VirtualBox) [R23 ; à vérifier, dépend de la configuration réseau].

**Man pages** : `sshd_config(5)` (DESCRIPTION, `Port`, `PermitRootLogin`, `Match`), `sshd(8)` (`-t`, `-T`, `-C`), `ss(8)`.

**Expériences** (port **2222**, jamais 4242)
1. `sshd -T | grep -iE "^(port|permitrootlogin|passwordauthentication) "` → `port 22`, `permitrootlogin without-password`, `passwordauthentication yes`. [testé B40]
2. `printf "Port 2222\n" > /etc/ssh/sshd_config.d/a.conf; printf "Port 3333\n" >> /etc/ssh/sshd_config; sshd -T | grep -i "^port "` : **prédire**. → `port 2222` **et** `port 3333`. [testé B42]
3. `printf "X11Forwarding no\n" > /etc/ssh/sshd_config.d/a.conf; sshd -T | grep -i ^x11forwarding` alors que `sshd_config` dit `yes` plus bas → `x11forwarding no`. [testé B44]
4. `PermitRootLogin peutetre` → « unsupported option "peutetre". », exit 255. [testé B42]
5. `sshd -T -C user=bob,host=x,addr=10.0.0.1` avec un bloc `Match User bob` → `passwordauthentication no` pour `bob`, `yes` pour `eve`. [testé B43]
6. `mkdir -p /run/sshd; /usr/sbin/sshd -p 2222 -o PidFile=/tmp/p; ss -tlnp` → `LISTEN … 0.0.0.0:2222` et `[::]:2222`, `users:(("sshd",…))`. [testé B91 ; `sshd` exige un chemin absolu : « sshd requires execution with an absolute path »]
7. Sur la VM : se connecter avec un utilisateur jetable, puis tenter `ssh root@…`. **`verif: null`**.

**Atelier interactif** : « Qui gagne ? ». Plusieurs fichiers (`sshd_config.d/*.conf`, puis `sshd_config`) avec des lignes qu'on peut déplacer ; l'atelier affiche la configuration effective comme `sshd -T`, et souligne le cas `Port` qui s'additionne. À défaut, expériences 2 et 3.

**Quiz**
1. *Par défaut sur Debian 13, root peut-il se connecter en SSH ?* **Oui, avec une clé** (`prohibit-password`).
2. *Deux lignes `Port` différentes : combien de ports écoutés ?* Deux.
3. *Deux lignes `MaxAuthTries` : laquelle compte ?* La première lue.
4. *Quelle commande affiche la configuration effective sans redémarrer ?* `sshd -T`.

**Défi modification en soutenance** : « Fais écouter SSH sur un second port (2222), prouve-le avec `ss`, puis reviens à un seul port. » ; « Interdis la connexion par mot de passe à un seul utilisateur et prouve-le avec `sshd -T -C`. »

**Ce qu'on ne montre pas** : `Port 4242` et la valeur de `PermitRootLogin` attendue écrits comme configuration finale.

**Ressources** : R16, R21 (`ss`).

---

### Concept 9 : Le pare-feu : UFW (et firewalld)

**À comprendre**
1. Un pare-feu filtre les paquets selon des règles ; sous Linux, le filtrage est dans le noyau (netfilter) ; UFW (« Uncomplicated Firewall ») écrit les règles iptables/nftables à votre place [R17 ; testé B52 : `ufw --dry-run` affiche les règles iptables].
2. **Politique par défaut** (`/etc/default/ufw`) : entrant `DROP`, sortant `ACCEPT` [testé B50]. Une fois actif, seul ce qui est autorisé entre.
3. **Installer ≠ activer** : à l'installation `ENABLED=no` (`/etc/ufw/ufw.conf`) [testé B50] ; `ufw enable` active et rend l'activation persistante [R17 ; man ufw(8)]. Le sujet veut un pare-feu actif au démarrage [sujet].
4. `ufw allow PORT` **sans protocole** ouvre tcp **et** udp ; `PORT/tcp` seulement tcp [testé B51].
5. Lister : `ufw status`, `ufw status numbered` ; supprimer : `ufw delete allow PORT` ou `ufw delete NUMÉRO` [man ufw(8) ; testé B51 pour `delete allow`].
6. Ordre des gestes à distance : autoriser le port SSH **avant** `ufw enable`, sinon on coupe sa propre session [déduit ; à vérifier sur la VM].
7. firewalld (Rocky) : zones et services (`firewall-cmd --list-service`, `--list-port`), même rôle [sujet, captures ; R10]. Comparaison demandée dans le README [sujet].

**Man pages** : `ufw(8)` (`enable`, `allow`, `delete`, `status`, « RULE SYNTAX »).

**Expériences** (ports **2222** et **8443**)
1. `ufw status` au banc → « problem running iptables … Permission denied (you must be root) » : le banc n'a pas `CAP_NET_ADMIN`. À dire dans la page. [testé B50]
2. `ufw --dry-run allow 2222/tcp | grep 2222` → `-A ufw-user-input -p tcp --dport 2222 -j ACCEPT` (et la même en IPv6). [testé B52]
3. `ufw allow 2222/tcp; ufw allow 8443; ufw show added` puis `grep -A3 "### tuple" /etc/ufw/user.rules` : **prédire** combien de lignes iptables pour 8443. → deux (tcp et udp). [testé B51]
4. `ufw delete allow 8443; ufw show added` → seule `2222/tcp` reste. [testé B51]
5. `grep -v "^#" /etc/default/ufw`, `grep ENABLED /etc/ufw/ufw.conf` → `DROP`/`ACCEPT`, `ENABLED=no`. [testé B50]
6. Sur la VM : `sudo ufw status numbered`, ajouter 8443, lister, supprimer par numéro. **`verif: null`**.

**Atelier interactif** : « La porte ». Des paquets arrivent (tcp 22, tcp 2222, udp 2222, tcp 8443…) ; l'étudiant ajoute ou retire des règles et bascule « actif / inactif » ; chaque paquet passe ou rebondit, avec la règle qui a décidé. À défaut, expériences 2 à 4.

**Quiz**
1. *`ufw allow 8443` ouvre-t-il l'UDP ?* **Oui**.
2. *Une règle ajoutée pare-feu inactif filtre-t-elle quelque chose ?* **Non**.
3. *Politique entrante par défaut d'UFW ?* `DROP`.
4. *Comment retirer la règle n° 3 ?* `ufw delete 3`.

**Défi modification en soutenance** : « Ouvre le port 8443 en tcp seulement, montre-le, puis supprime-le. » (le geste 8080 de la fiche, autre port).

**Ce qu'on ne montre pas** : la règle 4242 et la suite exacte de commandes qui produit l'état attendu.

**Ressources** : R17, R10.

---

### Concept 10 : cron et `wall` : lancer une commande à heure fixe

**À comprendre**
1. `cron` est un démon qui, chaque minute, lit les crontabs et lance ce qui correspond à l'heure [man cron(8)].
2. Une ligne : **cinq champs de date** (minute, heure, jour du mois, mois, jour de semaine) puis la commande ; `*` = tout ; `a-b` intervalle ; `a,b` liste ; `*/n` = un pas [man crontab(5)].
3. **`*/10` est aligné sur l'horloge** (minutes 0, 10, 20…), pas « 10 minutes après le démarrage » [man crontab(5) ; déduit]. `@reboot` : une fois, au démarrage **de cron** [man].
4. Où sont les tâches : la crontab d'un utilisateur (`crontab -e`, `crontab -u user`), rangée dans `/var/spool/cron/crontabs/` en `-rw------- root crontab` [testé B60] ; `/etc/crontab` et `/etc/cron.d/*`, qui ont un champ **utilisateur** en plus [testé B62 ; man].
5. `crontab -` installe depuis stdin ; refus de certaines lignes invalides (« bad command », selon ce qui suit le champ faux : voir 2.3) ou sans fin de ligne [testé B60] ; `crontab -l` liste, `crontab -r` supprime [testé B61].
6. Environnement de cron : `PATH` réduit (`/etc/crontab` : `PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`) [testé B62] ; pas de terminal (lien avec `requiretty`, concept 7).
7. **Arrêter une tâche sans modifier le script** (fiche) : agir sur la **planification** ou sur le **service**, pas sur le script [fiche ; déduit]. `systemctl disable` agit au prochain démarrage, `stop` maintenant [déduit ; R5].
8. `wall` écrit un message sur tous les terminaux ouverts ; sans session ouverte, rien ne s'affiche [man wall(1) ; testé B70]. `wall -n` supprime la bannière (« Suppress the banner. ») [man wall(1)] ; lancé par un utilisateur ordinaire : « wall: --nobanner is available only for root », exit 0 [testé tâche 11, util-linux 2.41].

**Man pages** : `crontab(5)` (champs, « Step values », `@reboot`), `crontab(1)` (`-l`, `-r`, `-u`), `cron(8)`, `wall(1)`.

**Expériences** (pas de 5 minutes, jamais 10 ; jamais `monitoring.sh`)
1. `echo "*/5 * * * * date >> /tmp/heure" | crontab -; crontab -l; ls -l /var/spool/cron/crontabs/` → la ligne, puis `-rw------- 1 root crontab … root`. [testé B60]
2. `echo "61 * * * * date" | crontab -` ; `echo "*/5 * * * date" | crontab -` ; `printf "* * * * * echo x" | crontab -` : **prédire** le message. → « bad command » (deux fois), puis « missing newline before EOF ». [testé B60, B60b]
3. `echo "@reboot echo coucou" | crontab -u bob -; crontab -u bob -l; crontab -l` → la ligne de `bob`, puis « no crontab for root ». [testé B61]
4. `grep -v "^#" /etc/crontab` : les lignes ont un champ `root` entre la date et la commande. [testé B62]
5. Sur la VM : une tâche jetable `* * * * * date >> /tmp/minute`, attendre deux minutes, `cat /tmp/minute`, puis la retirer. **`verif: null`** (au banc, rien n'a tourné en 72 s, 5.A.7).
6. Sur la VM, deux terminaux ouverts : `echo bonjour | wall` dans l'un, le message apparaît dans l'autre. **`verif: null`** (au banc : exit 0, rien d'affiché [testé B70]).

**Atelier interactif** : « L'horloge cron ». Une horloge qui avance minute par minute et une ligne de crontab éditable ; chaque déclenchement s'allume ; un bouton « démarrage à 14:07 » montre que `*/10` tombe à 14:10, pas à 14:17. À défaut, crontab.guru sur d'autres lignes et l'expérience 2.

**Quiz**
1. *La machine démarre à 14:07. Avec `*/10`, quand a lieu le premier lancement ?* 14:10.
2. *Que veut dire `@reboot` ?* Une fois, au démarrage de cron.
3. *`/etc/crontab` a combien de champs avant la commande ?* Six (cinq de date + l'utilisateur).
4. *`crontab -r` sans `-u` (root) touche-t-il la crontab de `bob` ?* **Non**.
5. *`wall` sans aucune session ouverte : qui voit le message ?* Personne.

**Défi modification en soutenance** : « Fais tourner une tâche jetable toutes les 3 minutes, puis toutes les minutes, puis plus du tout, sans toucher à la commande. » (les gestes de la fiche, sur une autre tâche).

**Ce qu'on ne montre pas** : la ligne de crontab du sujet (`*/10`, chemin du script, `wall`), la combinaison « démarrage + toutes les 10 minutes », et la commande exacte qui désactive le script au démarrage.

**Ressources** : R18, R19, R20.

---

### Concept 11 : Mesurer le système : CPU, mémoire, disque, réseau

Page la plus risquée pour la règle anti-corrigé (§5.C.6) : **une commande par bloc, une mesure par commande**, jamais de pipeline qui calcule un pourcentage du sujet, jamais d'enchaînement, jamais le format `#Clé: valeur`.

**À comprendre**
1. Linux expose l'état du système dans des pseudo-fichiers : `/proc` (processus, CPU, mémoire, temps) et `/sys` (matériel, réseau). Les commandes (`free`, `nproc`, `lscpu`, `uptime`) les lisent et les mettent en forme [man proc(5) ; R21].
2. **Processeurs** : `nproc` et le nombre de `processor` dans `/proc/cpuinfo` comptent les CPU **logiques** (8 au banc) [testé B90]. Un processeur **physique** se compte par socket (`physical id`) : sur une VM, l'hyperviseur décide ce qu'il montre ; au banc arm64, `/proc/cpuinfo` n'a **pas** de champ `physical id` (`grep -c` → 0) et `lscpu` affiche `Socket(s): -` [testé B90, B90b]. Ce que l'étudiant compte et pourquoi : à justifier (§5.A.10).
3. **Mémoire** : `free -m` donne total, utilisée, libre, `buff/cache` et **available** ; « libre » et « disponible » ne sont pas la même chose [man free(1) ; testé B90].
4. **Disque** : `df -h` par système de fichiers ; au banc, `overlay` (Docker) [testé B90]. Sur la VM : plusieurs LV.
5. **CPU utilisé** : `/proc/stat` donne des compteurs cumulés depuis le démarrage (`cpu 23682 0 8976 633172 …`) : un pourcentage « actuel » demande **deux lectures** et une différence [man proc_stat(5) ; testé B90 ; déduit]. `/proc/loadavg` est une **charge moyenne**, pas un pourcentage [man].
6. **Dernier démarrage** : `uptime -s` (`2026-11-07 09:35:40`), `who -b` (« system boot ») [testé B70, B90]. Sur Debian 13, `last` dépend de `wtmpdb` [R4 ; testé B70].
7. **Connexions et utilisateurs** : `ss -ta` (états TCP, dont `ESTAB`), `who` (sessions ouvertes, vide au banc) [testé B70, B90].
8. **Réseau** : `ip -4 addr show`, `hostname -I`, adresse MAC dans `ip link` ou `/sys/class/net/<interface>/address` [testé B90 : `eth0`, `172.17.0.2`, une MAC]. Le nom de l'interface change d'une machine à l'autre (`eth0` au banc, `enp0s3` typique sous VirtualBox [à vérifier]).
9. **Commandes sudo** : sudo journalise chaque commande (syslog/journal, `logfile`, journaux d'E/S) [concept 7] : compter suppose de savoir **où** on a choisi de journaliser [déduit].
10. **LVM actif** : `lsblk` (type `lvm`) ou les commandes LVM [concept 3].
11. « No errors should be displayed » : une commande absente (`mpstat`, `netstat`, `ifconfig`, absents d'une Debian minimale [testé B00]) affiche une erreur [sujet ; déduit].

**Man pages** : `proc_stat(5)` (ligne `cpu`), `free(1)` (« available »), `nproc(1)`, `lscpu(1)`, `ss(8)` (`-t`, `-a`), `ip(8)`, `who(1)` (`-b`), `uname(1)`.

**Expériences** (une commande par bloc ; sorties propres au banc, vérifiées par motif)
1. `uname -m` → `aarch64` au banc (prédire : et sur une VM VirtualBox du cluster ?). [testé B90]
2. `nproc` puis `grep -c ^processor /proc/cpuinfo` → le même nombre. [testé B90]
3. `grep -c "physical id" /proc/cpuinfo` → `0` au banc arm64 ; `lscpu | grep Socket` → `Socket(s): -`. Pourquoi ? (architecture, VM). [testé B90b, B90]
4. `free -m` : repérer `available` et la comparer à `free`. [testé B90]
5. `head -1 /proc/stat; sleep 2; head -1 /proc/stat` : quels nombres ont bougé ? (au banc : `user` 83749 → 83993, `idle` 1179489 → 1180750…) [testé B90b]
6. `uptime -s` ; puis `who -b`. [testé B70, B90]
7. `ss -ta` ; `who`. [testé B70, B90]
8. `ip -4 addr show eth0` ; `cat /sys/class/net/eth0/address`. [testé B90]
9. Sur la VM : les mêmes, et comparer. **`verif: null`**.

**Atelier interactif** : « Les compteurs de /proc/stat ». Deux instantanés de la ligne `cpu` ; l'étudiant clique sur les colonnes `user`, `system`, `idle` et voit les différences, **sans** formule de pourcentage toute faite. Discutable (§5.B.8) ; à défaut, l'expérience 5.

**Quiz**
1. *`nproc` compte-t-il des processeurs physiques ou logiques ?* Logiques.
2. *Dans `free`, quelle colonne dit ce qu'un programme peut encore obtenir ?* `available`.
3. *Les nombres de `/proc/stat` sont-ils un pourcentage ?* **Non** : des compteurs cumulés.
4. *`mpstat` est-il installé sur une Debian minimale ?* **Non**.
5. *`/proc/loadavg` : pourcentage ?* **Non**, charge moyenne.

**Défi modification en soutenance** : la fiche demande d'**expliquer** le script et de le voir tourner « with dynamic values » [fiche]. Défi : « Ajoute à ton script une information de plus (par exemple la quantité de swap utilisée). » (à faire dans **son** script, aucune aide de la page).

**Ce qu'on ne montre pas** : un pipeline qui extrait ou calcule une valeur demandée (pourcentages, comptage de processeurs physiques, comptage des commandes sudo), deux mesures assemblées, une sortie au format du sujet, ni l'ordre des lignes du script.

**Ressources** : R21, R22, R4.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Snapshots** : la v5.2 dit à la fois « use a snapshots for each evaluation » et « Each defense must start without any snapshots » ; la v5.1 les interdisait. Lecture proposée en 1.4. **À confirmer** (l'auteur ou staff).
2. **Debian 12 ou 13 chez l'étudiant** : une VM installée avant le 2025-08-09 est en Debian 12 (sudo 1.9.13, OpenSSH 9.2, `last` présent ; versions de mémoire, à vérifier sur packages.debian.org) ; le banc est en 13.7. Les pages doivent dire que le comportement décrit est celui de Debian 13 et renvoyer à `cat /etc/debian_version`. Est-ce qu'un correcteur refuse une Debian 12 en 2026 ? Le sujet dit « latest stable » [à vérifier].
3. **Feuille de correction** : les deux copies datent de 2023 (texte) ; la fiche v5.2 peut avoir ajouté le README, les snapshots et la modification en soutenance. **À vérifier sur l'intra.**
4. **Architecture** : le banc est construit dans l'architecture de l'hôte (arm64 sur le poste d'auteur) ; une VM VirtualBox du cluster est x86_64. Dépendent de l'architecture : `uname -m`, `lscpu` et `/proc/cpuinfo` (concept 11), vérifiés par motif sur les deux, et le contrôle de `crontab` (concept 10, point 14). Tout le banc born2beroot passe aussi en `--platform linux/amd64` (relecture finale : construction 3 min 09 s, 88/88 après correction de la page cron) [testé].
5. **Recommandations d'apt** : le banc installe sans recommandations ; `cracklib-runtime` a dû être ajouté (sinon « error loading dictionary »). Sur une Debian installée normalement, il vient avec `libpam-pwquality` [à vérifier sur une VM].
6. **utmp / wtmp sur Debian 13** : `who` est vide et `/var/run/utmp` absent au banc (aucune session) ; pourtant `who -b` répond (« system boot ») : le `who` de coreutils 9.7 est lié à libsystemd et ne dépend plus de ce fichier, même si sa man page cite encore `/var/run/utmp` [testé tâches 12 et 13]. `last` via `wtmpdb` ne trouve pas sa base. Sur une VM démarrée, `who` et `last` devraient lister les sessions [à vérifier sur une VM Debian 13].
7. **cron au banc** : `cron` démarre (`pgrep` → `8 cron` [testé B62]), mais aucune tâche n'a tourné en 72 s, ni par `/etc/cron.d` ni par une crontab, même avec `cron -f -L 15` (rien affiché) [testé B63, hors banc]. Hypothèse : session PAM de cron qui échoue sans `CAP_AUDIT_CONTROL` (`pam_loginuid`) [non vérifié]. Aucune page ne dépend de cron qui tourne au banc.
8. **AppArmor actif par défaut sur Debian 13** : AppArmor est activé par défaut depuis Debian 10 (de mémoire ; le wiki R9 n'a pas été relu sur ce point) ; non vérifié sur une VM 13 [à vérifier].
9. **`wall -n`** : la man page dit seulement « Suppress the banner. » ; la restriction à root est **mesurée** : un utilisateur ordinaire reçoit « wall: --nobanner is available only for root », exit 0 [testé tâche 11]. Ce que l'option retire à l'écran reste à voir sur une VM (pas de terminal au banc).
10. **Processeurs physiques sur une VM** : au banc arm64, pas de `physical id` ; sur une VM x86_64 VirtualBox, `/proc/cpuinfo` en a [à vérifier]. Ce que le correcteur attend n'est pas écrit.
11. **Rocky** : aucune expérience ; « latest stable » = Rocky 10 [à vérifier]. Les pages parlent de Rocky seulement pour comparer.
12. **Nommage device-mapper** (`--`) : déduit des images du sujet, non vérifié avec `lvs` (pas de LVM au banc).
13. **`visudo -c` et plusieurs erreurs** : sur un fichier avec une valeur invalide (ligne 2) et une erreur de syntaxe (ligne 3), seule la syntaxe est signalée [testé B11]. L'ordre exact du contrôle (syntaxe d'abord, valeurs ensuite) est déduit.
14. **Message de crontab** : « bad command » pour `61 * * * * date` et pour `*/5 * * * date` (champ manquant) [testé B60] ; mais le refus dépend de ce qui suit le champ faux : `61 * * * * date -u`, `61 * * * * /usr/bin/date`, `*/5 * * * date >> /tmp/heure` et `* * * * 8 date` sont acceptés, `crontab -n` compris [testé tâches 11 et 13]. Le vixie-cron de Debian ne contrôle donc ni les bornes ni le nombre de champs ; il ne dit jamais « bad minute ». Ne promettre aucun refus ; faire compter les champs. **Erratum (relecture finale)** : vrai sur arm64 seulement ; sur le banc amd64, même paquet, « bad minute » et « bad day-of-week », et ces lignes sont refusées [testé sous émulation]. La page cron ne montre plus que des refus et une acceptation communs aux deux (commande mal tapée `dtae`).
15. **Groupes d'une session ouverte** : « nouveau groupe visible à la prochaine connexion » est déduit, non testé (pas de session au banc).
16. **Interfaces réseau** : `eth0` au banc ; nom sur une VM VirtualBox Debian 13 non relevé.
17. **crontab sur une vraie x86_64** : le comportement amd64 du point 14 est mesuré sous émulation (Rosetta, Docker Desktop sur Mac Apple), pas sur une VM x86_64 [à vérifier sur une VM VirtualBox du cluster].

### 5.B Décisions à prendre (proposées à l'auteur)

État au bouclage (tâche 13, 2026-11-07) : chaque point porte la décision appliquée dans les pages, prise par le contrôleur ; l'auteur la relit dans la PR.

1. **Liste des concepts** : 11 pages (§4), sans page bonus. À valider. **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : 11 pages, pas de page bonus.
2. **Valeurs jouet** : proposer de figer pour toutes les pages : utilisateur `bob` (et `t`, `eve`), groupe `jouet42`, ports 2222 (SSH) et 8443 (pare-feu), `minlen = 14`, `maxrepeat = 2`, `minclass = 3`, crédits `dcredit/ucredit = 1` et `ocredit = -2`, `difok = 5`, `chage -M 60 -m 1 -W 5`, `passwd_tries=2`, `badpass_message="Rate, encore une fois"`, `logfile=/tmp/journal-sudo`, `iolog_dir=/tmp/io`, crontab `*/5`. Aucune ne coïncide avec le sujet. Attention avec `*/5` : à quatre champs de date suivis d'une redirection (`*/5 * * * date >> /tmp/heure`), `crontab` accepte la ligne sur arm64 et la refuse sur amd64 (« bad day-of-week ») (2.3, 5.A.14) ; la page cron ne la montre plus, et sa ligne fausse acceptée est `*/5 * * * * dtae >> /tmp/heure` (commande mal tapée). **Validé** (tâches 2 à 12). **Ajouts (relecture finale, M6)** : valeurs jouet déjà dans les pages hors de cette liste, aucune ne coïncide avec le sujet : port `3333` (second port, page `ssh`), utilisateurs `alice` et `anna` (page `politique-mots-de-passe`, `usercheck`), hostnames `essai42` et `essai43` (page `utilisateurs-groupes-hostname`), `/tmp/x` (page `sudo`, voir point 13), commande `dtae` (page `cron-et-wall`).
3. **`log_input` / `log_output` dans une page** : ce sont des drapeaux sans valeur, exactement ceux qu'appelle « inputs and outputs » ; « une valeur différente » n'a pas de sens. Proposition : la page explique le mécanisme et montre **`log_output` seul** avec `iolog_dir=/tmp/io` et `sudoreplay` (expérience 7 du concept 7), et renvoie à la man page pour `log_input` ; elle ne montre jamais les deux ensemble ni `/var/log/sudo/`. Alternative plus stricte : renvoyer seulement à « I/O LOGGING » de `sudoers(5)`, sans expérience. **À trancher.** **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : `log_output` seul, sur `t` (`Defaults:t`), avec `iolog_dir=/tmp/io` et `sudoreplay` ; `log_input` renvoyé à « I/O LOGGING » ; jamais les deux ensemble, jamais `/var/log/sudo/` (page `sudo`).
4. **Dire que certains défauts coïncident avec le sujet** (`passwd_tries` = 3, `PASS_WARN_AGE` = 7, `secure_path` de Debian ≈ exemple du sujet, `use_pty` déjà posé, `usercheck` = 1) : proposition **oui**, car lire un défaut dans la man page est le geste qu'on veut apprendre, et la fiche demande de « démontrer » les règles. La page ne dit pas s'il faut les réécrire explicitement : c'est le choix de l'étudiant, à défendre. **À trancher.** **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : oui, les défauts sont dits comme des lectures (man page, `sudo -V`, `login.defs`), jamais « tu n'as rien à faire ».
5. **« TTY mode »** : `requiretty` ou `use_pty` ? Proposition : présenter les deux mécanismes avec la man page et l'expérience `requiretty` (qui casse sudo sous cron), sans dire lequel le sujet attend ; l'étudiant choisit et justifie. **À trancher.** **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : les deux présentés, sans trancher (page `sudo`, encadré « TTY mode »).
6. **`ufw allow PORT` sans `/tcp`** : l'image du sujet montre une règle sans protocole (donc tcp + udp) alors que SSH n'utilise que tcp. Proposition : montrer le fait (expérience 3 du concept 9), ne pas trancher pour l'étudiant. **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : le fait (tcp et udp) est montré au banc, sans trancher (page `pare-feu-ufw`).
7. **Expériences sur la VM de l'étudiant** (`verif: null`) : environ un tiers des expériences. Proposition : les garder, chacune avec une ressource jetable et un retour en arrière écrit ; le banc couvre la syntaxe et la logique (sudo, PAM, sshd, crontab, useradd).
8. **Atelier `/proc/stat`** (concept 11) : il se rapproche du calcul du pourcentage CPU demandé. Proposition : le retirer, garder l'expérience 5 (« quels nombres ont bougé ? ») sans formule. **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : atelier retiré ; l'expérience reste, sans formule (page `mesurer-le-systeme`).
9. **Page bonus WordPress** (lighttpd, MariaDB, PHP) et service libre : non proposée (configuration de services web, loin du cœur du projet, et forte pente vers le tutoriel-corrigé). À ajouter plus tard si l'auteur le veut.
10. **Arrêter le script au démarrage sans le modifier** (concept 10, point 7) : la page nomme deux pistes (agir sur la planification, ou sur le service avec `systemctl disable`/`stop`), ce qui frôle la réponse au geste de la fiche. Garder les deux pistes nommées, ou seulement « agir ailleurs que sur le script » ? **À trancher.** **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : la page dit seulement « agir ailleurs que sur le script » et rappelle d'où vient son lancement (cron, une crontab) ; elle ne nomme pas les deux pistes comme réponse (page `cron-et-wall`).
11. **Banc dans `verifier-docs.ts`** : il faudra ajouter `born2beroot: { image: 'horizon-docs-verif-born2beroot:13', dockerfile: 'scripts/verifier-docs-born2beroot.Dockerfile' }` (sans `plateforme`, arm64 natif) et une commande de version (`cat /etc/debian_version`) ; hors du périmètre de cette carte (aucun fichier de code modifié). **Fait** (tâche 1). **Relecture finale (I1, M4)** : toujours sans `plateforme` ; l'image est construite dans l'architecture de l'hôte, et chaque `verif` qui dépend de l'architecture est écrite par motif pour passer sur arm64 et x86_64 (`uname -m` : `aarch64` ou `x86_64` ; `head -n 8 /proc/cpuinfo` : `processor : 0` puis sept lignes `champ : valeur` ; `physical id` : des lignes et `code 0`, ou `code 1` ; premier refus de `crontab` : « bad command » ou « bad day-of-week »). Les sorties montrées restent celles du banc arm64, dites comme telles. 88/88 sur arm64 et sur une image `--platform linux/amd64` (construite en 3 min 09 s). Image figée : `FROM debian:13.7`, motif `iptables v1\.8\.\d+`.
12. **Profil AppArmor jouet** (concept 4) : une expérience écrivait un petit profil pour un programme jouet. **Décidé** (relecture de la tâche 5) : retiré ; écrire un profil est hors sujet (« Ce qu'on ne montre pas » du concept 4) et ne marche pas au banc (pas d'AppArmor). La page `apparmor` lit des profils fournis et leur mode, sans en écrire.
13. **`secure_path` jouet hors liste** (concept 7) : la page `sudo` pose `Defaults:t secure_path=/tmp/x:/usr/bin`, valeur absente des valeurs jouet du point 2, pour montrer le piège d'un dossier modifiable par l'utilisateur (le faux `id` tourne en root). Ce n'est pas la valeur du sujet ni une valeur à recopier. **À valider par l'auteur.**
14. **`enforce_for_root`** (concept 6, relecture finale I4) : drapeau sans valeur, global (il ne peut pas viser un utilisateur jouet, contrairement à `Defaults:t`), et c'est l'option que vise « your root password has to comply with this policy » : l'écrire, c'est donner la ligne du sujet. **Décidé** (ruling du contrôleur, à relire par l'auteur dans la PR) : traité comme `log_input` (point 3) ; la page `politique-mots-de-passe` nomme l'option et cite ce qu'elle fait (`pwquality.conf(5)`), renvoie à `pam_pwquality(8)` pour où et comment la poser, et ne l'écrit dans aucun fichier ; l'expérience du banc ne montre plus que le défaut (root averti, `code 0`) ; la phrase qui reliait l'option à la phrase du sujet est retirée. Alternative à trancher par l'auteur : montrer l'expérience complète, comme `log_output`.
15. **Renvois entre pages vers une mesure de `monitoring.sh`** (relecture finale I2 et I3) : un renvoi de « Mesurer le système » vers une autre page, lu avec cette page, désignait quoi compter (le type `lvm` de `lsblk` et son comptage par `sort | uniq -c` dans Partitions ; les lignes du `logfile` de sudo, en plus fausses puisque le journal se replie). **Décidé** (ruling du contrôleur) : Mesurer ne renvoie plus ni à Partitions pour LVM ni à sudo pour le nombre de commandes ; elle dit que le sujet ne définit pas ces mesures. Partitions montre l'exemple par `cat` et fait compter à l'œil ; sudo dit « une entrée par commande, repliée au-delà de 80 caractères (`loglinelen`) », mesuré au banc, sans façon de compter.

### 5.C Règle anti-corrigé (proposition pour un projet de configuration)

Born2beroot n'a pas de code à cacher : la « solution » est une **configuration**, et chaque ligne de configuration est courte. La règle « jamais de solution » des projets C devient :

1. **Expliquer chaque mécanisme, avec des valeurs différentes du sujet.** `sudoers` et ses `Defaults`, `visudo -c`, `pam_pwquality` et `pwquality.conf`, `login.defs` et `chage`, `sshd_config` et `sshd -T`, UFW, crontab : chaque page montre la syntaxe et fait manipuler, avec les valeurs jouet de §5.B.2. L'étudiant apprend la **forme** et la **vérification** ; il choisit lui-même les valeurs du sujet.
2. **Ne jamais écrire la configuration complète demandée**, ni un fichier qui, recopié, satisfait un bloc de la fiche : pas le bloc `Defaults` du sujet, pas les lignes de `pwquality.conf` ou `login.defs` aux valeurs du sujet, pas `Port 4242` + la valeur attendue de `PermitRootLogin`, pas la règle 4242, pas la ligne de crontab.
3. **Une option à la fois.** Une expérience change une option et en mesure l'effet ; jamais deux options du sujet ensemble dans le même fichier jouet [s'applique surtout à sudo et pwquality].
4. **Le nom de l'option peut être donné, la valeur du sujet non.** Une man page donne déjà le nom ; le cacher n'aurait pas de sens et ferait chercher l'étudiant dans un tutoriel-corrigé. Cas limites : les drapeaux sans valeur (`requiretty`, `log_input`, `log_output`, `enforce_for_root`) et `badpass_message` (n'importe quel message est « la » solution) : décisions §5.B.3, §5.B.5 et §5.B.14 (un drapeau global, qui ne peut pas viser un utilisateur jouet, est nommé et décrit, jamais écrit) ; proposition par défaut : montrer le mécanisme sur un utilisateur jouet (`Defaults:t …`), jamais pour `%sudo` ni pour tous.
5. **Montrer les défauts, pas la réponse.** Dire « le défaut de `passwd_tries` est 3 » est une lecture de man page ; dire « tu n'as rien à faire pour les 3 essais » est une réponse : la page dit le premier, jamais le second (§5.B.4).
6. **`monitoring.sh` n'est jamais écrit**, même partiellement : pas de script, pas de squelette, pas de liste ordonnée de commandes, pas de format de sortie. Au plus, **une commande isolée qui mesure une chose** (`nproc`, `free -m`, `uptime -s`…), dans un bloc à elle, sans pipeline qui calcule une valeur demandée (pourcentage, nombre de processeurs physiques, nombre de commandes sudo, nombre de connexions). Les pages ne reproduisent pas l'exemple de sortie du sujet. Pas non plus de **renvoi entre pages** qui, lu avec « Mesurer le système », désigne quoi compter ou avec quel pipeline (§5.B.15) : chaque page se relit aussi avec les autres.
7. **Les gestes de soutenance sont des défis, sans réponse** : créer un utilisateur et un groupe, changer le hostname, ajouter et retirer une règle, changer la fréquence de cron, empêcher le démarrage du script. Les pages donnent les outils (concepts 5, 9, 10), jamais la séquence exacte sur les noms du sujet ou de la fiche (`evaluating`, 8080).
8. **Lien avec « verif »** : tout ce qui est montré au banc est forcément un fichier jouet dans un conteneur jetable ; ce qui touche la VM est `verif: null`, avec une ressource jetable et un retour en arrière.

---

## Annexe A : programmes du banc

Toutes les vérifications passent par `r.sh` : `docker run --rm IMAGE bash --posix -c '<commande>'`, sans `--privileged`, sans `--cap-add`, avec une alarme de 20 s (macOS n'a pas `timeout` : `perl -e 'alarm 20; exec @ARGV'`). Chaque conteneur part d'une image neuve : une commande crée ce dont elle a besoin (utilisateur `t` ou `bob`, fichier jouet) et tout disparaît à la fin. Sorties brutes : un fichier par numéro (`banc/B…`), gardées hors dépôt (scratchpad de la session du 2026-11-07).

Mot de passe jouet des utilisateurs de test : `Correct-Horse-9` (passe la politique par défaut de Debian ; sans rapport avec le sujet).

### `scripts/verifier-docs-born2beroot.Dockerfile`

```dockerfile
FROM debian:13.7
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      sudo libpam-pwquality libpwquality-tools openssh-server ufw cron lvm2 \
      cracklib-runtime procps iproute2 passwd login util-linux apparmor-utils bsdextrautils wtmpdb \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /w
```

Construction : `docker build -t horizon-docs-verif-born2beroot:13 -f scripts/verifier-docs-born2beroot.Dockerfile scripts` (arm64 natif). Les clés d'hôte SSH sont générées par l'installation d'`openssh-server` (présentes : `ssh_host_ecdsa_key`, `ssh_host_ed25519_key`, `ssh_host_rsa_key` [testé B00b]).

### `r.sh`

```sh
#!/bin/bash
# usage: ./r.sh nom 'commande'  -> banc/nom.txt ; docker run --rm sans privilege, bash --posix, alarme 20 s
I=horizon-docs-verif-born2beroot:13
n=$1; shift
{ echo "\$ $*"; perl -e 'alarm 20; exec @ARGV' docker run --rm $I bash --posix -c "$*"; echo "[exit $?]"; } > banc/$n.txt 2>&1
cat banc/$n.txt; echo
```

### Liste des vérifications

| N° | Commande (résumé) | Résultat clé |
|---|---|---|
| B01 | `head -n 2 /etc/os-release` ; `cat /etc/debian_version` ; versions | `Debian GNU/Linux 13 (trixie)`, `13.7`, versions de l'en-tête |
| B00b | `ls /etc/ssh/ssh_host_*key; ls /run/systemd` | trois clés d'hôte ; `/run/systemd` existe (sans systemd en PID 1) |
| B00 | `id; grep CapEff /proc/self/status; tty; ps -p 1 -o comm=; command -v …` ; versions `dpkg-query`, `sudo -V`, `sshd -V`, `ufw version` | uid 0, `CapEff 00000000a80425fb`, `not a tty`, PID 1 `bash` ; `aptitude`, `mpstat`, `ifconfig`, `netstat` absents ; versions de l'en-tête |
| B10 | `visudo -c -f` sur `Defaults passwd_tries=5` + `Defaults insults` | `parsed OK`, exit 0 |
| B11 | `visudo -c -f` sur un fichier avec erreur ligne 3 | `/tmp/jouet:3:16: syntax error` |
| B11b | valeur invalide ; faute de frappe | « value "abc" is invalid… » ; « unknown defaults entry… » ; exit 1 |
| B12 | `visudo -c` ; `ls -l /etc/sudoers*` ; contenu de `/etc/sudoers` | 0440 ; `env_reset`, `mail_badpass`, `secure_path`, `use_pty`, `%sudo`, `@includedir` |
| B12b | `sudoers.d/jouet` en 0666, puis `jouet.conf` en 0440 | « bad permissions, should be mode 0440 » ; « is world writable » ; « t is not in the sudoers file. » (deux fois) |
| B13, B14 | `sudo -V` (root) filtré | « Number of tries to enter a password: 3 », « Incorrect password message: Sorry, try again. », `iolog_dir` `/var/log/sudo-io` |
| B15, B15b | `useradd t` ; `Defaults:t passwd_tries=2` ; trois faux mots de passe via `runuser -u t -- sudo -S -k true` | « sudo: 2 incorrect password attempts », exit 1 ; sans `cracklib-runtime` (B15) : « error loading dictionary » |
| B16 | `Defaults:t logfile=/tmp/journal-sudo` ; `sudo whoami` | `t : PWD=/w ; USER=root ; COMMAND=/usr/bin/whoami` |
| B16b | `Defaults:t log_output, iolog_dir=/tmp/io` ; `sudo echo bonjour` ; `sudoreplay` | arborescence `00/00/01/{log,log.json,stdout,stderr,ttyout…}` ; `TSID=000001` ; rejoue « bonjour » |
| B17 | `badpass_message="Rate, encore une fois"` | le message remplace « Sorry, try again. » |
| B18 | `Defaults:t requiretty` | « sudo: sorry, you must have a tty to run sudo », exit 1 |
| B19 | `env PATH=/tmp/x:/usr/bin sudo -S sh -c 'echo $PATH'` | `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin` |
| B20 | `pwquality.conf` | tout commenté ; défauts listés |
| B21 | `/etc/pam.d/common-password` | `pam_pwquality.so retry=3` puis `pam_unix.so obscure use_authtok try_first_pass yescrypt` |
| B22 | `login.defs` | `PASS_MAX_DAYS 99999`, `PASS_MIN_DAYS 0`, `PASS_WARN_AGE 7`, `ENCRYPT_METHOD YESCRYPT` |
| B23 | `pwscore alice` sur six mots, défauts | longueur, dictionnaire, nom ; `Tr0mbone-Luuuune` → 100 |
| B24 | `minlen = 14`, `minclass = 3`, `maxrepeat = 2` | trois refus ; `Tr0mbone-Lune-xy` → 48 |
| B25 | `minlen = 12` seul, puis crédits à 0 | tout mot de moins de 12 refusé |
| B26 | `pwmake 56` | un mot de passe aléatoire (`wug%3jipovaw`) |
| B27, B27b | `dcredit = 1`, `ucredit = 1` ; `ocredit = -2` | `qwmzvKplr7` (10) → 11 ; « less than 2 non-alphanumeric characters » ; `Tr0mbone-Lune!` → 100 |
| B28 | `chpasswd` root, sans puis avec `enforce_for_root` | exit 0 avec « BAD PASSWORD » ; puis exit 1 |
| B31 | `groupadd`, `useradd`, `usermod -aG`, `usermod -G`, `gpasswd -a`, `id` | le groupe disparaît sans `-a` |
| B32 | `chage -l` ; `PASS_MAX_DAYS 45` ; nouvel utilisateur ; `chage -M 60 -m 1 -W 5` | 99999 inchangé pour l'ancien, 45 pour le nouveau ; `20764:1:60:5` dans `shadow` |
| B33 | `difok = 5` ; `runuser -u t -- passwd` (stdin) | « The password is too similar to the old one » |
| B34 | `chage -m 4 t` ; `passwd` | « You must wait longer to change your password. » |
| B35 | `passwd -S` ; `chage -d 0` ; `getent group sudo` | `bob P 2026-11-07 0 99999 7 -1` ; « password must be changed » ; `sudo:x:27:` |
| B40 | `sshd_config` sans commentaires ; `sshd -T` filtré | `Include …`, `port 22`, `permitrootlogin without-password` |
| B41 | `sshd -t -f` / `-T -f` sur un fichier jouet `Port 2222` | `port 2222` |
| B42 | `Port 2222` (inclus) + `Port 3333` (principal) ; `PermitRootLogin peutetre` | deux ports ; « unsupported option », exit 255 |
| B43 | `sshd -T -C user=…` avec `Match User bob` | `no` pour bob, `yes` pour eve |
| B44 | `X11Forwarding no` (inclus) contre `yes` (ligne 92) ; deux `MaxAuthTries` | `no` ; `2` |
| B50 | `ufw status`, `--dry-run`, `allow`, `enable` ; `/etc/default/ufw` ; `ufw.conf` | `status`/`enable` refusés (iptables) ; `DROP`/`ACCEPT` ; `ENABLED=no` |
| B51 | `ufw allow 2222/tcp`, `ufw allow 8443`, `show added`, `user.rules`, `delete` | 8443 → tcp **et** udp ; suppression OK |
| B52 | `ufw --dry-run allow 2222/tcp` | `-A ufw-user-input -p tcp --dport 2222 -j ACCEPT` |
| B60, B60b | `crontab -` valide, `61 …`, quatre champs de date, sans fin de ligne | `-rw------- root crontab` ; « bad command » ; « missing newline before EOF » |
| B61 | `crontab -u bob`, `-l`, `-r` | « no crontab for root », « no crontab for bob » |
| B62 | `cron` ; `/etc/cron.d/jouet` ; `/etc/crontab` | `8 cron` ; champ `root` ; `PATH` de cron |
| B63 | (hors banc, 75 s) cron qui exécute | rien en 72 s (5.A.7) |
| B70 | `wall`, `who`, `who -b`, utmp/wtmp, `last` | `wall` exit 0 sans effet ; `who` vide ; `system boot` ; `last` : base introuvable |
| B80 | `lsblk`, `pvs`, `lvs` | disques de la VM Docker ; device-mapper refusé |
| B81 | `hostname essai42`, `hostnamectl` | « you must be root to change the host name » ; « not been booted with systemd » |
| B82 | `aa-enabled`, `aa-status`, `/etc/apparmor.d` | « No - not available on this system. » ; « apparmor not present. » |
| B83 | `sha1sum` avant / après un octet / après `touch` | `da5a37ab…` → `6f3f2bb6…` → `6f3f2bb6…` |
| B84 | `systemctl status`, `is-enabled` | pas de systemd ; `enabled` ×3 ; liens `multi-user.target.wants` |
| B90b | `grep -c "physical id" /proc/cpuinfo` ; deux lectures de `/proc/stat` à 2 s d'écart | `0` ; compteurs qui avancent |
| B90 | `uname`, `nproc`, `/proc/cpuinfo`, `lscpu`, `free -m`, `df -h`, `/proc/stat`, `/proc/loadavg`, `uptime -s`, `ss -ta`, `ip`, `/sys/class/net/eth0/address`, `hostname -I` | `aarch64`, 8 CPU, pas de `physical id`, `Socket(s): -`, valeurs propres au banc |
| B91 | `/usr/sbin/sshd -p 2222` ; `ss -tlnp` | `LISTEN 0.0.0.0:2222` et `[::]:2222`, `users:(("sshd",…))` |
| B92 | `journalctl _COMM=sudo` ; `ls /var/log` | rien (pas de journald) |
| B93 | `apt --version`, `aptitude`, `apt-cache policy aptitude` | `apt 3.0.4 (arm64)`, aptitude absent |
