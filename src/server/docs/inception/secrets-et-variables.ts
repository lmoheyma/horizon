// Page « Secrets et variables » : matiere dans docs/ressources/inception-carte.md, concept 10, 1.2 (encadre « Attention »), 2.1 (fiche, tests preliminaires), 5.B.9.
// Banc (Debian 12.15 arm64, --init, --network none, sans demon) : `docker compose config` et hadolint, chaque `verif` rejouee par npm run docs:verifier ;
// hote (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2) : `verif: null`, conteneurs, images et projets inception-page-secrets-, supprimes par chaque commande.
// Anti-corrige (carte 5.C) : jouets alpine d'une notion (toile, coffre), variables JOUET_* ; aucun .env, nom de variable ni secret du projet ;
// la facon dont un service lit un secret reste une question ; la page Docker sur les secrets (compose WordPress + MySQL) n'est jamais liee ; git : renvoi a la Vue d'ensemble.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const HOTE = `Exige un démon Docker, que le banc n'a pas${N}: lancé sur l'hôte (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2, VM linuxkit arm64), commande telle quelle dans bash.`

const QUEL = `cd "$(mktemp -d)" && mkdir sous
printf 'services:\\n  toile:\\n    image: alpine:3.23.8\\n    environment:\\n      JOUET_MESSAGE: \${JOUET_MESSAGE}\\n' > sous/compose.yaml
echo JOUET_MESSAGE=vert > sous/.env
echo JOUET_MESSAGE=rouge > .env
echo '-- un .env dans sous/, un autre dans le dossier courant'; docker compose -f sous/compose.yaml config | grep JOUET
echo '-- variable du shell'; JOUET_MESSAGE=bleu docker compose -f sous/compose.yaml config | grep JOUET
echo '-- --env-file .env'; docker compose --env-file .env -f sous/compose.yaml config | grep JOUET`

const VIDE = `cd "$(mktemp -d)"
printf 'services:\\n  toile:\\n    image: alpine:3.23.8\\n    environment:\\n      JOUET_MESSAGE: \${JOUET_MESSAGE}\\n' > compose.yaml
docker compose config 2>&1 | grep -E 'JOUET|level=' | sed 's/^time="[^"]*" //'
echo "exit=\${PIPESTATUS[0]}"`

const CLAIR = `cd "$(mktemp -d)"
printf 'JOUET_JETON=tournesol\\n' > jouet.env
printf 'services:\\n  toile:\\n    image: alpine:3.23.8\\n    env_file: jouet.env\\n' > compose.yaml
docker compose config | grep -A 1 environment`

const INSPECT = `docker run -d --name inception-page-secrets-env -e JOUET_JETON=tournesol alpine:3.23.8 sleep 300 > /dev/null
docker inspect -f '{{json .Config.Env}}' inception-page-secrets-env
docker exec inception-page-secrets-env printenv JOUET_JETON
docker rm -f inception-page-secrets-env > /dev/null`

const FUITE = `cd "$(mktemp -d)"
printf 'FROM alpine:3.23.8\\nARG JOUET_CODE\\nENV JOUET_JETON=tournesol\\nRUN echo "$JOUET_CODE" > /dev/null\\n' > Dockerfile
docker build -q --build-arg JOUET_CODE=4242 -t inception-page-secrets-fuite:1 . > /dev/null
docker history --no-trunc --format '{{.CreatedBy}}' inception-page-secrets-fuite:1 | head -3
docker image inspect -f '{{json .Config.Env}}' inception-page-secrets-fuite:1
docker rmi inception-page-secrets-fuite:1 > /dev/null`

const COFFRE = `mkdir -p /tmp/coffre && cd /tmp/coffre
printf 'tournesol\\n' > jeton.txt
printf 'services:\\n  coffre:\\n    image: alpine:3.23.8\\n    secrets:\\n      - jeton\\nsecrets:\\n  jeton:\\n    file: ./jeton.txt\\n' > compose.yaml
docker compose config`

