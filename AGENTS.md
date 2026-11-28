# Horizon

Copilote de cursus pour les étudiants de 42, successeur de 42ranking. En prod sur https://horizon.42ranking.fr.
L'étudiant se connecte avec l'OAuth 42 ; l'app lui dit quoi faire maintenant (blackhole, file de projets, simulateur de level, agenda) et sert des **Docs** : pages de concepts par projet du tronc commun.

Dépôt : `github.com/lmoheyma/horizon`.

## Stack

- Node 24 (`.nvmrc`), TypeScript strict, ESM (`"type": "module"`, imports en `.js`).
- Serveur : Hono + `@hono/node-server`, validation zod. Pas de base de données.
- Front : React 19, react-router, Vite, Tailwind v4. Polices auto-hébergées (Inter Tight, Geist, Geist Mono).
- Tests : vitest, deux projets (`node` pour `tests/unit` et `tests/contrat`, `web` en jsdom pour `tests/web`).

## Commandes

```sh
npm run dev          # serveur sur :8100 (lit .env)
npm run dev:web      # Vite, proxifie /api /login /auth /logout vers :8100
npm run typecheck    # tsconfig.json (serveur) + tsconfig.web.json
npm test             # vitest run
npm run build        # vite build + tsc serveur -> dist/
npm run docs:verifier [-- projet...]   # rejoue les sorties des Docs dans Docker (local seulement)
npm run token        # access token étudiant pour les tests de contrat (scripts/token-visiteur.md)
```

Avant de rendre la main : `npm run typecheck && npm test && npm run build`, c'est ce que fait la CI.

## Arborescence

- `src/server/` : `app.ts` (assemblage), `main.ts` (démarrage), `config.ts`, `session.ts`, `securite.ts` (en-têtes, CSP), `cache.ts`, `limiteur.ts`, `observabilite.ts`.
  - `api42/` : client de l'API 42, modèles, erreurs.
  - `domaine/` : calculs métier (niveau, projets, agenda).
  - `routes/` : `oauth`, `session`, `api`, `ecrans`, `docs`.
  - `docs/<projet>/` : contenu des pages Docs (un fichier TS par page + `index.ts`), référencé dans `docs/registre.ts`.
- `src/partage/` : types et logique partagés serveur/front (`ecrans.ts`, `docs.ts`, `niveau.ts`, `rncp/`).
- `src/web/` : `ecrans/` (Accueil, Projets, Comprendre, Connexion, Confidentialite, Incident), `composants/`, `projets/` (simulateur, objectifs RNCP), `docs/` (rendu des blocs, quiz, ateliers interactifs).
- `tests/unit`, `tests/web`, `tests/contrat` (sautés sans `FT_VISITOR_ACCESS_TOKEN`), `tests/fixtures/api42`.
- `deploy/` : unité systemd, nginx, journald, `installer.sh`, `README.md` (procédure complète).
- `docs/superpowers/specs/` et `docs/superpowers/plans/` (locaux, non versionnés, absents d'un clone) : specs de conception et plans d'implémentation datés. S'ils sont présents, **lire la spec concernée avant de toucher une fonctionnalité.**
- `docs/ressources/*-carte.md` : carte de chaque projet 42 et référentiel RNCP, sources des Docs.

## Règles à ne pas casser

- **CSP stricte** (`style-src 'self'`) : aucun attribut `style` dans le JSX ni lib qui en pose. Animer via classes, attributs SVG ou CSSOM en JS.
- **Pas de shadcn ni Radix** : composants faits maison. Tokens Tailwind existants seulement (`ink`, `night`, `rule`, `bone`, `mist`, `ember`, `rose`, `font-display`, `text-label`, `tracking-label`).
- Police mono uniquement dans les blocs de commandes, sorties de terminal et code en ligne des Docs.
- **Le serveur calcule, le front affiche.** Types d'API dans `src/partage/`.
- Variantes explicites plutôt que des props booléens de mode.
- **Contenu des Docs servi par une route API derrière la session**, jamais compilé dans le bundle public (`/assets/*` est servi sans session).
- **Docs : jamais la solution du sujet.** Pas de code C qui résout le projet, pas de lien vers un corrigé. Chaque sortie annoncée est vérifiée par `docs:verifier` avant publication.
- **`WEB_CONCURRENCY` reste à 1** : quota 42, cache, nonces et throttle vivent dans le process.
- Aucune donnée de l'API 42 persistée côté serveur. La progression Docs et les choix de l'utilisateur vivent en localStorage, rangés par login.
- Accessibilité : `role="tablist"`, `role="switch"`, focus visible, clavier, `prefers-reduced-motion` respecté.
- Secrets dans `.env` (non versionné, modèle dans `.env.example`). Ne jamais les afficher ni les committer.

## Style

- Code, identifiants, commentaires et textes en **français** (`verifierProcessUnique`, `pagesLibft`, `routes/ecrans.ts`).
- Typographie française dans l'interface : espace insécable avant `: ; ? ! »`, après `«`, entre nombre et unité (`30 s`, `3 360 XP`). Nombres via `Intl.NumberFormat('fr-FR')`.
- Commits en Conventional Commits, message en français : `feat(...)`, `fix(...)`, `docs(<projet>): ...`, `test`, `chore`.
- Une branche par chantier (`concepts-<projet>`, etc.), PR vers `main`.

## Déploiement

Push sur `main` : la CI (`.github/workflows/ci.yml`) vérifie, construit `horizon.tar.gz` et l'envoie au VPS via une clé SSH bridée, puis vérifie `/healthz`.
Si l'archive modifie l'unité systemd, journald ou le vhost nginx, le déploiement CI refuse et il faut passer par la procédure manuelle de `deploy/README.md`. Le nginx du VPS sert aussi 42ranking.fr : ne pas le casser.
