// Index du projet NetPractice : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { ipv4EtBinaire } from './ipv4-et-binaire.js'
import { masqueEtCidr } from './masque-et-cidr.js'
import { reseauBroadcastHotes } from './reseau-broadcast-hotes.js'
import { plagesPriveesReservees } from './plages-privees-reservees.js'
import { decouperEnSousReseaux } from './decouper-en-sous-reseaux.js'
import { switchEtRouteur } from './switch-et-routeur.js'
import { passerelleEtRoutage } from './passerelle-et-routage.js'
import { internetEtRetour } from './internet-et-retour.js'
import { lireUnNiveau } from './lire-un-niveau.js'

export const pagesNetPractice: Record<string, DocsPage> = { 'vue-ensemble': vueDEnsemble, 'ipv4-et-binaire': ipv4EtBinaire, 'masque-et-cidr': masqueEtCidr, 'reseau-broadcast-hotes': reseauBroadcastHotes, 'plages-privees-reservees': plagesPriveesReservees, 'decouper-en-sous-reseaux': decouperEnSousReseaux, 'switch-et-routeur': switchEtRouteur, 'passerelle-et-routage': passerelleEtRoutage, 'internet-et-retour': internetEtRetour, 'lire-un-niveau': lireUnNiveau }

const N = ' '

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['ipv4-et-binaire', 'Une adresse IPv4, c\'est 32 bits'],
  ['masque-et-cidr', 'Le masque et la notation /n'],
  ['reseau-broadcast-hotes', 'Réseau, broadcast et nombre d\'hôtes'],
  ['plages-privees-reservees', 'Adresses privées et réservées'],
  ['decouper-en-sous-reseaux', 'Découper en sous-réseaux'],
  ['switch-et-routeur', 'Switch et routeur'],
  ['passerelle-et-routage', 'Passerelle et table de routage'],
  ['internet-et-retour', 'Internet et chemin de retour'],
  ['lire-un-niveau', `Méthode${N}: lire un niveau`],
]

export const indexNetPractice: DocsProjet = {
  projet: 'netpractice',
  titre: 'NetPractice',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesNetPractice })),
  outils: [
    { titre: 'RFC 1918, adresses privées', url: 'https://www.rfc-editor.org/rfc/rfc1918' },
    { titre: 'RFC 4632, notation CIDR', url: 'https://www.rfc-editor.org/rfc/rfc4632' },
    { titre: 'RFC 1122, adresses interdites et next hop', url: 'https://www.rfc-editor.org/rfc/rfc1122' },
    { titre: 'man ip-route(8)', url: 'https://manpages.ubuntu.com/manpages/jammy/man8/ip-route.8.html' },
    { titre: 'Python, module ipaddress', url: 'https://docs.python.org/3.10/library/ipaddress.html' },
    { titre: 'Cisco, adresses IP et sous-réseaux', url: 'https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html' },
  ],
}
