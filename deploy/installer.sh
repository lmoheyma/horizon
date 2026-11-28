#!/usr/bin/env bash
# Installe ou met a jour Horizon sur le VPS. A lancer en root (sudo), idempotent.
#
#   sudo bash installer.sh <archive.tar.gz> [secrets.env]
#
# <archive.tar.gz> : produite par `npm run paquet` (dist/, package.json,
#   package-lock.json, deploy/) — le build se fait sur le poste, pas ici.
# [secrets.env]    : premiere installation seulement — fichier 600 contenant
#   FT_UID= et FT_SECRET=. Lu puis efface. Ignore si /etc/horizon/env existe.
#
# Chaque etape qui touche nginx est verifiee par `nginx -t` et annulee en cas
# d'echec : ce nginx sert aussi 42ranking.fr (v1).
#
# Mode CI (HORIZON_MODE=ci, pose uniquement par /usr/local/sbin/horizon-deploy,
# voir deploy/ci/) : ne met a jour que l'application. L'unite systemd, la
# retention journald et le vhost nginx s'executent ou se lisent en root : si
# l'archive les modifie, le deploiement est refuse et doit se faire a la main.
# Une cle de deploiement volee ne peut donc pas obtenir root.
set -euo pipefail

ARCHIVE=${1:?archive manquante}
SECRETS=${2:-}
NODE_VERSION=v24.22.1
DOMAINE=horizon.42ranking.fr
RACINE=/opt/horizon
NGINX_CONF=/etc/nginx/nginx.conf
VHOST=/etc/nginx/horizon.conf
MODE=${HORIZON_MODE:-manuel}

etape() { printf '\n== %s\n' "$*"; }
[ "$(id -u)" -eq 0 ] || { echo "a lancer avec sudo"; exit 1; }
[ -f "$ARCHIVE" ] || { echo "archive introuvable : $ARCHIVE"; exit 1; }

etape "utilisateur horizon"
if ! id horizon >/dev/null 2>&1; then
  useradd --system --home-dir "$RACINE" --no-create-home --shell /usr/sbin/nologin horizon
fi
# /opt/horizon reste a root : root y execute node/bin/node et y copie les unites. Si horizon
# possedait ce dossier, il pourrait renommer node/ et y planter le sien (audit run-2).
mkdir -p "$RACINE" && chown root:root "$RACINE" && chmod 755 "$RACINE"

etape "Node $NODE_VERSION"
if [ "$("$RACINE/node/bin/node" --version 2>/dev/null || true)" != "$NODE_VERSION" ]; then
  tmp=$(mktemp -d)
  base="https://nodejs.org/dist/$NODE_VERSION"
  fichier="node-$NODE_VERSION-linux-x64.tar.xz"
  curl -fsSL -o "$tmp/$fichier" "$base/$fichier"
  curl -fsSL -o "$tmp/SHASUMS256.txt" "$base/SHASUMS256.txt"
  (cd "$tmp" && grep " $fichier\$" SHASUMS256.txt | sha256sum -c -)
  rm -rf "$RACINE/node.new" && mkdir "$RACINE/node.new"
  tar -xJf "$tmp/$fichier" -C "$RACINE/node.new" --strip-components=1
  rm -rf "$RACINE/node" && mv "$RACINE/node.new" "$RACINE/node"
  chown -R root:root "$RACINE/node"
  rm -rf "$tmp"
fi
"$RACINE/node/bin/node" --version

etape "application"
# L'archive vient de la CI (cle de deploiement) : root n'en extrait que des fichiers et des
# dossiers. Un fichier special (disque brut) ou un lien rendu a horizon donnerait root.
# Liste capturee d'abord : avec pipefail, un `grep -q` qui sort tot ferait echouer tar (SIGPIPE).
autres=$(tar -tvzf "$ARCHIVE" | cut -c1 | grep -v '^[-d]$' || true)
if [ -n "$autres" ]; then
  echo "REFUS : l'archive contient autre chose que des fichiers et des dossiers"; exit 3
fi
rm -rf "$RACINE/app.new" && mkdir "$RACINE/app.new"
tar -xzf "$ARCHIVE" -C "$RACINE/app.new" --no-same-owner --no-same-permissions
# Copie root des fichiers lus et copies par root plus bas : horizon (npm) ne peut plus les
# changer entre la verification et la copie.
DEPLOY_ROOT=$(mktemp -d)
trap 'rm -rf "$DEPLOY_ROOT"' EXIT
cp "$RACINE/app.new/deploy/horizon.service" "$RACINE/app.new/deploy/journald-horizon.conf" \
  "$RACINE/app.new/deploy/nginx-horizon.conf" "$DEPLOY_ROOT/"
rm -f "$RACINE/app.new/.npmrc"
chown -R horizon:horizon "$RACINE/app.new"
NPM_HOME=$(mktemp -d) && chown horizon:horizon "$NPM_HOME"
# env -i : aucune variable NPM_CONFIG_* heritee ; --userconfig : aucune config de l'archive.
runuser -u horizon -- env -i HOME="$NPM_HOME" PATH="$RACINE/node/bin:/usr/bin:/bin" \
  npm --prefix "$RACINE/app.new" ci --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error \
  --userconfig=/dev/null
rm -rf "$NPM_HOME"
[ -f "$RACINE/app.new/dist/server/main.js" ] && [ -f "$RACINE/app.new/dist/web/index.html" ] \
  || { echo "archive incomplete (dist/ manquant)"; exit 1; }

