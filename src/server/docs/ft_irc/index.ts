// Index du projet ft_irc : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { canauxEtMessages } from './canaux-et-messages.js'
import { clientDeReferenceEtBonus } from './client-de-reference-et-bonus.js'
import { deconnexionsEtSigpipe } from './deconnexions-et-sigpipe.js'
import { enregistrement } from './enregistrement.js'
import { messagesPartielsEtTampons } from './messages-partiels-et-tampons.js'
import { nonBloquantEtPoll } from './non-bloquant-et-poll.js'
import { operateursEtModes } from './operateurs-et-modes.js'
import { protocoleIrc } from './protocole-irc.js'
import { socketsTcp } from './sockets-tcp.js'
import { vueEnsemble } from './vue-ensemble.js'

export const pagesFtIrc: Record<string, DocsPage> = { 'vue-ensemble': vueEnsemble, 'sockets-tcp': socketsTcp, 'non-bloquant-et-poll': nonBloquantEtPoll, 'deconnexions-et-sigpipe': deconnexionsEtSigpipe, 'protocole-irc': protocoleIrc, 'messages-partiels-et-tampons': messagesPartielsEtTampons, enregistrement, 'canaux-et-messages': canauxEtMessages, 'operateurs-et-modes': operateursEtModes, 'client-de-reference-et-bonus': clientDeReferenceEtBonus }

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['sockets-tcp', 'Sockets TCP'],
  ['non-bloquant-et-poll', 'Non bloquant et poll'],
  ['deconnexions-et-sigpipe', 'Déconnexions et SIGPIPE'],
  ['protocole-irc', 'Le protocole IRC'],
  ['messages-partiels-et-tampons', 'Messages en morceaux et tampons'],
  ['enregistrement', 'Enregistrement d\'un client'],
  ['canaux-et-messages', 'Canaux et messages'],
  ['operateurs-et-modes', 'Opérateurs et modes'],
  ['client-de-reference-et-bonus', 'Client de référence et bonus'],
]

export const indexFtIrc: DocsProjet = {
  projet: 'ft_irc',
  titre: 'ft_irc',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesFtIrc })),
  // Carte §3 : R4, R5, R3, R6, R10, R14. Beej (R11) n'est lie nulle part : sa table des matieres mene en un clic au chapitre 7 (pollserver.c). Aucun depot du projet.
  outils: [
    { titre: 'RFC 2812, protocole client', url: 'https://www.rfc-editor.org/rfc/rfc2812' },
    { titre: 'RFC 2811, canaux et modes', url: 'https://www.rfc-editor.org/rfc/rfc2811' },
    { titre: 'RFC 1459, le protocole d\'origine', url: 'https://www.rfc-editor.org/rfc/rfc1459' },
    { titre: 'Modern IRC Client Protocol', url: 'https://modern.ircdocs.horse/' },
    { titre: 'nc(1), netcat-openbsd', url: 'https://manpages.ubuntu.com/manpages/jammy/man1/nc_openbsd.1.html' },
    { titre: 'ngircd, un serveur IRC pour comparer', url: 'https://ngircd.barton.de/' },
  ],
}
