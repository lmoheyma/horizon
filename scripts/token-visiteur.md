# `npm run token` : jeton visiteur (tests de contrat, capture des fixtures)

Les tests `tests/contrat` et `scripts/capturer-fixtures.ts` interrogent l'API 42 reelle sous un
token student. Ils sont sautes (ou echouent vite) tant que `FT_VISITOR_ACCESS_TOKEN` est absent de `.env`.

## Prerequis

La redirect URI `http://localhost:8777/callback` est declaree sur l'application OAuth (Horizon),
et `.env` contient `FT_UID` et `FT_SECRET` de cette application. Port modifiable avec `TOKEN_PORT`
(declarer alors la redirect URI correspondante).

## Usage

```sh
npm run token
```

Ouvre l'URL d'autorisation 42 (affichee et ouverte sur macOS), recoit le callback, echange le code
et ecrit `FT_VISITOR_ACCESS_TOKEN` dans `.env` (mode 600). Le token n'est jamais affiche.

Il vit 2 h et rien ne tourne : pas de refresh token, relancer `npm run token` a l'expiration.

```sh
set -a; . ./.env; set +a; npx vitest run tests/contrat
npx tsx --env-file=.env scripts/capturer-fixtures.ts
```

## Attention

Ne jamais committer un token : il donne acces au compte pendant deux heures, le traiter comme un mot de passe.
