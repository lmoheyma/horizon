import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PROJETS_DOCS } from '../../src/partage/docs.js'
import { docsDuSlugIntra, pageDocs, projetDocs } from '../../src/server/docs/registre.js'
import { monter, sessionCookie } from './aide.js'

describe('routes docs', () => {
  it.each(['/api/docs/minishell', '/api/docs/minishell/pipes'])('401 sans session %s', async (chemin) => {
    const r = await monter().app.request(chemin)
    expect(r.status).toBe(401)
    expect(await r.json()).toEqual({ erreur: 'non_connecte' })
  })

  it('index minishell : 11 concepts, pages disponibles', async () => {
    const m = monter()
    const r = await m.app.request('/api/docs/minishell', { headers: { cookie: sessionCookie(m) } })
    expect(r.status).toBe(200)
    const j = (await r.json()) as { concepts: { slug: string; disponible: boolean }[] }
    expect(j.concepts).toHaveLength(11)
    expect(j.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'processes', 'execve', 'pipes', 'redirections', 'heredoc', 'signals', 'parsing', 'builtins', 'exit-status', 'bonus'])
  })

  it('page pipes', async () => {
    const m = monter()
    const r = await m.app.request('/api/docs/minishell/pipes', { headers: { cookie: sessionCookie(m) } })
    expect(r.status).toBe(200)
    expect(((await r.json()) as { titre: string }).titre).toBe('File descriptors et pipes')
  })

  it.each(['/api/docs/minishell/zzz', '/api/docs/zzz-inconnu', '/api/docs/minishell/zzz2'])('404 %s', async (chemin) => {
    const m = monter()
    const r = await m.app.request(chemin, { headers: { cookie: sessionCookie(m) } })
    expect(r.status).toBe(404)
    expect(await r.json()).toEqual({ erreur: 'introuvable' })
  })
})

