<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/logo/horizon-mark-bone.svg">
  <img src="design/logo/horizon-mark-ink.svg" alt="Horizon" width="96">
</picture>

# Horizon

**Le copilote de cursus pour les étudiants de 42 : comprendre tes projets par toi-même, sans corrigé ni IA qui code à ta place et progresser en peer-to-peer.**

[![Licence MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/node-24-339933.svg)](.nvmrc)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](tsconfig.json)

[Fonctionnalités](#fonctionnalités) · [Démarrer](#démarrer-en-local) · [Architecture](#architecture) · [Déploiement](deploy/README.md)

</div>

Horizon succède à 42ranking. Là où 42ranking était un classement, Horizon répond à une autre question : *qu'est-ce que je fais maintenant dans mon cursus ?* L'étudiant se connecte avec son compte 42, et l'application lit ses données sur l'API de l'intra pour lui montrer ce qui presse, ce qu'il peut faire ensuite et où trouver de l'aide.

Il propose aussi **Comprendre** : des pages de concepts pour chaque projet du tronc commun, pensées pour apprendre en expérimentant plutôt qu'en demandant la réponse à une IA.

## Fonctionnalités

- **Accueil** : blackhole (jours restants), correction du jour, projets en cours avec leurs pages de concepts.
- **Projets** : file des projets en cours, inscriptibles et à venir, triés par XP ; simulateur de level et objectifs RNCP.
- **Progression** : level, heures au cluster par semaine, série de jours de présence, derniers projets validés.
- **Cluster** : qui est au cluster en ce moment, et qui a fait ou fait le même projet que toi.
- **Comprendre** : pages de concepts pour 19 projets (libft à ft_irc), avec des blocs « prédis puis teste », des ateliers interactifs et des quiz. Elles ne donnent jamais la solution du sujet.

> [!NOTE]
> Horizon n'a **pas de base de données**. Les données de l'intra sont lues à la demande et gardées au plus 60 secondes en mémoire. La progression dans les pages Comprendre et les choix du simulateur restent dans le navigateur (`localStorage`).

## Démarrer en local

### Prérequis

- [Node.js](https://nodejs.org) 24 (voir `.nvmrc`)
- Une application OAuth déclarée sur [profile.intra.42.fr/oauth/applications](https://profile.intra.42.fr/oauth/applications), avec la redirect URI `http://localhost:8100/auth/callback`

### Installation

```sh
git clone https://github.com/lmoheyma/horizon.git && cd horizon
npm ci
cp .env.example .env
```

Raccourci : `./setup.sh` vérifie Node.js 24, lance `npm ci`, crée `.env` s'il n'existe pas et génère `SESSION_KEY` ; il affiche ensuite les étapes suivantes.

Renseigne dans `.env` :

| Variable | Valeur |
|---|---|
| `FT_UID`, `FT_SECRET` | identifiants de ton application OAuth 42 |
| `SESSION_KEY` | 32 octets en base64url : `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"` |
| `PUBLIC_BASE_URL` | `http://localhost:8100` |

Puis lance le serveur, et dans un second terminal le front avec rechargement à chaud :

```sh
npm run dev       # API sur http://localhost:8100
npm run dev:web   # front Vite, qui proxifie /api, /login, /auth et /logout vers le port 8100
```

> [!TIP]
> Pour tester le build de production en local : `npm run build && npm run start:local`.

### Commandes

| Commande | Rôle |
|---|---|
| `npm run typecheck` | vérifie les types du serveur et du front |
| `npm test` | lance les tests (vitest) |
| `npm run build` | build Vite du front et compilation du serveur dans `dist/` |
| `npm run docs:verifier [-- projet…]` | rejoue dans Docker chaque sortie de terminal annoncée par les pages Comprendre |
| `npm run token` | obtient un token étudiant pour les tests de contrat (voir [scripts/token-visiteur.md](scripts/token-visiteur.md)) |

> [!IMPORTANT]
> Les tests de `tests/contrat` interrogent la vraie API de l'intra. Ils sont sautés tant que `FT_VISITOR_ACCESS_TOKEN` n'est pas défini, donc en CI.

## Architecture

Un seul processus Node sert à la fois l'API et le front compilé. Le serveur appelle l'API de l'intra avec le token OAuth de l'étudiant, en respectant le quota de l'application (limiteur partagé, cache de 60 secondes), et calcule tout ce que le front affiche.

```text
src/
├── server/     # Hono : OAuth 42, session chiffrée (AES-256-GCM), client de l'API 42, cache, limiteur
│   ├── domaine/   # calculs métier (niveau, projets, agenda, cluster)
│   ├── routes/    # oauth, session, api, ecrans, docs
│   └── docs/      # contenu des pages Comprendre, servi seulement derrière la session
├── partage/    # types et règles partagés serveur/front (dont le référentiel RNCP)
└── web/        # React 19, react-router, Tailwind v4
tests/          # unitaires, front (jsdom) et contrat
deploy/         # systemd, nginx, installateur et déploiement continu
```

Quelques choix structurants :

- **CSP stricte** (`style-src 'self'`) : aucun attribut `style` dans le JSX, aucune bibliothèque qui en pose.
- **Un seul worker** (`WEB_CONCURRENCY=1`) : le quota de l'API 42, le cache et les nonces OAuth vivent dans le processus.
- **Le serveur calcule, le front affiche** : les types d'API sont dans `src/partage/`.

Le déploiement (VPS, systemd, nginx, GitHub Actions) est décrit dans [deploy/README.md](deploy/README.md).
