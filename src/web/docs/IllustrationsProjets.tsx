import type { ReactNode } from 'react'
import type { ProjetDocs } from '../../partage/docs'

export type CategorieProjet = 'Système' | 'Algorithmes' | 'Réseau' | 'C++ & Graphique'

export type MetaProjet = {
  cercle: string
  categorie: CategorieProjet
  resume: string
}

// Un projet de PROJETS_DOCS sans entree ici ne compile pas.
const METAS_PROJET: Record<ProjetDocs, MetaProjet> = {
  libft: { cercle: '00 · C', categorie: 'Système', resume: 'Pointeurs, mémoire brute, listes chaînées et Makefile.' },
  ft_printf: { cercle: '01 · C', categorie: 'Système', resume: 'Fonctions variadiques va_list, formatage et buffers.' },
  get_next_line: { cercle: '01 · C', categorie: 'Système', resume: 'Variables static, read() par blocs et plusieurs fd.' },
  born2beroot: { cercle: '01 · Infra', categorie: 'Réseau', resume: 'VM Debian, LVM chiffré, UFW, SSH et politique sudo.' },
  push_swap: { cercle: '02 · Algo', categorie: 'Algorithmes', resume: 'Complexité, piles A/B, radix sort et coûts d’opérations.' },
  pipex: { cercle: '02 · Système', categorie: 'Système', resume: 'pipe(), fork(), dup2(), execve() et résolution PATH.' },
  minitalk: { cercle: '02 · Système', categorie: 'Système', resume: 'SIGUSR1/SIGUSR2 bit à bit, sigaction et accusé de réception.' },
  so_long: { cercle: '02 · 2D', categorie: 'C++ & Graphique', resume: 'MiniLibX, boucle d’événements, flood-fill et sprites.' },
  fdf: { cercle: '02 · 3D', categorie: 'C++ & Graphique', resume: 'Projection isométrique, algorithme de Bresenham et matrices.' },
  'fract-ol': { cercle: '02 · Maths', categorie: 'C++ & Graphique', resume: 'Nombres complexes, Mandelbrot, Julia et zoom temps réel.' },
  philosophers: { cercle: '03 · Système', categorie: 'Système', resume: 'Threads POSIX, mutex, data races et deadlocks.' },
  minishell: { cercle: '03 · Système', categorie: 'Système', resume: 'fork, pipe, dup2, heredoc, signaux et expansion bash.' },
  netpractice: { cercle: '04 · Réseau', categorie: 'Réseau', resume: 'Sous-réseaux IPv4, masques CIDR et tables de routage.' },
  minirt: { cercle: '04 · 3D', categorie: 'C++ & Graphique', resume: 'Raytracing, intersections sphère/plan/cylindre et Phong.' },
  cub3d: { cercle: '04 · 3D', categorie: 'C++ & Graphique', resume: 'Raycasting DDA, caméra, textures et projection murale.' },
  cpp: { cercle: '04 · C++98', categorie: 'C++ & Graphique', resume: 'RAII, forme canonique, polymorphisme, templates et STL.' },
  inception: { cercle: '05 · Infra', categorie: 'Réseau', resume: 'Docker, PID 1, réseaux bridge, TLS NGINX et volumes.' },
  webserv: { cercle: '05 · Réseau', categorie: 'Réseau', resume: 'Sockets non-bloquants, epoll/poll, HTTP/1.1 et CGI.' },
  ft_irc: { cercle: '05 · Réseau', categorie: 'Réseau', resume: 'Serveur TCP multiplexé, commandes RFC et gestion canaux.' },
}

export const metaProjet = (projet: string): MetaProjet | undefined =>
  Object.hasOwn(METAS_PROJET, projet) ? METAS_PROJET[projet as ProjetDocs] : undefined

const SVG_BASE = 'pointer-events-none absolute right-0 bottom-0 z-0 select-none'