describe('pont intra et liste', () => {
  it('docsDuSlugIntra retire le prefixe 42cursus-', () => {
    expect(docsDuSlugIntra('42cursus-minishell')?.projet).toBe('minishell')
    expect(docsDuSlugIntra('minishell')).not.toBeNull()
    expect(docsDuSlugIntra('42cursus-call-me-maybe')).toBeNull()
    expect(docsDuSlugIntra('42cursus-libft')?.projet).toBe('libft')
    expect(docsDuSlugIntra('42cursus-ft_printf')?.projet).toBe('ft_printf')
    expect(docsDuSlugIntra('42cursus-get_next_line')?.projet).toBe('get_next_line')
    expect(docsDuSlugIntra('born2beroot')?.projet).toBe('born2beroot')
    expect(docsDuSlugIntra('42cursus-push_swap')?.projet).toBe('push_swap')
    expect(docsDuSlugIntra('pipex')?.projet).toBe('pipex')
    expect(docsDuSlugIntra('minitalk')?.projet).toBe('minitalk')
    expect(docsDuSlugIntra('so_long')?.projet).toBe('so_long')
    expect(docsDuSlugIntra('42cursus-fdf')?.projet).toBe('fdf')
    expect(docsDuSlugIntra('42cursus-fract-ol')?.projet).toBe('fract-ol')
    expect(docsDuSlugIntra('42cursus-philosophers')?.projet).toBe('philosophers')
    expect(docsDuSlugIntra('42cursus-netpractice')?.projet).toBe('netpractice')
    expect(docsDuSlugIntra('42cursus-minirt')?.projet).toBe('minirt')
    expect(docsDuSlugIntra('42cursus-cub3d')?.projet).toBe('cub3d')
    expect(docsDuSlugIntra('cpp-module-00')?.projet).toBe('cpp')
    expect(docsDuSlugIntra('cpp-module-09')?.projet).toBe('cpp')
    expect(docsDuSlugIntra('cpp-module-10')).toBeNull()
    expect(docsDuSlugIntra('cpp-module-3')).toBeNull()
    expect(docsDuSlugIntra('42cursus-inception')?.projet).toBe('inception')
    expect(docsDuSlugIntra('42cursus-webserv')?.projet).toBe('webserv')
    expect(docsDuSlugIntra('42cursus-ft_irc')?.projet).toBe('ft_irc')
  })

  it('index libft : 12 concepts, pages disponibles', () => {
    const idx = projetDocs('libft')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'memoire-et-pointeurs', 'makefile-et-bibliotheque', 'octets-et-classification', 'mem-et-str', 'memcpy-et-memmove',
      'strlcpy-et-strlcat', 'allocation-et-propriete', 'tableaux-de-chaines', 'nombres-et-texte', 'file-descriptors-et-write', 'pointeurs-de-fonction-et-listes',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'memoire-et-pointeurs', 'makefile-et-bibliotheque', 'octets-et-classification', 'mem-et-str', 'memcpy-et-memmove', 'strlcpy-et-strlcat', 'allocation-et-propriete', 'tableaux-de-chaines', 'nombres-et-texte', 'file-descriptors-et-write', 'pointeurs-de-fonction-et-listes'])
  })

  it('index ft_printf : 9 concepts, pages disponibles', () => {
    const idx = projetDocs('ft_printf')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'fonctions-variadiques', 'promotions-et-types', 'ecrire-et-compter', 'bases-et-representation',
      'pointeurs-chaines-et-null', 'libftprintf-et-makefile', 'bonus-largeur-precision', 'bonus-signes-et-diese',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'fonctions-variadiques', 'promotions-et-types', 'ecrire-et-compter', 'bases-et-representation', 'pointeurs-chaines-et-null', 'libftprintf-et-makefile', 'bonus-largeur-precision', 'bonus-signes-et-diese'])
  })

  it('index get_next_line : 9 concepts, pages disponibles', () => {
    const idx = projetDocs('get_next_line')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'fd-et-read', 'ligne-et-fin-de-fichier', 'lire-sans-revenir-en-arriere', 'variables-static',
      'buffer-size', 'memoire-et-fuites', 'erreurs-et-fd-invalides', 'bonus-plusieurs-fd',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'fd-et-read', 'ligne-et-fin-de-fichier', 'lire-sans-revenir-en-arriere', 'variables-static', 'buffer-size', 'memoire-et-fuites', 'erreurs-et-fd-invalides', 'bonus-plusieurs-fd'])
  })

  it('index born2beroot : 11 concepts, pages disponibles', () => {
    const idx = projetDocs('born2beroot')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'machine-virtuelle-et-debian', 'partitions-lvm-chiffrement', 'apparmor', 'utilisateurs-groupes-hostname',
      'politique-mots-de-passe', 'sudo', 'ssh', 'pare-feu-ufw', 'cron-et-wall', 'mesurer-le-systeme',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'machine-virtuelle-et-debian', 'partitions-lvm-chiffrement', 'apparmor', 'utilisateurs-groupes-hostname', 'politique-mots-de-passe', 'sudo', 'ssh', 'pare-feu-ufw', 'cron-et-wall', 'mesurer-le-systeme'])
  })

  it('index push_swap : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('push_swap')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'piles-et-operations', 'arguments-et-erreurs', 'mesurer-et-verifier', 'petits-cas',
      'complexite-et-bornes', 'familles-d-algorithmes', 'representer-une-pile', 'memoire-et-sorties', 'bonus-checker',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'piles-et-operations', 'arguments-et-erreurs', 'mesurer-et-verifier', 'petits-cas', 'complexite-et-bornes', 'familles-d-algorithmes', 'representer-une-pile', 'memoire-et-sorties', 'bonus-checker'])
  })

  it('index pipex : 9 concepts, pages disponibles', () => {
    const idx = projetDocs('pipex')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'comparer-a-bash', 'processes-et-waitpid', 'pipe-et-fd-a-fermer', 'dup2-et-fichiers',
      'execve-argv-et-path', 'erreurs-et-exit-status', 'bonus-plusieurs-pipes', 'bonus-here-doc',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'comparer-a-bash', 'processes-et-waitpid', 'pipe-et-fd-a-fermer', 'dup2-et-fichiers', 'execve-argv-et-path', 'erreurs-et-exit-status', 'bonus-plusieurs-pipes', 'bonus-here-doc'])
  })

  it('index minitalk : 9 concepts, pages disponibles', () => {
    const idx = projetDocs('minitalk')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'processus-et-pid', 'signaux-et-kill', 'sigaction-et-handler', 'handler-async-signal-safe',
      'signaux-non-mis-en-file', 'octets-et-bits', 'synchronisation-accuse-reception', 'unicode-utf8',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'processus-et-pid', 'signaux-et-kill', 'sigaction-et-handler', 'handler-async-signal-safe', 'signaux-non-mis-en-file', 'octets-et-bits', 'synchronisation-accuse-reception', 'unicode-utf8'])
  })

  it('index so_long : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('so_long')!
    expect(idx.concepts.map((c) => c.slug)).toEqual([
      'vue-ensemble', 'lire-le-fichier-ber', 'grille-en-memoire', 'valider-une-carte', 'chemin-valide',
      'minilibx-compiler-et-ouvrir', 'images-et-tuiles', 'evenements-et-boucle', 'fermer-proprement', 'bonus-ennemis-animation',
    ])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-le-fichier-ber', 'grille-en-memoire', 'valider-une-carte', 'chemin-valide', 'minilibx-compiler-et-ouvrir', 'images-et-tuiles', 'evenements-et-boucle', 'fermer-proprement', 'bonus-ennemis-animation'])
  })

  it('index fdf : 9 concepts, pages disponibles', () => {
    const idx = projetDocs('fdf')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-une-carte-fdf', 'grille-de-hauteurs', 'reperes-et-coordonnees', 'projection-isometrique', 'tracer-un-segment', 'pixels-dans-une-image', 'couleurs-et-degrades', 'bonus-transformations'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-une-carte-fdf', 'grille-de-hauteurs', 'reperes-et-coordonnees', 'projection-isometrique', 'tracer-un-segment', 'pixels-dans-une-image', 'couleurs-et-degrades', 'bonus-transformations'])
  })

  it('index fract-ol : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('fract-ol')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'arguments-et-aide', 'nombres-complexes', 'iteration-et-echappement', 'du-pixel-au-plan', 'iterations-et-couleurs', 'precision-des-double', 'souris-et-molette', 'image-et-rendu', 'bonus'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'arguments-et-aide', 'nombres-complexes', 'iteration-et-echappement', 'du-pixel-au-plan', 'iterations-et-couleurs', 'precision-des-double', 'souris-et-molette', 'image-et-rendu', 'bonus'])
  })

  it('index philosophers : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('philosophers')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'threads', 'data-races', 'mutex', 'deadlock', 'temps-et-usleep', 'surveiller-la-mort', 'afficher-sans-melanger', 'outils-data-races', 'bonus-processus-semaphores'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'threads', 'data-races', 'mutex', 'deadlock', 'temps-et-usleep', 'surveiller-la-mort', 'afficher-sans-melanger', 'outils-data-races', 'bonus-processus-semaphores'])
  })

  it('index netpractice : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('netpractice')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'ipv4-et-binaire', 'masque-et-cidr', 'reseau-broadcast-hotes', 'plages-privees-reservees', 'decouper-en-sous-reseaux', 'switch-et-routeur', 'passerelle-et-routage', 'internet-et-retour', 'lire-un-niveau'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'ipv4-et-binaire', 'masque-et-cidr', 'reseau-broadcast-hotes', 'plages-privees-reservees', 'decouper-en-sous-reseaux', 'switch-et-routeur', 'passerelle-et-routage', 'internet-et-retour', 'lire-un-niveau'])
  })

  it('index minirt : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('minirt')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-une-scene-rt', 'vecteurs-en-c', 'camera-et-rayons', 'rayon-sphere', 'rayon-plan', 'rayon-cylindre', 'lumiere-et-couleurs', 'ombres-et-epsilon', 'bonus'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-une-scene-rt', 'vecteurs-en-c', 'camera-et-rayons', 'rayon-sphere', 'rayon-plan', 'rayon-cylindre', 'lumiere-et-couleurs', 'ombres-et-epsilon', 'bonus'])
  })

  it('index cub3d : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('cub3d')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-le-fichier-cub', 'valider-une-carte-fermee', 'joueur-direction-et-plan', 'lancer-un-rayon', 'distance-et-fisheye', 'textures-des-murs', 'deplacement-et-rotation', 'image-et-rendu', 'bonus'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'lire-le-fichier-cub', 'valider-une-carte-fermee', 'joueur-direction-et-plan', 'lancer-un-rayon', 'distance-et-fisheye', 'textures-des-murs', 'deplacement-et-rotation', 'image-et-rendu', 'bonus'])
  })

  it('index cpp : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('cpp')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'classes-et-encapsulation', 'memoire-references-pointeurs', 'forme-canonique-et-operateurs', 'heritage', 'polymorphisme', 'exceptions', 'casts', 'templates', 'stl'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'classes-et-encapsulation', 'memoire-references-pointeurs', 'forme-canonique-et-operateurs', 'heritage', 'polymorphisme', 'exceptions', 'casts', 'templates', 'stl'])
  })

  it('index inception : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('inception')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'images-et-conteneurs', 'dockerfile-et-pid-1', 'docker-compose', 'reseaux-docker', 'volumes-et-persistance', 'nginx-et-tls', 'mariadb', 'wordpress-et-php-fpm', 'secrets-et-variables'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'images-et-conteneurs', 'dockerfile-et-pid-1', 'docker-compose', 'reseaux-docker', 'volumes-et-persistance', 'nginx-et-tls', 'mariadb', 'wordpress-et-php-fpm', 'secrets-et-variables'])
  })

  it('index webserv : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('webserv')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'sockets-tcp', 'non-bloquant-et-poll', 'requetes-et-reponses-http', 'methodes-et-codes-de-statut', 'fichier-de-configuration', 'uploads', 'cgi', 'robustesse', 'tester-son-serveur'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'sockets-tcp', 'non-bloquant-et-poll', 'requetes-et-reponses-http', 'methodes-et-codes-de-statut', 'fichier-de-configuration', 'uploads', 'cgi', 'robustesse', 'tester-son-serveur'])
  })

  it('index ft_irc : 10 concepts, pages disponibles', () => {
    const idx = projetDocs('ft_irc')!
    expect(idx.concepts.map((c) => c.slug)).toEqual(['vue-ensemble', 'sockets-tcp', 'non-bloquant-et-poll', 'deconnexions-et-sigpipe', 'protocole-irc', 'messages-partiels-et-tampons', 'enregistrement', 'canaux-et-messages', 'operateurs-et-modes', 'client-de-reference-et-bonus'])
    expect(idx.concepts.filter((c) => c.disponible).map((c) => c.slug)).toEqual(['vue-ensemble', 'sockets-tcp', 'non-bloquant-et-poll', 'deconnexions-et-sigpipe', 'protocole-irc', 'messages-partiels-et-tampons', 'enregistrement', 'canaux-et-messages', 'operateurs-et-modes', 'client-de-reference-et-bonus'])
  })

  it('GET /api/docs/42cursus-minishell : 200 par le pont', async () => {
    const m = monter()
    const r = await m.app.request('/api/docs/42cursus-minishell', { headers: { cookie: sessionCookie(m) } })
    expect(r.status).toBe(200)
    expect(((await r.json()) as { projet: string }).projet).toBe('minishell')
  })

  it('GET /api/docs liste les projets dans l\'ordre du cursus', async () => {
    const m = monter()
    const r = await m.app.request('/api/docs', { headers: { cookie: sessionCookie(m) } })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({
      projets: [
        { projet: 'libft', titre: 'libft', concepts: projetDocs('libft')!.concepts },
        { projet: 'ft_printf', titre: 'ft_printf', concepts: projetDocs('ft_printf')!.concepts },
        { projet: 'get_next_line', titre: 'get_next_line', concepts: projetDocs('get_next_line')!.concepts },
        { projet: 'born2beroot', titre: 'Born2beroot', concepts: projetDocs('born2beroot')!.concepts },
        { projet: 'push_swap', titre: 'push_swap', concepts: projetDocs('push_swap')!.concepts },
        { projet: 'pipex', titre: 'pipex', concepts: projetDocs('pipex')!.concepts },
        { projet: 'minitalk', titre: 'minitalk', concepts: projetDocs('minitalk')!.concepts },
        { projet: 'so_long', titre: 'so_long', concepts: projetDocs('so_long')!.concepts },
        { projet: 'fdf', titre: 'FdF', concepts: projetDocs('fdf')!.concepts },
        { projet: 'fract-ol', titre: 'fract-ol', concepts: projetDocs('fract-ol')!.concepts },
        { projet: 'philosophers', titre: 'Philosophers', concepts: projetDocs('philosophers')!.concepts },
        { projet: 'minishell', titre: 'minishell', concepts: projetDocs('minishell')!.concepts },
        { projet: 'netpractice', titre: 'NetPractice', concepts: projetDocs('netpractice')!.concepts },
        { projet: 'minirt', titre: 'miniRT', concepts: projetDocs('minirt')!.concepts },
        { projet: 'cub3d', titre: 'cub3D', concepts: projetDocs('cub3d')!.concepts },
        { projet: 'cpp', titre: 'Modules C++', concepts: projetDocs('cpp')!.concepts },
        { projet: 'inception', titre: 'Inception', concepts: projetDocs('inception')!.concepts },
        { projet: 'webserv', titre: 'webserv', concepts: projetDocs('webserv')!.concepts },
        { projet: 'ft_irc', titre: 'ft_irc', concepts: projetDocs('ft_irc')!.concepts },
      ],
    })
  })

  it('GET /api/docs : 401 sans session', async () => {
    const r = await monter().app.request('/api/docs')
    expect(r.status).toBe(401)
    expect(await r.json()).toEqual({ erreur: 'non_connecte' })
  })
})

