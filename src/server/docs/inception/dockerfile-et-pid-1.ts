// Page « Dockerfile et PID 1 » : matiere dans docs/ressources/inception-carte.md, concept 3, pieges 2.3 (forme shell, PID 1 et docker stop, demon, tail -f), 5.A.13-14, 5.B.6.
// Banc (Debian 12.15 arm64, --init, sans demon) : chaque `verif` est rejouee par npm run docs:verifier ; hote (Docker Desktop 4.62.0) : `verif: null`, noms inception-page-.
// Anti-corrige (carte 5.C, ruling 5.B.6) : jouets seulement (sleep, crond, nc, un demon Python qui dort) ; aucune ligne CMD/ENTRYPOINT d'un service du sujet,
// aucune option de premier plan de NGINX, PHP-FPM ou MariaDB, aucune mesure sur ces trois programmes ; `exec` montre sur deux `sh -c` d'une ligne, sans script d'entree.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const HOTE = `Exige un démon Docker, que le banc n'a pas${N}: lancé sur l'hôte (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2, VM linuxkit arm64), commande telle quelle dans bash.`

const EVENTS = `docker events --since $debut --until $(($(date +%s) + 1)) --filter container=$id --format '{{.Action}}{{with index .Actor.Attributes "signal"}} signal={{.}}{{end}}{{with index .Actor.Attributes "exitCode"}} exitCode={{.}}{{end}}' | grep -E '^(kill|die)'`

const FORMES = `printf 'FROM alpine:3.23.8\\nCMD ["sleep", "300"]\\n' | docker build -q -t inception-page-forme:exec - > /dev/null
printf 'FROM alpine:3.23.8\\nCMD sleep 300\\n' | docker build -q -t inception-page-forme:shell - > /dev/null
printf 'FROM alpine:3.23.8\\nCMD sleep 300; echo fin\\n' | docker build -q -t inception-page-forme:deux - > /dev/null
printf 'FROM debian:12.15\\nCMD sleep 300\\n' | docker build -q -t inception-page-forme:debian - > /dev/null
for t in exec shell deux debian; do
\tid=$(docker run -d --name inception-page-forme inception-page-forme:$t)
\tprintf '%-6s %s -> PID 1 = %s\\n' $t "$(docker image inspect -f '{{json .Config.Cmd}}' inception-page-forme:$t)" "$(docker exec $id cat /proc/1/comm)"
\tdocker rm -f $id > /dev/null
done
docker rmi inception-page-forme:exec inception-page-forme:shell inception-page-forme:deux inception-page-forme:debian > /dev/null`

const CODES = `sleep 30 & kill -TERM $!; wait $!; echo "SIGTERM -> code $?"
sleep 30 & kill -KILL $!; wait $!; echo "SIGKILL -> code $?"
kill -l 143 137`

const ARRET = `for mode in '' --init; do
\techo "== \${mode:-sans --init}"
\tid=$(docker run -d $mode --name inception-page-arret alpine:3.23.8 sleep 300)
\techo "PID 1 = $(docker exec $id cat /proc/1/comm)"
\tdebut=$(date +%s)
\tdocker stop -t 10 $id > /dev/null
\t${EVENTS}
\tdocker rm $id > /dev/null
done`

const DETACHE = `cd "$(mktemp -d)"
cat > demon.py <<'FIN'
import os, sys, time
if sys.argv[1:] != ['-f'] and os.fork() > 0:
    sys.exit(0)
time.sleep(30)
FIN
echo '== python3 demon.py'
python3 demon.py
echo "rendu la main, code $?"
ps -o ppid=,args= -C python3
pkill -x python3
for i in $(seq 50); do pgrep -x python3 > /dev/null || break; sleep 0.1; done
echo '== python3 demon.py -f'
python3 demon.py -f & p=$!
for i in $(seq 50); do [ "$(ps -o comm= -p $p)" = python3 ] && break; sleep 0.1; done
echo "le shell a le PID $$"
ps -o ppid=,args= -C python3
kill $p; wait $p; echo "code $?"`

const DEMON = `docker run -d --name inception-page-demon alpine:3.23.8 crond > /dev/null
docker run -d --name inception-page-premier-plan alpine:3.23.8 crond -f > /dev/null
echo "docker wait -> $(docker wait inception-page-demon)"
docker inspect -f '{{.Name}} {{.State.Status}} ExitCode={{.State.ExitCode}}' inception-page-demon inception-page-premier-plan
echo "PID 1 = $(docker exec inception-page-premier-plan cat /proc/1/comm)"
docker rm -f inception-page-demon inception-page-premier-plan > /dev/null`

