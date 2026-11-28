# Fixtures de l'API 42

Reponses reelles de l'API 42 sous token student, anonymisees. Les schemas zod des taches suivantes sont definis sur ces fichiers : un champ absent ici n'existe pas pour le plan.

- Date de capture : 2026-10-22
- Commande : `npx tsx --env-file=.env scripts/capturer-fixtures.ts` (necessite `FT_VISITOR_ACCESS_TOKEN`, voir `scripts/token-visiteur.md`)

## Endpoints

| Fichier | Endpoint | Parametres |
|---|---|---|
| `me.json` | `/v2/me` | aucun |
| `cursus-projets.json` | `/v2/cursus/21/projects` | `page[size]=50`, pages concatenees (arret sur page < 50, 20 pages max) |
| `scale-teams.json` | `/v2/me/scale_teams` | `filter[future]=true`, `page[size]=100` |
| `events-me.json` | `/v2/users/:id/events` | `page[size]=100` (`:id` tire de `me.json`) |

Les projets du visiteur viennent de `projects_users` dans `me.json` (pas de `/v2/me/projects_users`).

## Fichiers capturés (taille, forme, clés de premier niveau)

| Fichier | Octets | Forme | Clés |
|---|---|---|---|
| `me.json` | 68076 | objet | id, login, url, kind, image, staff?, correction_point, pool_month, pool_year, location, wallet, anonymize_date, data_erasure_date, created_at, updated_at, alumnized_at, alumni?, active?, groups, cursus_users, projects_users (84 entrees), languages_users, achievements, titles, titles_users, partnerships, patroned, patroning, expertises_users, roles, campus, campus_users |
| `cursus-projets.json` | 6440306 | tableau de 495 (pages de 50) | id, name, slug, difficulty, parent, children, attachments, created_at, updated_at, exam, git_id, repository, recommendation, cursus, videos, project_sessions (8120 sessions ; scalaires : id, solo, begin_at, end_at, estimate_time, difficulty, description, duration_days, terminating_after, project_id, campus_id, cursus_id, created_at, updated_at, max_people, is_subscriptable, team_behaviour, commit) |
| `scale-teams.json` | 3 | tableau vide | (aucune correction a venir a la capture) |
| `events-me.json` | 63253 | tableau de 34 | tableau d'evenements (id, name, kind, begin_at, end_at, ...) |

`me.json` porte `projects_users` : pas de `projects-users.json`.

## Retraits à la capture

Le script retire ou remplace exactement ceci ; la regle « un champ absent n'existe pas » s'applique apres ces retraits :

- `cursus-projets.json` : la cle `campus` de chaque projet est supprimee (11 Mo) ; chaque entree de `project_sessions[]` est reduite a ses champs scalaires (tout objet ou tableau imbrique est supprime) ;
- toute sous-chaine `\S+@\S+\.\S+` devient `contact@example.test` (toutes chaines, tous fichiers) ;
- `events-me.json` : chaque `description` est videe (texte copie de l'intra : liens Discord, formulaires, profils de tiers ; l'application ne la lit pas) ;
- logins, cles personnelles, `/users/<login>` et `image` : voir ci-dessous.

## Anonymisation (recursive, tous fichiers)

- toute cle `login` (chaine) devient `user_<n>` : meme login reel, meme `n` ; le visiteur est `user_1` ;
- l'id intra du visiteur devient `424242`, en nombre comme dans les chaines (`/v2/users/424242/...`) ;
- les cles `email`, `phone`, `first_name`, `last_name`, `usual_full_name`, `usual_first_name`, `displayname` sont supprimees ;
- tout objet `image` devient `{ link: 'https://example.test/u.jpg', versions: { small: 'https://example.test/u-small.jpg' } }` ;
- `url` est conservee ; dans les chaines, un segment `/users/<login>` devient `/users/user_<n>` (identifiants numeriques inchanges).

## Champs retenus par les schémas (tâche 2)

Les schemas vivent dans `src/server/api42/modeles.ts` ; tout le reste est ignore (`strip`). Champs lus, par fichier :

- `me.json` : `id`, `login`, `image.versions.small`, `cursus_users[].{cursus_id, level, begin_at, blackholed_at}` et `projects_users[].{project.id, status, final_mark, "validated?", retriable_at, marked_at, cursus_ids}`. Une entree sans `project` est ignoree (aucune dans la capture : 84 sur 84 en ont un). `retriable_at` et `marked_at` gardent l'heure (instant), les dates de cursus sont tronquees au jour.
- `cursus-projets.json` : `id`, `name`, `slug`, `difficulty` (nombre, **null** sur 53 projets : `difficulte: number | null`), `parent.id` (objet ou null), `children[].id`, `exam`, et `project_sessions[].{campus_id, solo}` pour `solo`. `solo` vaut `true`, `false` ou `null` selon la session : on prend la session du campus du visiteur si elle porte un `solo` non nul, sinon la premiere session avec un `solo` non nul, sinon `null`.
- `events-me.json` : `id`, `kind` et `begin_at` sont lus (`mesEvenements`) : `id` pour `inscrit`, `kind` et `begin_at` pour le compte des evenements pedagogiques RNCP.
- `scale-teams.json` : **forme supposee, non capturee** (tableau vide). Lu d'apres la doc 42 : `id`, `begin_at`, `corrector.login` (ou null), `correcteds[].login`, `team.{project_id, name}`. Les tests utilisent des objets construits a la main. A reverifier des qu'une correction a venir existe : recapturer `/v2/me/scale_teams` des qu'une correction est reservee (un correcteur masque est suppose arriver en chaine `"invisible"`, tout ce qui n'est pas un objet avec `login` est lu comme masque).

Tache 3 (`src/server/domaine/projets.ts`) : `equipe` (`seul`/`equipe`) vient de `Projet.solo`, lu dans `project_sessions[].solo` ; `null` quand aucune session ne le porte.

Pagination : catalogue `page[size]=50`, 20 pages max (une 20e page pleine leve `UpstreamMalformed`).