// Illustrations techniques vectorielles discretes par projet (un seul point focal ember).
// `classe` : classes ajoutees a la base (ex. borner la largeur dans une carte etroite).
export function IllustrationProjet({ projet, classe = '' }: { projet: string; classe?: string }): ReactNode {
  const base = `${SVG_BASE} ${classe}`
  switch (projet) {
    case 'libft':
      return (
        <svg viewBox="0 0 210 140" className={`${base} h-[132px] w-[198px]`} fill="none" aria-hidden="true">
          <rect x="16" y="42" width="44" height="28" rx="3" stroke="rgba(255,255,255,0.11)" strokeWidth="1.2" />
          <line x1="46" y1="42" x2="46" y2="70" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          <circle cx="53" cy="56" r="2.5" fill="rgba(255,255,255,0.22)" />
          <path d="M56 56 H84 M80 52 L85 56 L80 60" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <rect x="86" y="42" width="44" height="28" rx="3" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <line x1="116" y1="42" x2="116" y2="70" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          <circle cx="123" cy="56" r="2.5" fill="#FF7A1A" fillOpacity="0.6" />
          <path d="M126 56 H154 M150 52 L155 56 L150 60" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <rect x="156" y="42" width="44" height="28" rx="3" stroke="rgba(255,255,255,0.09)" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="168" y1="48" x2="188" y2="64" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <line x1="16" y1="96" x2="200" y2="96" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="16" y1="91" x2="16" y2="101" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          <line x1="62" y1="91" x2="62" y2="101" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          <line x1="108" y1="91" x2="108" y2="101" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          <line x1="154" y1="91" x2="154" y2="101" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
        </svg>
      )
    case 'ft_printf':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="26" y="34" width="144" height="24" rx="3" stroke="rgba(255,255,255,0.11)" strokeWidth="1.1" />
          <rect x="66" y="38" width="26" height="16" rx="2" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.2" />
          <rect x="118" y="38" width="26" height="16" rx="2" stroke="rgba(255,255,255,0.15)" strokeWidth="1.1" />
          <path d="M79 58 V76 H52 V88" stroke="#FF7A1A" strokeOpacity="0.4" strokeWidth="1.1" />
          <path d="M131 58 V76 H146 V88" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <rect x="30" y="88" width="44" height="22" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <rect x="86" y="88" width="32" height="22" rx="3" stroke="rgba(255,255,255,0.09)" strokeWidth="1.1" />
          <rect x="128" y="88" width="38" height="22" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
        </svg>
      )
    case 'get_next_line':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="22" y="36" width="150" height="22" rx="3" stroke="rgba(255,255,255,0.11)" strokeWidth="1.1" />
          <line x1="60" y1="36" x2="60" y2="58" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="98" y1="36" x2="98" y2="58" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.4" />
          <line x1="136" y1="36" x2="136" y2="58" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <path d="M22 86 H98" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.4" />
          <path d="M98 86 H172" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" strokeDasharray="3 4" />
          <circle cx="98" cy="86" r="3.5" fill="#FF7A1A" fillOpacity="0.65" />
          <line x1="22" y1="108" x2="144" y2="108" stroke="rgba(255,255,255,0.08)" strokeWidth="1.1" />
        </svg>
      )
    case 'born2beroot':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="40" y="24" width="128" height="92" rx="5" stroke="rgba(255,255,255,0.11)" strokeWidth="1.2" />
          <rect x="52" y="38" width="104" height="24" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <rect x="52" y="70" width="48" height="34" rx="3" stroke="#FF7A1A" strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="108" y="70" width="48" height="34" rx="3" stroke="rgba(255,255,255,0.1)" strokeWidth="1.1" strokeDasharray="3 3" />
          <circle cx="76" cy="87" r="4" stroke="#FF7A1A" strokeOpacity="0.6" strokeWidth="1.2" />
        </svg>
      )
    case 'push_swap':
      return (
        <svg viewBox="0 0 190 150" className={`${base} h-[138px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="28" y="96" width="54" height="9" rx="2" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <rect x="36" y="81" width="46" height="9" rx="2" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <rect x="44" y="66" width="38" height="9" rx="2" stroke="rgba(255,255,255,0.14)" strokeWidth="1.1" />
          <rect x="54" y="51" width="28" height="9" rx="2" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.2" />
          <rect x="114" y="96" width="34" height="9" rx="2" stroke="rgba(255,255,255,0.09)" strokeWidth="1.1" />
          <rect x="114" y="81" width="52" height="9" rx="2" stroke="rgba(255,255,255,0.09)" strokeWidth="1.1" />
          <rect x="114" y="66" width="24" height="9" rx="2" stroke="rgba(255,255,255,0.09)" strokeWidth="1.1" />
          <path d="M74 44 C 86 24, 118 24, 128 54" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M124 51 L128 56 L132 50" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <line x1="22" y1="114" x2="174" y2="114" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        </svg>
      )
    case 'pipex':
      return (
        <svg viewBox="0 0 200 140" className={`${base} h-[132px] w-[190px]`} fill="none" aria-hidden="true">
          <rect x="18" y="56" width="36" height="28" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <line x1="54" y1="70" x2="78" y2="70" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.3" />
          <rect x="78" y="62" width="44" height="16" rx="8" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.2" />
          <line x1="122" y1="70" x2="146" y2="70" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.3" />
          <rect x="146" y="56" width="36" height="28" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <circle cx="100" cy="70" r="2.5" fill="#FF7A1A" fillOpacity="0.7" />
        </svg>
      )
    case 'minitalk':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <path
            d="M18 86 H40 V54 H62 V86 H84 V54 H116 V86 H138 V54 H160 V86 H176"
            stroke="rgba(255,255,255,0.13)"
            strokeWidth="1.2"
          />
          <path d="M84 86 V54 H116 V86" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="40" cy="54" r="2.5" fill="rgba(255,255,255,0.2)" />
          <circle cx="116" cy="54" r="2.5" fill="#FF7A1A" fillOpacity="0.7" />
        </svg>
      )
    case 'so_long':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="44" y="28" width="124" height="84" rx="3" stroke="rgba(255,255,255,0.11)" strokeWidth="1.1" />
          <line x1="75" y1="28" x2="75" y2="112" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="106" y1="28" x2="106" y2="112" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="137" y1="28" x2="137" y2="112" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="44" y1="56" x2="168" y2="56" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="44" y1="84" x2="168" y2="84" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <path d="M60 98 V70 H121 V42 H152" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="60" cy="98" r="4" fill="#FF7A1A" fillOpacity="0.65" />
          <rect x="146" y="36" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        </svg>
      )
    case 'fdf':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <path d="M36 84 L106 42 L174 84 L106 118 Z" stroke="rgba(255,255,255,0.11)" strokeWidth="1.1" />
          <path d="M58 70 L106 48 L152 70" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <path d="M72 98 L106 34 L140 98" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.3" />
          <circle cx="106" cy="34" r="3" fill="#FF7A1A" fillOpacity="0.7" />
        </svg>
      )
    case 'fract-ol':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <circle cx="114" cy="74" r="46" stroke="rgba(255,255,255,0.09)" strokeWidth="1.1" />
          <circle cx="102" cy="74" r="32" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <circle cx="92" cy="74" r="18" stroke="#FF7A1A" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx="152" cy="74" r="14" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <line x1="42" y1="74" x2="178" y2="74" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="114" y1="18" x2="114" y2="128" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        </svg>
      )
    case 'philosophers':
      return (
        <svg viewBox="0 0 176 156" className={`${base} h-[142px] w-[166px]`} fill="none" aria-hidden="true">
          <circle cx="96" cy="84" r="42" stroke="rgba(255,255,255,0.09)" strokeWidth="1.2" />
          <circle cx="96" cy="84" r="22" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 4" />
          <path d="M96 42 A42 42 0 0 1 136 71" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.8" />
          <circle cx="96" cy="30" r="6" fill="#0E0F13" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
          <circle cx="147" cy="67" r="6" fill="#0E0F13" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.3" />
          <circle cx="128" cy="126" r="6" fill="#0E0F13" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <circle cx="64" cy="126" r="6" fill="#0E0F13" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <circle cx="45" cy="67" r="6" fill="#0E0F13" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
        </svg>
      )
    case 'minishell':
      return (
        <svg viewBox="0 0 210 150" className={`${base} h-[140px] w-[198px]`} fill="none" aria-hidden="true">
          <rect x="74" y="20" width="52" height="24" rx="3" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
          <path d="M88 44 V60 H48 V76 M112 44 V60 H156 V76" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <rect x="24" y="76" width="48" height="28" rx="3" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <rect x="132" y="76" width="48" height="28" rx="3" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <rect x="82" y="83" width="40" height="14" rx="7" stroke="#FF7A1A" strokeOpacity="0.6" strokeWidth="1.3" fill="rgba(255,122,26,0.08)" />
          <line x1="72" y1="90" x2="82" y2="90" stroke="#FF7A1A" strokeOpacity="0.6" strokeWidth="1.3" />
          <line x1="122" y1="90" x2="132" y2="90" stroke="#FF7A1A" strokeOpacity="0.6" strokeWidth="1.3" />
          <circle cx="102" cy="90" r="2.5" fill="#FF7A1A" fillOpacity="0.7" />
        </svg>
      )
    case 'netpractice':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="24" y="54" width="32" height="24" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <circle cx="104" cy="66" r="14" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.2" />
          <rect x="146" y="34" width="30" height="22" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <rect x="146" y="76" width="30" height="22" rx="3" stroke="rgba(255,255,255,0.13)" strokeWidth="1.1" />
          <line x1="56" y1="66" x2="90" y2="66" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <line x1="116" y1="58" x2="146" y2="45" stroke="#FF7A1A" strokeOpacity="0.45" strokeWidth="1.2" />
          <line x1="116" y1="74" x2="146" y2="87" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
        </svg>
      )
    case 'minirt':
      return (
        <svg viewBox="0 0 190 140" className={`${base} h-[132px] w-[180px]`} fill="none" aria-hidden="true">
          <circle cx="122" cy="72" r="34" stroke="rgba(255,255,255,0.15)" strokeWidth="1.2" />
          <ellipse cx="122" cy="72" rx="34" ry="12" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="28" y1="104" x2="92" y2="62" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.3" />
          <line x1="92" y1="62" x2="144" y2="24" stroke="rgba(255,255,255,0.16)" strokeWidth="1.1" strokeDasharray="3 3" />
          <circle cx="92" cy="62" r="3" fill="#FF7A1A" fillOpacity="0.75" />
        </svg>
      )
    case 'cub3d':
      return (
        <svg viewBox="0 0 190 150" className={`${base} h-[140px] w-[180px]`} fill="none" aria-hidden="true">
          <line x1="40" y1="24" x2="176" y2="24" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="40" y1="54" x2="176" y2="54" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="40" y1="84" x2="176" y2="84" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="40" y1="114" x2="176" y2="114" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="74" y1="24" x2="74" y2="136" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="108" y1="24" x2="108" y2="136" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="142" y1="24" x2="142" y2="136" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <rect x="108" y="24" width="34" height="30" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
          <rect x="142" y="54" width="34" height="30" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
          <path d="M56 112 L108 40 L142 64 L164 102 Z" fill="rgba(255,122,26,0.05)" />
          <line x1="56" y1="112" x2="108" y2="40" stroke="rgba(255,255,255,0.16)" strokeWidth="1.1" />
          <line x1="56" y1="112" x2="124" y2="54" stroke="#FF7A1A" strokeOpacity="0.45" strokeWidth="1.2" />
          <line x1="56" y1="112" x2="142" y2="68" stroke="rgba(255,255,255,0.14)" strokeWidth="1.1" />
          <line x1="56" y1="112" x2="162" y2="96" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <circle cx="56" cy="112" r="3.5" fill="#FF7A1A" fillOpacity="0.65" />
          <circle cx="124" cy="54" r="2.5" fill="#FF7A1A" fillOpacity="0.6" />
        </svg>
      )
    case 'cpp':
      return (
        <svg viewBox="0 0 190 150" className={`${base} h-[140px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="74" y="22" width="56" height="28" rx="3" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <line x1="74" y1="33" x2="130" y2="33" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <polygon points="102,51 97,59 107,59" stroke="rgba(255,255,255,0.18)" strokeWidth="1.1" />
          <path d="M102 59 V72 H58 V84 M102 72 H146 V84" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <rect x="30" y="84" width="56" height="28" rx="3" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <rect x="118" y="84" width="56" height="28" rx="3" stroke="#FF7A1A" strokeOpacity="0.45" strokeWidth="1.2" />
          <line x1="118" y1="95" x2="174" y2="95" stroke="rgba(255,122,26,0.22)" strokeWidth="1" />
        </svg>
      )
    case 'inception':
      return (
        <svg viewBox="0 0 190 150" className={`${base} h-[140px] w-[180px]`} fill="none" aria-hidden="true">
          <rect x="44" y="20" width="132" height="106" rx="6" stroke="rgba(255,255,255,0.09)" strokeWidth="1.1" strokeDasharray="4 4" />
          <path d="M110 34 L156 50 L110 66 L64 50 Z" stroke="#FF7A1A" strokeOpacity="0.45" strokeWidth="1.2" fill="rgba(255,122,26,0.04)" />
          <path d="M110 58 L156 74 L110 90 L64 74 Z" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <path d="M110 82 L156 98 L110 114 L64 98 Z" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" />
        </svg>
      )
    case 'webserv':
      return (
        <svg viewBox="0 0 200 150" className={`${base} h-[140px] w-[190px]`} fill="none" aria-hidden="true">
          <circle cx="122" cy="76" r="34" stroke="rgba(255,255,255,0.13)" strokeWidth="1.2" />
          <path d="M122 42 A34 34 0 0 1 154 64" stroke="#FF7A1A" strokeOpacity="0.55" strokeWidth="1.6" />
          <circle cx="122" cy="76" r="14" stroke="rgba(255,255,255,0.08)" strokeWidth="1.1" />
          <line x1="28" y1="48" x2="88" y2="66" stroke="rgba(255,255,255,0.11)" strokeWidth="1.1" />
          <line x1="22" y1="76" x2="88" y2="76" stroke="rgba(255,255,255,0.15)" strokeWidth="1.2" />
          <line x1="28" y1="104" x2="88" y2="86" stroke="rgba(255,255,255,0.11)" strokeWidth="1.1" />
          <circle cx="28" cy="48" r="3" fill="rgba(255,255,255,0.16)" />
          <circle cx="22" cy="76" r="3" fill="#FF7A1A" fillOpacity="0.55" />
          <circle cx="28" cy="104" r="3" fill="rgba(255,255,255,0.16)" />
          <line x1="156" y1="76" x2="188" y2="76" stroke="rgba(255,255,255,0.15)" strokeWidth="1.2" strokeDasharray="3 3" />
        </svg>
      )
    case 'ft_irc':
      return (
        <svg viewBox="0 0 190 150" className={`${base} h-[140px] w-[180px]`} fill="none" aria-hidden="true">
          <line x1="106" y1="74" x2="54" y2="42" stroke="rgba(255,255,255,0.1)" strokeWidth="1.1" />
          <line x1="106" y1="74" x2="156" y2="38" stroke="#FF7A1A" strokeOpacity="0.4" strokeWidth="1.2" />
          <line x1="106" y1="74" x2="162" y2="96" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
          <line x1="106" y1="74" x2="62" y2="114" stroke="rgba(255,255,255,0.1)" strokeWidth="1.1" />
          <line x1="54" y1="42" x2="156" y2="38" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="156" y1="38" x2="162" y2="96" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="106" cy="74" r="14" fill="#0E0F13" stroke="rgba(255,255,255,0.18)" strokeWidth="1.3" />
          <circle cx="106" cy="74" r="4" fill="#FF7A1A" fillOpacity="0.65" />
          <circle cx="54" cy="42" r="6" fill="#0E0F13" stroke="rgba(255,255,255,0.14)" strokeWidth="1.1" />
          <circle cx="156" cy="38" r="7" fill="#0E0F13" stroke="#FF7A1A" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="162" cy="96" r="6" fill="#0E0F13" stroke="rgba(255,255,255,0.14)" strokeWidth="1.1" />
          <circle cx="62" cy="114" r="5" fill="#0E0F13" stroke="rgba(255,255,255,0.14)" strokeWidth="1.1" />
        </svg>
      )
    default:
      return null
  }
}
