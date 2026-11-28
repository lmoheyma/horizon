// Index du projet Inception : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { imagesEtConteneurs } from './images-et-conteneurs.js'
import { dockerfileEtPid1 } from './dockerfile-et-pid-1.js'
import { dockerCompose } from './docker-compose.js'
import { reseauxDocker } from './reseaux-docker.js'
import { volumesEtPersistance } from './volumes-et-persistance.js'
import { nginxEtTls } from './nginx-et-tls.js'
import { mariadb } from './mariadb.js'
import { wordpressEtPhpFpm } from './wordpress-et-php-fpm.js'
import { secretsEtVariables } from './secrets-et-variables.js'

export const pagesInception: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'images-et-conteneurs': imagesEtConteneurs, 'dockerfile-et-pid-1': dockerfileEtPid1, 'docker-compose': dockerCompose, 'reseaux-docker': reseauxDocker, 'volumes-et-persistance': volumesEtPersistance, 'nginx-et-tls': nginxEtTls, mariadb, 'wordpress-et-php-fpm': wordpressEtPhpFpm, 'secrets-et-variables': secretsEtVariables }

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['images-et-conteneurs', 'Images et conteneurs'],
  ['dockerfile-et-pid-1', 'Dockerfile et PID 1'],
  ['docker-compose', 'docker compose'],
  ['reseaux-docker', 'Réseaux Docker'],
  ['volumes-et-persistance', 'Volumes et persistance'],
  ['nginx-et-tls', 'NGINX et TLS'],
  ['mariadb', 'MariaDB'],
  ['wordpress-et-php-fpm', 'WordPress et PHP-FPM'],
  ['secrets-et-variables', 'Secrets et variables'],
]

export const indexInception: DocsProjet = {
  projet: 'inception',
  titre: 'Inception',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesInception })),
  outils: [
    { titre: 'feuille de correction (copie)', url: 'https://github.com/wormav/42_eval/tree/main/Cursus/Inception' },
    { titre: 'Docker, référence du Dockerfile', url: 'https://docs.docker.com/reference/dockerfile/' },
    { titre: 'Docker, bonnes pratiques de construction', url: 'https://docs.docker.com/build/building/best-practices/' },
    { titre: 'Compose, référence des services', url: 'https://docs.docker.com/reference/compose-file/services/' },
    { titre: 'OpenSSL 3.0, s_client', url: 'https://docs.openssl.org/3.0/man1/openssl-s_client/' },
    { titre: 'hadolint', url: 'https://github.com/hadolint/hadolint' },
  ],
}