const EXEC = `for c in 'sleep 30' 'exec sleep 30'; do
\techo "== sh -c '$c'"
\tsh -c "$c" & p=$!
\tfor i in $(seq 50); do ps -o comm= -p $p | grep -q sleep && break; pgrep -x -P $p sleep > /dev/null && break; sleep 0.1; done
\te=$(pgrep -l -P $p | cut -d' ' -f2); [ -n "$e" ] || e=aucun
\techo "le pid $p est $(ps -o comm= -p $p), enfant = $e"
\tkill -TERM $p; wait $p
\techo "SIGTERM au pid $p -> code $?, sleep encore en vie = $(pgrep -c -x sleep)"
\tpkill -x sleep
\tfor i in $(seq 50); do pgrep -x sleep > /dev/null || break; sleep 0.1; done
done`

const INTERDITS = `for c in 'tail -f /dev/null' 'sleep infinity' 'while true; do sleep 1; done'; do
\techo "== sh -c '$c'"
\tid=$(docker run -d --name inception-page-interdit alpine:3.23.8 sh -c "$c")
\techo "PID 1 = $(docker exec $id cat /proc/1/comm)"
\tdebut=$(date +%s)
\tdocker stop -t 3 $id > /dev/null
\t${EVENTS}
\tdocker rm $id > /dev/null
done`

const RUSTINE = `id=$(docker run -d --restart on-failure --name inception-page-rustine alpine:3.23.8 sh -c 'nc -lk -p 8080 -e echo bonjour & tail -f /dev/null')
for i in $(seq 50); do docker exec $id pgrep nc > /dev/null && break; sleep 0.2; done
echo "PID 1 = $(docker exec $id cat /proc/1/comm)"
docker exec $id ps -o ppid,stat,comm | grep -v ' ps$'
docker exec $id sh -c 'nc 127.0.0.1 8080 < /dev/null'
docker exec $id pkill -9 nc
for i in $(seq 50); do docker exec $id ps -o stat | grep -q Z && break; sleep 0.2; done
echo '-- nc tué par SIGKILL'
docker exec $id ps -o ppid,stat,comm | grep -v ' ps$'
docker exec $id sh -c 'nc 127.0.0.1 8080 < /dev/null; echo "exit=$?"'
docker inspect -f 'Status={{.State.Status}} RestartCount={{.RestartCount}}' $id
docker rm -f $id > /dev/null`

const ZOMBIE = `sh -c 'sleep 0 & exec sleep 30' & p=$!
for i in $(seq 50); do ps -o stat= --ppid $p | grep -q Z && break; sleep 0.1; done
ps -o stat,args -p $p --ppid $p
kill $p; wait $p
for i in $(seq 50); do ps -e -o stat= | grep -q Z || break; sleep 0.1; done
echo "zombies une fois le parent mort = $(ps -e -o stat= | grep -c Z)"`

const HADOLINT = `cd "$(mktemp -d)"
for c in 'CMD sleep 300' 'CMD ["sleep", "300"]'; do
\tprintf 'FROM alpine:3.23.8\\n%s\\n' "$c" > Dockerfile
\techo "-- $c"
\thadolint --no-color Dockerfile
\techo "exit=$?"
done`