describe('coherence du registre', () => {
  it('PROJETS_DOCS = projets du registre', () => {
    for (const p of PROJETS_DOCS) expect(projetDocs(p)).not.toBeNull()
    expect(projetDocs('zzz-inconnu')).toBeNull()
  })

  // progressionProjet exclut la vue d'ensemble par ce slug : un autre slug la compterait comme concept a comprendre.
  it.each([...PROJETS_DOCS])('%s commence par la vue d\'ensemble au slug vue-ensemble', (p) => {
    expect(projetDocs(p)!.concepts[0]!.slug).toBe('vue-ensemble')
  })

  for (const projet of PROJETS_DOCS) {
    const index = projetDocs(projet)!
    const slugs = index.concepts.map((c) => c.slug)
    // Les outils arrivent a la derniere tache du projet : un projet ne sort que complet.
    it.skipIf(!index.concepts.every((c) => c.disponible))(`${projet} : outils en https`, () => {
      expect(index.outils.length).toBeGreaterThan(0)
      expect(index.outils.length).toBeLessThanOrEqual(6)
      for (const o of index.outils) expect(o.url.startsWith('https://')).toBe(true)
    })
    for (const c of index.concepts.filter((e) => e.disponible)) {
      it(`${projet}/${c.slug}`, () => {
        const p = pageDocs(projet, c.slug)!
        expect(p).not.toBeNull()
        expect(p.verifie.length).toBeGreaterThan(0)
        const blocs = [...p.comprendre, ...p.essaie]
        const titres = p.comprendre.flatMap((b) => (b.type === 'titre' ? [b.id] : []))
        const ids = [...blocs.flatMap((b) => (b.type === 'titre' || b.type === 'prediction' ? [b.id] : [])), ...blocs.flatMap((b) => (b.type === 'etapes' ? b.etapes.flatMap((e) => (e.prediction ? [e.prediction.id] : [])) : []))]
        expect(new Set(ids).size).toBe(ids.length)
        for (const q of p.verifie) {
          if (q.revoir !== null) expect(titres).toContain(q.revoir)
          expect(q.bonne).toBeGreaterThanOrEqual(0)
          expect(q.bonne).toBeLessThan(q.options.length)
        }
        for (const l of [p.precedent, p.suivant]) if (l) expect(slugs).toContain(l.slug)
      })
      it(`${projet}/${c.slug} : la bonne reponse n est pas toujours au meme rang`, () => {
        const rangs = pageDocs(projet, c.slug)!.verifie.map((q) => q.bonne)
        if (rangs.length >= 3) expect(new Set(rangs).size).toBeGreaterThan(1)
      })
    }
  }

  for (const projet of PROJETS_DOCS)
    it.skipIf(!projetDocs(projet)!.concepts.some((c) => c.disponible))(`${projet} : precedent et suivant suivent l ordre de l index`, () => {
      // Un projet en cours d'ecriture n'a qu'une partie de ses pages : seules les pages disponibles sont lues.
      const concepts = projetDocs(projet)!.concepts
      const lien = (i: number) => (concepts[i] ? { slug: concepts[i]!.slug, titre: concepts[i]!.titre } : null)
      const disponibles = concepts.filter((c) => c.disponible).map(({ slug, titre }) => ({ slug, titre }))
      concepts.forEach((c, i) => {
        if (!c.disponible) return
        const p = pageDocs(projet, c.slug)!
        expect(p.titre).toBe(c.titre)
        expect(p.precedent).toEqual(lien(i - 1))
        expect(p.suivant).toEqual(lien(i + 1))
        if (p.prerequis) expect(disponibles).toContainEqual(p.prerequis)
      })
    })
})

describe('typographie', () => {
  const racine = new URL('../../src/server/docs/', import.meta.url)
  const fichiers = readdirSync(racine, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(new URL(`${d.name}/`, racine)).filter((f) => f.endsWith('.ts')).map((f) => `${d.name}/${f}`))
    .filter((f) => /^const N = /m.test(readFileSync(new URL(f, racine), 'utf8')))
  it('des fichiers declarent N', () => expect(fichiers.length).toBeGreaterThan(20))
  it.each(fichiers)('%s : N vaut U+00A0', (f) => {
    const brut = /^const N = '([^']*)'/m.exec(readFileSync(new URL(f, racine), 'utf8'))?.[1]
    expect(brut).toBeDefined()
    const valeur = JSON.parse(`"${brut}"`) as string
    expect([...valeur].map((c) => c.codePointAt(0))).toEqual([0xa0])
  })
})
