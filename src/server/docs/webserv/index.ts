// Index du projet webserv : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueEnsemble } from './vue-ensemble.js'
import { socketsTcp } from './sockets-tcp.js'
import { nonBloquantEtPoll } from './non-bloquant-et-poll.js'
import { requetesEtReponsesHttp } from './requetes-et-reponses-http.js'
import { methodesEtCodesDeStatut } from './methodes-et-codes-de-statut.js'
import { fichierDeConfiguration } from './fichier-de-configuration.js'
import { uploads } from './uploads.js'
import { cgi } from './cgi.js'
import { robustesse } from './robustesse.js'
import { testerSonServeur } from './tester-son-serveur.js'

export const pagesWebserv: Record<string, DocsPage> = { 'vue-ensemble': vueEnsemble, 'sockets-tcp': socketsTcp, 'non-bloquant-et-poll': nonBloquantEtPoll, 'requetes-et-reponses-http': requetesEtReponsesHttp, 'methodes-et-codes-de-statut': methodesEtCodesDeStatut, 'fichier-de-configuration': fichierDeConfiguration, uploads, cgi, robustesse, 'tester-son-serveur': testerSonServeur }

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['sockets-tcp', 'Sockets TCP'],
  ['non-bloquant-et-poll', 'Non bloquant et poll'],
  ['requetes-et-reponses-http', 'Requêtes et réponses HTTP'],
  ['methodes-et-codes-de-statut', 'Méthodes et codes de statut'],
  ['fichier-de-configuration', 'Le fichier de configuration'],
  ['uploads', 'Uploads'],
  ['cgi', 'CGI'],
  ['robustesse', 'Ne jamais planter'],
  ['tester-son-serveur', 'Tester son serveur'],
]

export const indexWebserv: DocsProjet = {
  projet: 'webserv',
  titre: 'webserv',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesWebserv })),
  outils: [
    { titre: 'RFC 9112, HTTP/1.1', url: 'https://www.rfc-editor.org/rfc/rfc9112' },
    { titre: 'RFC 9110, HTTP Semantics', url: 'https://www.rfc-editor.org/rfc/rfc9110' },
    { titre: 'RFC 3875, CGI 1.1', url: 'https://www.rfc-editor.org/rfc/rfc3875' },
    { titre: 'nginx, ngx_http_core_module', url: 'https://nginx.org/en/docs/http/ngx_http_core_module.html' },
    { titre: 'manuel de curl', url: 'https://curl.se/docs/manpage.html' },
    { titre: 'feuille de correction (copie, juin 2023)', url: 'https://github.com/wormav/42_eval/tree/main/Cursus/Webserv' },
  ],
}