if [ "$MODE" = ci ]; then
  etape "mode CI : fichiers root inchanges ?"
  [ -f /etc/horizon/env ] || { echo "/etc/horizon/env absent : premiere installation a faire a la main"; exit 1; }
  modifies=""
  cmp -s "$DEPLOY_ROOT/horizon.service" /etc/systemd/system/horizon.service || modifies="$modifies horizon.service"
  cmp -s "$DEPLOY_ROOT/journald-horizon.conf" /etc/systemd/journald@horizon.conf || modifies="$modifies journald-horizon.conf"
  cmp -s "$DEPLOY_ROOT/nginx-horizon.conf" "$VHOST" || modifies="$modifies nginx-horizon.conf"
  if [ -n "$modifies" ]; then
    rm -rf "$RACINE/app.new"
    echo "REFUS : l'archive modifie des fichiers root ($modifies )."
    echo "Deploiement manuel requis : sudo bash installer.sh horizon.tar.gz"
    exit 3
  fi
  echo "aucun"
fi

etape "configuration /etc/horizon/env"
if [ "$MODE" = ci ]; then
  echo "mode CI : conserve tel quel"
elif [ ! -f /etc/horizon/env ]; then
  [ -n "$SECRETS" ] && [ -f "$SECRETS" ] || { echo "premiere installation : fichier de secrets requis"; exit 1; }
  grep -q '^FT_UID=.' "$SECRETS" && grep -q '^FT_SECRET=.' "$SECRETS" || { echo "FT_UID / FT_SECRET absents du fichier de secrets"; exit 1; }
  mkdir -p /etc/horizon
  umask 077
  {
    grep -E '^(FT_UID|FT_SECRET)=' "$SECRETS"
    echo "SESSION_KEY=$(openssl rand -base64 32 | tr '+/' '-_' | tr -d =)"
    echo "PUBLIC_BASE_URL=https://$DOMAINE"
  } > /etc/horizon/env
  chown root:root /etc/horizon/env && chmod 600 /etc/horizon/env
  echo "cree (SESSION_KEY neuve)"
else
  echo "existe deja : conserve tel quel"
fi
[ -n "$SECRETS" ] && [ -f "$SECRETS" ] && shred -u "$SECRETS"

etape "service systemd"
cp "$DEPLOY_ROOT/journald-horizon.conf" /etc/systemd/journald@horizon.conf
cp "$DEPLOY_ROOT/horizon.service" /etc/systemd/system/horizon.service
systemctl daemon-reload
# Bascule : l'ancienne version reste en app.prec pour un retour arriere.
rm -rf "$RACINE/app.prec"
[ -d "$RACINE/app" ] && mv "$RACINE/app" "$RACINE/app.prec"
mv "$RACINE/app.new" "$RACINE/app"
systemctl enable horizon >/dev/null 2>&1
systemctl restart horizon
for _ in $(seq 1 30); do curl -fs http://127.0.0.1:8100/healthz >/dev/null && break; sleep 1; done
curl -fs http://127.0.0.1:8100/healthz && echo " <- healthz" || {
  echo "horizon ne repond pas :"; journalctl --namespace=horizon -u horizon -n 30 --no-pager; exit 1; }

if [ "$MODE" = ci ]; then
  etape "verification publique"
  curl -fs "https://$DOMAINE/healthz" && echo " <- https://$DOMAINE/healthz"
  exit 0
fi

etape "nginx"
# nginx.conf de ce VPS n'inclut pas sites-enabled : on y ajoute une seule ligne.
sauvegarde="$NGINX_CONF.avant-horizon-$(date +%Y%m%d-%H%M%S)"
cp -p "$NGINX_CONF" "$sauvegarde"
# Mise a jour refusee par nginx -t : on remet le vhost precedent plutot que de couper Horizon.
vhost_prec=""
if [ -f "$VHOST" ]; then vhost_prec=$(mktemp) && cp -p "$VHOST" "$vhost_prec"; fi
annuler() {
  cp -p "$sauvegarde" "$NGINX_CONF"
  if [ -n "$vhost_prec" ]; then cp -p "$vhost_prec" "$VHOST"; else rm -f "$VHOST"; fi
  nginx -t >/dev/null 2>&1 && systemctl reload nginx; echo "nginx restaure ($1)"; exit 1
}
if ! grep -q "include $VHOST;" "$NGINX_CONF"; then
  # Insere l'include juste avant l'accolade fermante du bloc http (derniere ligne non vide).
  python3 - "$NGINX_CONF" "$VHOST" <<'PY'
import sys
chemin, vhost = sys.argv[1], sys.argv[2]
s = open(chemin).read().rstrip()
assert s.endswith('}'), 'nginx.conf ne se termine pas par }'
open(chemin, 'w').write(s[:-1].rstrip() + '\n\n    # Horizon (deploy/installer.sh)\n    include ' + vhost + ';\n}\n')
PY
fi
if [ ! -f "/etc/letsencrypt/live/$DOMAINE/fullchain.pem" ]; then
  # Vhost provisoire sur le port 80 : certbot --nginx en a besoin pour le defi.
  echo "server { listen 80; listen [::]:80; server_name $DOMAINE; }" > "$VHOST"
  nginx -t || annuler "vhost provisoire refuse"
  systemctl reload nginx
  certbot certonly --nginx -d "$DOMAINE" --non-interactive --agree-tos --keep-until-expiring \
    || annuler "certbot a echoue"
fi
cp "$DEPLOY_ROOT/nginx-horizon.conf" "$VHOST"
nginx -t || annuler "vhost definitif refuse"
systemctl reload nginx

etape "verification publique"
sleep 1
curl -fs "https://$DOMAINE/healthz" && echo " <- https://$DOMAINE/healthz"
curl -fs -o /dev/null -w "42ranking.fr (v1) : %{http_code}\n" https://42ranking.fr/
echo "Sauvegarde de nginx.conf : $sauvegarde"
