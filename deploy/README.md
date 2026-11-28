# Deploiement de Horizon

L'auteur deploie lui-meme ; ce document est la procedure. Dans les commandes,
`<vps>` est l'alias SSH du serveur (une entree `Host` de `~/.ssh/config`).

## Prerequis
- Un VPS Linux avec systemd, nginx, certbot
- Une **nouvelle** application declaree sur https://profile.intra.42.fr/oauth/applications
  avec les trois redirect URIs :
  - `http://localhost:8777/callback` (script de token visiteur, tests de contrat)
  - `http://localhost:8100/auth/callback` (dev local)
  - `https://horizon.42ranking.fr/auth/callback` (production)
- Un enregistrement DNS `horizon.42ranking.fr` (A) vers le VPS, chez l'hebergeur de la zone DNS

## En local

    cp .env.example .env    # renseigner FT_UID, FT_SECRET, SESSION_KEY
    # PUBLIC_BASE_URL=http://localhost:8100
    npm run build && npm run start:local    # ou `npm run dev`

Pour le front avec rechargement a chaud : `npm run dev` d'un cote, `npm run dev:web`
de l'autre (Vite proxifie `/api`, `/login`, `/auth` et `/logout` vers le port 8100).

Le redirect URI `http://localhost:8100/auth/callback` doit etre declare
sur l'application OAuth. En production `npm start` reste nu : les
variables viennent de l'`EnvironmentFile` de systemd.

## Installation et mise a jour

Le build se fait sur le poste ; le VPS ne recoit que l'archive et installe
les dependances de production. `deploy/installer.sh` est idempotent : la
meme commande installe la premiere fois et met a jour ensuite.

Sur le poste :

    npm run paquet                       # build + horizon.tar.gz
    scp horizon.tar.gz deploy/installer.sh <vps>:

Premiere installation seulement : deposer les secrets de l'application 42
(fichier 600, lu puis efface par le script ; jamais affiche) :

    grep -E '^(FT_UID|FT_SECRET)=' .env | ssh <vps> 'umask 077; cat > horizon.secrets'

Sur le VPS (sudo, avec le mot de passe de l'utilisateur d'administration) :

    ssh -t <vps> 'sudo bash installer.sh horizon.tar.gz horizon.secrets'   # premiere fois
    ssh -t <vps> 'sudo bash installer.sh horizon.tar.gz'                   # mises a jour

Ce que fait le script, dans l'ordre :
- utilisateur systeme `horizon` (sans shell), `/opt/horizon` ;
- Node 24 depuis l'archive officielle, somme SHA-256 verifiee, dans
  `/opt/horizon/node` (pas de nvm : `ProtectHome=yes` dans l'unite) ;
- application dans `/opt/horizon/app.new`, `npm ci --omit=dev`, puis bascule
  vers `/opt/horizon/app` ; la version precedente reste dans `app.prec` ;
- `/etc/horizon/env` (600, root) cree a la premiere installation avec une
  `SESSION_KEY` neuve, **jamais ecrase** ensuite (le perdre deconnecte tout
  le monde) ;
- unite systemd et retention journald, redemarrage, attente de `/healthz` ;
- nginx : ce VPS n'utilise pas `sites-enabled`, tout est dans
  `/etc/nginx/nginx.conf`. Le script y ajoute une ligne
  `include /etc/nginx/horizon.conf;`, obtient le certificat (vhost
  provisoire sur 80 puis `certbot certonly --nginx`), installe le vhost
  definitif. Chaque etape passe par `nginx -t` ; en cas d'echec, nginx.conf
  est restaure depuis sa sauvegarde horodatee et le script s'arrete
  (42ranking.fr partage ce nginx).

Retour arriere : `sudo mv /opt/horizon/app /opt/horizon/app.casse && sudo mv
/opt/horizon/app.prec /opt/horizon/app && sudo systemctl restart horizon`.

Variables optionnelles de `/etc/horizon/env` : `LOG_LEVEL` (defaut `info`),
`CACHE_TTL_SECONDS` (defaut 60), `FT_API_BASE` (defaut
`https://api.intra.42.fr`). `HOST`, `PORT` et `WEB_CONCURRENCY` sont dans
l'unite, mais `EnvironmentFile` prime sur `Environment=` : ne pas les
redefinir dans `/etc/horizon/env` (`verifierProcessUnique` refuse de toute
facon un `WEB_CONCURRENCY` > 1).

Le service journalise dans l'espace de nommage `horizon`, retention bornee
a 7 jours (`deploy/journald-horizon.conf`) : `journalctl` seul ne montre pas
ses logs.

## Deploiement continu (GitHub Actions)

`.github/workflows/ci.yml` : sur chaque PR et chaque push sur `main`, `npm ci`,
typecheck, tests, build. Sur `main`, une fois ces etapes vertes, le job
`deployer` construit l'archive et l'envoie au VPS.

Securite : la CI se connecte en `deploy`, un utilisateur sans mot de passe dont
la cle est bridee (`restrict,command="sudo -n /usr/local/sbin/horizon-deploy"`).
Elle ne peut qu'envoyer l'archive sur l'entree standard ; `horizon-deploy`
(root, fige) lance l'installateur fige `/usr/local/lib/horizon/installer.sh` en
mode CI. Ce mode ne remplace que l'application : si l'archive modifie l'unite
systemd, la retention journald ou le vhost nginx, il refuse (code 3) et le
deploiement se fait a la main comme ci-dessus. Une cle volee ne donne ni shell
ni root.

Mise en place (une fois, puis a chaque modification de `deploy/installer.sh`
ou `deploy/ci/horizon-deploy`, car le VPS en garde une copie figee) :

    scp deploy/installer.sh deploy/ci/horizon-deploy deploy/ci/installer-vps.sh <vps>:
    ssh -t <vps> 'sudo bash installer-vps.sh installer.sh horizon-deploy "<cle publique deploy>"'

Cote GitHub (depot `lmoheyma/horizon`) : secrets `DEPLOY_SSH_KEY` (cle privee
ed25519 de `deploy`) et `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan` du VPS), variable
`DEPLOY_HOST`, environnement `production` (on peut y exiger une approbation
manuelle avant chaque deploiement).

## Contraintes a ne pas violer

- **`WEB_CONCURRENCY` reste a 1.** Quota, cache, nonces et throttle vivent
  dans le process ; un second worker depasserait le quota 42 en silence.
  Passer a plusieurs workers exige d'abord un etat partage.
- **Aucune donnee d'API n'est persistee** : rien a sauvegarder. Le journal
  est la seule ecriture durable ; sa retention est bornee a 7 jours.
- **Le secret de l'application 42 tourne** : le renouveler dans
  `/etc/horizon/env` puis `sudo systemctl restart horizon`.

## Supervision

    curl -s localhost:8100/healthz
    journalctl --namespace=horizon -u horizon -f

### Console d'exploitation

La console d'exploitation (hors de ce depot) lit le namespace `ranking42` en
dur ; une instance pour `horizon` demande de le rendre configurable.
