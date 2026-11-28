// Index du projet Born2beroot : ordre et slugs figes ; `disponible` suit les pages ecrites.
import type { DocsPage, DocsProjet } from '../../../partage/docs.js'
import { vueDEnsemble } from './vue-ensemble.js'
import { machineVirtuelleEtDebian } from './machine-virtuelle-et-debian.js'
import { partitionsLvmChiffrement } from './partitions-lvm-chiffrement.js'
import { apparmor } from './apparmor.js'
import { utilisateursGroupesHostname } from './utilisateurs-groupes-hostname.js'
import { politiqueMotsDePasse } from './politique-mots-de-passe.js'
import { sudo } from './sudo.js'
import { ssh } from './ssh.js'
import { pareFeuUfw } from './pare-feu-ufw.js'
import { cronEtWall } from './cron-et-wall.js'
import { mesurerLeSysteme } from './mesurer-le-systeme.js'

export const pagesBorn2beroot: Record<string, DocsPage> = {
  'vue-ensemble': vueDEnsemble,
  'machine-virtuelle-et-debian': machineVirtuelleEtDebian,
  'partitions-lvm-chiffrement': partitionsLvmChiffrement,
  apparmor,
  'utilisateurs-groupes-hostname': utilisateursGroupesHostname,
  'politique-mots-de-passe': politiqueMotsDePasse,
  sudo,
  ssh,
  'pare-feu-ufw': pareFeuUfw,
  'cron-et-wall': cronEtWall,
  'mesurer-le-systeme': mesurerLeSysteme,
}

const concepts: [string, string][] = [
  ['vue-ensemble', 'Vue d\'ensemble'],
  ['machine-virtuelle-et-debian', 'Machine virtuelle et Debian'],
  ['partitions-lvm-chiffrement', 'Partitions, LUKS et LVM'],
  ['apparmor', 'AppArmor'],
  ['utilisateurs-groupes-hostname', 'Utilisateurs, groupes et hostname'],
  ['politique-mots-de-passe', 'Politique de mots de passe'],
  ['sudo', 'sudo et sudoers'],
  ['ssh', 'SSH'],
  ['pare-feu-ufw', 'Le pare-feu UFW'],
  ['cron-et-wall', 'cron et wall'],
  ['mesurer-le-systeme', 'Mesurer le système'],
]

export const indexBorn2beroot: DocsProjet = {
  projet: 'born2beroot',
  titre: 'Born2beroot',
  concepts: concepts.map(([slug, titre]) => ({ slug, titre, disponible: slug in pagesBorn2beroot })),
  outils: [
    { titre: 'Debian Administrator\'s Handbook', url: 'https://www.debian.org/doc/manuals/debian-handbook/' },
    { titre: 'notes de version Debian 13, points à connaître', url: 'https://www.debian.org/releases/trixie/release-notes/issues.en.html' },
    { titre: 'man sudoers(5)', url: 'https://manpages.debian.org/trixie/sudo/sudoers.5.en.html' },
    { titre: 'man pwquality.conf(5)', url: 'https://manpages.debian.org/trixie/libpwquality-common/pwquality.conf.5.en.html' },
    { titre: 'man sshd_config(5)', url: 'https://manpages.debian.org/trixie/openssh-server/sshd_config.5.en.html' },
    { titre: 'man ufw(8)', url: 'https://manpages.debian.org/trixie/ufw/ufw.8.en.html' },
  ],
}