export const dockerfileEtPid1: DocsPage = {
  projet: 'inception',
  slug: 'dockerfile-et-pid-1',
  titre: 'Dockerfile et PID 1',
  intro: `Après cette page, tu sauras dire qui est PID 1 dans un conteneur et pourquoi c'est lui qui compte, ce que changent la forme exec et la forme shell de \`CMD\`, pourquoi \`docker stop\` attend parfois tout son délai, ce qu'un démon qui se détache fait à un conteneur, ce que fait le builtin \`exec\` du shell, ce qu'est un zombie et ce que \`--init\` y change, et pourquoi \`tail -f\`, \`sleep infinity\` et \`while true\` sont interdits.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'images-et-conteneurs', titre: 'Images et conteneurs' },
  mans: ['man 7 pid_namespaces', 'man 7 signal', 'docker container stop --help', 'help exec'],
  comprendre: [
    { type: 'titre', id: 'processus-principal', texte: 'Un conteneur, un processus principal' },
    {
      type: 'texte',
      texte: `La page précédente l'a montré${N}: un conteneur ne démarre pas de système. Il lance **une** commande, celle de l'image ou celle que tu passes à \`docker run\`, et ce processus a le PID 1 dans le conteneur. Le conteneur vit tant que ce processus vit${N}; quand il se termine, le conteneur s'arrête, et les autres processus avec lui${N}: «${N}If the "init" process of a PID namespace terminates, the kernel terminates all of the processes in the namespace via a SIGKILL signal.${N}» ([pid_namespaces(7)](https://man7.org/linux/man-pages/man7/pid_namespaces.7.html)). Le sujet t'envoie lire là-dessus${N}: «${N}Read about PID 1 and the best practices for writing Dockerfiles.${N}» Deux instructions du Dockerfile fixent cette commande. La [référence Dockerfile](https://docs.docker.com/reference/dockerfile/)${N}: «${N}Both CMD and ENTRYPOINT instructions define what command gets executed when running a container.${N}» \`ENTRYPOINT\` est la commande, \`CMD\` ses arguments par défaut, remplacés par ceux que tu passes à \`docker run\`${N}: «${N}CMD should be used as a way of defining default arguments for an ENTRYPOINT command or for executing an ad-hoc command in a container.${N}» Sans \`ENTRYPOINT\`, \`CMD\` est la commande entière. Chacune s'écrit sous deux formes, et la forme décide de qui sera PID 1.`,
    },

    { type: 'titre', id: 'exec-ou-shell', texte: 'Forme exec, forme shell' },
    {
      type: 'texte',
      texte: `**Forme exec**${N}: un tableau JSON, \`CMD ["sleep", "300"]\`. Docker lance \`sleep\` tel quel. **Forme shell**${N}: une ligne, \`CMD sleep 300\`. Docker la confie à \`/bin/sh -c\`, et c'est le shell qui lance \`sleep\`. Sur l'hôte, quatre images jouets de deux lignes, construites depuis l'entrée standard (\`docker build -\`)${N}: la forme exec, la forme shell avec une commande, puis avec deux, puis la forme shell sur \`debian:12.15\`. Pour chacune, la commande enregistrée dans l'image et le nom du PID 1, lu dans \`/proc/1/comm\`.`,
    },
    {
      type: 'prediction',
      id: 'formes',
      terminal: 'VM',
      commande: FORMES,
      placeholder: 'Pour chaque image, la commande enregistrée et le PID 1',
      sortie: 'exec   ["sleep","300"] -> PID 1 = sleep\nshell  ["/bin/sh","-c","sleep 300"] -> PID 1 = sleep\ndeux   ["/bin/sh","-c","sleep 300; echo fin"] -> PID 1 = sh\ndebian ["/bin/sh","-c","sleep 300"] -> PID 1 = sh',
      surligner: ['["/bin/sh","-c","sleep 300"]', 'PID 1 = sh'],
      explication: `La forme shell est enregistrée derrière \`["/bin/sh","-c",…]\`${N}: c'est cela qui tourne. Ensuite, tout dépend du shell de l'image. Sur Alpine, \`sh\` est celui de BusyBox${N}: avec **une** commande, il se remplace par elle, et \`sleep\` devient PID 1${N}; avec deux, il doit rester pour lancer la seconde, et PID 1 est \`sh\`. Sur Debian, \`/bin/sh\` est \`dash\` (0.5.12 dans Debian 12), qui reste même pour une seule commande${N}; une autre version de \`dash\` peut faire autrement. La même ligne \`CMD sleep 300\` donne donc deux PID 1 différents selon l'image${N}: on ne raisonne pas «${N}en général${N}», on regarde.`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements${N}; les quatre images jouets sont supprimées par la commande elle-même.`,
    },
    {
      type: 'texte',
      texte: `La référence, à propos d'\`ENTRYPOINT\` en forme shell${N}: «${N}It also starts your ENTRYPOINT as a subcommand of /bin/sh -c, which does not pass signals. This means that the executable will not be the container's PID 1, and will not receive Unix signals.${N}» La mesure sur Alpine nuance la deuxième phrase (BusyBox se remplace par une commande seule), pas la première${N}: quand le shell reste, c'est lui qui reçoit les signaux, et il ne les transmet pas. Ce qu'un PID 1 fait d'un signal, c'est la section suivante.`,
    },

    { type: 'titre', id: 'signaux', texte: 'PID 1 et les signaux' },
    {
      type: 'texte',
      texte: `\`docker stop\` ne tue pas d'emblée. Sa page de référence${N}: «${N}The main process inside the container will receive SIGTERM, and after a grace period, SIGKILL.${N}» Et pour le délai${N}: «${N}If no default is configured for the container, the Daemon determines the default, and is 10 seconds for Linux containers, and 30 seconds for Windows containers.${N}» L'option \`-t\` le change. Un processus tué par un signal se reconnaît à son code de sortie. Au banc, deux \`sleep\` ordinaires, l'un tué par SIGTERM, l'autre par SIGKILL${N}:`,
    },
    {
      type: 'prediction',
      id: 'codes',
      terminal: 'bash',
      commande: CODES,
      placeholder: 'Les deux codes de sortie, puis ce que kill -l en dit',
      sortie: 'SIGTERM -> code 143\nSIGKILL -> code 137\nTERM\nKILL',
      surligner: ['143', '137'],
      explication: `Pour un processus tué par le signal \`n\`, le shell rend \`128 + n\`${N}: 143 = 128 + 15 (SIGTERM), 137 = 128 + 9 (SIGKILL), et \`kill -l\` refait la traduction. Docker rapporte les mêmes codes${N}: un conteneur fini en 137 a été tué par SIGKILL. Ici, \`sleep\` n'a pas de gestionnaire de SIGTERM${N}: l'action par défaut le termine. Les gestionnaires et les actions par défaut sont dans [Signals et le terminal](/comprendre/minishell/signals).`,
      verif: { commande: CODES, attendu: '(?<![\\s\\S])SIGTERM -> code 143\\nSIGKILL -> code 137\\nTERM\\nKILL\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `PID 1 fait exception. \`man 7 pid_namespaces\`, sur le processus «${N}init${N}» d'un espace de PID, c'est-à-dire le PID 1 d'un conteneur${N}: «${N}Likewise, a process in an ancestor namespace can—subject to the usual permission checks described in kill(2)—send signals to the "init" process of a child PID namespace only if the "init" process has established a handler for that signal.${N}» Avec une exception${N}: «${N}SIGKILL or SIGSTOP are treated exceptionally: these signals are forcibly delivered when sent from an ancestor PID namespace.${N}» Le démon Docker est dans l'espace parent. Un PID 1 **sans gestionnaire** de SIGTERM ne reçoit donc pas le SIGTERM de \`docker stop\`${N}; seul le SIGKILL passe. Sur l'hôte, \`sleep 300\` en PID 1, puis le même conteneur avec \`--init\`. \`docker events\` liste ce que le démon a fait au conteneur${N}: chaque signal envoyé (\`kill\`) et la fin du processus (\`die\`), avec son code. Le délai est écrit \`-t 10\`, la valeur par défaut documentée.`,
    },
    {
      type: 'prediction',
      id: 'arret',
      terminal: 'VM',
      commande: ARRET,
      placeholder: 'Le PID 1, les signaux envoyés et le code de sortie, sans puis avec --init',
      sortie: '== sans --init\nPID 1 = sleep\nkill signal=15\nkill signal=9\ndie exitCode=137\n== --init\nPID 1 = docker-init\nkill signal=15\ndie exitCode=143',
      surligner: ['kill signal=9', 'die exitCode=137', 'die exitCode=143'],
      explication: `Sans \`--init\`, \`sleep\` est PID 1 et n'a pas de gestionnaire${N}: le SIGTERM ne lui fait rien, le démon attend la fin du délai, puis envoie SIGKILL, et le conteneur finit en 137. La ligne \`kill signal=9\` n'existe que parce que le SIGTERM n'a rien arrêté${N}: c'est elle qui montre l'attente, sans chronomètre. Avec \`--init\`, PID 1 est \`docker-init\`, un init minimal (tini) qui fait suivre les signaux${N}: le SIGTERM arrive à \`sleep\`, qui n'est plus PID 1 et en meurt (143), avant tout SIGKILL. Le README de [tini](https://github.com/krallin/tini) le dit ainsi${N}: «${N}with Tini, SIGTERM properly terminates your process even if you didn't explicitly install a signal handler for it.${N}»`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements. Sur cet hôte, chaque conteneur créé porte \`StopTimeout=1\` (\`docker inspect -f '{{.Config.StopTimeout}}'\`, cause non établie)${N}: un \`docker stop\` sans \`-t\` y attend 1 s, pas 10. D'où \`docker stop -t 10\` dans la commande, suivi de \`docker events\`, qui affiche les signaux envoyés${N}: l'attente se lit sur la ligne \`kill signal=9\`, pas sur une durée. Les 10 secondes par défaut sont citées de la documentation de \`docker container stop\`, pas mesurées. Sur ta VM, \`docker inspect\` te dira ce que ton démon a enregistré.`,
    },

    { type: 'titre', id: 'demons', texte: 'Un démon qui se détache' },
    {
      type: 'texte',
      texte: `Le premier encadré du sujet sur ce point${N}: «${N}A Docker container is not a virtual machine. Thus, it is not recommended to use any hacky patches based on ’tail -f’ and similar methods when trying to run it. Read about how daemons work and whether it’s a good idea to use them or not.${N}» Un **démon** est un programme fait pour tourner en arrière-plan. Beaucoup de serveurs, lancés sans option, **se détachent**${N}: le processus lancé fait un \`fork\`, le parent rend la main, l'enfant continue seul. Orphelin, l'enfant est rattaché au PID 1 (\`man 7 pid_namespaces\`, «${N}Adoption of orphaned children${N}»). Un démon jouet en Python, qui ne sert rien${N}: il dort 30 secondes. Sans option, il se détache${N}; avec \`-f\`, il reste au premier plan. Le banc le lance des deux façons et affiche, pour chaque processus \`python3\`, le PID de son parent.`,
    },
    {
      type: 'prediction',
      id: 'detache',
      terminal: 'bash',
      commande: DETACHE,
      placeholder: 'Le code rendu, puis le parent du démon, dans les deux cas',
      sortie: '== python3 demon.py\nrendu la main, code 0\n    1 python3 demon.py\n== python3 demon.py -f\nle shell a le PID 7\n    7 python3 demon.py -f\ncode 143',
      surligner: ['rendu la main, code 0', '    1 python3 demon.py'],
      explication: `Sans \`-f\`, la commande rend la main avec le code 0 alors que le démon tourne encore${N}: son parent est le PID 1 du banc, \`docker-init\` (le banc est lancé avec \`--init\`, voir la dernière section), parce que le processus qui l'a lancé est déjà fini. Avec \`-f\`, rien ne rend la main${N}: \`python3\` reste l'enfant du shell qui l'a lancé, et c'est ce shell qui l'arrête ici par SIGTERM (143). Le même programme, avec ou sans une option${N}: c'est toute la différence entre «${N}se détacher${N}» et «${N}rester au premier plan${N}».`,
      verif: { commande: DETACHE, attendu: '(?<![\\s\\S])== python3 demon\\.py\\nrendu la main, code 0\\n +1 python3 demon\\.py\\n== python3 demon\\.py -f\\nle shell a le PID (\\d+)\\n +\\1 python3 demon\\.py -f\\ncode 143\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dans un conteneur, la commande principale **est** PID 1. Si elle se détache, le processus principal se termine, et le conteneur avec lui. Sur l'hôte, un autre jouet${N}: \`crond\`, le planificateur de tâches de BusyBox, qui se détache par défaut et reste au premier plan avec \`-f\`. \`docker wait\` attend qu'un conteneur s'arrête et affiche son code.`,
    },
    {
      type: 'prediction',
      id: 'demon',
      terminal: 'VM',
      commande: DEMON,
      placeholder: "L'état des deux conteneurs, et le PID 1 de celui qui tourne",
      sortie: 'docker wait -> 0\n/inception-page-demon exited ExitCode=0\n/inception-page-premier-plan running ExitCode=0\nPID 1 = crond',
      surligner: ['exited ExitCode=0', 'running'],
      explication: `Le premier conteneur s'arrête tout de suite, avec le code 0${N}: rien n'a planté, \`crond\` a fait ce qu'il fait d'habitude, se détacher, et son processus principal a fini. Le démon a démarré, puis il est mort avec le conteneur. Le second tourne toujours, \`crond\` en PID 1. Un service qui «${N}démarre bien${N}» dans un terminal peut donc donner un conteneur arrêté.`,
      verif: null,
      noteVerif: `${HOTE} \`docker wait\` remplace une attente${N}: la sortie ne dépend d'aucune durée. Sortie identique sur deux lancements.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les serveurs du sujet ne sont pas des jouets, et cette page ne dit pas comment chacun se comporte. Pour chacun des tiens, deux questions. Se détache-t-il quand on le lance sans option${N}? Et, s'il se détache, quelle option ou quelle directive de sa configuration le garde au premier plan${N}? La réponse est dans sa documentation${N}; \`docker ps\` après ton \`make\` te dira si tu l'as trouvée.`,
    },

    { type: 'titre', id: 'exec', texte: `exec${N}: le shell laisse sa place` },
    {
      type: 'texte',
      texte: `Le shell a un builtin qui remplace le shell par un programme${N}: \`exec\`, défini par POSIX. \`help exec\`, dans bash${N}: «${N}Replace the shell with the given command.${N}» Pas de \`fork\`${N}: le processus du shell charge le nouveau programme (avec \`execve\`, voir [execve et la recherche dans le PATH](/comprendre/minishell/execve)) et garde son PID. Au banc, deux commandes d'une ligne passées à \`sh -c\` (le \`dash\` de Debian 12, qui ne se remplace pas de lui-même)${N}: \`sleep 30\`, puis \`exec sleep 30\`. Pour chacune${N}: ce qu'est devenu le processus lancé, puis ce que fait un SIGTERM envoyé à ce PID.`,
    },
    {
      type: 'prediction',
      id: 'exec-jouet',
      terminal: 'bash',
      commande: EXEC,
      placeholder: 'Ce que devient le PID lancé, et qui survit au SIGTERM',
      sortie: "== sh -c 'sleep 30'\nle pid 8 est sh, enfant = sleep\nSIGTERM au pid 8 -> code 143, sleep encore en vie = 1\n== sh -c 'exec sleep 30'\nle pid 22 est sleep, enfant = aucun\nSIGTERM au pid 22 -> code 143, sleep encore en vie = 0",
      surligner: ['sleep encore en vie = 1', 'le pid 22 est sleep'],
      explication: `Sans \`exec\`, le PID lancé reste un \`sh\`, et \`sleep\` est son enfant. Le SIGTERM tue le shell (143), mais \`sleep\` ne l'a pas reçu et continue, orphelin. Avec \`exec\`, le même PID **est** devenu \`sleep\`${N}: c'est lui qui reçoit le SIGTERM, et il ne reste aucun enfant oublié. Au banc, aucun des deux n'est PID 1. Un \`sh\` en PID 1 sans gestionnaire, lui, ignorerait le SIGTERM, et \`docker stop\` finirait au SIGKILL${N}: la section suivante le montre pour un \`sh\` qui exécute une boucle.`,
      verif: { commande: EXEC, attendu: '(?<![\\s\\S])== sh -c \'sleep 30\'\\nle pid (\\d+) est sh, enfant = sleep\\nSIGTERM au pid \\1 -> code 143, sleep encore en vie = 1\\n== sh -c \'exec sleep 30\'\\nle pid (\\d+) est sleep, enfant = aucun\\nSIGTERM au pid \\2 -> code 143, sleep encore en vie = 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`exec\` change **qui** reçoit le signal, pas ce qu'il en fait. Un \`sleep\` en PID 1 ignore toujours SIGTERM${N}: l'expérience \`docker stop\` sans \`--init\` l'a montré (137). Un programme ne s'arrête au SIGTERM, en PID 1, que s'il a un gestionnaire pour ce signal. Pour ton service, cela se vérifie avec \`docker stop\` et \`docker events\`${N}: y a-t-il une ligne \`kill signal=9\`${N}?`,
    },

    { type: 'titre', id: 'interdits', texte: 'tail -f, sleep infinity, while true' },
    {
      type: 'texte',
      texte: `L'encadré «${N}Attention${N}» du chapitre V${N}: «${N}Your containers must not be started with a command running an infinite loop. Thus, this also applies to any command used as entrypoint, or used in entrypoint scripts. The following are a few prohibited hacky patches: tail -f, bash, sleep infinity, while true.${N}» La fiche le contrôle en relisant tes fichiers${N}: «${N}Examine the Dockerfiles. If you see 'tail -f' or any command run in background in any of them in the ENTRYPOINT section, the evaluation ends now. Same thing if 'bash' or 'sh' are used but not for running a script (e.g, 'nginx & bash' or 'bash').${N}» Un script d'entrée reste permis, à une condition${N}: «${N}If the entrypoint is a script (e.g., ENTRYPOINT ["sh", "my_entrypoint.sh"], ENTRYPOINT ["bash", "my_entrypoint.sh"]), ensure it runs no program in background (e.g, 'nginx & bash').${N}» Ce que ton script doit faire, c'est à toi de le trouver. Les trois commandes montrées ici, \`tail -f\`, \`sleep infinity\` et \`while true\`, ont le même rôle${N}: ne jamais finir, pour que le conteneur reste en vie quoi que fasse le service. \`bash\`, lui, se termine dès que son entrée standard est fermée${N}; il ne tient le conteneur que si elle reste ouverte. Que valent-elles en PID 1${N}? Sur l'hôte, chacune des trois en commande d'un conteneur, arrêté avec \`docker stop -t 3\`.`,
    },
    {
      type: 'prediction',
      id: 'interdits-pid1',
      terminal: 'VM',
      commande: INTERDITS,
      placeholder: 'Pour chacune, le PID 1 et les signaux envoyés',
      sortie: "== sh -c 'tail -f /dev/null'\nPID 1 = tail\nkill signal=15\nkill signal=9\ndie exitCode=137\n== sh -c 'sleep infinity'\nPID 1 = sleep\nkill signal=15\nkill signal=9\ndie exitCode=137\n== sh -c 'while true; do sleep 1; done'\nPID 1 = sh\nkill signal=15\nkill signal=9\ndie exitCode=137",
      surligner: ['PID 1 = sh', 'kill signal=9'],
      explication: `Trois PID 1 différents (\`tail\`, \`sleep\`, et pour la boucle le shell lui-même, qui ne peut pas se remplacer par une boucle), aucun gestionnaire de SIGTERM, la même fin${N}: SIGTERM ignoré, tout le délai, SIGKILL, 137. Le conteneur ne s'arrête jamais proprement, et toujours lentement.`,
      verif: null,
      noteVerif: `${HOTE} \`docker stop -t 3\` raccourcit l'attente, puis \`docker events\` affiche les signaux${N}; la ligne \`kill signal=9\` dit qu'elle a eu lieu. Sortie identique sur deux lancements.`,
    },
    {
      type: 'texte',
      texte: `Le pire n'est pas l'arrêt. Le contournement typique lance le service en arrière-plan avec \`&\`, puis une de ces commandes pour tenir le conteneur. Sur l'hôte, avec un service jouet (\`nc\`, qui répond \`bonjour\` sur le port 8080 du conteneur) et une politique de redémarrage \`on-failure\`${N}: le service répond, puis il est tué par SIGKILL, comme s'il plantait.`,
    },
    {
      type: 'prediction',
      id: 'rustine',
      terminal: 'VM',
      commande: RUSTINE,
      placeholder: "Les processus avant et après, la réponse du service, l'état du conteneur",
      sortie: 'PID 1 = tail\nPPID  STAT COMMAND\n    0 S    tail\n    1 S    nc\nbonjour\n-- nc tué par SIGKILL\nPPID  STAT COMMAND\n    0 S    tail\n    1 Z    nc\nexit=1\nStatus=running RestartCount=0',
      surligner: ['1 Z    nc', 'exit=1', 'Status=running RestartCount=0'],
      explication: `\`tail\` est PID 1 (PPID 0${N}: son parent est hors du conteneur), \`nc\` est son enfant. Une fois \`nc\` tué, plus rien ne répond (\`exit=1\`), mais le conteneur est \`running\` et \`RestartCount=0\`${N}: Docker surveille PID 1, et PID 1 va bien. La politique de redémarrage ne voit rien. Le \`Z\` dit que \`nc\` est un **zombie**${N}: fini, mais pas récolté, parce que \`tail\` ne fait jamais \`wait\`. Le sujet range ce contournement parmi les «${N}hacky patches${N}» sans dire pourquoi${N}; cette mesure en donne une raison, déduite${N}: un conteneur qui a l'air sain autour d'un service mort.`,
      verif: null,
      noteVerif: `${HOTE} Les deux boucles \`for\` attendent un état (le service lancé, puis le zombie), au plus 10 s chacune. Sortie identique sur deux lancements${N}; les PID ne sont pas affichés, parce que celui de \`nc\` change d'un lancement à l'autre.`,
    },

    { type: 'titre', id: 'zombies', texte: 'Zombies et --init' },
    {
      type: 'texte',
      texte: `Un processus fini reste dans la table des processus, à l'état \`Z\`, jusqu'à ce que son parent lise son code de sortie avec \`wait\` (voir [Processes, fork et wait](/comprendre/minishell/processes)). Un parent qui ne fait jamais \`wait\` garde ses zombies. Au banc, un parent jouet${N}: un \`sh\` qui lance \`sleep 0\` en arrière-plan, puis se remplace par \`sleep 30\`, qui ne fera jamais \`wait\`. Ensuite, le parent est tué.`,
    },
    {
      type: 'prediction',
      id: 'zombie',
      terminal: 'bash',
      commande: ZOMBIE,
      placeholder: "L'état du parent et de l'enfant, puis le nombre de zombies",
      sortie: 'STAT COMMAND\nS    sleep 30\nZ    [sleep] <defunct>\nzombies une fois le parent mort = 0',
      surligner: ['Z    [sleep] <defunct>', '= 0'],
      explication: `\`sleep 0\` a fini tout de suite, mais son parent, devenu \`sleep 30\`, ne le récolte pas${N}: il reste \`<defunct>\`. Quand le parent meurt, le zombie devient orphelin et passe au PID 1 du banc, \`docker-init\`, qui fait \`wait\` sur ce qu'on lui confie${N}: plus aucun zombie. C'est le travail d'un init. La documentation de \`docker run\`, sur \`--init\`${N}: «${N}Specifying an init process ensures the usual responsibilities of an init system, such as reaping zombie processes, are performed inside the created container.${N}» \`docker-init\` est tini.`,
      verif: { commande: ZOMBIE, attendu: '(?<![\\s\\S])STAT COMMAND\\nS +sleep 30\\nZ +\\[sleep\\] <defunct>\\nzombies une fois le parent mort = 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`--init\` ne répare pas un contournement. Il ne récolte que les orphelins qui lui sont rattachés${N}: tant que le parent vit, le zombie reste, comme au banc tant que \`sleep 30\` tournait (le banc a pourtant \`docker-init\` en PID 1). Avec \`tail -f\`, le parent de \`nc\` est \`tail\`, toujours vivant${N}: même zombie, même conteneur \`running\`. Et \`--init\` ne fait que relayer le SIGTERM${N}: le programme, qui n'est plus PID 1, y réagit comme hors d'un conteneur. Le sujet ne parle pas d'init${N}: c'est un outil, pas une exigence.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les expériences de l'hôte se refont sur ta VM. Tout porte le préfixe \`inception-page-\`, et chaque commande supprime ce qu'elle crée${N}; après coup, \`docker ps -a --filter name=inception-page-\` ne doit rien montrer. Avant cela, l'outil de relecture de Dockerfile du banc, [hadolint](https://github.com/hadolint/hadolint), sur deux jouets qui ne diffèrent que par la forme de \`CMD\`.`,
    },
    {
      type: 'prediction',
      id: 'hadolint-forme',
      terminal: 'bash',
      commande: HADOLINT,
      placeholder: 'Ce que dit hadolint pour chaque forme',
      sortie: '-- CMD sleep 300\nDockerfile:2 DL3025 warning: Use arguments JSON notation for CMD and ENTRYPOINT arguments\nexit=1\n-- CMD ["sleep", "300"]\nexit=0',
      surligner: ['DL3025'],
      explication: `DL3025 demande la forme exec («${N}JSON notation${N}»). C'est le conseil d'un outil, pas une règle du sujet${N}: le sujet ne dit rien de la forme de \`CMD\` ni d'\`ENTRYPOINT\`, seulement ce qui ne doit pas tourner. La raison du conseil, tu l'as mesurée${N}: en forme shell, PID 1 peut être le shell.`,
      verif: { commande: HADOLINT, attendu: '(?<![\\s\\S])-- CMD sleep 300\\nDockerfile:2 DL3025 [^\\n]*\\nexit=1\\n-- CMD \\["sleep", "300"\\]\\nexit=0\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Qui est PID 1 chez toi',
          texte: `Pour chacun de tes conteneurs${N}: quel programme lis-tu dans \`/proc/1/comm\`${N}? Le service, un shell, autre chose${N}? Ta ligne \`CMD\` ou \`ENTRYPOINT\` est-elle en forme exec ou en forme shell, et quel est le \`/bin/sh\` de ton image${N}?`,
        },
        {
          titre: 'Ton arrêt',
          texte: `\`docker stop\` puis \`docker events\`, comme plus haut, sur chacun de tes conteneurs${N}: une ligne \`kill signal=9\` apparaît-elle${N}? Si oui, qui ignore le SIGTERM, et pourquoi${N}?`,
        },
        {
          titre: "Ton script d'entrée",
          texte: `Si tu en as un${N}: lance-t-il un programme en arrière-plan${N}? Ton conteneur une fois démarré, quel processus est PID 1${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Une image construite depuis \`debian:12.15\` a pour dernière ligne \`CMD sleep 300\`. Qui est PID 1 dans le conteneur${N}?`,
      options: [
        `\`sleep\`, puisque c'est la seule commande`,
        `\`sh\` (\`dash\`), et \`sleep\` est son enfant`,
        `\`docker-init\`, toujours`,
      ],
      bonne: 1,
      explication: `La forme shell devient \`/bin/sh -c "sleep 300"\`, et le \`dash\` de Debian 12 ne se remplace pas par la commande${N}: PID 1 est \`sh\`. Sur Alpine, BusyBox se serait remplacé par \`sleep\`. \`docker-init\` n'est PID 1 qu'avec \`--init\`.`,
      revoir: 'exec-ou-shell',
    },
    {
      question: `Sans \`--init\`, un conteneur a \`sleep\` en PID 1. Que montre \`docker events\` après \`docker stop\`${N}?`,
      options: [
        `\`kill signal=15\`, puis \`die exitCode=143\``,
        `\`kill signal=9\` tout de suite, puis \`die exitCode=137\``,
        `\`kill signal=15\`, \`kill signal=9\`, puis \`die exitCode=137\``,
      ],
      bonne: 2,
      explication: `Par défaut, \`docker stop\` envoie SIGTERM d'abord. Un PID 1 sans gestionnaire ne le reçoit pas${N}: le démon attend la fin du délai, puis envoie SIGKILL (137 = 128 + 9). Le 143 est le cas avec \`--init\`.`,
      revoir: 'signaux',
    },
    {
      question: `La commande principale d'un conteneur est un serveur qui se détache. Dans quel état est le conteneur, une fois \`docker run -d\` revenu${N}?`,
      options: [
        `\`exited\`, code 0${N}: le processus principal a rendu la main`,
        `\`running\`${N}: le serveur tourne en arrière-plan`,
        `\`exited\`, code 137${N}: Docker a tué le serveur`,
      ],
      bonne: 0,
      explication: `Le processus lancé fait un \`fork\` et rend la main avec le code 0${N}; c'était PID 1, donc le conteneur s'arrête, et le démon avec lui. C'est \`crond\` contre \`crond -f\`.`,
      revoir: 'demons',
    },
    {
      question: `Un conteneur lancé avec \`--restart on-failure\` exécute \`sh -c 'service & tail -f /dev/null'\`. Le service plante. Que fait Docker${N}?`,
      options: [
        `Il redémarre le conteneur, puisqu'il y a eu une erreur`,
        `Il arrête le conteneur avec le code du service`,
        `Rien${N}: PID 1 est \`tail\`, qui va bien${N}; le conteneur reste \`running\``,
      ],
      bonne: 2,
      explication: `Docker ne regarde que PID 1. Le service mort reste un zombie de \`tail\`, et \`RestartCount\` reste à 0. Le sujet interdit ces «${N}hacky patches${N}» sans donner de raison${N}; celle-ci en est une, déduite de la mesure.`,
      revoir: 'interdits',
    },
    {
      question: `Hors PID 1, \`sh -c 'sleep 30'\` tourne avec le \`dash\` de Debian 12. Un SIGTERM est envoyé au PID de \`sh\`. Que se passe-t-il${N}?`,
      options: [
        `Le shell meurt, et \`sleep\` continue, orphelin`,
        `Le shell transmet le signal à \`sleep\`, et les deux finissent`,
        `Rien${N}: un shell ignore SIGTERM`,
      ],
      bonne: 0,
      explication: `Le SIGTERM va au processus visé, le shell${N}; son enfant ne le reçoit pas. Avec \`sh -c 'exec sleep 30'\`, ce PID serait devenu \`sleep\`, qui aurait reçu le signal lui-même.`,
      revoir: 'exec',
    },
  ],
  defi: `Ton correcteur te demande de montrer qui est PID 1 dans chacun de tes conteneurs, puis d'en arrêter un${N}: combien de temps \`docker stop\` attend-il, avec quel code de sortie, et pourquoi${N}? Fais-le sans IA. Ensuite, il te demande qu'une ligne s'écrive dans les journaux du conteneur (\`docker logs\`) au moment où il reçoit \`docker stop\`${N}: quel processus doit recevoir le signal pour que ce soit possible, et que doit-il savoir faire${N}?`,
  precedent: { slug: 'images-et-conteneurs', titre: 'Images et conteneurs' },
  suivant: { slug: 'docker-compose', titre: 'docker compose' },
}
