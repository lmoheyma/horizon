# Contribuer à Horizon

Merci de ton intérêt ! Pour démarrer en local, suis le [README](README.md).

## Avant d'ouvrir une pull request

```sh
npm run typecheck && npm test && npm run build
```

C'est exactement ce que vérifie la CI.

## Conventions

- Code, identifiants, commentaires et textes de l'interface en **français**, avec la typographie française (espace insécable avant `: ; ? !`, nombres via `Intl.NumberFormat('fr-FR')`).
- Commits en [Conventional Commits](https://www.conventionalcommits.org/fr/), message en français : `feat(...)`, `fix(...)`, `docs(<projet>): ...`.
- **CSP stricte** : aucun attribut `style` dans le JSX, aucune bibliothèque qui en pose.
- Le serveur calcule, le front affiche ; les types d'API vont dans `src/partage/`.
- Pages Comprendre : **jamais la solution du sujet**, et chaque sortie de terminal annoncée est vérifiée avec `npm run docs:verifier`.

Les règles complètes, utiles aussi aux agents de code, sont dans [AGENTS.md](AGENTS.md).

## Signaler un problème

Ouvre une issue en décrivant ce que tu attendais et ce qui s'est passé. Pour une faille de sécurité, suis plutôt [SECURITY.md](SECURITY.md).
