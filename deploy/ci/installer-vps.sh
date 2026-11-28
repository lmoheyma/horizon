#!/usr/bin/env bash
# Prepare le VPS pour le deploiement continu. A lancer une fois avec sudo, et a
# relancer quand deploy/installer.sh ou deploy/ci/horizon-deploy changent :
#
#   sudo bash installer-vps.sh installer.sh horizon-deploy "<cle publique>"
#
# Cree l'utilisateur `deploy` (sans mot de passe), dont la seule possibilite est
# d'envoyer une archive a /usr/local/sbin/horizon-deploy (commande forcee + sudo
# limite a ce seul script). Idempotent.
set -euo pipefail

INSTALLATEUR=${1:?installer.sh manquant}
POINT_ENTREE=${2:?horizon-deploy manquant}
CLE=${3:?cle publique manquante}

[ "$(id -u)" -eq 0 ] || { echo "a lancer avec sudo"; exit 1; }
case "$CLE" in ssh-ed25519\ *) ;; *) echo "cle ed25519 attendue"; exit 1 ;; esac

echo "== utilisateur deploy"
id deploy >/dev/null 2>&1 || useradd --system --create-home --shell /bin/sh deploy
passwd -l deploy >/dev/null
install -d -m 700 -o deploy -g deploy ~deploy/.ssh
printf 'restrict,command="sudo -n /usr/local/sbin/horizon-deploy" %s\n' "$CLE" > ~deploy/.ssh/authorized_keys
chown deploy:deploy ~deploy/.ssh/authorized_keys && chmod 600 ~deploy/.ssh/authorized_keys

echo "== scripts root figes"
install -d -m 755 /usr/local/lib/horizon
install -m 755 -o root -g root "$INSTALLATEUR" /usr/local/lib/horizon/installer.sh
install -m 755 -o root -g root "$POINT_ENTREE" /usr/local/sbin/horizon-deploy

echo "== sudo limite a horizon-deploy"
tmp=$(mktemp)
echo 'deploy ALL=(root) NOPASSWD: /usr/local/sbin/horizon-deploy' > "$tmp"
visudo -cf "$tmp" >/dev/null
install -m 440 -o root -g root "$tmp" /etc/sudoers.d/horizon-deploy
rm -f "$tmp"

echo "== sshd : autoriser deploy"
conf=/etc/ssh/sshd_config.d/10-durcissement.conf
if ! grep -q '^AllowUsers.*\bdeploy\b' "$conf"; then
  cp -p "$conf" "$conf.avant-deploy"
  sed -i 's/^AllowUsers \(.*\)$/AllowUsers \1 deploy/' "$conf"
  sshd -t || { cp -p "$conf.avant-deploy" "$conf"; echo "sshd -t refuse : rien change"; exit 1; }
  systemctl reload ssh
fi
grep '^AllowUsers' "$conf"
echo "OK"