const SECRET = `cd "$(mktemp -d)"
printf 'tournesol\\n' > jeton.txt
cat > compose.yaml <<'FIN'
services:
  coffre:
    image: alpine:3.23.8
    command: ["sh", "-c", "cat /run/secrets/jeton; env | grep -c tournesol; (echo x >> /run/secrets/jeton) 2>&1"]
    secrets:
      - jeton
secrets:
  jeton:
    file: ./jeton.txt
FIN
P='docker compose -p inception-page-secrets-coffre'
$P up -d > /dev/null 2>&1
id=$($P ps -aq coffre)
docker wait $id > /dev/null
$P logs --no-log-prefix coffre
docker inspect -f '{{json .Config.Env}}' $id
docker inspect -f '{{range .Mounts}}{{.Type}} -> {{.Destination}} rw={{.RW}}{{end}}' $id
$P down > /dev/null 2>&1`

const HADOLINT = `cd "$(mktemp -d)"
for v in JOUET_JETON JOUET_PASSWORD; do
\tprintf 'FROM alpine:3.23.8\\nENV %s=tournesol\\nCMD ["echo", "bonjour"]\\n' $v > Dockerfile
\techo "-- ENV $v"
\thadolint --no-color Dockerfile
\techo "exit=$?"
done`

const CHECK = `cd "$(mktemp -d)"
for v in JOUET_JETON JOUET_PASSWORD; do
\tprintf 'FROM alpine:3.23.8\\nENV %s=tournesol\\nCMD ["echo", "bonjour"]\\n' $v > Dockerfile
\techo "-- ENV $v"
\tdocker build --check . 2>&1 | grep -E "^Check complete|^Do not use"
done`

const PATH_ALPINE = 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'

