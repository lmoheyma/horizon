#!/usr/bin/env bash
# Horizon : installation locale en une commande.
# Usage : ./setup.sh
set -euo pipefail

cd "$(dirname "$0")"

echo "=== Horizon : installation ==="

# Prérequis : la version majeure de Node est lue dans .nvmrc
if ! command -v node >/dev/null 2>&1; then
  echo "Erreur : Node.js est requis (version $(tr -d '[:space:]' < .nvmrc) lue dans .nvmrc)." >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "Erreur : npm est requis (il est fourni avec Node.js)." >&2
  exit 1
fi

NODE_REQUIS="$(tr -d '[:space:]' < .nvmrc | sed -e 's/^v//' -e 's/\..*$//')"
NODE_ACTUEL="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_ACTUEL" != "$NODE_REQUIS" ]; then
  echo "Erreur : Node.js $NODE_REQUIS est requis, $(node -v) est installé." >&2
  echo "Conseil : installe la version indiquée dans .nvmrc (par exemple avec nvm ou fnm)." >&2
  exit 1
fi
echo "Node.js $(node -v) et npm $(npm -v) détectés."

# Dépendances
echo "Installation des dépendances (npm ci)…"
npm ci

# Lit et écrit une variable du .env sans jamais l'afficher
lire_env() {
  awk -v k="$1" 'index($0, k "=") == 1 { sub(/^[^=]*=/, ""); print; exit }' .env
}

definir_env() {
  local tmp
  tmp="$(mktemp)"
  awk -v k="$1" -v v="$2" '
    index($0, k "=") == 1 { print k "=" v; f = 1; next }
    { print }
    END { if (!f) print k "=" v }
  ' .env > "$tmp"
  cat "$tmp" > .env
  rm -f "$tmp"
}

# Configuration
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Fichier .env créé à partir de .env.example."
else
  echo "Fichier .env existant conservé."
fi

if [ -z "$(lire_env SESSION_KEY)" ]; then
  definir_env SESSION_KEY "$(node -e "console.log(crypto.randomBytes(32).toString('base64url'))")"
  echo "SESSION_KEY générée dans .env."
fi

if [ -z "$(lire_env PUBLIC_BASE_URL)" ]; then
  definir_env PUBLIC_BASE_URL "http://localhost:8100"
  echo "PUBLIC_BASE_URL définie sur http://localhost:8100 dans .env."
fi

PUBLIC_ACTUEL="$(lire_env PUBLIC_BASE_URL)"

echo ""
echo "=== Installation terminée ==="
echo ""
echo "Étapes suivantes :"
echo "  1. Dans .env, renseigne FT_UID et FT_SECRET (application OAuth 42 à déclarer sur"
echo "     https://profile.intra.42.fr/oauth/applications)."
echo "     Redirect URI : http://localhost:8100/auth/callback"
if [ "$PUBLIC_ACTUEL" != "http://localhost:8100" ]; then
  echo "  2. PUBLIC_BASE_URL dans .env n'est pas http://localhost:8100 : change-le pour un usage local,"
  echo "     sinon la redirection OAuth ne correspondra pas."
else
  echo "  2. PUBLIC_BASE_URL vaut http://localhost:8100 : rien à changer pour un usage local."
fi
echo "  3. Lance l'API :  npm run dev       (http://localhost:8100)"
echo "  4. Dans un second terminal, lance le front :  npm run dev:web"
echo "  5. Avec Claude Code, CLAUDE.md et AGENTS.md donnent tout le contexte."