export const secretsEtVariables: DocsPage = {
  projet: 'inception',
  slug: 'secrets-et-variables',
  titre: 'Secrets et variables',
  intro: `Après cette page, tu sauras à quoi sert un fichier \`.env\` pour compose (il en a deux usages), quel \`.env\` compose lit vraiment, ce qu'il fait d'une variable absente, qui peut lire une variable d'environnement, ce qu'une image garde de ses \`ARG\` et \`ENV\`, et ce qu'est un secret de compose, vu de l'intérieur du conteneur.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'docker-compose', titre: 'docker compose' },
  mans: ['docker compose config --help', 'docker inspect --help', 'docker image history --help'],
  comprendre: [
    { type: 'titre', id: 'deux-usages', texte: `Un fichier .env, deux usages` },
    {
      type: 'texte',
      texte: `Un encadré du chapitre V${N}: «${N}It is mandatory to use environment variables.${N}» et «${N}Also, it is mandatory to use a .env file to store environment variables. It is strongly recommended that you use Docker secrets to store any confidential information.${N}» Juste avant, une ligne plus courte${N}: «${N}No password must be present in your Dockerfiles.${N}» Cette page démonte chaque mot, sur des jouets dont les variables s'appellent \`JOUET_…\`.`,
    },
    {
      type: 'texte',
      texte: `Compose se sert d'un fichier \`.env\` de deux façons, qu'il ne faut pas confondre. La première est l'**interpolation**${N}: avant de lire le fichier compose, compose remplace chaque \`\${VARIABLE}\` par une valeur, prise dans le shell ou dans un \`.env\`${N}; la page [interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/) de Docker la décrit. La seconde est la clé \`env_file\` d'un service, dans la [référence des services](https://docs.docker.com/reference/compose-file/services/)${N}: elle donne un fichier de variables **au conteneur**, qui les reçoit dans son environnement. Le même fichier peut servir aux deux, mais ce sont deux mécanismes, avec deux règles de recherche.`,
    },

    { type: 'titre', id: 'quel-env', texte: 'Quel .env compose lit' },
    {
      type: 'texte',
      texte: `Un jouet au banc, sans démon${N}: un service \`toile\` dont l'environnement contient \`JOUET_MESSAGE: \${JOUET_MESSAGE}\`, un fichier compose dans \`sous/\`, un \`.env\` dans \`sous/\` (\`vert\`) et un autre dans le dossier courant (\`rouge\`). La commande est lancée depuis le dossier courant, avec \`-f sous/compose.yaml\`${N}; puis avec la variable posée dans le shell${N}; puis avec \`--env-file\`. \`docker compose config\` montre la valeur retenue.`,
    },
    {
      type: 'prediction',
      id: 'quel-env-lu',
      terminal: 'bash',
      commande: QUEL,
      placeholder: 'Pour chaque cas, la couleur retenue',
      sortie: '-- un .env dans sous/, un autre dans le dossier courant\n      JOUET_MESSAGE: vert\n-- variable du shell\n      JOUET_MESSAGE: bleu\n-- --env-file .env\n      JOUET_MESSAGE: rouge',
      surligner: ['JOUET_MESSAGE: vert', 'JOUET_MESSAGE: bleu'],
      explication: `Compose cherche le \`.env\` dans «${N}the directory of the first Compose file specified with -f/--file${N}» (page interpolation), pas dans le dossier où tu tapes la commande${N}: \`vert\`, et le \`.env\` du dossier courant est ignoré. Une variable du **shell** passe avant tout fichier${N}: \`bleu\`. \`--env-file\` choisit un autre fichier${N}: \`rouge\`. Une variable restée exportée dans ton shell d'un essai précédent l'emporte donc sur ton \`.env\`, sans un mot.`,
      verif: { commande: QUEL, attendu: '(?<![\\s\\S])-- un \\.env dans sous/, un autre dans le dossier courant\\n {6}JOUET_MESSAGE: vert\\n-- variable du shell\\n {6}JOUET_MESSAGE: bleu\\n-- --env-file \\.env\\n {6}JOUET_MESSAGE: rouge\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vide', texte: 'Une variable absente ne bloque rien' },
    {
      type: 'texte',
      texte: `Le même jouet, sans aucun \`.env\` et sans la variable dans le shell. La commande garde l'avertissement et la ligne de la variable, retire l'heure qui ouvre l'avertissement, et affiche le code de sortie de \`config\`.`,
    },
    {
      type: 'prediction',
      id: 'variable-absente',
      terminal: 'bash',
      commande: VIDE,
      placeholder: `Une erreur, ou une valeur${N}? Laquelle${N}?`,
      sortie: 'level=warning msg="The \\"JOUET_MESSAGE\\" variable is not set. Defaulting to a blank string."\n      JOUET_MESSAGE: ""\nexit=0',
      surligner: ['Defaulting to a blank string.', 'JOUET_MESSAGE: ""', 'exit=0'],
      explication: `«${N}If an environment variable is not set, Compose substitutes with an empty string.${N}» (page interpolation). Un avertissement, une valeur vide, et un code 0${N}: compose continue, et \`up\` aussi. Dans un terminal, l'avertissement a une autre forme (\`WARN[0000] The "JOUET_MESSAGE" variable is not set…\`)${N}; le banc n'a pas de terminal. Le jour où ton correcteur crée le \`.env\` lui-même, une faute de frappe dans un nom donne une valeur vide à un service, pas une erreur.`,
      verif: { commande: VIDE, attendu: '(?<![\\s\\S])level=warning msg="The \\\\"JOUET_MESSAGE\\\\" variable is not set\\. Defaulting to a blank string\\."\\n {6}JOUET_MESSAGE: ""\\nexit=0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Que fait chacun de tes services s'il reçoit une valeur vide${N}: il refuse de démarrer, il démarre avec un compte sans mot de passe, il plante plus tard${N}? La page interpolation décrit une syntaxe qui transforme l'absence en erreur. La veux-tu, et pour quelles variables${N}?`,
    },

    { type: 'titre', id: 'pas-secret', texte: `Une variable d'environnement n'est pas secrète` },
    {
      type: 'texte',
      texte: `Un service \`toile\` qui reçoit un fichier \`jouet.env\` par \`env_file\`. Le fichier contient \`JOUET_JETON=tournesol\`${N}: un jeton de jouet, mais lis-le comme un mot de passe. Ce que \`docker compose config\` en fait, au banc.`,
    },
    {
      type: 'prediction',
      id: 'env-file-clair',
      terminal: 'bash',
      commande: CLAIR,
      placeholder: `config montre-t-il le jeton${N}?`,
      sortie: '    environment:\n      JOUET_JETON: tournesol',
      surligner: ['JOUET_JETON: tournesol'],
      explication: `\`config\` recopie le contenu du fichier dans l'environnement du service, en clair. Quiconque lance \`config\` sur ta machine lit la valeur, sans ouvrir le fichier.`,
      verif: { commande: CLAIR, attendu: '(?<![\\s\\S]) {4}environment:\\n {6}JOUET_JETON: tournesol\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une fois le conteneur lancé, la variable est dans sa configuration. Sur l'hôte, un conteneur \`alpine\` lancé avec \`-e JOUET_JETON=tournesol\`${N}: ce que \`docker inspect\` en montre, puis ce que lit un processus quelconque du conteneur (\`docker exec\`).`,
    },
    {
      type: 'prediction',
      id: 'inspect-env',
      terminal: 'VM',
      commande: INSPECT,
      placeholder: `inspect et exec voient-ils le jeton${N}?`,
      sortie: `["JOUET_JETON=tournesol","${PATH_ALPINE}"]\ntournesol`,
      surligner: ['JOUET_JETON=tournesol', 'tournesol'],
      explication: `\`docker inspect\` affiche l'environnement du conteneur (\`Config.Env\`) à quiconque a accès au démon${N}; tout processus du conteneur en hérite et peut le lire, comme \`printenv\` ici. Une variable d'environnement est un **réglage** transmis au processus, pas un coffre.`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur trois lancements${N}; le conteneur est supprimé par la commande elle-même.`,
    },

    { type: 'titre', id: 'image', texte: `ARG et ENV restent dans l'image` },
    {
      type: 'texte',
      texte: `\`ENV\` fixe une variable dans l'image${N}; \`ARG\` déclare une variable de construction, dont la valeur peut venir de la ligne de commande (\`--build-arg\`) et n'est donc pas écrite dans le Dockerfile. Les deux instructions sont décrites dans la [référence Dockerfile](https://docs.docker.com/reference/dockerfile/). Sur l'hôte, un Dockerfile jouet de quatre lignes${N}: \`ARG JOUET_CODE\`, \`ENV JOUET_JETON=tournesol\`, un \`RUN\` qui utilise \`JOUET_CODE\` sans rien écrire, construit avec \`--build-arg JOUET_CODE=4242\`. Puis les trois lignes les plus récentes de \`docker history\` et l'environnement de l'image.`,
    },
    {
      type: 'prediction',
      id: 'historique',
      terminal: 'VM',
      commande: FUITE,
      placeholder: `Où apparaissent 4242 et tournesol${N}?`,
      sortie: `RUN |1 JOUET_CODE=4242 /bin/sh -c echo "$JOUET_CODE" > /dev/null # buildkit\nENV JOUET_JETON=tournesol\nARG JOUET_CODE=4242\n["${PATH_ALPINE}","JOUET_JETON=tournesol"]`,
      surligner: ['RUN |1 JOUET_CODE=4242', 'ARG JOUET_CODE=4242', 'ENV JOUET_JETON=tournesol'],
      explication: `La valeur de l'\`ARG\` n'est écrite nulle part dans le Dockerfile, et pourtant \`docker history\` la montre deux fois${N}: sur la ligne de l'\`ARG\`, et en tête du \`RUN\` qui l'a reçue (\`|1\`, un argument). L'\`ENV\` est dans l'historique **et** dans la configuration de l'image, donc dans chaque conteneur qui en sort. Toute personne qui a l'image a les deux valeurs, sans le Dockerfile ni la ligne de construction. D'où «${N}No password must be present in your Dockerfiles.${N}», et pas davantage dans ce qui sert à les construire.`,
      verif: null,
      noteVerif: `${HOTE} Construction BuildKit (le \`# buildkit\` final). Sortie identique sur trois lancements${N}; l'image est supprimée par la commande elle-même.`,
    },

    { type: 'titre', id: 'secrets', texte: 'Un secret de compose, vu du conteneur' },
    {
      type: 'texte',
      texte: `Un secret de compose se déclare en deux temps${N}: une section \`secrets\` de premier niveau qui nomme le secret et le fichier de l'hôte qui le contient, puis, dans le service, la liste des secrets qu'il reçoit (clé \`secrets\` de la [référence des services](https://docs.docker.com/reference/compose-file/services/)). Un jouet d'une seule notion${N}: un service \`coffre\`, un secret \`jeton\`, un fichier \`jeton.txt\` qui contient \`tournesol\`. D'abord au banc, sa forme complète.`,
    },
    {
      type: 'prediction',
      id: 'secret-config',
      terminal: 'bash',
      commande: COFFRE,
      placeholder: `config montre-t-il tournesol${N}? Où le secret arrivera-t-il${N}?`,
      sortie: 'name: coffre\nservices:\n  coffre:\n    image: alpine:3.23.8\n    networks:\n      default: null\n    secrets:\n      - source: jeton\n        target: /run/secrets/jeton\nnetworks:\n  default:\n    name: coffre_default\nsecrets:\n  jeton:\n    name: coffre_jeton\n    file: /tmp/coffre/jeton.txt',
      surligner: ['target: /run/secrets/jeton', 'file: /tmp/coffre/jeton.txt'],
      explication: `Cette fois, \`config\` donne un **chemin**, pas le contenu${N}: \`tournesol\` n'apparaît nulle part. Compose a ajouté la destination dans le conteneur, \`/run/secrets/<nom>\`, et un nom préfixé par le projet.`,
      verif: { commande: COFFRE, attendu: '(?<![\\s\\S])name: coffre\\nservices:\\n  coffre:\\n    image: alpine:3\\.23\\.8\\n    networks:\\n      default: null\\n    secrets:\\n      - source: jeton\\n        target: /run/secrets/jeton\\nnetworks:\\n  default:\\n    name: coffre_default\\nsecrets:\\n  jeton:\\n    name: coffre_jeton\\n    file: /tmp/coffre/jeton\\.txt\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Sur l'hôte, le même jouet lancé (projet \`inception-page-secrets-coffre\`). Le conteneur lit le fichier, compte les lignes de son environnement qui contiennent \`tournesol\`, puis essaie d'écrire dans le fichier. Après sa fin${N}: son \`Config.Env\` et ses montages.`,
    },
    {
      type: 'prediction',
      id: 'secret-conteneur',
      terminal: 'VM',
      commande: SECRET,
      placeholder: "Le fichier, l'environnement, l'écriture, le montage",
      sortie: `tournesol\n0\nsh: can't create /run/secrets/jeton: Read-only file system\n["${PATH_ALPINE}"]\nbind -> /run/secrets/jeton rw=false`,
      surligner: ['Read-only file system', 'bind -> /run/secrets/jeton rw=false'],
      explication: `Le secret est un **fichier**${N}: le conteneur le lit dans \`/run/secrets/jeton\`, il n'est pas dans l'environnement (\`0\`, et \`Config.Env\` ne contient que \`PATH\`). C'est un montage \`bind\` du fichier de l'hôte, en lecture seule (\`rw=false\`, écriture refusée). Ce n'est pas un coffre-fort pour autant${N}: le fichier est en clair sur l'hôte, et \`docker exec\` lit \`/run/secrets/jeton\` comme n'importe quel fichier. Ce qui change, c'est où la valeur **n'apparaît pas**${N}: ni \`config\`, ni \`docker inspect\`, ni l'environnement des processus, ni l'image.`,
      verif: null,
      noteVerif: `${HOTE} Le \`2>&1\` du jouet range le message d'erreur dans l'ordre des lignes${N}; \`docker wait\` attend la fin du conteneur. Sortie identique sur trois lancements${N}; \`down\` supprime conteneur et réseau.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Dans ton projet, un service reçoit un secret sous forme de fichier, alors que le programme qu'il lance attend souvent une valeur. Qui lit le fichier, et à quel moment${N}? La valeur lue arrive-t-elle ensuite là où la page [WordPress et PHP-FPM](/comprendre/inception/wordpress-et-php-fpm) a montré qu'une variable ne passe pas toujours${N}? Et quels droits a le fichier dans le conteneur (\`ls -l /run/secrets\`)${N}: quel utilisateur doit pouvoir le lire${N}? Ces réponses sont ta conception${N}; le sujet dit seulement «${N}strongly recommended${N}».`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Secrets vs Environment Variables** est une des quatre comparaisons que ton README doit faire. Les sorties de cette page sont tes pièces${N}: quelle commande montre une variable, laquelle montre un secret, et laquelle ne montre ni l'un ni l'autre. À toi de dire, avec tes mots, ce que chacun protège et ce qu'il ne protège pas.`,
    },

    { type: 'titre', id: 'git', texte: 'Ce qui ne doit pas entrer dans git' },
    {
      type: 'texte',
      texte: `Un \`.env\` et un fichier de secret contiennent des valeurs${N}: ils n'ont pas leur place dans le dépôt. La règle du sujet, celle de la feuille de correction («${N}the mark is 0${N}») et ce que \`.gitignore\` ne fait pas sur un fichier déjà suivi sont dans la [Vue d'ensemble](/comprendre/inception/vue-ensemble). L'encadré du chapitre V le redit${N}: «${N}Any credentials, API keys, or passwords found in your Git repository (outside of properly configured secrets) will result in project failure.${N}» Deux questions restent pour toi. La fiche fait créer le \`.env\` pendant l'évaluation${N}: comment ton correcteur sait-il quelles variables y mettre, et comment recrée-t-il tes fichiers de secrets${N}? C'est ce que \`DEV_DOC.md\` doit expliquer («${N}configuration files, secrets${N}»). Et un fichier commité une fois, puis retiré par un commit suivant, a-t-il quitté l'historique${N}? \`git log --all -- <chemin>\` te le dira.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les expériences de l'hôte se refont sur ta VM. Tout porte le préfixe \`inception-page-secrets-\`, et chaque commande supprime ce qu'elle crée${N}; après coup, \`docker ps -a --filter name=inception-page-secrets-\` et \`docker images --filter reference='inception-page-secrets-*'\` ne doivent rien montrer. Puis deux outils de relecture, qui cherchent un mot de passe dans un Dockerfile. D'abord hadolint, au banc, sur deux Dockerfiles qui ne diffèrent que par le nom de la variable.`,
    },
    {
      type: 'prediction',
      id: 'hadolint-nom',
      terminal: 'bash',
      commande: HADOLINT,
      placeholder: `hadolint voit-il tournesol dans les deux cas${N}?`,
      sortie: '-- ENV JOUET_JETON\nexit=0\n-- ENV JOUET_PASSWORD\nDockerfile:2 DL3064 warning: Potentially sensitive data should not be used in the `ARG` or `ENV` commands\nexit=1',
      surligner: ['DL3064'],
      explication: `Même valeur, même ligne${N}: hadolint (2.15.1 au banc) ne réagit qu'à certains mots du **nom** (\`PASSWORD\`, \`TOKEN\`, \`SECRET\`), jamais à la valeur. Un jeton nommé en français passe sans un mot.`,
      verif: { commande: HADOLINT, attendu: '(?<![\\s\\S])-- ENV JOUET_JETON\\nexit=0\\n-- ENV JOUET_PASSWORD\\nDockerfile:2 DL3064 [^\\n]*\\nexit=1\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'build-check',
      terminal: 'VM',
      commande: CHECK,
      placeholder: `Et docker build --check${N}?`,
      sortie: '-- ENV JOUET_JETON\nCheck complete, no warnings found.\n-- ENV JOUET_PASSWORD\nCheck complete, 1 warning has been found!\nDo not use ARG or ENV instructions for sensitive data (ENV "JOUET_PASSWORD")',
      surligner: ['no warnings found', 'ENV "JOUET_PASSWORD"'],
      explication: `Même verdict${N}: la règle [SecretsUsedInArgOrEnv](https://docs.docker.com/reference/build-checks/secrets-used-in-arg-or-env/) de Docker repère des mots dans le nom, pas une valeur. Un outil silencieux ne prouve rien${N}; seul \`docker history\` sur ton image montre ce qu'elle contient.`,
      verif: null,
      noteVerif: `${HOTE} \`--check\` lit le Dockerfile sans construire d'image${N}; le nom complet de la règle, \`SecretsUsedInArgOrEnv\`, est sur la ligne \`WARNING:\` que le filtre retire. Sortie identique sur trois lancements.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ton .env, lu par compose',
          texte: `\`docker compose config --environment\` liste les variables que compose utilise pour l'interpolation. Quel \`.env\` lit-il pour ton fichier compose, et une variable de ton shell y passe-t-elle avant lui${N}? \`config\` affiche-t-il un avertissement «${N}is not set${N}»${N}?`,
        },
        {
          titre: 'Où fuit ton mot de passe',
          texte: `Choisis une valeur de ton \`.env\` ou d'un de tes secrets, et cherche-la avec \`grep\` dans la sortie de \`docker compose config\`, de \`docker history --no-trunc\` et de \`docker image inspect\` sur chacune de tes images, de \`docker inspect\` sur chacun de tes conteneurs, et de \`git log -p --all\`. Où apparaît-elle, et chaque endroit est-il un choix que tu sais défendre${N}?`,
        },
        {
          titre: 'Ton dépôt cloné à neuf',
          texte: `Clone ton dépôt dans un dossier vide, comme le correcteur. Que manque-t-il pour que \`make\` aille au bout, et où \`DEV_DOC.md\` le dit-il${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Un fichier compose est dans \`sous/\`. Un \`.env\` dans \`sous/\` dit \`vert\`, un autre dans le dossier courant dit \`rouge\`. \`docker compose -f sous/compose.yaml config\`, depuis le dossier courant, sans variable dans le shell${N}: quelle valeur${N}?`,
      options: [`\`vert\``, `\`rouge\``, `une erreur${N}: deux \`.env\` à la fois`],
      bonne: 0,
      explication: `Compose lit le \`.env\` du dossier du premier fichier compose donné par \`-f\`, pas celui du dossier courant.`,
      revoir: 'quel-env',
    },
    {
      question: `Même jouet, mais \`JOUET_MESSAGE=bleu\` est exporté dans ton shell. Quelle valeur${N}?`,
      options: [`\`vert\`, le \`.env\` passe avant`, `les deux, séparées par une virgule`, `\`bleu\``],
      bonne: 2,
      explication: `Une variable du shell l'emporte sur tout \`.env\`${N}: un reste d'essai dans ton terminal peut masquer ton fichier.`,
      revoir: 'quel-env',
    },
    {
      question: `Le fichier compose utilise \`\${JOUET_MESSAGE}\`, et la variable n'est définie nulle part. Que fait compose${N}?`,
      options: [`Il s'arrête avec une erreur`, `Il avertit et met une valeur vide`, `Il garde le texte \`\${JOUET_MESSAGE}\` tel quel`],
      bonne: 1,
      explication: `«${N}Defaulting to a blank string.${N}» Le code de sortie reste 0.`,
      revoir: 'vide',
    },
    {
      question: `Une image est construite avec \`--build-arg JOUET_CODE=4242\`, et 4242 n'est écrit nulle part dans le Dockerfile. Quelqu'un qui n'a que l'image peut-il lire 4242${N}?`,
      options: [`Non, un \`ARG\` disparaît après la construction`, `Seulement s'il lance un conteneur`, `Oui, avec \`docker history\``],
      bonne: 2,
      explication: `\`docker history\` montre la ligne de l'\`ARG\` avec sa valeur, et chaque \`RUN\` qui l'a reçue (\`RUN |1 JOUET_CODE=4242 …\`).`,
      revoir: 'image',
    },
    {
      question: `Un service reçoit un secret de compose nommé \`jeton\`. Où le trouve-t-il${N}?`,
      options: [`Dans la variable d'environnement \`JETON\``, `Dans le fichier \`/run/secrets/jeton\`, en lecture seule`, `Dans \`docker compose config\`, en clair`],
      bonne: 1,
      explication: `Un secret de compose est un fichier de l'hôte monté en lecture seule dans \`/run/secrets/<nom>\`${N}; sa valeur n'est ni dans l'environnement, ni dans \`config\`, ni dans \`docker inspect\`.`,
      revoir: 'secrets',
    },
  ],
  defi: `Ton correcteur te demande de changer le mot de passe d'un des comptes de ta base, puis de relancer la pile. Fais-le sans IA, et dis avant de commencer tout ce qui doit changer${N}: quels fichiers, quels services, et ce que deviennent les données déjà dans le volume. Ensuite, il te demande de lui montrer qu'aucun mot de passe n'est dans tes images${N}: quelles commandes lances-tu, et sur quoi${N}?`,
  precedent: { slug: 'wordpress-et-php-fpm', titre: 'WordPress et PHP-FPM' },
  suivant: null,
}
